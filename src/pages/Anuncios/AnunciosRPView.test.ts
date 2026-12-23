import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import AnunciosRPView from './AnunciosRPView.vue'
import api from '../../services/api'
import { anunciosApi } from '../../services/anunciosApi'
import { userStore } from '../../store/userStore'
import type { AnuncioDTO, AnuncioRecomendadoDTO } from './anuncios'

vi.mock('../../services/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))

vi.mock('../../services/anunciosApi', () => ({
  anunciosApi: {
    listar: vi.fn(),
    mios: vi.fn(),
    recomendados: vi.fn(),
    guardados: vi.fn(),
    crear: vi.fn(),
    editar: vi.fn(),
    cambiarActivo: vi.fn(),
    eliminar: vi.fn(),
    toggleGuardado: vi.fn(),
    contactar: vi.fn(),
  },
}))

vi.mock('../../store/userStore', () => ({
  userStore: {
    usuario: { value: { id: 9, username: 'tester', role: 'USER', avatar: null } },
    cargarDesdeToken: vi.fn(() => Promise.resolve()),
  },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

const ANUNCIO: AnuncioDTO = {
  idAnuncio: 42,
  contenido: '<p>Buscamos grupo</p>',
  activo: true,
  fechaCreacion: '2026-11-25T10:00:00Z',
  personajeId: 42,
  nombrePersonaje: 'Kaelen',
  avatarPersonaje: null,
  genero: 'Masculino',
  raza: 'Elfo',
  clase: 'Explorador',
  edadPersonaje: 128,
  online: true,
  usuarioId: 9,
  tipoEscena: 'CAMPANA',
  ritmo: 'MEDIO',
  formato: 'TEXTO',
  busco: null,
  disponibilidad: null,
  zonaHoraria: null,
  guardado: false,
  contactos: 0,
  categorias: [],
}

const RECOMENDACION: AnuncioRecomendadoDTO = {
  anuncio: ANUNCIO,
  score: 65,
  razones: ['El personaje está conectado ahora', 'Está buscando rol ahora'],
}

function montar() {
  return mount(AnunciosRPView, {
    global: {
      stubs: {
        NavBar: true,
        Footer: true,
        TarjetaAnuncio: {
          props: ['anuncio'],
          template: '<article class="tarjeta-anuncio-stub">{{ anuncio.nombrePersonaje }}</article>',
        },
        RichTextEditor: true,
        CamposAnuncio: true,
        ModalAviso: true,
        ModalConfirmacion: true,
        ModalFormulario: true,
        PerfilPersonajeView: true,
      },
      directives: {
        sanitize: (el: HTMLElement, binding: { value: unknown }) => {
          el.textContent = String(binding.value ?? '')
        },
      },
    },
  })
}

describe('AnunciosRPView (F14)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(api.get).mockResolvedValue({ data: { content: [] } })
    vi.mocked(anunciosApi.listar).mockResolvedValue({ data: { anuncios: [ANUNCIO], hayMas: false } })
    vi.mocked(anunciosApi.mios).mockResolvedValue({ data: [] })
    vi.mocked(anunciosApi.guardados).mockResolvedValue({ data: [] })
    vi.mocked(api.get).mockImplementation((url: string) => {
      if (url === '/personajes/usuario/9') return Promise.resolve({ data: [] })
      return Promise.resolve({ data: { content: [] } })
    })
    vi.mocked(anunciosApi.recomendados).mockResolvedValue({ data: [RECOMENDACION] })
  })

  it('carga recomendaciones al abrir la pestaña «Para ti» y muestra score y razones', async () => {
    const w = montar()
    await flushPromises()
    expect(anunciosApi.recomendados).not.toHaveBeenCalled()

    const pestana = w.findAll('[role="tab"]').find((t) => t.text().includes('Para ti'))!
    await pestana.trigger('click')
    await flushPromises()

    expect(anunciosApi.recomendados).toHaveBeenCalledWith(9)
    const panel = w.find('#anuncios-panel-recomendados')
    expect(panel.text()).toContain('Afinidad 65/100')
    expect(panel.text()).toContain('El personaje está conectado ahora')
    expect(panel.text()).toContain('Está buscando rol ahora')
    expect(panel.text()).toContain('no es un ranking de personas')
    expect(panel.find('.tarjeta-anuncio-stub').exists()).toBe(true)
  })

  it('refresca el estado guardado de las recomendaciones sin recargarlas', async () => {
    const w = montar()
    await flushPromises()
    const pestana = w.findAll('[role="tab"]').find((t) => t.text().includes('Para ti'))!
    await pestana.trigger('click')
    await flushPromises()

    vi.mocked(anunciosApi.toggleGuardado).mockResolvedValue({
      data: { anuncioId: 42, guardado: true, totalGuardados: 1 },
    })
    const recomendacion = w.vm as unknown as { toggleGuardado: (a: AnuncioDTO) => Promise<void> }
    await recomendacion.toggleGuardado(ANUNCIO)
    await flushPromises()

    expect(anunciosApi.recomendados).toHaveBeenCalledTimes(1)
    expect(anunciosApi.toggleGuardado).toHaveBeenCalledWith(42)
    expect((w.vm as unknown as { recomendados: AnuncioRecomendadoDTO[] }).recomendados[0].anuncio.guardado)
      .toBe(true)
  })
})
