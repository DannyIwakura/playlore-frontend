import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TarjetaPersonaje from './TarjetaPersonaje.vue'

function montar(parciales: Record<string, unknown> = {}) {
  return mount(TarjetaPersonaje, {
    props: {
      personaje: {
        idPersonaje: 12,
        nombre: 'Kaelen',
        genero: 'Masculino',
        raza: 'Elfo',
        clase: 'Explorador',
        edadPersonaje: 128,
        avatar: null,
        trasfondo: '<p>Viajero</p>',
        ...parciales,
      },
    },
    global: {
      stubs: { RouterLink: true },
      directives: {
        sanitize: (el: HTMLElement, binding: { value: unknown }) => {
          el.textContent = String(binding.value ?? '')
        },
      },
    },
  })
}

describe('TarjetaPersonaje (F13)', () => {
  it('muestra «Disponible» por defecto y el mensaje de estado RP saneado', () => {
    const w = montar({ mensajeEstadoRp: '  <b>Dispuesto a explorar</b>  ' })
    expect(w.find('.personaje-card__estado-rp').text()).toContain('Disponible')
    expect(w.find('.personaje-card__mensaje-rp').text()).toBe('Dispuesto a explorar')
  })

  it('refleja el estado elegido y la variante visual', () => {
    const w = montar({ estadoRp: 'BUSCANDO_ROL' })
    expect(w.find('.personaje-card__estado-rp').text()).toContain('Buscando rol')
    expect(w.find('.personaje-card__estado-rp').classes()).toContain('pl-status-pill--info')
    expect(w.find('.personaje-card__mensaje-rp').exists()).toBe(false)
  })
})
