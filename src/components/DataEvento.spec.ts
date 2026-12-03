import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DataEvento from './DataEvento.vue'

describe('DataEvento', () => {
  it('preserva a data brasileira e as horas locais recebidas da API', () => {
    const wrapper = mount(DataEvento, {
      props: { inicio: '2027-02-20T19:00:00', fim: '2027-02-20T22:00:00' },
    })
    expect(wrapper.text()).toContain('20/02/2027')
    expect(wrapper.text()).toContain('19:00 às 22:00')
  })

  it('identifica as duas datas quando o evento atravessa a meia-noite', () => {
    const wrapper = mount(DataEvento, {
      props: { inicio: '2027-02-20T23:00:00', fim: '2027-02-21T02:00:00' },
    })
    expect(wrapper.text()).toContain('20/02/2027 a 21/02/2027')
    expect(wrapper.text()).toContain('Início às 23:00 · término às 02:00')
  })

  it('mostra apenas o horário inicial quando não há término', () => {
    const wrapper = mount(DataEvento, { props: { inicio: '2027-02-20T19:00:00' } })
    expect(wrapper.text()).toContain('19:00')
    expect(wrapper.text()).not.toContain(' às ')
    expect(wrapper.findAll('i[aria-hidden="true"]')).toHaveLength(2)
  })
})
