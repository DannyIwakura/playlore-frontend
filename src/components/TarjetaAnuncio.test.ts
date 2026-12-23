import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TarjetaAnuncio from './TarjetaAnuncio.vue'
import { userStore } from '../store/userStore'
import type { AnuncioDTO } from '../pages/Anuncios/anuncios'

function anuncio(parciales: Partial<AnuncioDTO> = {}): AnuncioDTO {
  return {
    idAnuncio: 7,
    contenido: '<p>Buscando compañeros</p>',
    activo: true,
    fechaCreacion: '2026-11-25T10:00:00Z',
    personajeId: 42,
    nombrePersonaje: 'Aelin',
    avatarPersonaje: null,
    genero: 'Femenino',
    raza: 'Elfo',
    clase: 'Maga',
    edadPersonaje: 24,
    online: true,
    usuarioId: 999,
    tipoEscena: 'CAMPANA',
    ritmo: 'MEDIO',
    formato: 'CHAT',
    busco: 'Un grupo estable',
    disponibilidad: 'Tardes',
    zonaHoraria: 'CET',
    guardado: false,
    contactos: 3,
    categorias: [{ idCategoria: 1, nombre: 'Aventura', tipo: 'TEMA' }],
    ...parciales,
  }
}

function montar(props: { anuncio: AnuncioDTO; accionesPublicas?: boolean }) {
  return mount(TarjetaAnuncio, {
    props,
    global: {
      directives: {
        sanitize: (el: HTMLElement, binding: { value: unknown }) => {
          el.textContent = String(binding.value ?? '')
        },
      },
    },
  })
}

describe('TarjetaAnuncio (F12)', () => {
  it('muestra los rasgos y detalles estructurados del anuncio', () => {
    const wrapper = montar({ anuncio: anuncio() })

    expect(wrapper.text()).toContain('Campaña')
    expect(wrapper.text()).toContain('Medio')
    expect(wrapper.text()).toContain('Chat')
    expect(wrapper.text()).toContain('Un grupo estable')
    expect(wrapper.text()).toContain('Tardes')
    expect(wrapper.text()).toContain('CET')
  })

  it('emite guardar y contactar en un anuncio ajeno activo', async () => {
    const wrapper = montar({ anuncio: anuncio() })
    const guardar = wrapper.find('button[aria-pressed="false"]')
    const contactar = wrapper.find('button[aria-label*="Contactar con Aelin"]')

    expect(guardar.exists()).toBe(true)
    expect(contactar.exists()).toBe(true)
    await guardar.trigger('click')
    await contactar.trigger('click')

    expect(wrapper.emitted('guardar')).toHaveLength(1)
    expect(wrapper.emitted('contactar')).toHaveLength(1)
  })

  it('refleja el estado guardado y oculta «Contactar» en anuncios inactivos', () => {
    const guardado = montar({ anuncio: anuncio({ guardado: true }) })
    expect(guardado.find('button[aria-pressed="true"]').text()).toContain('Guardado')

    const inactivo = montar({ anuncio: anuncio({ activo: false }) })
    expect(inactivo.find('button[aria-label*="Contactar con Aelin"]').exists()).toBe(false)
  })

  it('muestra las señales sociales del personaje autor', () => {
    const w = montar({
      anuncio: anuncio({
        estadoRp: 'BUSCANDO_ROL',
        mensajeEstadoRp: 'Busco campaña larga',
      }),
    })
    expect(w.find('.anuncio-card__estado-rp').text()).toBe('Buscando rol')
    expect(w.find('.anuncio-card__mensaje-rp').text()).toBe('Busco campaña larga')
  })

  it('no muestra acciones públicas en el perfil del personaje ni en anuncios propios', () => {
    const perfil = montar({ anuncio: anuncio(), accionesPublicas: false })
    expect(perfil.find('button[aria-label*="Contactar con Aelin"]').exists()).toBe(false)
    expect(perfil.findAll('button')).toHaveLength(0)

    userStore.setUsuario({ id: 999, username: 'aelin', role: 'USER', avatar: '' })
    const propio = montar({ anuncio: anuncio() })
    expect(propio.text()).toContain('3 contactos iniciados')
    expect(propio.find('button[aria-label*="Contactar con Aelin"]').exists()).toBe(false)
    userStore.setUsuario(null)
  })
})
