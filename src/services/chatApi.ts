import api from './api'
import { characterSessionStore } from '../store/characterSessionStore'

function getAuthHeaders(tokenJwt?: string) {
  const token = tokenJwt ?? characterSessionStore.getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

export const chatApi = {
  // Canales
  obtenerCanalesUnidos(tokenJwt?: string) {
    return api.get('/canales/unidos', { headers: getAuthHeaders(tokenJwt) })
  },

  obtenerCanalesDisponibles() {
    return api.get('/canales/disponibles', { headers: getAuthHeaders() })
  },

  /** F15: escenas abiertas vigentes y públicas. */
  listarEscenasAbiertas() {
    return api.get('/canales/escenas-abiertas', { headers: getAuthHeaders() })
  },

  /** F15: actualización parcial de gancho/estado de escena (dueño o admin del canal). */
  actualizarEscena(canalId: number, data: {
    gancho?: string | null
    escenaAbierta?: boolean
    escenaDuracion?: string
  }) {
    return api.put(`/canales/${canalId}/escena`, data, { headers: getAuthHeaders() })
  },

  /** F15: entra al canal o abre un DM con el anfitrión si es privado/baneado. */
  unirmeConPersonaje(canalId: number, data: {
    personajeId?: number
    mensaje?: string
  }) {
    return api.post(`/canales/${canalId}/unirme-con-personaje`, data, { headers: getAuthHeaders() })
  },

  crearCanal(data: { nombre: string; descripcion?: string; privado?: boolean }) {
    return api.post('/canales', data, { headers: getAuthHeaders() })
  },

  editarCanal(canalId: number, data: { nombre: string; descripcion?: string; privado?: boolean }) {
    return api.put(`/canales/${canalId}`, data, { headers: getAuthHeaders() })
  },

  unirseACanal(canalId: number) {
    return api.post(`/canales/${canalId}/unirse`, {}, { headers: getAuthHeaders() })
  },

  salirDeCanal(canalId: number) {
    return api.post(`/canales/${canalId}/salir`, {}, { headers: getAuthHeaders() })
  },

  expulsarMiembro(canalId: number, personajeId: number) {
    return api.delete(`/canales/${canalId}/miembros/${personajeId}`, { headers: getAuthHeaders() })
  },

  banearMiembro(canalId: number, personajeId: number, duracion: string) {
    return api.post(`/canales/${canalId}/miembros/${personajeId}/ban`, { duracion }, { headers: getAuthHeaders() })
  },

  desbanearMiembro(canalId: number, personajeId: number) {
    return api.delete(`/canales/${canalId}/miembros/${personajeId}/ban`, { headers: getAuthHeaders() })
  },

  silenciarMiembro(canalId: number, personajeId: number, duracion: string) {
    return api.post(`/canales/${canalId}/miembros/${personajeId}/silenciar`, { duracion }, { headers: getAuthHeaders() })
  },

  desilenciarMiembro(canalId: number, personajeId: number) {
    return api.delete(`/canales/${canalId}/miembros/${personajeId}/silenciar`, { headers: getAuthHeaders() })
  },

  listarBaneados(canalId: number) {
    return api.get(`/canales/${canalId}/baneados`, { headers: getAuthHeaders() })
  },

  cambiarRol(canalId: number, personajeId: number, rol: string) {
    return api.put(`/canales/${canalId}/miembros/${personajeId}/rol`, { rol }, { headers: getAuthHeaders() })
  },

  listarMiembros(canalId: number, page = 0, size = 10) {
    return api.get(`/canales/${canalId}/miembros`, {
      params: { page, size },
      headers: getAuthHeaders(),
    })
  },

  // Invitaciones a canales privados
  listarCanalesInvitables() {
    return api.get('/canales/invitables', { headers: getAuthHeaders() })
  },

  listarInvitacionesPendientes() {
    return api.get('/canales/invitaciones', { headers: getAuthHeaders() })
  },

  invitarACanal(canalId: number, personajeId: number) {
    return api.post(`/canales/${canalId}/invitar`, { personajeId }, { headers: getAuthHeaders() })
  },

  aceptarInvitacion(invitacionId: number) {
    return api.post(`/canales/invitaciones/${invitacionId}/aceptar`, {}, { headers: getAuthHeaders() })
  },

  rechazarInvitacion(invitacionId: number) {
    return api.post(`/canales/invitaciones/${invitacionId}/rechazar`, {}, { headers: getAuthHeaders() })
  },

  buscarPersonajes(nombre: string, page = 0, size = 8) {
    return api.get('/personajes/buscar', {
      params: { nombre, page, size },
      headers: getAuthHeaders(),
    })
  },

  eliminarCanal(canalId: number, password: string) {
    return api.delete(`/canales/${canalId}`, { data: { password }, headers: getAuthHeaders() })
  },

  subirImagenCanal(canalId: number, file: File) {
    const formData = new FormData()
    formData.append('imagenFile', file)
    return api.put(`/canales/${canalId}/imagen`, formData, {
      headers: { ...getAuthHeaders() },
    })
  },

  eliminarImagenCanal(canalId: number) {
    return api.delete(`/canales/${canalId}/imagen`, { headers: getAuthHeaders() })
  },

  // Mensajes del canal
  obtenerMensajesCanal(canalId: number, page = 0, size = 50, tokenJwt?: string) {
    return api.get(`/canales/${canalId}/mensajes`, {
      params: { page, size },
      headers: getAuthHeaders(tokenJwt),
    })
  },

  enviarMensajeCanal(canalId: number, contenido: string, mensajePadreId?: number | null) {
    const body: Record<string, unknown> = { contenido }
    if (mensajePadreId != null) body.mensajePadreId = mensajePadreId
    return api.post(`/canales/${canalId}/mensajes`, body, { headers: getAuthHeaders() })
  },

  editarMensajeCanal(canalId: number, mensajeId: number, contenido: string) {
    return api.put(`/canales/${canalId}/mensajes/${mensajeId}`, { contenido }, { headers: getAuthHeaders() })
  },

  eliminarMensajeCanal(canalId: number, mensajeId: number) {
    return api.delete(`/canales/${canalId}/mensajes/${mensajeId}`, { headers: getAuthHeaders() })
  },

  buscarMensajesCanal(canalId: number, q: string, page = 0, size = 15) {
    return api.get(`/canales/${canalId}/mensajes/buscar`, {
      params: { q, page, size },
      headers: getAuthHeaders(),
    })
  },

  paginaDeMensaje(canalId: number, mensajeId: number, size = 15) {
    return api.get(`/canales/${canalId}/mensajes/${mensajeId}/pagina`, {
      params: { size },
      headers: getAuthHeaders(),
    })
  },

  // Mensajes privados entre personajes
  obtenerConversaciones(tokenJwt?: string) {
    return api.get('/chat/privado/conversaciones', { headers: getAuthHeaders(tokenJwt) })
  },

  obtenerConversacion(otroPersonajeId: number, tokenJwt?: string) {
    return api.get(`/chat/privado/${otroPersonajeId}`, { headers: getAuthHeaders(tokenJwt) })
  },

  // Cerrar solo la oculta para el personaje actual; los mensajes se conservan
  // y reaparecen al volver a escribir (o al recibir un mensaje nuevo).
  cerrarConversacion(otroPersonajeId: number, tokenJwt?: string) {
    return api.post(
      `/chat/privado/conversaciones/${otroPersonajeId}/cerrar`,
      {},
      { headers: getAuthHeaders(tokenJwt) },
    )
  },

  /** @deprecated Usar cerrarConversacion: el backend ya no borra mensajes. */
  eliminarConversacion(otroPersonajeId: number, tokenJwt?: string) {
    return this.cerrarConversacion(otroPersonajeId, tokenJwt)
  },

  // Presencia
  actualizarStatus(personajeId: number, status: string, tokenJwt?: string) {
    return api.put(`/personajes/${personajeId}/status`, { status }, { headers: getAuthHeaders(tokenJwt) })
  },
}
