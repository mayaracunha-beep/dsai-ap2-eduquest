import { useState, type FormEvent } from 'react'
import { api, mensagemDeErro } from '../cliente'
import { TabelaProgresso, type ProgressoEstudante } from './RelatorioProgresso'
import { IndicadoresTurma, type AvaliacaoDaTurma } from './IndicadoresTurma'

interface Turma {
  id: string
  nome: string
}

export function TurmasCurso({ cursoId, avaliacoes = [] }: { cursoId: string; avaliacoes?: AvaliacaoDaTurma[] }) {
  const rota = `/api/v1/cursos/${cursoId}/turmas`
  const [turmas, setTurmas] = useState<Turma[] | null>(null)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [turmaId, setTurmaId] = useState('')
  const [progresso, setProgresso] = useState<ProgressoEstudante[]>([])
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [mensagem, setMensagem] = useState('')

  async function executar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro('')
    setMensagem('')
    try {
      await acao()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    } finally {
      setOcupado(false)
    }
  }

  function buscarProgresso(id: string) {
    return api<ProgressoEstudante[]>(`/api/v1/turmas/${id}/relatorio-progresso`)
  }

  function criar(evento: FormEvent) {
    evento.preventDefault()
    void executar(async () => {
      const turma = await api<Turma>(rota, { metodo: 'POST', corpo: { nome } })
      setTurmas((lista) => [...(lista ?? []), turma])
      setNome('')
      setTurmaId(turma.id)
      setProgresso([])
      setMensagem('Turma criada.')
    })
  }

  function matricular(evento: FormEvent) {
    evento.preventDefault()
    void executar(async () => {
      await api(`/api/v1/turmas/${turmaId}/matriculas`, { metodo: 'POST', corpo: { email } })
      setEmail('')
      setMensagem('Estudante matriculado.')
      setProgresso(await buscarProgresso(turmaId))
    })
  }

  return (
    <section id="curso-turmas" tabIndex={-1} className="bloco-progresso" aria-label="Turmas" aria-busy={ocupado}>
      <h2>Turmas</h2>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {turmas === null ? (
        <button type="button" disabled={ocupado} onClick={() => void executar(async () => {
          setTurmas(await api<Turma[]>(rota))
        })}>Gerenciar turmas</button>
      ) : (
        <>
          <form onSubmit={criar}>
            <label>Nome da turma <input required maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} /></label>
            <button type="submit" disabled={ocupado}>Criar turma</button>
          </form>
          {turmas.length === 0 && <p>Nenhuma turma neste curso.</p>}
          {turmas.length > 0 && (
            <label>Selecionar turma
              <select value={turmaId} disabled={ocupado} onChange={(e) => {
                const id = e.target.value
                void executar(async () => {
                  setProgresso(id ? await buscarProgresso(id) : [])
                  setTurmaId(id)
                })
              }}>
                <option value="">Selecione</option>
                {turmas.map((turma) => <option key={turma.id} value={turma.id}>{turma.nome}</option>)}
              </select>
            </label>
          )}
          {turmaId && (
            <>
              <form onSubmit={matricular}>
                <label>E-mail do estudante <input required type="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} /></label>
                <button type="submit" disabled={ocupado}>Matricular estudante</button>
              </form>
              <h3>Progresso da turma</h3>
              {progresso.length > 0 ? <TabelaProgresso estudantes={progresso} /> : <p>Nenhum estudante matriculado nesta turma.</p>}
              <IndicadoresTurma key={turmaId} turmaId={turmaId} avaliacoes={avaliacoes} />
            </>
          )}
        </>
      )}
    </section>
  )
}
