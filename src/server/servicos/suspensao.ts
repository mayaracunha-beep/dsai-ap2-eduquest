import { erroNaoEncontrado, erroProibido, erroValidacao } from '../erros'
import { prisma } from '../prisma'
import { uuidValido } from '../tipos'

const selecionarConta = { id: true, email: true, nome: true, papel: true, suspenso_em: true } as const

export async function consultarConta(valor: unknown) {
  const email = typeof valor === 'string' ? valor.trim() : ''
  if (!email || email.length > 255) throw erroValidacao('Informe o e-mail da conta')
  const conta = await prisma.usuario.findUnique({ where: { email }, select: selecionarConta })
  if (!conta) throw erroNaoEncontrado('Conta não encontrada')
  const historico = await prisma.historicoSuspensao.findMany({
    where: { conta_id: conta.id }, orderBy: { id: 'desc' }, take: 50,
    select: { id: true, autor_id: true, suspensa: true, motivo: true, criado_em: true },
  })
  return { conta, historico }
}

export async function alterarSuspensao(autorId: string, valor: unknown, suspensa: unknown, texto: unknown) {
  if (typeof valor !== 'string' || !uuidValido.test(valor)) throw erroNaoEncontrado('Conta não encontrada')
  const motivo = typeof texto === 'string' ? texto.trim() : ''
  if (typeof suspensa !== 'boolean' || motivo.length < 3 || motivo.length > 300) {
    throw erroValidacao('Informe o estado e um motivo entre 3 e 300 caracteres')
  }
  const agora = new Date()
  return prisma.$transaction(async (tx) => {
    const conta = await tx.usuario.findUnique({ where: { id: valor }, select: selecionarConta })
    if (!conta) throw erroNaoEncontrado('Conta não encontrada')
    if (conta.papel === 'administrador') throw erroProibido('Conta administrativa protegida')
    const alterada = await tx.usuario.updateMany({
      where: { id: valor, papel: { not: 'administrador' }, suspenso_em: suspensa ? null : { not: null } },
      data: { suspenso_em: suspensa ? agora : null },
    })
    if (alterada.count === 0) return { alterada: false }
    if (suspensa) {
      await tx.sessao.updateMany({ where: { usuario_id: valor, revogada_em: null }, data: { revogada_em: agora } })
    }
    await tx.historicoSuspensao.create({ data: { conta_id: valor, autor_id: autorId, suspensa, motivo, criado_em: agora } })
    return { alterada: true }
  })
}
