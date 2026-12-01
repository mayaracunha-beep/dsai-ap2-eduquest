import { useState, type FormEvent } from 'react'
import { api, mensagemDeErro } from '../cliente'

interface Consulta {
  conta: { id: string; email: string; nome: string | null; papel: string; suspenso_em: string | null }
  historico: { id: number; autor_id: string; suspensa: boolean; motivo: string; criado_em: string }[]
}

function consultar(email: string) {
  return api<Consulta>(`/api/v1/admin/contas?email=${encodeURIComponent(email.trim())}`)
}

export function GestaoSuspensao() {
  const [email, setEmail] = useState('')
  const [motivo, setMotivo] = useState('')
  const [dados, setDados] = useState<Consulta | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [status, setStatus] = useState('')

  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro('')
    setStatus('')
    try {
      await acao()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    } finally {
      setOcupado(false)
    }
  }

  function buscar(evento: FormEvent) {
    evento.preventDefault()
    setDados(null)
    setMotivo('')
    void executar(async () => setDados(await consultar(email)))
  }

  function alterar(evento: FormEvent) {
    evento.preventDefault()
    if (!dados) return
    const { conta } = dados
    const suspensa = !conta.suspenso_em
    void executar(async () => {
      await api(`/api/v1/admin/contas/${conta.id}/suspensao`, { metodo: 'PUT', corpo: { suspensa, motivo } })
      setMotivo('')
      setStatus(suspensa ? 'Suspensão registrada.' : 'Reativação registrada.')
      setDados(await consultar(conta.email))
    })
  }

  return (
    <section className="config-xp" aria-label="Suspensão de contas" aria-busy={ocupado}>
      <h2>Suspensão de contas</h2>
      <form onSubmit={buscar}>
        <label>E-mail da conta <input type="email" required maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <button type="submit" disabled={ocupado}>Consultar conta</button>
      </form>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {status && <p role="status">{status}</p>}
      {dados && (
        <>
          <p>{dados.conta.nome ?? dados.conta.email} · {dados.conta.papel} · {dados.conta.suspenso_em ? 'Suspensa' : 'Ativa'}</p>
          {dados.conta.papel === 'administrador' ? <p>Conta administrativa protegida.</p> : (
            <form onSubmit={alterar}>
              <label>Motivo <textarea required minLength={3} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} /></label>
              <button type="submit" disabled={ocupado}>{dados.conta.suspenso_em ? 'Reativar conta' : 'Suspender conta'}</button>
            </form>
          )}
          <h3>Histórico da conta</h3>
          {dados.historico.length ? (
            <ul>{dados.historico.map((evento) => (
              <li key={evento.id}>
                <time dateTime={evento.criado_em}>{new Date(evento.criado_em).toLocaleString('pt-BR')}</time>
                {' · '}{evento.suspensa ? 'Suspensão' : 'Reativação'} · {evento.motivo} · Autor {evento.autor_id}
              </li>
            ))}</ul>
          ) : <p>Nenhuma alteração registrada.</p>}
        </>
      )}
    </section>
  )
}
