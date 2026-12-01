// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { GestaoSuspensao } from '../../src/web/paginas/GestaoSuspensao'
import { respostaJson } from './auxiliar'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('consulta a conta, registra o motivo e mostra o histórico atualizado', async () => {
  const conta = { id: 'aluno', email: 'aluno@example.test', nome: 'Aluno', papel: 'estudante', suspenso_em: null }
  const data = '2026-11-30T12:00:00Z'
  const fetch = vi.fn()
    .mockResolvedValueOnce(respostaJson({ conta, historico: [] }))
    .mockResolvedValueOnce(respostaJson({ alterada: true }))
    .mockResolvedValueOnce(respostaJson({
      conta: { ...conta, suspenso_em: data },
      historico: [{ id: 1, autor_id: 'admin', suspensa: true, motivo: 'Motivo de teste', criado_em: data }],
    }))
  vi.stubGlobal('fetch', fetch)
  render(<GestaoSuspensao />)
  fireEvent.change(screen.getByLabelText('E-mail da conta'), { target: { value: conta.email } })
  fireEvent.click(screen.getByRole('button', { name: 'Consultar conta' }))
  await screen.findByText('Nenhuma alteração registrada.')
  fireEvent.change(screen.getByLabelText('Motivo'), { target: { value: 'Motivo de teste' } })
  fireEvent.click(screen.getByRole('button', { name: 'Suspender conta' }))
  expect(await screen.findByRole('button', { name: 'Reativar conta' })).toBeDefined()
  expect(screen.getByText(/Motivo de teste/)).toBeDefined()
  expect(fetch).toHaveBeenNthCalledWith(2, '/api/v1/admin/contas/aluno/suspensao', expect.objectContaining({
    method: 'PUT', body: JSON.stringify({ suspensa: true, motivo: 'Motivo de teste' }),
  }))
})
