import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import CamposAnuncio from './CamposAnuncio.vue'
import { editorAnuncioVacio, MAX_BUSCO, MAX_DISPONIBILIDAD, MAX_ZONA_HORARIA } from '../pages/Anuncios/anuncios'

function montar() {
  return mount(CamposAnuncio, {
    props: { editor: editorAnuncioVacio() },
  })
}

describe('CamposAnuncio', () => {
  it('asocia etiquetas a los seis campos y aplica los límites de longitud', () => {
    const wrapper = montar()
    const inputs = wrapper.findAll('input')

    expect(wrapper.findAll('label')).toHaveLength(6)
    expect(inputs).toHaveLength(3)
    expect(inputs[0].attributes('maxlength')).toBe(String(MAX_BUSCO))
    expect(inputs[1].attributes('maxlength')).toBe(String(MAX_DISPONIBILIDAD))
    expect(inputs[2].attributes('maxlength')).toBe(String(MAX_ZONA_HORARIA))
    for (const campo of wrapper.findAll('input, select')) {
      expect(wrapper.find(`label[for="${campo.attributes('id')}"]`).exists()).toBe(true)
    }
  })

  it('emite los cambios de cada campo sin mutar la prop', async () => {
    const editor = editorAnuncioVacio()
    const wrapper = mount(CamposAnuncio, { props: { editor } })

    await wrapper.find('select[name="tipoEscena"]').setValue('CAMPANA')
    await wrapper.find('input[name="busco"]').setValue('Compañeros de viaje')

    expect(wrapper.emitted('actualizar')).toEqual([
      [{ tipoEscena: 'CAMPANA' }],
      [{ busco: 'Compañeros de viaje' }],
    ])
    expect(editor.tipoEscena).toBe('')
    expect(editor.busco).toBe('')
  })
})
