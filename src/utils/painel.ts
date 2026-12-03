/** Cálculos de exibição do painel administrativo. */
import type { ResumoPainel } from '@/types/api'

/**
 * Percentual de pedidos que viraram venda, entre os já decididos. Reservas ainda
 * dentro do prazo ficam de fora: não se sabe se serão pagas.
 */
export function taxaDeConversao(resumo: ResumoPainel): number | null {
  const decididos = resumo.pedidosPagos + resumo.pedidosExpirados + resumo.pedidosCancelados
  return decididos === 0 ? null : Math.round((resumo.pedidosPagos / decididos) * 100)
}

/** Variação percentual inteira. `null` quando não há base de comparação. */
export function variacao(atual: number, anterior: number): number | null {
  return anterior === 0 ? null : Math.round(((atual - anterior) / anterior) * 100)
}

/** Topo "redondo" do eixo (1, 2, 4, 5 ou 10 × potência de 10) que acomoda o maior valor. */
export function topoDoEixo(maximo: number): number {
  if (maximo <= 0) return 10
  const potencia = 10 ** Math.floor(Math.log10(maximo))
  const passo = [1, 2, 4, 5, 10].find((p) => p * potencia >= maximo) ?? 10
  return passo * potencia
}

/** 93784 -> "1 d 2 h"; 3900 -> "1 h 5 min"; 40 -> "menos de 1 min" */
export function formatarDuracao(segundos: number): string {
  const minutos = Math.floor(segundos / 60)
  const horas = Math.floor(minutos / 60)
  const dias = Math.floor(horas / 24)
  if (dias > 0) return `${dias} d ${horas % 24} h`
  if (horas > 0) return `${horas} h ${minutos % 60} min`
  return minutos > 0 ? `${minutos} min` : 'menos de 1 min'
}
