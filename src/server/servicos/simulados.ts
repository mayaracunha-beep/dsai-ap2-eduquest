import type { DificuldadeQuestao } from '@prisma/client'
import { erroNaoEncontrado, erroProibido, erroValidacao } from '../erros'
import { prisma } from '../prisma'
import { uuidValido } from '../tipos'
import { criarAvaliacao } from './avaliacoes'
import type { UsuarioSessao } from './catalogo'

const resumo = { id: true, enunciado: true, tema: true, dificuldade: true } as const
const objetiva = { tipo: { not: 'dissertativa' } } as const

async function cursoAutorizado(usuario: UsuarioSessao, id: unknown) {
  if (typeof id !== 'string' || !uuidValido.test(id)) throw erroNaoEncontrado('Curso não encontrado')
  const curso = await prisma.curso.findUnique({ where: { id }, select: { dono_id: true } })
  if (!curso) throw erroNaoEncontrado('Curso não encontrado')
  if (usuario.papel !== 'professor' || curso.dono_id !== usuario.id) {
    throw erroProibido('Acesso restrito ao professor dono do curso')
  }
  return id
}

export async function bancoDoSimulado(usuario: UsuarioSessao, id: unknown) {
  const cursoId = await cursoAutorizado(usuario, id)
  return prisma.questao.findMany({
    where: { ...objetiva, modulo: { curso_id: cursoId } },
    select: resumo,
    orderBy: [{ criado_em: 'asc' }, { id: 'asc' }],
  })
}

function dificuldadeValida(valor: unknown): valor is DificuldadeQuestao {
  return valor === 'facil' || valor === 'media' || valor === 'dificil'
}

export async function classificarQuestao(
  usuario: UsuarioSessao, id: unknown, questaoId: unknown, temaRecebido: unknown, dificuldade: unknown
) {
  const cursoId = await cursoAutorizado(usuario, id)
  const tema = typeof temaRecebido === 'string' ? temaRecebido.trim() : ''
  if (!tema || tema.length > 60 || !dificuldadeValida(dificuldade)) {
    throw erroValidacao('Informe um tema de até 60 caracteres e uma dificuldade válida')
  }
  if (typeof questaoId !== 'string' || !uuidValido.test(questaoId)) throw erroNaoEncontrado('Questão não encontrada')
  return prisma.questao.update({
    where: { id: questaoId, ...objetiva, modulo: { curso_id: cursoId } },
    data: { tema, dificuldade },
    select: resumo,
  })
}

export async function montarSimulado(usuario: UsuarioSessao, id: unknown, dados: {
  titulo?: unknown; abreEm?: unknown; fechaEm?: unknown; questoes?: unknown
}) {
  const cursoId = await cursoAutorizado(usuario, id)
  if (!Array.isArray(dados.questoes) || dados.questoes.length > 100) {
    throw erroValidacao('Selecione até 100 questões')
  }
  return criarAvaliacao(usuario, cursoId, {
    titulo: dados.titulo, abreEm: dados.abreEm, fechaEm: dados.fechaEm, tentativasMax: 2,
    questoes: dados.questoes.map((questaoId: unknown) => ({ questaoId, peso: 1 })),
  }, true)
}
