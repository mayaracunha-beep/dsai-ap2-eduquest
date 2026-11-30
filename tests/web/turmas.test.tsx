// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { TurmasCurso } from '../../src/web/paginas/TurmasCurso'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('abre a gestão, cria a turma e mostra a matrícula com 0%', async () => {
  const resposta = (dados: unknown) => ({ ok: true, text: async () => JSON.stringify(dados) })
  const turma = { nome: 'Primeira turma', id: 'turma' }
  const fetch = vi.fn()
    .mockResolvedValueOnce(resposta([]))
    .mockResolvedValueOnce(resposta(turma))
    .mockResolvedValueOnce(resposta({}))
    .mockResolvedValueOnce(resposta([
      { estudanteId: 'aluno', nome: 'Ana', aulasConcluidas: 0, aulasTotal: 2, percentual: 0 },
    ]))
    .mockResolvedValueOnce(resposta([
      { estudanteId: 'aluno', nome: 'Ana', aulasConcluidas: 0, aulasTotal: 2, percentual: 0 },
    ]))
  vi.stubGlobal('fetch', fetch)
  render(<TurmasCurso cursoId="curso" />)
  fireEvent.click(screen.getByRole('button', { name: 'Gerenciar turmas' }))
  expect(await screen.findByText('Nenhuma turma neste curso.')).toBeDefined()
  fireEvent.change(screen.getByLabelText('Nome da turma'), { target: { value: turma.nome } })
  fireEvent.click(screen.getByRole('button', { name: 'Criar turma' }))
  expect(await screen.findByText('Nenhum estudante matriculado nesta turma.')).toBeDefined()
  fireEvent.change(screen.getByLabelText('E-mail do estudante'), { target: { value: 'ana@exemplo.test' } })
  fireEvent.click(screen.getByRole('button', { name: 'Matricular estudante' }))
  expect(await screen.findByRole('rowheader', { name: 'Ana' })).toBeDefined()
  expect(screen.getByRole('cell', { name: '0%' })).toBeDefined()
  expect(fetch).toHaveBeenCalledWith('/api/v1/turmas/turma/matriculas', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ email: 'ana@exemplo.test' }),
  }))
  fireEvent.change(screen.getByLabelText('Selecionar turma'), { target: { value: '' } })
  fireEvent.change(screen.getByLabelText('Selecionar turma'), { target: { value: 'turma' } })
  expect(await screen.findByRole('rowheader', { name: 'Ana' })).toBeDefined()
})

it('exibe falha de autorização na consulta', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: false, status: 403, text: async () => JSON.stringify({ erro: { mensagem: 'Acesso restrito' } }),
  }))
  render(<TurmasCurso cursoId="curso" />)
  fireEvent.click(screen.getByRole('button', { name: 'Gerenciar turmas' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Acesso restrito')
})
