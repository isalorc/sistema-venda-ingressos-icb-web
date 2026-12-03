import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import CarrosselEventos from './CarrosselEventos.vue'
import type { EventoResumo } from '@/types/api'

const eventos: EventoResumo[] = [1, 2, 3].map((id) => ({
  id,
  nome: `Evento ${id}`,
  descricao: 'Descrição do evento',
  dataHora: '2027-02-20T19:00:00',
  dataFim: '2027-02-20T22:00:00',
  imagemUrl: null,
  menorPreco: 50,
  ingressosDisponiveis: 100,
  statusVendas: 'A_VENDA',
  aberturaVendas: null,
}))
let media: EventTarget & { matches: boolean }
const wrappers: ReturnType<typeof mount>[] = []

function montar(lista = eventos) {
  const wrapper = mount(CarrosselEventos, {
    props: { eventos: lista },
    global: { stubs: { RouterLink: { template: '<a><slot /></a>' }, BannerEvento: true } },
  })
  wrappers.push(wrapper)
  return wrapper
}

beforeEach(() => {
  vi.useFakeTimers()
  media = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media),
  )
})

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('CarrosselEventos', () => {
  it('mostra estado vazio sem criar eventos ou controles', () => {
    const wrapper = montar([])
    expect(wrapper.text()).toContain('Nenhum evento à venda')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('h2').text()).not.toContain('Evento 1')
  })

  it('não gira nem exibe controles com um único evento', async () => {
    const wrapper = montar(eventos.slice(0, 1))
    await vi.advanceTimersByTimeAsync(18000)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    expect(wrapper.find('button').exists()).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('alterna a cada 6 segundos e retorna ao primeiro evento', async () => {
    const wrapper = montar()
    await vi.advanceTimersByTimeAsync(5999)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    await vi.advanceTimersByTimeAsync(1)
    expect(wrapper.get('h2').text()).toBe('Evento 2')
    await vi.advanceTimersByTimeAsync(12000)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
  })

  it('pausa sob o mouse e reinicia um intervalo completo ao sair', async () => {
    const wrapper = montar()
    await wrapper.get('.carrossel').trigger('mouseenter')
    await vi.advanceTimersByTimeAsync(12000)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    await wrapper.get('.carrossel').trigger('mouseleave')
    await vi.advanceTimersByTimeAsync(6000)
    expect(wrapper.get('h2').text()).toBe('Evento 2')
  })

  it('pausa durante navegação por teclado', async () => {
    const wrapper = montar()
    await wrapper.get('.carrossel').trigger('focusin')
    await vi.advanceTimersByTimeAsync(12000)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    await wrapper.get('.carrossel').trigger('focusout', { relatedTarget: null })
    await vi.advanceTimersByTimeAsync(6000)
    expect(wrapper.get('h2').text()).toBe('Evento 2')
  })

  it('navega pelas setas e indicadores e mantém pausa até retomada explícita', async () => {
    const wrapper = montar()
    await wrapper.get('[aria-label="Evento anterior"]').trigger('click')
    expect(wrapper.get('h2').text()).toBe('Evento 3')
    await wrapper.get('[aria-label="Próximo evento"]').trigger('click')
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    await wrapper.get('[aria-label="Ir para evento 2: Evento 2"]').trigger('click')
    expect(wrapper.get('[aria-current="true"]').attributes('aria-label')).toContain('evento 2')
    await vi.advanceTimersByTimeAsync(12000)
    expect(wrapper.get('h2').text()).toBe('Evento 2')
    await wrapper.get('[aria-label="Retomar rotação automática"]').trigger('click')
    await vi.advanceTimersByTimeAsync(6000)
    expect(wrapper.get('h2').text()).toBe('Evento 3')
  })

  it('respeita movimento reduzido e mudanças dessa preferência', async () => {
    media.matches = true
    const wrapper = montar()
    await vi.advanceTimersByTimeAsync(12000)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    expect(wrapper.find('.carrossel__rotacao').exists()).toBe(false)
    await wrapper.get('[aria-label="Próximo evento"]').trigger('click')
    expect(wrapper.get('h2').text()).toBe('Evento 2')
    media.matches = false
    media.dispatchEvent(new Event('change'))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[aria-label="Retomar rotação automática"]').exists()).toBe(true)
  })

  it('pausa em aba oculta e libera o temporizador ao desmontar', async () => {
    const wrapper = montar()
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(12000)
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    vi.restoreAllMocks()
    document.dispatchEvent(new Event('visibilitychange'))
    await wrapper.vm.$nextTick()
    expect(vi.getTimerCount()).toBe(1)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reage à lista recebida sem manter índices inválidos', async () => {
    const wrapper = montar()
    await wrapper.get('[aria-label="Evento anterior"]').trigger('click')
    await wrapper.setProps({ eventos: eventos.slice(0, 1) })
    expect(wrapper.get('h2').text()).toBe('Evento 1')
    await wrapper.setProps({ eventos: [] })
    expect(wrapper.text()).toContain('Nenhum evento à venda')
    expect(vi.getTimerCount()).toBe(0)
  })
})
