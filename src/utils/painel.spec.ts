import { describe, expect, it } from 'vitest'
import { formatarDuracao, taxaDeConversao, topoDoEixo, variacao } from './painel'

const resumo = {
  arrecadado: 0,
  ingressosVendidos: 0,
  pedidosPagos: 3,
  pedidosPendentes: 10,
  pedidosExpirados: 1,
  pedidosCancelados: 0,
}

describe('painel', () => {
  it('calcula a conversão sem contar reservas ainda no prazo', () => {
    expect(taxaDeConversao(resumo)).toBe(75)
    expect(taxaDeConversao({ ...resumo, pedidosPagos: 0, pedidosExpirados: 0 })).toBeNull()
  })

  it('não inventa variação sem período anterior', () => {
    expect(variacao(150, 100)).toBe(50)
    expect(variacao(50, 100)).toBe(-50)
    expect(variacao(50, 0)).toBeNull()
  })

  it('arredonda o topo do eixo para cima', () => {
    expect(topoDoEixo(0)).toBe(10)
    expect(topoDoEixo(100)).toBe(100)
    expect(topoDoEixo(150)).toBe(200)
    expect(topoDoEixo(730)).toBe(1000)
  })

  it('formata o tempo no ar', () => {
    expect(formatarDuracao(40)).toBe('menos de 1 min')
    expect(formatarDuracao(3900)).toBe('1 h 5 min')
    expect(formatarDuracao(93784)).toBe('1 d 2 h')
  })
})
