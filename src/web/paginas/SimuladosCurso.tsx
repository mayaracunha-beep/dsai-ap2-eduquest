import { useState, type FormEvent } from 'react'
import { api, mensagemDeErro } from '../cliente'

const dificuldades = { facil: 'Fácil', media: 'Média', dificil: 'Difícil' } as const
type Dificuldade = keyof typeof dificuldades

interface Questao {
  id: string
  enunciado: string
  tema: string | null
  dificuldade: Dificuldade | null
}

function OpcoesDificuldade() {
  return Object.entries(dificuldades).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)
}

function Classificacao({ questao, ocupado, salvar }: {
  questao: Questao
  ocupado: boolean
  salvar: (tema: string, dificuldade: Dificuldade) => void
}) {
  const [tema, setTema] = useState(questao.tema ?? '')
  const [dificuldade, setDificuldade] = useState<Dificuldade>(questao.dificuldade ?? 'media')
  return (
    <form onSubmit={(evento) => { evento.preventDefault(); salvar(tema, dificuldade) }}>
      <label>Tema da questão <input value={tema} maxLength={60} required onChange={(e) => setTema(e.target.value)} /></label>
      <label>Dificuldade da questão
        <select value={dificuldade} onChange={(e) => setDificuldade(e.target.value as Dificuldade)}>
          <OpcoesDificuldade />
        </select>
      </label>
      <button type="submit" disabled={ocupado}>Salvar classificação</button>
    </form>
  )
}

export function SimuladosCurso({ cursoId, aoCriar }: { cursoId: string; aoCriar: () => Promise<void> }) {
  const prefixo = `/api/v1/cursos/${cursoId}`
  const [questoes, setQuestoes] = useState<Questao[] | null>(null)
  const [tema, setTema] = useState('')
  const [nivel, setNivel] = useState('')
  const [selecionadas, setSelecionadas] = useState<string[]>([])
  const [titulo, setTitulo] = useState('')
  const [abre, setAbre] = useState('')
  const [fecha, setFecha] = useState('')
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

  function classificar(id: string, novoTema: string, dificuldade: Dificuldade) {
    void executar(async () => {
      const atualizada = await api<Questao>(`${prefixo}/banco-simulado/${id}`, {
        metodo: 'PUT', corpo: { tema: novoTema, dificuldade },
      })
      setQuestoes((atuais) => atuais?.map((item) => item.id === id ? atualizada : item) ?? null)
    })
  }

  function criar(evento: FormEvent) {
    evento.preventDefault()
    void executar(async () => {
      await api(`${prefixo}/simulados`, {
        metodo: 'POST',
        corpo: { titulo, abreEm: new Date(abre).toISOString(), fechaEm: new Date(fecha).toISOString(), questoes: selecionadas },
      })
      setTitulo('')
      setSelecionadas([])
      setMensagem('Simulado criado.')
      await aoCriar()
    })
  }

  const temas = Array.from(new Set(questoes?.flatMap((item) => item.tema ? [item.tema] : []))).sort()
  const filtradas = questoes?.filter((item) => (!tema || item.tema === tema) && (!nivel || item.dificuldade === nivel))

  return (
    <section className="bloco-progresso" aria-label="Montagem de simulados" aria-busy={ocupado}>
      <h3>Montagem de simulados</h3>
      {erro && <p role="alert" className="erro">{erro}</p>}
      {mensagem && <p role="status">{mensagem}</p>}
      {questoes === null ? (
        <button type="button" disabled={ocupado} onClick={() => void executar(async () => {
          setQuestoes(await api<Questao[]>(`${prefixo}/banco-simulado`))
        })}>Abrir banco de questões</button>
      ) : (
        <>
          <div className="barra-acoes">
            <label>Filtrar por tema
              <select value={tema} onChange={(e) => setTema(e.target.value)}>
                <option value="">Todos</option>{temas.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>Filtrar por dificuldade
              <select value={nivel} onChange={(e) => setNivel(e.target.value)}>
                <option value="">Todas</option><OpcoesDificuldade />
              </select>
            </label>
          </div>
          {filtradas?.length === 0 && <p>Nenhuma questão objetiva para os filtros atuais.</p>}
          <ul className="lista-aulas">
            {filtradas?.map((questao) => (
              <li key={questao.id}>
                <label>
                  <input type="checkbox" disabled={ocupado || !questao.tema || !questao.dificuldade}
                    checked={selecionadas.includes(questao.id)}
                    onChange={(evento) => {
                      const marcada = evento.target.checked
                      setSelecionadas((atuais) => marcada ? [...atuais, questao.id] : atuais.filter((id) => id !== questao.id))
                    }}
                  /> {questao.enunciado}
                </label>
                <Classificacao questao={questao} ocupado={ocupado}
                  salvar={(novoTema, dificuldade) => classificar(questao.id, novoTema, dificuldade)} />
              </li>
            ))}
          </ul>
          <form onSubmit={criar}>
            <p>{selecionadas.length} questões selecionadas</p>
            <label>Título do simulado <input required value={titulo} onChange={(e) => setTitulo(e.target.value)} /></label>
            <label>Abertura <input required type="datetime-local" value={abre} onChange={(e) => setAbre(e.target.value)} /></label>
            <label>Fechamento <input required type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
            <button type="submit" disabled={ocupado || selecionadas.length === 0 || selecionadas.length > 100}>Criar simulado</button>
          </form>
        </>
      )}
    </section>
  )
}
