import { expect, it } from 'vitest'
import { prisma } from '../../src/server/prisma'
import { api, criarUsuarioComSessao, senhaPadrao } from '../utilidades/aplicacao'

it('protege a administração e registra suspensão e reativação sem reabrir sessões antigas', async () => {
  const [admin, estudante, professor] = await Promise.all([
    criarUsuarioComSessao('administrador'), criarUsuarioComSessao('estudante'), criarUsuarioComSessao('professor'),
  ])
  const conta = await prisma.usuario.findUniqueOrThrow({
    where: { id: estudante.id }, select: { email: true, credencial: { select: { hash_senha: true } } },
  })
  const consulta = '/api/v1/admin/contas'
  const rota = `${consulta}/${estudante.id}/suspensao`
  await api.get(consulta).query({ email: conta.email }).expect(401)
  await professor.agente.get(consulta).query({ email: conta.email }).expect(403)
  await estudante.agente.put(rota).send({ suspensa: true, motivo: 'Indevido' }).expect(403)
  await admin.agente.get(consulta).query({ email: 'inexistente@example.test' }).expect(404)
  await admin.agente.put(`${consulta}/${admin.id}/suspensao`).send({ suspensa: true, motivo: 'Teste de proteção' }).expect(403)
  await admin.agente.put(rota).send({ suspensa: true, motivo: ' ' }).expect(400)
  const ler = () => admin.agente.get(consulta).query({ email: conta.email }).expect(200)
  expect((await ler()).body).toMatchObject({ conta: { papel: 'estudante', suspenso_em: null }, historico: [] })
  const suspender = () => admin.agente.put(rota).send({ suspensa: true, motivo: ' Motivo de teste ' }).expect(200)
  const repetidas = await Promise.all([suspender(), suspender()])
  expect(repetidas.map((r) => r.body.alterada).sort()).toEqual([false, true])
  await estudante.agente.get('/api/v1/auth/sessao').expect(401)
  await api.post('/api/v1/auth/login').send({ email: conta.email, senha: senhaPadrao }).expect(401)
  const suspensa = (await ler()).body
  expect(suspensa.conta.suspenso_em).toEqual(expect.any(String))
  expect(suspensa.conta).not.toHaveProperty('credencial')
  expect(suspensa.historico).toHaveLength(1)
  expect(suspensa.historico[0]).toMatchObject({ autor_id: admin.id, suspensa: true, motivo: 'Motivo de teste' })
  await admin.agente.put(rota).send({ suspensa: false, motivo: 'Revisão de teste' }).expect(200, { alterada: true })
  await estudante.agente.get('/api/v1/auth/sessao').expect(401)
  await api.post('/api/v1/auth/login').send({ email: conta.email, senha: senhaPadrao }).expect(200)
  const ativa = (await ler()).body
  expect(ativa.conta.suspenso_em).toBeNull()
  expect(ativa.historico.map((item: { suspensa: boolean }) => item.suspensa)).toEqual([false, true])
  expect(await prisma.credencial.findUniqueOrThrow({
    where: { usuario_id: estudante.id }, select: { hash_senha: true },
  })).toEqual(conta.credencial)
}, 20000)
