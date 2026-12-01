import { erroNaoEncontrado, erroProibido, erroValidacao } from '../erros'
import { prisma } from '../prisma'
import { uuidValido } from '../tipos'
import { calcularRelatorioProgresso, exigirProfessorDonoDoCurso, type UsuarioSessao } from './catalogo'
import { desempenhoNaTurma } from './avaliacoes'

const resumo = { id: true, nome: true } as const

export async function listarTurmas(usuario: UsuarioSessao, curso: unknown) {
  const cursoId = await exigirProfessorDonoDoCurso(usuario, curso)
  return prisma.turma.findMany({
    where: { curso_id: cursoId },
    orderBy: [{ nome: 'asc' }, { id: 'asc' }],
    select: resumo,
  })
}

export async function criarTurma(usuario: UsuarioSessao, curso: unknown, valor: unknown) {
  const cursoId = await exigirProfessorDonoDoCurso(usuario, curso)
  const nome = typeof valor === 'string' ? valor.trim() : ''
  if (nome.length < 1 || nome.length > 120) throw erroValidacao('Informe um nome de 1 a 120 caracteres')
  return prisma.turma.create({ data: { nome, curso_id: cursoId }, select: resumo })
}

async function turmaDoProfessor(usuario: UsuarioSessao, id: unknown) {
  if (typeof id !== 'string' || !uuidValido.test(id)) throw erroNaoEncontrado('Turma não encontrada')
  const turma = await prisma.turma.findUnique({
    where: { id },
    select: { id: true, curso_id: true, curso: { select: { dono_id: true } } },
  })
  if (!turma) throw erroNaoEncontrado('Turma não encontrada')
  if (usuario.papel !== 'professor' || turma.curso.dono_id !== usuario.id) {
    throw erroProibido('Acesso restrito ao professor dono do curso')
  }
  return turma
}

export async function matricularEstudante(usuario: UsuarioSessao, id: unknown, valor: unknown) {
  const turma = await turmaDoProfessor(usuario, id)
  const email = typeof valor === 'string' ? valor.trim() : ''
  if (!email || email.length > 255) throw erroValidacao('Informe o e-mail do estudante')
  const estudante = await prisma.usuario.findUnique({
    where: { email, papel: 'estudante' },
    select: { id: true },
  })
  if (!estudante) throw erroNaoEncontrado('Conta de estudante não encontrada')
  await prisma.matricula.create({ data: { turma_id: turma.id, estudante_id: estudante.id } })
}

export async function relatorioDaTurma(usuario: UsuarioSessao, id: unknown) {
  const turma = await turmaDoProfessor(usuario, id)
  return calcularRelatorioProgresso(turma.curso_id, turma.id)
}

export async function indicadoresDaTurma(usuario: UsuarioSessao, id: unknown) {
  const turma = await turmaDoProfessor(usuario, id)
  const [progresso, tentativas] = await Promise.all([
    calcularRelatorioProgresso(turma.curso_id, turma.id),
    prisma.tentativaAvaliacao.groupBy({
      by: ['usuario_id'],
      where: {
        avaliacao: { curso_id: turma.curso_id, publicado: true },
        usuario: { papel: 'estudante', matriculas: { some: { turma_id: turma.id } } },
      },
      _count: { _all: true },
    }),
  ])
  const enviaram = new Set(tentativas.map((item) => item.usuario_id))
  return {
    matriculados: progresso.length,
    participantes: progresso.filter((linha) => linha.aulasConcluidas > 0 || enviaram.has(linha.estudanteId)).length,
    concluintes: progresso.filter((linha) => linha.percentual === 100).length,
    tentativas: tentativas.reduce((total, linha) => total + linha._count._all, 0),
  }
}

export async function desempenhoDaTurma(usuario: UsuarioSessao, id: unknown, avaliacao: unknown) {
  const turma = await turmaDoProfessor(usuario, id)
  return desempenhoNaTurma(usuario, avaliacao, turma)
}
