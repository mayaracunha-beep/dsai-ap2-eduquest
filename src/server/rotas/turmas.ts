import { Router } from 'express'
import { exigirPapel, exigirSessao } from '../middlewares/sessao'
import { criarTurma, desempenhoDaTurma, indicadoresDaTurma, listarTurmas, matricularEstudante, relatorioDaTurma } from '../servicos/turmas'

export const rotasTurmas = Router()

rotasTurmas.use(['/cursos/:id/turmas', '/turmas/:id'], exigirSessao, exigirPapel('professor'))

rotasTurmas.get('/cursos/:id/turmas', async (req, res) => {
  res.json(await listarTurmas(req.usuario!, req.params.id))
})

rotasTurmas.post('/cursos/:id/turmas', async (req, res) => {
  res.status(201).json(await criarTurma(req.usuario!, req.params.id, req.body?.nome))
})

rotasTurmas.post('/turmas/:id/matriculas', async (req, res) => {
  await matricularEstudante(req.usuario!, req.params.id, req.body?.email)
  res.status(201).json({})
})

rotasTurmas.get('/turmas/:id/relatorio-progresso', async (req, res) => {
  res.json(await relatorioDaTurma(req.usuario!, req.params.id))
})

rotasTurmas.get('/turmas/:id/indicadores', async (req, res) => {
  res.json(await indicadoresDaTurma(req.usuario!, req.params.id))
})

rotasTurmas.get('/turmas/:id/avaliacoes/:avaliacaoId/desempenho', async (req, res) => {
  res.json(await desempenhoDaTurma(req.usuario!, req.params.id, req.params.avaliacaoId))
})
