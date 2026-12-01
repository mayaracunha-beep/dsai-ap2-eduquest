// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { IndicadoresTurma } from '../../src/web/paginas/IndicadoresTurma'
import { respostaJson } from './auxiliar'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('mostra os indicadores e filtra o desempenho pela avaliação selecionada', async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(respostaJson({ matriculados: 4, participantes: 3, concluintes: 2, tentativas: 7 }))
    .mockResolvedValueOnce(respostaJson({
      questoes: [{ questaoId: 'q', enunciado: 'Consulta SQL', corrigidas: 2, acertos: 1, percentual: 50 }],
      temas: [{ tema: 'SQL', corrigidas: 2, acertos: 1, percentual: 50 }],
    }))
  vi.stubGlobal('fetch', fetch)
  render(<IndicadoresTurma turmaId="turma" avaliacoes={[{ id: 'prova', titulo: 'Prova 1' }]} />)
  fireEvent.click(screen.getByRole('button', { name: 'Consultar indicadores' }))
  await screen.findByText('Participantes')
  expect(screen.getByText('7')).toBeDefined()
  fireEvent.change(screen.getByLabelText('Avaliação para o relatório de turma'), { target: { value: 'prova' } })
  fireEvent.click(screen.getByRole('button', { name: 'Consultar desempenho da turma' }))
  const temas = await screen.findByRole('table', { name: 'Tema' })
  expect(within(temas).getByRole('rowheader', { name: 'SQL' })).toBeDefined()
  expect(within(screen.getByRole('table', { name: 'Questão' })).getByRole('cell', { name: '50%' })).toBeDefined()
  expect(fetch).toHaveBeenLastCalledWith('/api/v1/turmas/turma/avaliacoes/prova/desempenho', expect.objectContaining({ method: 'GET' }))
  fireEvent.change(screen.getByLabelText('Avaliação para o relatório de turma'), { target: { value: '' } })
  expect(screen.queryByRole('table', { name: 'Tema' })).toBeNull()
})
