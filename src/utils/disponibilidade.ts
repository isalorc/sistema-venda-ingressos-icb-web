/** Texto de estoque compartilhado pela vitrine, lotes e administração. */
export function formatarDisponibilidade(quantidade: number): string {
  if (quantidade === 0) return 'Ingressos esgotados'
  return quantidade === 1 ? '1 ingresso disponível' : `${quantidade} ingressos disponíveis`
}
