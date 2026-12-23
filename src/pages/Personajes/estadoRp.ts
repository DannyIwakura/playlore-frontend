/**
 * Señales sociales de personaje (F13). El backend es la autoridad de los valores
 * y del saneamiento; aquí solo se normalizan etiquetas, textos y filtros.
 */

export type EstadoRpPersonaje =
  | 'DISPONIBLE'
  | 'BUSCANDO_ROL'
  | 'EN_ESCENA'
  | 'OCUPADO'
  | 'NO_MOLESTAR'

export const MAX_MENSAJE_ESTADO_RP = 140

export const etiquetasEstadoRp: Record<EstadoRpPersonaje, string> = {
  DISPONIBLE: 'Disponible',
  BUSCANDO_ROL: 'Buscando rol',
  EN_ESCENA: 'En escena',
  OCUPADO: 'Ocupado',
  NO_MOLESTAR: 'No molestar',
}

export const opcionesEstadoRp: { value: EstadoRpPersonaje; label: string }[] = [
  { value: 'DISPONIBLE', label: etiquetasEstadoRp.DISPONIBLE },
  { value: 'BUSCANDO_ROL', label: etiquetasEstadoRp.BUSCANDO_ROL },
  { value: 'EN_ESCENA', label: etiquetasEstadoRp.EN_ESCENA },
  { value: 'OCUPADO', label: etiquetasEstadoRp.OCUPADO },
  { value: 'NO_MOLESTAR', label: etiquetasEstadoRp.NO_MOLESTAR },
]

/** Los personajes creados antes de F13 tienen `estadoRp = null` y son DISPONIBLE. */
export function estadoRpEfectivo(estado: EstadoRpPersonaje | null | undefined): EstadoRpPersonaje {
  return estado && estado in etiquetasEstadoRp ? estado : 'DISPONIBLE'
}

export function esEstadoRpValido(valor: string): valor is EstadoRpPersonaje {
  return valor in etiquetasEstadoRp
}

/** Variante de `pl-status-pill` acorde al significado de cada señal. */
export function claseEstadoRp(estado: EstadoRpPersonaje): string {
  switch (estado) {
    case 'BUSCANDO_ROL':
      return 'pl-status-pill--info'
    case 'EN_ESCENA':
      return 'pl-status-pill--warning'
    case 'OCUPADO':
      return 'pl-status-pill--neutral'
    case 'NO_MOLESTAR':
      return 'pl-status-pill--danger'
    default:
      return 'pl-status-pill--success'
  }
}

/** Convierte HTML en texto plano antes de enviar o mostrar el mensaje corto. */
export function textoPlanoEstadoRp(mensaje: string): string {
  return mensaje
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .trim()
}

export function validarMensajeEstadoRp(mensaje: string): string | null {
  const plano = textoPlanoEstadoRp(mensaje)
  if (plano.length > MAX_MENSAJE_ESTADO_RP) {
    return `El mensaje de estado RP no puede superar ${MAX_MENSAJE_ESTADO_RP} caracteres.`
  }
  return null
}

/** `null` representa «sin mensaje» en el contrato del backend. */
export function mensajeEstadoRpDesdeEditor(mensaje: string): string | null {
  return textoPlanoEstadoRp(mensaje) || null
}
