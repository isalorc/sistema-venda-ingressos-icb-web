import { describe, expect, it } from 'vitest'
import { formatarDisponibilidade } from './disponibilidade'

describe('formatarDisponibilidade', () => {
  it.each([
    [0, 'Ingressos esgotados'],
    [1, '1 ingresso disponível'],
    [2, '2 ingressos disponíveis'],
    [100, '100 ingressos disponíveis'],
  ])('apresenta o estoque %i como %s', (quantidade, esperado) => {
    expect(formatarDisponibilidade(quantidade)).toBe(esperado)
  })
})
