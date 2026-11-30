import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { prisma } from '../../src/server/prisma'
import { api, criarUsuarioComSessao } from '../utilidades/aplicacao'
import { cursoComAula } from '../utilidades/cursos'

it('permite gerir turmas apenas ao professor dono', async () => {
  const { professor, cursoId } = await cursoComAula()
  const rota = `/api/v1/cursos/${cursoId}/turmas`
  await api.get(rota).expect(401)
  await professor.agente.get(rota).expect(200, [])
  await professor.agente.post(rota).send({ nome: ' ' }).expect(400)
  const criada = await professor.agente.post(rota).send({ nome: ' Turma A ' }).expect(201)
  expect(criada.body.nome).toBe('Turma A')
  await professor.agente.get(rota).expect(200, [criada.body])
  const turma = `/api/v1/turmas/${criada.body.id}`
  await professor.agente.get(`${turma}/relatorio-progresso`).expect(200, [])
  await professor.agente.get(`/api/v1/turmas/${randomUUID()}/relatorio-progresso`).expect(404)
  for (const papel of ['professor', 'estudante', 'administrador'] as const) {
    const outro = await criarUsuarioComSessao(papel)
    await outro.agente.get(rota).expect(403)
    await outro.agente.post(rota).send({ nome: 'Indevida' }).expect(403)
    await outro.agente.post(`${turma}/matriculas`).send({ email: 'teste@example.test' }).expect(403)
    await outro.agente.get(`${turma}/relatorio-progresso`).expect(403)
  }
})

it('preserva conclusões anteriores, mostra matriculados a zero e recusa duplicação concorrente', async () => {
  const { professor, cursoId, moduloId, aulaId } = await cursoComAula()
  const turma = await professor.agente.post(`/api/v1/cursos/${cursoId}/turmas`).send({ nome: 'Turma B' }).expect(201)
  const segundaAula = await professor.agente.post(`/api/v1/modulos/${moduloId}/aulas`).send({ titulo: 'Aula 2' }).expect(201)
  await professor.agente.patch(`/api/v1/aulas/${segundaAula.body.aulaId}`).send({ publicado: true }).expect(200)
  const [ana, bia, fora] = await Promise.all([
    criarUsuarioComSessao('estudante'), criarUsuarioComSessao('estudante'), criarUsuarioComSessao('estudante'),
  ])
  const atualizar = (id: string, nome: string) => prisma.usuario.update({ where: { id }, data: { nome } })
  const [contaAna, contaBia] = await Promise.all([atualizar(ana.id, 'Ana'), atualizar(bia.id, 'Bia')])
  for (const aluno of [ana, fora]) {
    await aluno.agente.post(`/api/v1/aulas/${aulaId}/conclusao`).send({}).expect(201)
  }
  const rotaTurma = `/api/v1/turmas/${turma.body.id}`
  const matricular = (email: string) => professor.agente.post(`${rotaTurma}/matriculas`).send({ email })
  await matricular('inexistente@example.test').expect(404)
  await matricular(contaAna.email).expect(201)
  const duplicadas = await Promise.all([matricular(contaBia.email), matricular(contaBia.email)])
  expect(duplicadas.map(({ status }) => status).sort()).toEqual([201, 409])
  const relatorio = await professor.agente.get(`${rotaTurma}/relatorio-progresso`).expect(200)
  expect(relatorio.body).toEqual([
    { estudanteId: ana.id, nome: 'Ana', aulasConcluidas: 1, aulasTotal: 2, percentual: 50 },
    { estudanteId: bia.id, nome: 'Bia', aulasConcluidas: 0, aulasTotal: 2, percentual: 0 },
  ])
  const geral = await professor.agente.get(`/api/v1/cursos/${cursoId}/relatorio-progresso`).expect(200)
  expect(geral.body.map((linha: { estudanteId: string }) => linha.estudanteId).sort()).toEqual([ana.id, fora.id].sort())
  for (const id of [aulaId, segundaAula.body.aulaId]) {
    await professor.agente.patch(`/api/v1/aulas/${id}`).send({ publicado: false }).expect(200)
  }
  const semAulas = await professor.agente.get(`${rotaTurma}/relatorio-progresso`).expect(200)
  expect(semAulas.body).toMatchObject([
    { aulasConcluidas: 0, aulasTotal: 0, percentual: 0 },
    { aulasConcluidas: 0, aulasTotal: 0, percentual: 0 },
  ])
})
