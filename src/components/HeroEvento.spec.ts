import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import HeroEvento from './HeroEvento.vue'
import type { EventoDetalhe } from '@/types/api'

const evento: EventoDetalhe = {
  id: 1,
  nome: 'Evento',
  dataHora: '2027-02-20T19:00:00',
  dataFim: '2027-02-20T22:00:00',
  descricao: null,
  imagemUrl: '/evento.webp',
  cancelado: false,
  lotes: [],
}
const global = { stubs: { RouterLink: { template: '<a><slot /></a>' } } }

describe('HeroEvento', () => {
  it('usa a mesma imagem no fundo e no destaque, sem inventar descrição', () => {
    const wrapper = mount(HeroEvento, { props: { evento }, global })
    expect(wrapper.findAll('img').map((image) => image.attributes('src'))).toEqual([
      '/evento.webp',
      '/evento.webp',
    ])
    expect(wrapper.get('h1').text()).toBe('Evento')
    expect(wrapper.find('.hero-evento__descricao').exists()).toBe(false)
    expect(wrapper.get('.hero-evento__reserva').attributes('aria-hidden')).toBe('true')
  })

  it('preserva os fallbacks das duas imagens quando o banner quebra', async () => {
    const wrapper = mount(HeroEvento, {
      props: { evento: { ...evento, descricao: 'Descrição cadastrada' } },
      global,
    })
    for (const image of wrapper.findAll('img')) await image.trigger('error')
    expect(
      wrapper
        .findAll('img')
        .every((image) => image.attributes('src')?.includes('pregacao-microfone-azul.webp')),
    ).toBe(true)
    expect(wrapper.get('.hero-evento__imagem').text()).toContain('Imagem ilustrativa')
    expect(wrapper.get('.hero-evento__descricao').text()).toBe('Descrição cadastrada')
  })
})
