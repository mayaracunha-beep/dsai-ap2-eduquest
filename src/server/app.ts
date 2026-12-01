import path from 'node:path'
import fs from 'node:fs'
import express from 'express'
import cookieParser from 'cookie-parser'
import { diretorioWeb } from './config'
import { manipularErro } from './erros'
import { carregarSessao } from './middlewares/sessao'
import { rotasAparencia } from './rotas/aparencia'
import { rotasAuth } from './rotas/auth'
import { rotasAvaliacoes } from './rotas/avaliacoes'
import { rotasAdministracao } from './rotas/administracao'
import { rotasCatalogo } from './rotas/catalogo'
import { rotasTurmas } from './rotas/turmas'
import { rotasCertificados } from './rotas/certificados'
import { rotasLoja } from './rotas/loja'
import { rotasMissoes } from './rotas/missoes'
import { rotasNotificacoes } from './rotas/notificacoes'
import { rotasPainel } from './rotas/painel'
import { rotasRankings } from './rotas/rankings'
import { rotasPerfis } from './rotas/perfis'
import { rotasQuestoes } from './rotas/questoes'
import { rotasXp } from './rotas/xp'
import { LIMITE_CORPO_CONTEUDO } from './servicos/conteudo'

export function criarApp() {
  const app = express()
  app.set('trust proxy', true)
  // R-C6f (SPEC de conteúdo): F2-12 e F2-15 aceitam corpo maior; demais rotas mantêm o padrão
  app.use(
    ['/api/v1/aulas/:id/conteudo', '/api/v1/aulas/:id/arquivos'],
    express.json({ limit: LIMITE_CORPO_CONTEUDO })
  )
  app.use(express.json())
  app.use(cookieParser())
  app.use(carregarSessao)

  app.use('/api/v1/auth', rotasAuth)

  // Health check público (deploy/monitoração): não depende de sessão nem de banco
  app.get('/api/v1/health', (_req, res) => {
    res.status(200).json({ status: 'ok' })
  })

  app.use('/api/v1/perfis', rotasPerfis)
  app.use('/api/v1', rotasCatalogo)
  app.use('/api/v1', rotasTurmas)
  app.use('/api/v1', rotasCertificados)
  app.use('/api/v1', rotasQuestoes)
  app.use('/api/v1', rotasAvaliacoes)
  app.use('/api/v1', rotasAdministracao)
  app.use('/api/v1', rotasXp)
  app.use('/api/v1', rotasLoja)
  app.use('/api/v1', rotasMissoes)
  app.use('/api/v1', rotasNotificacoes)
  app.use('/api/v1', rotasPainel)
  app.use('/api/v1', rotasAparencia)
  app.use('/api/v1', rotasRankings)
  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: { codigo: 'nao_encontrado', mensagem: 'rota nao encontrada' } })
  })

  const diretorio = path.resolve(diretorioWeb)
  if (fs.existsSync(diretorio)) {
    app.use(express.static(diretorio))
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(path.join(diretorio, 'index.html'))
        return
      }
      next()
    })
  }

  app.use(manipularErro)
  return app
}
