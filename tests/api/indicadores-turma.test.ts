import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { prisma } from '../../src/server/prisma'
import { api, criarUsuarioComSessao } from '../utilidades/aplicacao'
import { cursoComAula } from '../utilidades/cursos'

it('agrega participação e desempenho apenas dos matriculados, com o tema histórico', async () => {
  const { professor, cursoId, moduloId, aulaId } = await cursoComAula()
  const { professor: outro, cursoId: outroCurso } = await cursoComAula()
  const [aluno, inativo, fora] = await Promise.all([
    criarUsuarioComSessao('estudante'), criarUsuarioComSessao('estudante'), criarUsuarioComSessao('estudante'),
  ])
  const turma = await professor.agente.post(`/api/v1/cursos/${cursoId}/turmas`)
    .send({ nome: 'Turma A' }).expect(201)
  const rota = `/api/v1/turmas/${turma.body.id}`
  const indicadores = `${rota}/indicadores`
  await api.get(indicadores).expect(401)
  await outro.agente.get(indicadores).expect(403)
  await fora.agente.get(indicadores).expect(403)
  await professor.agente.get(indicadores).expect(200, { matriculados: 0, participantes: 0, concluintes: 0, tentativas: 0 })
  for (const estudante of [aluno, inativo]) {
    const { email } = await prisma.usuario.findUniqueOrThrow({ where: { id: estudante.id }, select: { email: true } })
    await professor.agente.post(`${rota}/matriculas`).send({ email }).expect(201)
  }
  await aluno.agente.post(`/api/v1/aulas/${aulaId}/conclusao`).send({}).expect(201)
  const questao = await professor.agente.post(`/api/v1/modulos/${moduloId}/questoes`).send({
    tipo: 'verdadeiro_falso', enunciado: 'Uma tabela pode ter chave primária.', gabarito: { valor: true },
  }).expect(201)
  const questaoId = questao.body.questaoId
  const classificar = (tema: string) => professor.agente.put(`/api/v1/cursos/${cursoId}/banco-simulado/${questaoId}`)
    .send({ tema, dificuldade: 'media' })
  await classificar('SQL').expect(200)
  const datas = { abreEm: new Date(Date.now() - 60000).toISOString(), fechaEm: new Date(Date.now() + 60000).toISOString() }
  const simulado = await professor.agente.post(`/api/v1/cursos/${cursoId}/simulados`)
    .send({ titulo: 'Diagnóstico', ...datas, questoes: [questaoId] }).expect(201)
  const provaId = simulado.body.avaliacaoId
  await classificar('Dados').expect(200)
  await aluno.agente.post(`/api/v1/avaliacoes/${provaId}/tentativas`)
    .send({ respostas: [{ questaoId, resposta: { valor: false } }] }).expect(201)
  await fora.agente.post(`/api/v1/avaliacoes/${provaId}/tentativas`)
    .send({ respostas: [{ questaoId, resposta: { valor: true } }] }).expect(201)
  await professor.agente.get(indicadores).expect(200, { matriculados: 2, participantes: 1, concluintes: 1, tentativas: 1 })
  const desempenho = `${rota}/avaliacoes/${provaId}/desempenho`
  await outro.agente.get(desempenho).expect(403)
  const relatorio = await professor.agente.get(desempenho).expect(200)
  expect(relatorio.body.questoes[0]).toMatchObject({ questaoId, tema: 'SQL', corrigidas: 1, acertos: 0, percentual: 0 })
  expect(relatorio.body.temas).toEqual([{ tema: 'SQL', corrigidas: 1, acertos: 0, percentual: 0 }])
  const geral = await professor.agente.get(`/api/v1/avaliacoes/${provaId}/desempenho`).expect(200)
  expect(geral.body[0]).toMatchObject({ corrigidas: 2, acertos: 1, percentual: 50 })
  expect(geral.body[0]).not.toHaveProperty('tema')

  const id = (await prisma.avaliacao.create({ data: {
    id: randomUUID(), curso_id: outroCurso, titulo: 'Outro curso', tentativas_max: 1,
    abre_em: new Date(datas.abreEm), fecha_em: new Date(datas.fechaEm),
  } })).id
  await professor.agente.get(`${rota}/avaliacoes/${id}/desempenho`).expect(404)
}, 20000)
