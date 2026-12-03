import { describe, expect, it } from 'vitest'
import type { EventoAdmin } from '@/types/api'
import { filtrarEventos, situacaoDasVendas } from './evento'

function evento(id: number, dados: Partial<EventoAdmin>): EventoAdmin {
  return {
    id,
    nome: `Evento ${id}`,
    descricao: null,
    dataHora: '2027-01-01T19:00:00',
    dataFim: null,
    imagemUrl: null,
    cancelado: false,
    jaOcorreu: false,
    quantidadeLotes: 1,
    ingressosTotais: 100,
    ingressosDisponiveis: 50,
    statusVendas: 'A_VENDA',
    ...dados,
  }
}

const eventos = [
  evento(1, {}),
  evento(2, { statusVendas: 'AGENDADA' }),
  evento(3, { statusVendas: 'ENCERRADA' }),
  evento(4, { statusVendas: 'ENCERRADA', quantidadeLotes: 0 }),
  evento(5, { statusVendas: 'ENCERRADA', jaOcorreu: true, quantidadeLotes: 0 }),
  evento(6, { statusVendas: 'ENCERRADA', cancelado: true }),
]
const ids = (lista: EventoAdmin[]) => lista.map((e) => e.id)

describe('eventos do painel', () => {
  it('separa abertos e encerrados sem perder nenhum', () => {
    expect(ids(filtrarEventos(eventos, 'abertos'))).toEqual([1, 2, 4])
    expect(ids(filtrarEventos(eventos, 'encerrados'))).toEqual([3, 5, 6])
    expect(filtrarEventos(eventos, 'todos')).toHaveLength(6)
  })

  it('evento futuro sem lote aparece como pendência, não como encerrado', () => {
    expect(situacaoDasVendas(eventos[3]!).texto).toBe('Sem lotes')
    expect(situacaoDasVendas(eventos[4]!).texto).toBe('Encerrada')
    expect(situacaoDasVendas(eventos[5]!).texto).toBe('Cancelado')
  })
})
