/** Situação dos eventos na lista do painel administrativo. */
import type { EventoAdmin, StatusVendas } from '@/types/api'

export type FiltroEventos = 'todos' | 'abertos' | 'encerrados'

const ROTULO_STATUS_VENDAS: Record<StatusVendas, string> = {
  A_VENDA: 'À venda',
  AGENDADA: 'Agendada',
  ENCERRADA: 'Encerrada',
}

/** Evento futuro recém-criado: a API diz ENCERRADA, mas só falta cadastrar o lote. */
function aguardandoLote(evento: EventoAdmin): boolean {
  return !evento.cancelado && !evento.jaOcorreu && evento.quantidadeLotes === 0
}

/** Aberto = vendendo, com venda agendada ou ainda sem lote. O resto está encerrado. */
export function eventoAberto(evento: EventoAdmin): boolean {
  if (evento.cancelado || evento.jaOcorreu) return false
  return evento.statusVendas !== 'ENCERRADA' || aguardandoLote(evento)
}

export function filtrarEventos(eventos: EventoAdmin[], filtro: FiltroEventos): EventoAdmin[] {
  if (filtro === 'todos') return eventos
  return eventos.filter((evento) => eventoAberto(evento) === (filtro === 'abertos'))
}

export function situacaoDasVendas(evento: EventoAdmin): { texto: string; tom: string } {
  if (evento.cancelado) return { texto: 'Cancelado', tom: 'erro' }
  if (aguardandoLote(evento)) return { texto: 'Sem lotes', tom: 'aviso' }
  const tons: Record<StatusVendas, string> = {
    A_VENDA: 'sucesso',
    AGENDADA: 'aviso',
    ENCERRADA: 'neutro',
  }
  return { texto: ROTULO_STATUS_VENDAS[evento.statusVendas], tom: tons[evento.statusVendas] }
}
