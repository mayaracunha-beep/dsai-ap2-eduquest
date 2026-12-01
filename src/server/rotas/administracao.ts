import { Router } from 'express'
import { exigirPapel, exigirSessao } from '../middlewares/sessao'
import { alterarSuspensao, consultarConta } from '../servicos/suspensao'

export const rotasAdministracao = Router()
rotasAdministracao.use('/admin/contas', exigirSessao, exigirPapel('administrador'))

rotasAdministracao.get('/admin/contas', async (req, res) => {
  res.json(await consultarConta(req.query.email))
})

rotasAdministracao.put('/admin/contas/:id/suspensao', async (req, res) => {
  res.json(await alterarSuspensao(req.usuario!.id, req.params.id, req.body?.suspensa, req.body?.motivo))
})
