import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { api, criarUsuarioComSessao } from '../utilidades/aplicacao'
import { cursoComAula } from '../utilidades/cursos'

it('permite classificar, montar, realizar e revisar um simulado com isolamento por papel', async () => {
  const { professor, cursoId, moduloId } = await cursoComAula()
  const { professor: outro } = await cursoComAula()
  const [aluno, colega] = await Promise.all([
    criarUsuarioComSessao('estudante'), criarUsuarioComSessao('estudante'),
  ])
  const prefixo = `/api/v1/cursos/${cursoId}`
  const banco = `${prefixo}/banco-simulado`
  await api.get(banco).expect(401)
  await aluno.agente.get(banco).expect(403)
  await outro.agente.get(banco).expect(403)
  await professor.agente.get(banco).expect(200, [])
  const objetiva = { tipo: 'verdadeiro_falso', gabarito: { valor: true } }
  async function questao(enunciado: string, corpo = objetiva) {
    return (await professor.agente.post(`/api/v1/modulos/${moduloId}/questoes`)
      .send({ ...corpo, enunciado }).expect(201)).body.questaoId as string
  }
  const primeira = await questao('A instrução SELECT consulta dados.')
  const segunda = await questao('HTTP usa métodos.')
  const classificar = (id: string, tema: string, dificuldade = 'media') => professor.agente
    .put(`${banco}/${id}`).send({ tema, dificuldade })
  const janela = {
    titulo: 'Simulado de estudo',
    abreEm: new Date(Date.now() - 60000).toISOString(),
    fechaEm: new Date(Date.now() + 60000).toISOString(),
  }
  const montar = (questoes: string[]) => professor.agente.post(`${prefixo}/simulados`).send({ ...janela, questoes })
  await montar([]).expect(400)
  await montar([primeira]).expect(400)
  await outro.agente.put(`${banco}/${primeira}`).send({ tema: 'SQL', dificuldade: 'media' }).expect(403)
  await classificar(primeira, '').expect(400)
  await classificar(primeira, 'SQL', 'inválida').expect(400)
  await classificar(randomUUID(), 'SQL').expect(404)
  await classificar(primeira, ' SQL ').expect(200)
  await classificar(segunda, 'Redes', 'facil').expect(200)
  await montar([primeira, primeira]).expect(400)
  const lista = await professor.agente.get(banco).expect(200)
  expect(lista.body).toEqual([
    { id: primeira, enunciado: 'A instrução SELECT consulta dados.', tema: 'SQL', dificuldade: 'media' },
    { id: segunda, enunciado: 'HTTP usa métodos.', tema: 'Redes', dificuldade: 'facil' },
  ])
  const criado = await montar([primeira, segunda]).expect(201)
  const rota = `/api/v1/avaliacoes/${criado.body.avaliacaoId}`
  await professor.agente.patch(rota).send({ questoes: [] }).expect(409)
  const lido = await aluno.agente.get(rota).expect(200)
  expect(lido.body).toMatchObject({ simulado: true, publicado: true, tentativasMax: 2 })
  expect(JSON.stringify(lido.body)).not.toContain('gabarito')
  expect((await aluno.agente.get(`${rota}/resultado`).expect(200)).body.revisao).toEqual([])
  const enviar = (valor: boolean) => aluno.agente.post(`${rota}/tentativas`).send({
    respostas: [{ questaoId: primeira, resposta: { valor } }, { questaoId: segunda, resposta: { valor: true } }],
  })
  await enviar(false).expect(201)
  await classificar(primeira, 'Bancos de dados').expect(200)
  const resultado = await aluno.agente.get(`${rota}/resultado`).expect(200)
  expect(resultado.body.revisao).toEqual([{ tema: 'SQL', erros: 1 }])
  expect(resultado.body.tentativas[0]).not.toHaveProperty('respostas')
  expect((await colega.agente.get(`${rota}/resultado`).expect(200)).body.revisao).toEqual([])
  await enviar(true).expect(201)
  expect((await aluno.agente.get(`${rota}/resultado`).expect(200)).body.revisao).toEqual([])
  const desempenho = await professor.agente.get(`${rota}/desempenho`).expect(200)
  expect(desempenho.body[0]).toMatchObject({ corrigidas: 2, acertos: 1, percentual: 50 })
  await outro.agente.get(`${rota}/desempenho`).expect(403)
}, 20000)
