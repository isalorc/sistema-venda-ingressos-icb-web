import { defineStore } from 'pinia'
import { ref } from 'vue'

interface Mensagem {
  severity: 'success' | 'info' | 'warn' | 'error'
  summary: string
  detail?: string
  life: number
}

export const useNotificacoes = defineStore('notificacoes', () => {
  const mensagens = ref<(Mensagem & { id: number })[]>([])
  const prazos = new Map<number, { restante: number; inicio: number; timer?: number }>()
  let proximoId = 0

  function fechar(id: number) {
    window.clearTimeout(prazos.get(id)?.timer)
    prazos.delete(id)
    mensagens.value = mensagens.value.filter((mensagem) => mensagem.id !== id)
  }

  function retomar(id: number) {
    const prazo = prazos.get(id)
    if (!prazo || prazo.timer !== undefined) return
    prazo.inicio = Date.now()
    prazo.timer = window.setTimeout(() => fechar(id), prazo.restante)
  }

  function pausar(id: number) {
    const prazo = prazos.get(id)
    if (prazo?.timer === undefined) return
    window.clearTimeout(prazo.timer)
    prazo.timer = undefined
    prazo.restante = Math.max(0, prazo.restante - (Date.now() - prazo.inicio))
  }

  function add(mensagem: Mensagem) {
    const id = ++proximoId
    mensagens.value.push({ ...mensagem, id })
    prazos.set(id, { restante: mensagem.life, inicio: 0 })
    retomar(id)
  }

  return { mensagens, add, fechar, pausar, retomar }
})
