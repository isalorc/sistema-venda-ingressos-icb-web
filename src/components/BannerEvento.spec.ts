import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import BannerEvento from './BannerEvento.vue'

describe('BannerEvento', () => {
  it('usa a ilustração identificada quando a URL está ausente', () => {
    const wrapper = mount(BannerEvento)
    expect(wrapper.text()).toContain('Imagem ilustrativa')
    expect(wrapper.get('img').attributes('src')).toContain('maos-erguidas-azul.webp')
  })

  it('substitui a imagem quebrada e tenta a nova URL ao editar o banner', async () => {
    const wrapper = mount(BannerEvento, { props: { src: '/evento.webp' } })
    expect(wrapper.get('img').attributes('src')).toBe('/evento.webp')
    expect(wrapper.text()).not.toContain('Imagem ilustrativa')

    await wrapper.get('img').trigger('error')
    expect(wrapper.get('img').attributes('src')).toContain('maos-erguidas-azul.webp')
    expect(wrapper.text()).toContain('Imagem ilustrativa')

    await wrapper.setProps({ src: '/outro-evento.webp' })
    expect(wrapper.get('img').attributes('src')).toBe('/outro-evento.webp')
    expect(wrapper.text()).not.toContain('Imagem ilustrativa')
  })

  it('mantém a superfície de fallback se até a imagem local falhar', async () => {
    const wrapper = mount(BannerEvento)
    await wrapper.get('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('Imagem ilustrativa')
  })
})
