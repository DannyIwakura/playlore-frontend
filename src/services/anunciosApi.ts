import api from './api'
import {
  mapearFiltrosAParams,
  serializarParamsAnuncios,
  type AnunciosRespuestaDTO,
  type AnuncioDTO,
  type AnuncioRecomendadoDTO,
  type ContactoAnuncioRespuestaDTO,
  type FiltrosAnuncios,
  type FormatoAnuncio,
  type GuardadoRespuestaDTO,
  type RitmoAnuncio,
  type TipoEscenaAnuncio,
} from '../pages/Anuncios/anuncios'

export interface DatosAnuncio {
  contenido: string
  categoriaIds: number[]
  personajeId?: number
  tipoEscena?: TipoEscenaAnuncio | null
  ritmo?: RitmoAnuncio | null
  formato?: FormatoAnuncio | null
  busco?: string | null
  disponibilidad?: string | null
  zonaHoraria?: string | null
}

export interface DatosContactoAnuncio {
  personajeId: number
  mensaje?: string
}

/**
 * Cliente REST de anuncios. Siempre usa el token de usuario del interceptor de
 * `api` (el perfil y la pantalla de anuncios no exigen sesión de personaje).
 */
export const anunciosApi = {
  listar(filtros: FiltrosAnuncios, excluirIds: readonly number[] = []) {
    return api.get<AnunciosRespuestaDTO>('/anuncios', {
      params: mapearFiltrosAParams(filtros, excluirIds),
      paramsSerializer: serializarParamsAnuncios,
    })
  },

  mios() {
    return api.get<AnuncioDTO[]>('/anuncios/mios')
  },

  recomendados(size: number = 9) {
    return api.get<AnuncioRecomendadoDTO[]>('/anuncios/recomendados', { params: { size } })
  },

  porPersonaje(personajeId: number) {
    return api.get<AnuncioDTO[]>(`/anuncios/personaje/${personajeId}`)
  },

  guardados() {
    return api.get<AnuncioDTO[]>('/anuncios/guardados')
  },

  crear(datos: DatosAnuncio) {
    return api.post<AnuncioDTO>('/anuncios', datos)
  },

  editar(idAnuncio: number, datos: DatosAnuncio) {
    return api.put<AnuncioDTO>(`/anuncios/${idAnuncio}`, datos)
  },

  cambiarActivo(idAnuncio: number, activo: boolean) {
    return api.patch<AnuncioDTO>(`/anuncios/${idAnuncio}/activo`, { activo })
  },

  eliminar(idAnuncio: number) {
    return api.delete(`/anuncios/${idAnuncio}`)
  },

  toggleGuardado(idAnuncio: number) {
    return api.post<GuardadoRespuestaDTO>(`/anuncios/${idAnuncio}/guardar`)
  },

  contactar(idAnuncio: number, datos: DatosContactoAnuncio) {
    return api.post<ContactoAnuncioRespuestaDTO>(`/anuncios/${idAnuncio}/contactar`, datos)
  },
}
