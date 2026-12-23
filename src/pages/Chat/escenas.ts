/**
 * Utilidades puras de ganchos y escenas abiertas (F15). El backend sigue siendo
 * la autoridad de la expiración y del saneamiento; aquí solo preparamos textos
 * y etiquetas para la UI.
 */

export const MAX_GANCHO = 140
export const MAX_MENSAJE_UNION = 500

export const duracionesEscena = [
  { value: '1H', label: '1 hora' },
  { value: '24H', label: '24 horas' },
  { value: '7D', label: '7 días' },
  { value: '30D', label: '30 días' },
  { value: 'INDEFINIDA', label: 'Indefinida' },
] as const

export type DuracionEscena = (typeof duracionesEscena)[number]['value']

export const opcionesEscenaDuracion: { value: DuracionEscena; label: string }[] = [...duracionesEscena]

/** Convierte HTML a texto plano como el backend y recorta espacios antes de enviar el gancho. */
export function textoPlanoGancho(gancho: string): string {
  return gancho
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/p>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

export function validarGancho(gancho: string): string | null {
  const plano = textoPlanoGancho(gancho)
  if (plano.length > MAX_GANCHO) {
    return `El gancho no puede superar ${MAX_GANCHO} caracteres.`
  }
  return null
}

/** `null` = escena sin caducidad automática (INDEFINIDA). */
export function formatoExpiracionEscena(fecha: string | null | undefined): string {
  if (!fecha) return 'Sin caducidad'
  const fechaDate = new Date(fecha)
  if (Number.isNaN(fechaDate.getTime())) return 'Sin caducidad'
  return `Hasta ${fechaDate.toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}`
}
