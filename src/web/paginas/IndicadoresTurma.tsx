import { useState } from 'react'
import { api, mensagemDeErro } from '../cliente'

export interface AvaliacaoDaTurma {
  id: string
  titulo: string
}

interface Indicadores {
  matriculados: number
  participantes: number
  concluintes: number
  tentativas: number
}

interface Metricas {
  corrigidas: number
  acertos: number
  percentual: number
}

interface Desempenho {
  questoes: (Metricas & { questaoId: string; enunciado: string })[]
  temas: (Metricas & { tema: string | null })[]
}

function Tabela({ rotulo, linhas }: { rotulo: string; linhas: (Metricas & { id: string; nome: string })[] }) {
  return (
    <table aria-label={rotulo}>
      <thead>
        <tr>
          <th scope="col">{rotulo}</th>
          <th scope="col">Respostas corrigidas</th>
          <th scope="col">Acertos</th>
          <th scope="col">Percentual</th>
        </tr>
      </thead>
      <tbody>
        {linhas.map(({ id, nome, corrigidas, acertos, percentual }) => (
          <tr key={id}><th scope="row">{nome}</th><td>{corrigidas}</td><td>{acertos}</td><td>{percentual}%</td></tr>
        ))}
      </tbody>
    </table>
  )
}

export function IndicadoresTurma({ turmaId, avaliacoes }: { turmaId: string; avaliacoes: AvaliacaoDaTurma[] }) {
  const prefixo = `/api/v1/turmas/${turmaId}`
  const [indicadores, setIndicadores] = useState<Indicadores | null>(null)
  const [avaliacao, setAvaliacao] = useState('')
  const [desempenho, setDesempenho] = useState<Desempenho | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')

  async function consultar(acao: () => Promise<void>) {
    setOcupado(true)
    setErro('')
    try {
      await acao()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    } finally {
      setOcupado(false)
    }
  }

  return (
    <section aria-label="Indicadores da turma" aria-busy={ocupado}>
      <h3>Indicadores da turma</h3>
      <button type="button" disabled={ocupado}
        onClick={() => void consultar(async () => setIndicadores(await api<Indicadores>(`${prefixo}/indicadores`)))}>
        {indicadores ? 'Atualizar indicadores' : 'Consultar indicadores'}
      </button>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {indicadores && (
        <dl>
          <dt>Matriculados</dt><dd>{indicadores.matriculados}</dd>
          <dt>Participantes</dt><dd>{indicadores.participantes}</dd>
          <dt>Concluíram todas as aulas</dt><dd>{indicadores.concluintes}</dd>
          <dt>Tentativas em avaliações publicadas</dt><dd>{indicadores.tentativas}</dd>
        </dl>
      )}
      {avaliacoes.length > 0 && (
        <form onSubmit={(evento) => {
          evento.preventDefault()
          void consultar(async () => {
            setDesempenho(await api<Desempenho>(`${prefixo}/avaliacoes/${avaliacao}/desempenho`))
          })
        }}>
          <label>Avaliação para o relatório de turma
            <select value={avaliacao} disabled={ocupado} onChange={(evento) => {
              setAvaliacao(evento.target.value)
              setDesempenho(null)
            }}>
              <option value="">Selecione</option>
              {avaliacoes.map(({ id, titulo }) => <option key={id} value={id}>{titulo}</option>)}
            </select>
          </label>
          <button type="submit" disabled={!avaliacao || ocupado}>Consultar desempenho da turma</button>
        </form>
      )}
      {desempenho && (desempenho.questoes.length ? (
        <>
          <Tabela rotulo="Questão" linhas={desempenho.questoes.map((q) => ({ ...q, id: q.questaoId, nome: q.enunciado }))} />
          <Tabela rotulo="Tema" linhas={desempenho.temas.map((t) => ({ ...t, id: JSON.stringify(t.tema), nome: t.tema ?? 'Sem tema' }))} />
        </>
      ) : <p>Nenhuma questão nesta avaliação.</p>)}
    </section>
  )
}
