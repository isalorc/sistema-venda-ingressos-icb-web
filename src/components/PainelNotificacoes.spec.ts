import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useNotificacoes } from '@/stores/notificacoes'
import PainelNotificacoes from './PainelNotificacoes.vue'

function montar() {
  const pinia = createPinia()
  return {
    wrapper: mount(PainelNotificacoes, { global: { plugins: [pinia] } }),
    notificacoes: useNotificacoes(pinia),
  }
}

afterEach(() => vi.useRealTimers())

describe('Notificações', () => {
  it('anuncia as mensagens e permite fechar uma notificação sem remover as demais', async () => {
    vi.useFakeTimers()
    const { wrapper, notificacoes } = montar()
    notificacoes.add({ severity: 'success', summary: 'Lote criado', life: 3000 })
    notificacoes.add({ severity: 'info', summary: 'Informação', life: 3000 })
    notificacoes.add({ severity: 'warn', summary: 'Copie manualmente', life: 3000 })
    notificacoes.add({ severity: 'error', summary: 'Não foi possível concluir', life: 5000 })
    await nextTick()

    expect(wrapper.get('[role="status"]').text()).toContain('Lote criado')
    expect(wrapper.get('[role="status"]').text()).toContain('Informação')
    expect(wrapper.get('[role="status"]').text()).toContain('Copie manualmente')
    expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível concluir')
    await wrapper.get('button[aria-label="Fechar notificação: Lote criado"]').trigger('click')
    expect(wrapper.findAll('.notificacao')).toHaveLength(3)

    vi.advanceTimersByTime(5000)
    await nextTick()
    expect(wrapper.findAll('.notificacao')).toHaveLength(0)
    wrapper.unmount()
  })

  it('mantém a notificação enquanto focada e retoma o tempo restante ao sair', async () => {
    vi.useFakeTimers()
    const { wrapper, notificacoes } = montar()
    notificacoes.add({ severity: 'success', summary: 'Código copiado', life: 2000 })
    await nextTick()
    vi.advanceTimersByTime(500)
    await wrapper.get('.notificacao').trigger('focusin')
    vi.advanceTimersByTime(3000)
    expect(wrapper.get('.notificacao').text()).toContain('Código copiado')
    await wrapper.get('.notificacao').trigger('focusout')
    await vi.advanceTimersByTimeAsync(1500)
    await nextTick()
    expect(wrapper.find('.notificacao').exists()).toBe(false)
    wrapper.unmount()
  })
})
