import { esEstadoRpValido, type EstadoRpPersonaje } from '../Personajes/estadoRp'

/**
 * Tipos y utilidades puras de la pantalla «Anuncios RP».
 *
 * El backend es la autoridad de los filtros y del límite de 3 anuncios activos
 * por cuenta; aquí solo se normaliza lo que se envía y lo que llega para que la
 * vista no tenga que repetir comprobaciones.
 */

export interface AnuncioCategoriaDTO {
  idCategoria: number
  nombre: string
  tipo: string
}

export type TipoEscenaAnuncio = 'ONE_SHOT' | 'CAMPANA' | 'CASUAL'
export type RitmoAnuncio = 'LENTO' | 'MEDIO' | 'RAPIDO'
export type FormatoAnuncio = 'TEXTO' | 'CHAT' | 'VOZ' | 'MIXTO'

export interface AnuncioDTO {
  idAnuncio: number
  contenido: string
  activo: boolean
  fechaCreacion: string
  personajeId: number
  nombrePersonaje: string
  avatarPersonaje: string | null
  genero: string | null
  raza: string | null
  clase: string | null
  edadPersonaje: number | null
  online: boolean
  usuarioId: number
  tipoEscena: TipoEscenaAnuncio | null
  ritmo: RitmoAnuncio | null
  formato: FormatoAnuncio | null
  busco: string | null
  disponibilidad: string | null
  zonaHoraria: string | null
  guardado: boolean
  contactos: number
  estadoRp?: EstadoRpPersonaje | null
  mensajeEstadoRp?: string | null
  categorias: AnuncioCategoriaDTO[]
}

export interface GuardadoRespuestaDTO {
  anuncioId: number
  guardado: boolean
  totalGuardados: number
}

export interface ContactoAnuncioRespuestaDTO {
  anuncioId: number
  personajeDestinoId: number
  conversacionPersonajeId: number
  mensajeId: number
  contactos: number
}

export interface AnunciosRespuestaDTO {
  anuncios: AnuncioDTO[]
  hayMas: boolean
}

/** F14: ranking explicable de anuncios, nunca de personas. */
export interface AnuncioRecomendadoDTO {
  anuncio: AnuncioDTO
  score: number
  razones: string[]
}

/** Tope del backend para `/anuncios/recomendados`. */
export const MAX_RECOMENDADOS = 20

/** Normaliza la respuesta y descarta entradas sin anuncio válido o razones vacías. */
export function normalizarRecomendados(datos: unknown): AnuncioRecomendadoDTO[] {
  if (!Array.isArray(datos)) return []
  const vistos = new Set<number>()
  const resultado: AnuncioRecomendadoDTO[] = []
  for (const entrada of datos) {
    if (!entrada || typeof entrada !== 'object') continue
    const item = entrada as { anuncio?: unknown; score?: unknown; razones?: unknown }
    const anuncio = item.anuncio
    if (!anuncio || typeof anuncio !== 'object') continue
    const dto = anuncio as AnuncioDTO
    if (!Number.isSafeInteger(dto.idAnuncio) || dto.idAnuncio <= 0 || vistos.has(dto.idAnuncio)) continue
    vistos.add(dto.idAnuncio)
    const scoreBruto = typeof item.score === 'number' && Number.isFinite(item.score) ? item.score : 0
    const score = Math.min(Math.max(Math.round(scoreBruto), 0), 100)
    const razones = Array.isArray(item.razones)
      ? [...new Set(item.razones.filter(
          (r): r is string => typeof r === 'string' && r.trim().length > 0,
        ).map((r) => r.trim()))]
      : []
    resultado.push({ anuncio: dto, score, razones })
  }
  return resultado
    .sort((a, b) => b.score - a.score || a.anuncio.idAnuncio - b.anuncio.idAnuncio)
    .slice(0, MAX_RECOMENDADOS)
}

export interface FiltrosAnuncios {
  nombre: string
  genero: string
  raza: string
  clase: string
  // v-model.number devuelve '' al vaciar el campo, no null.
  edadMin: number | string | null
  edadMax: number | string | null
  categoriaIds: number[]
  soloOnline: boolean
  tipoEscena: TipoEscenaAnuncio | ''
  ritmo: RitmoAnuncio | ''
  formato: FormatoAnuncio | ''
  estadoRp: EstadoRpPersonaje | ''
  soloBuscandoRol: boolean
}

export type OpcionEnumerada<T extends string> = {
  value: T | ''
  label: string
}

export const opcionesTipoEscena: OpcionEnumerada<TipoEscenaAnuncio>[] = [
  { value: '', label: 'Cualquiera' },
  { value: 'ONE_SHOT', label: 'One-shot' },
  { value: 'CAMPANA', label: 'Campaña' },
  { value: 'CASUAL', label: 'Casual' },
]

export const opcionesRitmo: OpcionEnumerada<RitmoAnuncio>[] = [
  { value: '', label: 'Cualquiera' },
  { value: 'LENTO', label: 'Lento' },
  { value: 'MEDIO', label: 'Medio' },
  { value: 'RAPIDO', label: 'Rápido' },
]

export const opcionesFormato: OpcionEnumerada<FormatoAnuncio>[] = [
  { value: '', label: 'Cualquiera' },
  { value: 'TEXTO', label: 'Texto' },
  { value: 'CHAT', label: 'Chat' },
  { value: 'VOZ', label: 'Voz' },
  { value: 'MIXTO', label: 'Mixto' },
]

export const etiquetasTipoEscena: Record<TipoEscenaAnuncio, string> = {
  ONE_SHOT: 'One-shot',
  CAMPANA: 'Campaña',
  CASUAL: 'Casual',
}

export const etiquetasRitmo: Record<RitmoAnuncio, string> = {
  LENTO: 'Lento',
  MEDIO: 'Medio',
  RAPIDO: 'Rápido',
}

export const etiquetasFormato: Record<FormatoAnuncio, string> = {
  TEXTO: 'Texto',
  CHAT: 'Chat',
  VOZ: 'Voz',
  MIXTO: 'Mixto',
}

export const MAX_BUSCO = 280
export const MAX_DISPONIBILIDAD = 280
export const MAX_ZONA_HORARIA = 60
export const MAX_MENSAJE_CONTACTO = 500

/** Campos estructurados opcionales del formulario compartido de anuncios. */
export interface EditorAnuncio {
  tipoEscena: TipoEscenaAnuncio | ''
  ritmo: RitmoAnuncio | ''
  formato: FormatoAnuncio | ''
  busco: string
  disponibilidad: string
  zonaHoraria: string
}

export function editorAnuncioVacio(): EditorAnuncio {
  return { tipoEscena: '', ritmo: '', formato: '', busco: '', disponibilidad: '', zonaHoraria: '' }
}

export function editorDesdeAnuncio(anuncio: AnuncioDTO): EditorAnuncio {
  return {
    tipoEscena: anuncio.tipoEscena ?? '',
    ritmo: anuncio.ritmo ?? '',
    formato: anuncio.formato ?? '',
    busco: anuncio.busco ?? '',
    disponibilidad: anuncio.disponibilidad ?? '',
    zonaHoraria: anuncio.zonaHoraria ?? '',
  }
}

function esValorValido<T extends string>(valor: string, opciones: readonly OpcionEnumerada<T>[]): valor is T {
  return opciones.some((opcion) => opcion.value === valor && valor !== '')
}

/** Devuelve un mensaje de error si algún campo opcional excede los límites o no es válido. */
export function validarCamposOpcionales(editor: EditorAnuncio): string | null {
  if (editor.tipoEscena && !esValorValido(editor.tipoEscena, opcionesTipoEscena)) {
    return 'Selecciona un tipo de escena válido.'
  }
  if (editor.ritmo && !esValorValido(editor.ritmo, opcionesRitmo)) {
    return 'Selecciona un ritmo válido.'
  }
  if (editor.formato && !esValorValido(editor.formato, opcionesFormato)) {
    return 'Selecciona un formato válido.'
  }
  if (editor.busco.trim().length > MAX_BUSCO) {
    return `«Qué buscas» no puede superar ${MAX_BUSCO} caracteres.`
  }
  if (editor.disponibilidad.trim().length > MAX_DISPONIBILIDAD) {
    return `La disponibilidad no puede superar ${MAX_DISPONIBILIDAD} caracteres.`
  }
  if (editor.zonaHoraria.trim().length > MAX_ZONA_HORARIA) {
    return `La zona horaria no puede superar ${MAX_ZONA_HORARIA} caracteres.`
  }
  return null
}

/** Normaliza los campos opcionales para enviarlos al backend (`null` si están vacíos). */
export function datosOpcionalesDesdeEditor(editor: EditorAnuncio) {
  return {
    tipoEscena: editor.tipoEscena || null,
    ritmo: editor.ritmo || null,
    formato: editor.formato || null,
    busco: editor.busco.trim() || null,
    disponibilidad: editor.disponibilidad.trim() || null,
    zonaHoraria: editor.zonaHoraria.trim() || null,
  }
}

export interface CategoriaAnuncio {
  idCategoria: number
  nombre: string
  tipo: string
}

/** Tamaño del lote aleatorio acordado con el backend. */
export const TAMANIO_LOTE = 9
/** Tope de ids ya vistos que admite el filtro del backend. */
export const MAX_EXCLUIDOS = 100
/** Un anuncio nace inactivo y solo se pueden tener 3 activos por cuenta. */
export const MAX_ANUNCIOS_ACTIVOS = 3

export type ParamsAnuncios = Record<string, string | number | boolean | number[]>

export function filtrosAnunciosVacios(): FiltrosAnuncios {
  return {
    nombre: '',
    genero: '',
    raza: '',
    clase: '',
    edadMin: null,
    edadMax: null,
    categoriaIds: [],
    soloOnline: true,
    tipoEscena: '',
    ritmo: '',
    formato: '',
    estadoRp: '',
    soloBuscandoRol: false,
  }
}

/** Convierte una lista de query params a ids válidos, sin duplicados. */
export function idsNumericos(valores: readonly unknown[] | null | undefined): number[] {
  if (!Array.isArray(valores)) return []

  const vistos = new Set<number>()
  const resultado: number[] = []
  for (const valor of valores) {
    if (typeof valor === 'boolean' || valor === null || valor === undefined || valor === '') continue
    const numero = typeof valor === 'number' ? valor : Number(valor)
    if (!Number.isSafeInteger(numero) || numero <= 0 || vistos.has(numero)) continue
    vistos.add(numero)
    resultado.push(numero)
  }
  return resultado
}

/** Ids ya mostrados, recortados al tope que acepta `/anuncios`. */
export function idsExcluidos(anuncios: readonly AnuncioDTO[]): number[] {
  return idsNumericos(anuncios.map((anuncio) => anuncio.idAnuncio)).slice(0, MAX_EXCLUIDOS)
}

export function edadNumero(valor: number | string | null | undefined): number | null {
  if (valor === null || valor === undefined || valor === '') return null
  const numero = Number(valor)
  return Number.isSafeInteger(numero) && numero >= 0 ? numero : null
}

/**
 * Detecta entradas de edad que el mapeo normalizaría a «sin filtro»:
 * negativas, decimales o texto no numérico. Así la vista puede mostrar el error
 * en lugar de descartar silenciosamente lo que el usuario escribió.
 */
export function edadInvalida(valor: number | string | null | undefined): boolean {
  if (valor === null || valor === undefined || valor === '') return false
  const texto = String(valor).trim()
  return !/^\d+$/.test(texto) || !Number.isSafeInteger(Number(texto))
}

/**
 * Mapea los filtros de la vista a los query params del backend. Las listas se
 * envían como arrays y `serializarParamsAnuncios` las convierte en claves
 * repetidas (`categoriaIds=1&categoriaIds=2`), descartando valores no numéricos
 * o duplicados.
 */
export function mapearFiltrosAParams(
  filtros: FiltrosAnuncios,
  excluirIds: readonly number[] = [],
  size: number = TAMANIO_LOTE,
): ParamsAnuncios {
  const params: ParamsAnuncios = { size }

  if (filtros.nombre.trim()) params.nombre = filtros.nombre.trim()
  if (filtros.genero) params.genero = filtros.genero
  if (filtros.raza.trim()) params.raza = filtros.raza.trim()
  if (filtros.clase.trim()) params.clase = filtros.clase.trim()

  const min = edadNumero(filtros.edadMin)
  const max = edadNumero(filtros.edadMax)
  if (min !== null) params.edadMin = min
  if (max !== null) params.edadMax = max

  const categoriaIds = idsNumericos(filtros.categoriaIds)
  if (categoriaIds.length > 0) params.categoriaIds = categoriaIds

  const excluidos = idsNumericos(excluirIds).slice(0, MAX_EXCLUIDOS)
  if (excluidos.length > 0) params.excluirIds = excluidos

  if (filtros.soloOnline) params.soloOnline = true

  if (filtros.tipoEscena && esValorValido(filtros.tipoEscena, opcionesTipoEscena)) {
    params.tipoEscena = filtros.tipoEscena
  }
  if (filtros.ritmo && esValorValido(filtros.ritmo, opcionesRitmo)) {
    params.ritmo = filtros.ritmo
  }
  if (filtros.formato && esValorValido(filtros.formato, opcionesFormato)) {
    params.formato = filtros.formato
  }
  if (filtros.estadoRp && esEstadoRpValido(filtros.estadoRp)) {
    params.estadoRp = filtros.estadoRp
  }
  if (filtros.soloBuscandoRol) {
    params.soloBuscandoRol = true
  }

  return params
}

/**
 * Axios añade corchetes a los arrays por defecto (`categoriaIds[]=1`), pero el
 * contrato del backend usa claves repetidas (`categoriaIds=1&categoriaIds=2`).
 * Serializamos aquí para no depender de la configuración global del cliente.
 */
export function serializarParamsAnuncios(params: ParamsAnuncios): string {
  const query = new URLSearchParams()
  for (const [clave, valor] of Object.entries(params)) {
    if (Array.isArray(valor)) {
      for (const item of valor) query.append(clave, String(item))
    } else {
      query.set(clave, String(valor))
    }
  }
  return query.toString()
}

export interface ResultadoLote {
  anuncios: AnuncioDTO[]
  idsVistos: number[]
  hayMas: boolean
}

/**
 * Añade un lote al listado ya pintado sin repetir anuncios. `hayMas` se apaga
 * si el lote no aportó nada nuevo para que el botón «Ver más» no se quede
 * atrapado cuando el backend no respeta `excluirIds`.
 */
export function combinarLoteAnuncios(
  actuales: readonly AnuncioDTO[],
  lote: readonly AnuncioDTO[],
  hayMas: boolean,
): ResultadoLote {
  const porId = new Map<number, AnuncioDTO>()
  for (const anuncio of actuales) porId.set(anuncio.idAnuncio, anuncio)

  let nuevos = 0
  for (const anuncio of lote) {
    if (porId.has(anuncio.idAnuncio)) continue
    porId.set(anuncio.idAnuncio, anuncio)
    nuevos++
  }

  const anuncios = Array.from(porId.values())
  return {
    anuncios,
    idsVistos: idsExcluidos(anuncios),
    hayMas: hayMas && nuevos > 0,
  }
}

/** Texto de un mensaje de error del contrato JSON `{"error": "..."}`. */
export function mensajeErrorApi(error: unknown, fallback: string): string {
  const datos = (error as { response?: { data?: unknown } } | null)?.response?.data
  if (datos && typeof datos === 'object' && 'error' in datos) {
    const mensaje = (datos as { error?: unknown }).error
    if (typeof mensaje === 'string' && mensaje.trim()) return mensaje
  }
  return fallback
}

/** Contenido visible del editor Tiptap (sin etiquetas) para validar que no esté vacío. */
export function contenidoPlano(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim()
}
