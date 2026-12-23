import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from './api'
import { chatApi } from './chatApi'
import { characterSessionStore } from '../store/characterSessionStore'

vi.mock('./api', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

vi.mock('../store/characterSessionStore', () => ({
  characterSessionStore: { getToken: vi.fn(() => 'token-sesion') },
}))

describe('chatApi (F15)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('consulta escenas abiertas con la sesión de personaje', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] })
    await chatApi.listarEscenasAbiertas()
    expect(api.get).toHaveBeenCalledWith('/canales/escenas-abiertas', {
      headers: { Authorization: 'Bearer token-sesion' },
    })
  })

  it('envía la actualización parcial de escena', async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { id: 5 } })
    await chatApi.actualizarEscena(5, {
      gancho: 'Buscamos grupo',
      escenaAbierta: true,
      escenaDuracion: '24H',
    })
    expect(api.put).toHaveBeenCalledWith('/canales/5/escena', {
      gancho: 'Buscamos grupo',
      escenaAbierta: true,
      escenaDuracion: '24H',
    }, { headers: { Authorization: 'Bearer token-sesion' } })
  })

  it('envía el CTA de unión con personaje y mensaje opcional', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { destino: 'DM', canalId: 5 } })
    await chatApi.unirmeConPersonaje(5, { personajeId: 12, mensaje: '¡Hola!' })
    expect(api.post).toHaveBeenCalledWith('/canales/5/unirme-con-personaje', {
      personajeId: 12,
      mensaje: '¡Hola!',
    }, { headers: { Authorization: 'Bearer token-sesion' } })
  })
})
