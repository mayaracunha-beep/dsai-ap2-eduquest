// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { SimuladosCurso } from '../../src/web/paginas/SimuladosCurso'
import { AvaliacaoDetalhe } from '../../src/web/paginas/Avaliacoes'
import { respostaJson } from './auxiliar'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('classifica e usa filtros sem descartar as questões selecionadas', async () => {
  const primeira = { id: 'q1', enunciado: 'Consulta de dados', tema: null, dificuldade: null }
  const segunda = { id: 'q2', enunciado: 'Resposta HTTP', tema: 'Redes', dificuldade: 'facil' }
  const fetch = vi.fn()
    .mockResolvedValueOnce(respostaJson([primeira, segunda]))
    .mockResolvedValueOnce(respostaJson({ ...primeira, tema: 'SQL', dificuldade: 'media' }))
    .mockResolvedValueOnce(respostaJson({ avaliacaoId: 'simulado' }, 201))
  vi.stubGlobal('fetch', fetch)
  const atualizar = vi.fn().mockResolvedValue(undefined)
  render(<SimuladosCurso cursoId="curso" aoCriar={atualizar} />)
  fireEvent.click(screen.getByRole('button', { name: 'Abrir banco de questões' }))
  const primeiraLinha = (await screen.findByRole('checkbox', { name: primeira.enunciado })).closest('li')!
  fireEvent.change(within(primeiraLinha).getByLabelText('Tema da questão'), { target: { value: 'SQL' } })
  fireEvent.click(within(primeiraLinha).getByRole('button', { name: 'Salvar classificação' }))
  await screen.findByRole('option', { name: 'SQL' })
  fireEvent.change(screen.getByLabelText('Filtrar por tema'), { target: { value: 'SQL' } })
  fireEvent.click(screen.getByRole('checkbox', { name: primeira.enunciado }))
  fireEvent.change(screen.getByLabelText('Filtrar por tema'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('Filtrar por dificuldade'), { target: { value: 'facil' } })
  expect(screen.queryByRole('checkbox', { name: primeira.enunciado })).toBeNull()
  fireEvent.click(screen.getByRole('checkbox', { name: segunda.enunciado }))
  fireEvent.change(screen.getByLabelText('Título do simulado'), { target: { value: 'Revisão' } })
  fireEvent.change(screen.getByLabelText('Abertura'), { target: { value: '2026-11-30T08:00' } })
  fireEvent.change(screen.getByLabelText('Fechamento'), { target: { value: '2026-12-01T08:00' } })
  fireEvent.click(screen.getByRole('button', { name: 'Criar simulado' }))
  expect(await screen.findByText('Simulado criado.')).toBeDefined()
  const ultima = fetch.mock.calls.at(-1)!
  expect(ultima[0]).toBe('/api/v1/cursos/curso/simulados')
  expect(JSON.parse(ultima[1].body).questoes).toEqual(['q1', 'q2'])
  expect(atualizar).toHaveBeenCalledOnce()
})

it('exibe ao estudante somente os temas devolvidos para a revisão', async () => {
  const agora = Date.now()
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/resultado')
    ? respostaJson({ tentativas: [], tentativasRestantes: 1, resultado: 5, revisao: [{ tema: 'SQL', erros: 1 }] })
    : respostaJson({
      titulo: 'Simulado', tentativasMax: 2, simulado: true, publicado: true, questoes: [],
      abreEm: new Date(agora - 1000).toISOString(), fechaEm: new Date(agora + 60000).toISOString(),
    })))
  render(<AvaliacaoDetalhe avaliacaoId="simulado" tituloCurso="Curso" sessao={{ papel: 'estudante' }} aoVoltar={() => {}} />)
  expect(await screen.findByText('SQL · 1 erro')).toBeDefined()
})
