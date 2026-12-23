<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../../components/NavBar.vue'
import Footer from '../../components/Footer.vue'
import TarjetaAnuncio from '../../components/TarjetaAnuncio.vue'
import RichTextEditor from '../../components/RichTextEditor.vue'
import CamposAnuncio from '../../components/CamposAnuncio.vue'
import ModalAviso from '../../components/ModalAviso.vue'
import ModalConfirmacion from '../../components/ModalConfirmacion.vue'
import ModalFormulario from '../../components/ModalFormulario.vue'
import PerfilPersonajeView from '../Personajes/PerfilPersonajeView.vue'
import api from '../../services/api'
import { userStore } from '../../store/userStore'
import { enfocarPrimerError } from '../../composables/useFocoPrimerError'
import { indicePestanaParaTecla } from '../../composables/usePestanas'
import { opcionesEstadoRp } from '../Personajes/estadoRp'
import {
  combinarLoteAnuncios,
  edadInvalida,
  edadNumero,
  filtrosAnunciosVacios,
  idsExcluidos,
  MAX_MENSAJE_CONTACTO,
  mensajeErrorApi,
  normalizarRecomendados,
  opcionesFormato,
  opcionesRitmo,
  opcionesTipoEscena,
  TAMANIO_LOTE,
  type AnuncioDTO,
  type AnuncioRecomendadoDTO,
  type FiltrosAnuncios,
} from './anuncios'
import { anunciosApi } from '../../services/anunciosApi'
import { useGestionAnuncios } from './useGestionAnuncios'

interface PersonajePropio {
  idPersonaje: number
  nombre: string
}

type PestanaAnuncios = 'explorar' | 'recomendados' | 'guardados'
interface EstadoContacto {
  anuncio: AnuncioDTO
  personajeId: number | null
  mensaje: string
  error: string | null
  enviando: boolean
}

const router = useRouter()
const opcionesGenero = ['Masculino', 'Femenino', 'No binario', 'Otro']
const PESTANAS: { id: PestanaAnuncios; etiqueta: string; icono: string }[] = [
  { id: 'explorar', etiqueta: 'Explorar', icono: 'bi-compass' },
  { id: 'recomendados', etiqueta: 'Para ti', icono: 'bi-stars' },
  { id: 'guardados', etiqueta: 'Guardados', icono: 'bi-bookmark' },
]

const filtros = ref<FiltrosAnuncios>(filtrosAnunciosVacios())
const filtrosAbiertos = ref(true)
const filtrosFormRef = ref<HTMLFormElement | null>(null)
const resultadosRef = ref<HTMLElement | null>(null)
const errorEdad = ref<string | null>(null)

const tabActiva = ref<PestanaAnuncios>('explorar')
const tablistRef = ref<HTMLElement | null>(null)
const anuncios = ref<AnuncioDTO[]>([])
const recomendados = ref<AnuncioRecomendadoDTO[]>([])
const cargandoRecomendados = ref(false)
const buscadosRecomendados = ref(false)
const errorRecomendados = ref<string | null>(null)
const anunciosGuardados = ref<AnuncioDTO[]>([])
const cargandoGuardados = ref(false)
const errorGuardados = ref<string | null>(null)
const guardandoId = ref<number | null>(null)
const hayMas = ref(false)
const cargando = ref(false)
const cargandoMas = ref(false)
const buscado = ref(false)
const error = ref<string | null>(null)
const contacto = ref<EstadoContacto | null>(null)

const misAnuncios = ref<AnuncioDTO[]>([])
const personajesPropios = ref<PersonajePropio[]>([])
const personajeSeleccionadoId = ref<number | null>(null)
const cargandoMisAnuncios = ref(false)
const errorMisAnuncios = ref<string | null>(null)

const perfilPersonajeId = ref<number | null>(null)
const perfilModalRef = ref<HTMLElement | null>(null)

const {
  categoriasDisponibles,
  errorCategorias,
  modalEditor,
  editor,
  errorEditor,
  guardando,
  confirmacionEliminar,
  aviso,
  abrirEditor,
  cerrarEditor,
  actualizarCampos,
  guardar,
  cambiarActivo,
  pedirEliminar,
  confirmarEliminar,
  cargarCategorias,
} = useGestionAnuncios({ recargar })

const filtrosActivos = computed(() => {
  const actuales = filtros.value
  let total = 0
  if (actuales.nombre.trim()) total++
  if (actuales.genero) total++
  if (actuales.raza.trim()) total++
  if (actuales.clase.trim()) total++
  if (edadNumero(actuales.edadMin) !== null) total++
  if (edadNumero(actuales.edadMax) !== null) total++
  total += actuales.categoriaIds.length
  if (actuales.soloOnline) total++
  if (actuales.tipoEscena) total++
  if (actuales.ritmo) total++
  if (actuales.formato) total++
  if (actuales.estadoRp) total++
  if (actuales.soloBuscandoRol) total++
  return total
})

const textoResultados = computed(() =>
  anuncios.value.length === 1
    ? '1 anuncio'
    : `${anuncios.value.length} anuncios`,
)

const anuncioResultados = computed(() => {
  if (cargando.value) return 'Cargando anuncios…'
  if (error.value || !buscado.value) return ''
  if (anuncios.value.length === 0) return 'No se encontraron anuncios con esos criterios.'
  return `${textoResultados.value} mostrados.${hayMas.value ? ' Hay más anuncios disponibles.' : ''}`
})

const misAnunciosFiltrados = computed(() =>
  misAnuncios.value.filter((anuncio) => anuncio.personajeId === personajeSeleccionadoId.value),
)

function validarEdad(): boolean {
  const min = edadNumero(filtros.value.edadMin)
  const max = edadNumero(filtros.value.edadMax)

  if (edadInvalida(filtros.value.edadMin) || edadInvalida(filtros.value.edadMax)) {
    errorEdad.value = 'Introduce edades enteras y no negativas.'
    return false
  }
  if (min !== null && max !== null && min > max) {
    errorEdad.value = 'La edad mínima no puede ser mayor que la edad máxima.'
    return false
  }

  errorEdad.value = null
  return true
}

async function revelarResultados() {
  await nextTick()
  const el = resultadosRef.value
  if (el && el.getBoundingClientRect().top > window.innerHeight) {
    el.scrollIntoView({ block: 'start' })
  }
}

/** Carga el primer lote: cualquier búsqueda reinicia los ids ya vistos. */
async function cargarAnuncios(revelar = false) {
  cargando.value = true
  error.value = null
  buscado.value = true
  anuncios.value = []
  hayMas.value = false

  try {
    const { data } = await anunciosApi.listar(filtros.value)
    anuncios.value = Array.isArray(data?.anuncios) ? [...data.anuncios] : []
    hayMas.value = data?.hayMas === true
    if (revelar) await revelarResultados()
  } catch {
    error.value = 'No pudimos completar la búsqueda. Revisa tu conexión e inténtalo de nuevo.'
  } finally {
    cargando.value = false
  }
}

async function buscar() {
  if (!validarEdad()) {
    filtrosAbiertos.value = true
    await enfocarPrimerError(filtrosFormRef.value)
    return
  }
  await cargarAnuncios(true)
}

async function cargarMas() {
  if (!hayMas.value || cargandoMas.value) return
  cargandoMas.value = true
  error.value = null

  try {
    const { data } = await anunciosApi.listar(filtros.value, idsExcluidos(anuncios.value))
    const lote = Array.isArray(data?.anuncios) ? data.anuncios : []
    const combinado = combinarLoteAnuncios(anuncios.value, lote, data?.hayMas === true)
    anuncios.value = combinado.anuncios
    hayMas.value = combinado.hayMas
  } catch (e) {
    error.value = mensajeErrorApi(e, 'No pudimos cargar más anuncios. Inténtalo de nuevo.')
  } finally {
    cargandoMas.value = false
  }
}

// `soloBuscandoRol` equivale a `estadoRp=BUSCANDO_ROL` en el backend.
function onCambiarEstadoRp() {
  if (filtros.value.estadoRp) filtros.value.soloBuscandoRol = false
}

function onCambiarSoloBuscandoRol() {
  if (filtros.value.soloBuscandoRol) filtros.value.estadoRp = ''
}

function limpiarFiltros() {
  filtros.value = filtrosAnunciosVacios()
  errorEdad.value = null
  void buscar()
}

async function cargarRecomendados() {
  cargandoRecomendados.value = true
  buscadosRecomendados.value = true
  errorRecomendados.value = null
  try {
    const { data } = await anunciosApi.recomendados(TAMANIO_LOTE)
    recomendados.value = normalizarRecomendados(data)
  } catch (e) {
    recomendados.value = []
    errorRecomendados.value = mensajeErrorApi(
      e,
      'No pudimos cargar las recomendaciones. Inténtalo de nuevo.',
    )
  } finally {
    cargandoRecomendados.value = false
  }
}

async function cargarMisAnuncios() {
  cargandoMisAnuncios.value = true
  errorMisAnuncios.value = null
  try {
    const { data } = await anunciosApi.mios()
    misAnuncios.value = Array.isArray(data) ? [...data] : []
  } catch {
    misAnuncios.value = []
    errorMisAnuncios.value = 'No pudimos cargar tus anuncios. Inténtalo de nuevo.'
  } finally {
    cargandoMisAnuncios.value = false
  }
}

async function cargarPersonajesPropios() {
  const userId = userStore.usuario.value?.id
  if (!userId) return

  try {
    const { data } = await api.get<unknown>(`/personajes/usuario/${userId}`, {
      params: { size: 100 },
    })
    const lista = data && typeof data === 'object' && 'content' in data
      ? (data as { content: unknown }).content
      : data
    personajesPropios.value = Array.isArray(lista)
      ? (lista as PersonajePropio[]).map((personaje) => ({
          idPersonaje: Number(personaje.idPersonaje),
          nombre: String(personaje.nombre ?? ''),
        }))
      : []
    if (!personajesPropios.value.some((p) => p.idPersonaje === personajeSeleccionadoId.value)) {
      personajeSeleccionadoId.value = personajesPropios.value[0]?.idPersonaje ?? null
    }
  } catch {
    errorMisAnuncios.value = 'No pudimos cargar tus personajes.'
  }
}

async function cargarGuardados() {
  cargandoGuardados.value = true
  errorGuardados.value = null
  try {
    const { data } = await anunciosApi.guardados()
    anunciosGuardados.value = Array.isArray(data) ? [...data] : []
  } catch {
    anunciosGuardados.value = []
    errorGuardados.value = 'No pudimos cargar tus anuncios guardados. Inténtalo de nuevo.'
  } finally {
    cargandoGuardados.value = false
  }
}

function actualizarEnListados(idAnuncio: number, cambios: Partial<AnuncioDTO>) {
  const actualizar = (lista: AnuncioDTO[]) =>
    lista.map((item) => (item.idAnuncio === idAnuncio ? { ...item, ...cambios } : item))
  anuncios.value = actualizar(anuncios.value)
  anunciosGuardados.value = actualizar(anunciosGuardados.value)
  misAnuncios.value = actualizar(misAnuncios.value)
  recomendados.value = recomendados.value.map((item) => ({
    ...item,
    anuncio: item.anuncio.idAnuncio === idAnuncio
      ? { ...item.anuncio, ...cambios }
      : item.anuncio,
  }))
}

async function toggleGuardado(anuncio: AnuncioDTO) {
  if (guardandoId.value !== null) return
  guardandoId.value = anuncio.idAnuncio
  try {
    const { data } = await anunciosApi.toggleGuardado(anuncio.idAnuncio)
    const guardado = data?.guardado === true
    actualizarEnListados(anuncio.idAnuncio, { guardado })
    if (guardado && !anunciosGuardados.value.some((item) => item.idAnuncio === anuncio.idAnuncio)) {
      anunciosGuardados.value = [{ ...anuncio, guardado }, ...anunciosGuardados.value]
    } else if (!guardado) {
      anunciosGuardados.value = anunciosGuardados.value.filter(
        (item) => item.idAnuncio !== anuncio.idAnuncio,
      )
    }
  } catch (e) {
    aviso.value = mensajeErrorApi(e, 'No pudimos actualizar tus guardados. Inténtalo de nuevo.')
  } finally {
    guardandoId.value = null
  }
}

function abrirContacto(anuncio: AnuncioDTO) {
  if (personajesPropios.value.length === 0) {
    aviso.value = 'Necesitas al menos un personaje para contactar con un anuncio.'
    return
  }
  contacto.value = {
    anuncio,
    personajeId: personajeSeleccionadoId.value ?? personajesPropios.value[0].idPersonaje,
    mensaje: '',
    error: null,
    enviando: false,
  }
}

async function enviarContacto() {
  const estado = contacto.value
  if (!estado || estado.enviando) return
  if (estado.personajeId === null) {
    estado.error = 'Selecciona el personaje con el que quieres escribir.'
    return
  }
  if (estado.mensaje.length > MAX_MENSAJE_CONTACTO) {
    estado.error = `El mensaje no puede superar ${MAX_MENSAJE_CONTACTO} caracteres.`
    return
  }

  estado.enviando = true
  estado.error = null
  try {
    const { data } = await anunciosApi.contactar(estado.anuncio.idAnuncio, {
      personajeId: estado.personajeId,
      mensaje: estado.mensaje.trim() || undefined,
    })
    actualizarEnListados(estado.anuncio.idAnuncio, {
      contactos: data?.contactos ?? estado.anuncio.contactos + 1,
    })
    contacto.value = null
    await router.push({
      path: '/chat',
      query: { dm: String(data?.personajeDestinoId ?? estado.anuncio.personajeId) },
    })
  } catch (e) {
    estado.error = mensajeErrorApi(e, 'No pudimos enviar el mensaje. Inténtalo de nuevo.')
  } finally {
    estado.enviando = false
  }
}

function enfocarPestana(indice: number) {
  void nextTick(() => {
    const pestana = tablistRef.value?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[indice]
    pestana?.focus()
  })
}

function seleccionarPestana(indice: number) {
  tabActiva.value = PESTANAS[indice].id
  enfocarPestana(indice)
  if (tabActiva.value === 'recomendados' && !buscadosRecomendados.value) {
    void cargarRecomendados()
  }
}

function onTeclaPestana(event: KeyboardEvent, indice: number) {
  const nuevo = indicePestanaParaTecla(event.key, indice, PESTANAS.length)
  if (nuevo === null) return
  event.preventDefault()
  seleccionarPestana(nuevo)
}

/** Recarga guiada por el composable de edición tras crear/editar/activar/borrar. */
async function recargar() {
  await Promise.all([cargarMisAnuncios(), cargarAnuncios()])
}

function abrirEditorDesdePanel(anuncio: AnuncioDTO | null = null) {
  const personajeId = anuncio?.personajeId ?? personajeSeleccionadoId.value
  if (personajeId === null) {
    aviso.value = 'Selecciona un personaje antes de crear el anuncio.'
    return
  }
  abrirEditor(personajeId, anuncio)
}

function activarDesdePanel(anuncio: AnuncioDTO, activo: boolean) {
  void cambiarActivo(anuncio, activo, misAnuncios.value)
}

function verPerfil(personajeId: number) {
  perfilPersonajeId.value = personajeId
  void nextTick(() => perfilModalRef.value?.focus())
}

function enviarMp(personajeId: number) {
  void router.push({ path: '/chat', query: { dm: String(personajeId) } })
}

onMounted(async () => {
  await userStore.cargarDesdeToken()
  await Promise.all([
    cargarCategorias(),
    cargarPersonajesPropios(),
    cargarMisAnuncios(),
    cargarGuardados(),
    cargarAnuncios(),
  ])
})
</script>

<template>
  <NavBar :logeado="true" />

  <main class="pl-page">
    <div class="container">
      <header class="pl-page-header">
        <span class="pl-kicker">Comunidad</span>
        <h1 class="pl-title">Anuncios RP</h1>
        <p class="pl-lead">
          Encuentra personajes para tu próxima historia por nombre, raza, clase, edad o categoría.
        </p>
      </header>

      <section v-show="tabActiva === 'explorar'" class="pl-card filtros-panel" aria-labelledby="filtros-titulo">
        <h2 id="filtros-titulo" class="visually-hidden">Filtros de anuncios</h2>

        <button
          type="button"
          class="filtros-toggle"
          :aria-expanded="filtrosAbiertos"
          aria-controls="anuncios-filtros-campos"
          @click="filtrosAbiertos = !filtrosAbiertos"
        >
          <span class="filtros-toggle__titulo">
            <i class="bi bi-funnel" aria-hidden="true"></i>
            Filtros
          </span>
          <span class="filtros-toggle__meta">
            <span v-if="filtrosActivos > 0" class="pl-status-pill pl-status-pill--neutral">
              {{ filtrosActivos }} {{ filtrosActivos === 1 ? 'activo' : 'activos' }}
            </span>
            <span>{{ filtrosAbiertos ? 'Ocultar' : 'Mostrar' }}</span>
            <i
              class="bi"
              :class="filtrosAbiertos ? 'bi-chevron-up' : 'bi-chevron-down'"
              aria-hidden="true"
            ></i>
          </span>
        </button>

        <form
          v-show="filtrosAbiertos"
          ref="filtrosFormRef"
          id="anuncios-filtros-campos"
          class="filtros-body"
          novalidate
          @submit.prevent="buscar()"
        >
          <div class="filtros-grid">
            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-nombre">Nombre del personaje</label>
              <input
                id="anuncio-filtro-nombre"
                v-model="filtros.nombre"
                type="search"
                class="form-control"
                placeholder="Ej.: Aelin, Geralt…"
                autocomplete="off"
                enterkeyhint="search"
              />
            </div>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-genero">Género</label>
              <select id="anuncio-filtro-genero" v-model="filtros.genero" class="form-select">
                <option value="">Cualquiera</option>
                <option v-for="genero in opcionesGenero" :key="genero" :value="genero">
                  {{ genero }}
                </option>
              </select>
            </div>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-raza">Raza</label>
              <input
                id="anuncio-filtro-raza"
                v-model="filtros.raza"
                type="text"
                class="form-control"
                placeholder="Ej.: Elfo, Humano…"
                autocomplete="off"
              />
            </div>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-clase">Clase</label>
              <input
                id="anuncio-filtro-clase"
                v-model="filtros.clase"
                type="text"
                class="form-control"
                placeholder="Ej.: Mago, Guerrero…"
                autocomplete="off"
              />
            </div>

            <div class="filtro">
              <span id="anuncio-filtro-edad-label" class="form-label d-block">Rango de edad</span>
              <div class="filtro-edad" role="group" aria-labelledby="anuncio-filtro-edad-label">
                <div>
                  <label for="anuncio-filtro-edad-min" class="visually-hidden">Edad mínima</label>
                  <input
                    id="anuncio-filtro-edad-min"
                    v-model.number="filtros.edadMin"
                    type="number"
                    class="form-control"
                    placeholder="Mín"
                    min="0"
                    inputmode="numeric"
                    :aria-invalid="errorEdad ? 'true' : undefined"
                    :aria-describedby="errorEdad ? 'anuncio-filtro-edad-error' : undefined"
                    @input="errorEdad = null"
                  />
                </div>
                <span class="filtro-edad__separador" aria-hidden="true">—</span>
                <div>
                  <label for="anuncio-filtro-edad-max" class="visually-hidden">Edad máxima</label>
                  <input
                    id="anuncio-filtro-edad-max"
                    v-model.number="filtros.edadMax"
                    type="number"
                    class="form-control"
                    placeholder="Máx"
                    min="0"
                    inputmode="numeric"
                    :aria-invalid="errorEdad ? 'true' : undefined"
                    :aria-describedby="errorEdad ? 'anuncio-filtro-edad-error' : undefined"
                    @input="errorEdad = null"
                  />
                </div>
              </div>
              <p v-if="errorEdad" id="anuncio-filtro-edad-error" class="pl-field__error" role="alert">
                <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
                {{ errorEdad }}
              </p>
            </div>

            <fieldset v-if="categoriasDisponibles.length > 0" class="filtro filtro-categorias">
              <legend class="form-label">Categorías del anuncio</legend>
              <p id="anuncio-categorias-hint" class="pl-field__hint">
                Selecciona varias: basta con que el anuncio tenga una de ellas.
              </p>
              <div class="filtro-categorias__lista" aria-describedby="anuncio-categorias-hint">
                <div v-for="categoria in categoriasDisponibles" :key="categoria.idCategoria">
                  <input
                    :id="`anuncio-filtro-categoria-${categoria.idCategoria}`"
                    v-model="filtros.categoriaIds"
                    type="checkbox"
                    :value="categoria.idCategoria"
                  />
                  <label :for="`anuncio-filtro-categoria-${categoria.idCategoria}`">
                    {{ categoria.nombre }}
                  </label>
                </div>
              </div>
            </fieldset>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-tipo-escena">Tipo de escena</label>
              <select
                id="anuncio-filtro-tipo-escena"
                v-model="filtros.tipoEscena"
                class="form-select"
              >
                <option v-for="opcion in opcionesTipoEscena" :key="opcion.value" :value="opcion.value">
                  {{ opcion.label }}
                </option>
              </select>
            </div>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-ritmo">Ritmo</label>
              <select id="anuncio-filtro-ritmo" v-model="filtros.ritmo" class="form-select">
                <option v-for="opcion in opcionesRitmo" :key="opcion.value" :value="opcion.value">
                  {{ opcion.label }}
                </option>
              </select>
            </div>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-formato">Formato</label>
              <select id="anuncio-filtro-formato" v-model="filtros.formato" class="form-select">
                <option v-for="opcion in opcionesFormato" :key="opcion.value" :value="opcion.value">
                  {{ opcion.label }}
                </option>
              </select>
            </div>

            <div class="filtro">
              <label class="form-label" for="anuncio-filtro-estado-rp">Estado RP</label>
              <select
                id="anuncio-filtro-estado-rp"
                v-model="filtros.estadoRp"
                class="form-select"
                @change="onCambiarEstadoRp"
              >
                <option value="">Cualquiera</option>
                <option v-for="opcion in opcionesEstadoRp" :key="opcion.value" :value="opcion.value">
                  {{ opcion.label }}
                </option>
              </select>
            </div>

            <div class="filtro">
              <span class="form-label d-block">Señal rápida</span>
              <div class="form-check form-switch">
                <input
                  id="anuncio-filtro-solo-buscando-rol"
                  v-model="filtros.soloBuscandoRol"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                  @change="onCambiarSoloBuscandoRol"
                />
                <label class="form-check-label" for="anuncio-filtro-solo-buscando-rol">
                  Solo buscando rol
                </label>
              </div>
            </div>

            <div class="filtro">
              <span class="form-label d-block">Presencia</span>
              <div class="form-check form-switch">
                <input
                  id="anuncio-filtro-solo-online"
                  v-model="filtros.soloOnline"
                  class="form-check-input"
                  type="checkbox"
                  role="switch"
                />
                <label class="form-check-label" for="anuncio-filtro-solo-online">
                  Solo conectados
                </label>
              </div>
            </div>
          </div>

          <p v-if="errorCategorias" class="filtros-nota">
            <i class="bi bi-info-circle" aria-hidden="true"></i>
            {{ errorCategorias }}
          </p>

          <div class="filtros-acciones">
            <button type="submit" class="pl-btn pl-btn--primary" :disabled="cargando">
              <span v-if="cargando" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
              <i v-else class="bi bi-search" aria-hidden="true"></i>
              {{ cargando ? 'Buscando…' : 'Buscar' }}
            </button>
            <button type="button" class="pl-btn pl-btn--ghost" :disabled="cargando" @click="limpiarFiltros">
              <i class="bi bi-x-circle" aria-hidden="true"></i>
              Limpiar filtros
            </button>
          </div>
        </form>
      </section>

      <div ref="tablistRef" class="anuncios-pestanas" role="tablist" aria-label="Anuncios RP">
        <button
          v-for="(pestana, indice) in PESTANAS"
          :id="`anuncios-tab-${pestana.id}`"
          :key="pestana.id"
          type="button"
          role="tab"
          class="anuncios-pestana"
          :class="{ 'is-active': tabActiva === pestana.id }"
          :aria-selected="tabActiva === pestana.id"
          :tabindex="tabActiva === pestana.id ? 0 : -1"
          :aria-controls="`anuncios-panel-${pestana.id}`"
          @click="seleccionarPestana(indice)"
          @keydown="onTeclaPestana($event, indice)"
        >
          <i :class="`bi ${pestana.icono}`" aria-hidden="true"></i>
          {{ pestana.etiqueta }}
          <span v-if="pestana.id === 'guardados'" class="pl-status-pill pl-status-pill--neutral">
            {{ anunciosGuardados.length }}
          </span>
        </button>
      </div>

      <div ref="resultadosRef" class="anuncios-resultados">
        <section
          v-if="tabActiva === 'explorar'"
          id="anuncios-panel-explorar"
          role="tabpanel"
          aria-labelledby="anuncios-tab-explorar"
          tabindex="0"
        >
          <p class="visually-hidden" role="status" aria-live="polite">{{ anuncioResultados }}</p>

          <div v-if="error" class="pl-alert pl-alert--danger" role="alert">
            <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
            <span>{{ error }}</span>
            <button type="button" class="pl-btn pl-btn--secondary pl-btn--sm" @click="buscar()">
              Reintentar
            </button>
          </div>

          <div v-else-if="cargando" class="anuncios-grid" aria-hidden="true">
            <div v-for="n in 9" :key="n" class="anuncio-esqueleto"></div>
          </div>

          <div v-else-if="!buscado" class="pl-empty-state">
            <span class="pl-empty-state__icon" aria-hidden="true"><i class="bi bi-megaphone"></i></span>
            <h2 class="pl-empty-state__title">Explora los anuncios</h2>
            <p>Ajusta los filtros para encontrar personajes con ganas de rolear.</p>
          </div>

          <div v-else-if="anuncios.length === 0" class="pl-empty-state">
            <span class="pl-empty-state__icon" aria-hidden="true"><i class="bi bi-search"></i></span>
            <h2 class="pl-empty-state__title">Sin anuncios</h2>
            <p>No hay anuncios que coincidan con esos filtros. Prueba con menos criterios.</p>
            <button type="button" class="pl-btn pl-btn--secondary" @click="limpiarFiltros">
              <i class="bi bi-x-circle" aria-hidden="true"></i>
              Limpiar filtros
            </button>
          </div>

          <template v-else>
            <p class="resultados-count">{{ textoResultados }}</p>
            <div class="anuncios-grid">
              <TarjetaAnuncio
                v-for="anuncio in anuncios"
                :key="anuncio.idAnuncio"
                :anuncio="anuncio"
                @ver-perfil="verPerfil"
                @enviar-mp="enviarMp"
                @guardar="toggleGuardado"
                @contactar="abrirContacto"
                @editar="abrirEditorDesdePanel($event)"
                @cambiar-activo="activarDesdePanel"
                @eliminar="pedirEliminar"
              />
            </div>

            <div v-if="hayMas" class="anuncios-mas">
              <button
                type="button"
                class="pl-btn pl-btn--secondary"
                :disabled="cargandoMas"
                @click="cargarMas()"
              >
                <span v-if="cargandoMas" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                <i v-else class="bi bi-arrow-down-circle" aria-hidden="true"></i>
                {{ cargandoMas ? 'Cargando…' : 'Ver más anuncios' }}
              </button>
            </div>
          </template>
        </section>

        <section
          v-else-if="tabActiva === 'recomendados'"
          id="anuncios-panel-recomendados"
          role="tabpanel"
          aria-labelledby="anuncios-tab-recomendados"
          tabindex="0"
        >
          <p class="visually-hidden" role="status" aria-live="polite">
            {{ cargandoRecomendados ? 'Cargando recomendaciones…' : `${recomendados.length} anuncios recomendados` }}
          </p>

          <div class="recomendados-cabecera">
            <div>
              <h2 class="pl-page-title pl-page-title--small">Anuncios para ti</h2>
              <p class="pl-lead">
                Sugerencias explicables basadas en tus anuncios y categorías; no es un ranking de personas.
              </p>
            </div>
            <button
              type="button"
              class="pl-btn pl-btn--secondary pl-btn--sm"
              :disabled="cargandoRecomendados"
              @click="cargarRecomendados()"
            >
              <i class="bi bi-arrow-clockwise" aria-hidden="true"></i>
              Actualizar
            </button>
          </div>

          <div v-if="errorRecomendados" class="pl-alert pl-alert--danger" role="alert">
            <i class="bi bi-exclamation-triangle" aria-hidden="true"></i>
            <span>{{ errorRecomendados }}</span>
            <button type="button" class="pl-btn pl-btn--secondary pl-btn--sm" @click="cargarRecomendados()">
              Reintentar
            </button>
          </div>

          <div v-else-if="cargandoRecomendados" class="anuncios-grid" aria-hidden="true">
            <div v-for="n in 3" :key="n" class="anuncio-esqueleto"></div>
          </div>

          <div v-else-if="recomendados.length === 0" class="pl-empty-state">
            <span class="pl-empty-state__icon" aria-hidden="true"><i class="bi bi-stars"></i></span>
            <h3 class="pl-empty-state__title">Sin recomendaciones por ahora</h3>
            <p>Cuando haya anuncios activos que encajen con tus preferencias, los verás aquí.</p>
            <button type="button" class="pl-btn pl-btn--secondary" @click="seleccionarPestana(0)">
              Explorar anuncios
            </button>
          </div>

          <div v-else class="anuncios-grid">
            <article
              v-for="recomendacion in recomendados"
              :key="recomendacion.anuncio.idAnuncio"
              class="recomendacion"
            >
              <TarjetaAnuncio
                :anuncio="recomendacion.anuncio"
                @ver-perfil="verPerfil"
                @enviar-mp="enviarMp"
                @guardar="toggleGuardado"
                @contactar="abrirContacto"
                @editar="abrirEditorDesdePanel($event)"
                @cambiar-activo="activarDesdePanel"
                @eliminar="pedirEliminar"
              />
              <div class="recomendacion__explicacion">
                <p class="recomendacion__afinidad">
                  <i class="bi bi-stars" aria-hidden="true"></i>
                  Afinidad {{ recomendacion.score }}/100
                </p>
                <ul v-if="recomendacion.razones.length > 0" class="recomendacion__razones">
                  <li v-for="razon in recomendacion.razones" :key="razon">
                    <i class="bi bi-check2" aria-hidden="true"></i>
                    {{ razon }}
                  </li>
                </ul>
                <p v-else class="recomendacion__sin-razones">Sin señales compartidas todavía.</p>
              </div>
            </article>
          </div>
        </section>

        <section
          v-else
          id="anuncios-panel-guardados"
          role="tabpanel"
          aria-labelledby="anuncios-tab-guardados"
          tabindex="0"
        >
          <p class="visually-hidden" role="status" aria-live="polite">
            {{ cargandoGuardados ? 'Cargando guardados…' : `${anunciosGuardados.length} anuncios guardados` }}
          </p>

          <div v-if="errorGuardados" class="pl-alert pl-alert--danger" role="alert">
            <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
            <span>{{ errorGuardados }}</span>
            <button type="button" class="pl-btn pl-btn--secondary pl-btn--sm" @click="cargarGuardados()">
              Reintentar
            </button>
          </div>

          <div v-else-if="cargandoGuardados" class="anuncios-grid" aria-hidden="true">
            <div v-for="n in 3" :key="n" class="anuncio-esqueleto"></div>
          </div>

          <div v-else-if="anunciosGuardados.length === 0" class="pl-empty-state">
            <span class="pl-empty-state__icon" aria-hidden="true"><i class="bi bi-bookmark"></i></span>
            <h2 class="pl-empty-state__title">Aún no guardas anuncios</h2>
            <p>Pulsa «Guardar» en cualquier anuncio para tenerlo a mano más tarde.</p>
            <button type="button" class="pl-btn pl-btn--secondary" @click="seleccionarPestana(0)">
              Explorar anuncios
            </button>
          </div>

          <div v-else class="anuncios-grid">
            <TarjetaAnuncio
              v-for="anuncio in anunciosGuardados"
              :key="anuncio.idAnuncio"
              :anuncio="anuncio"
              @ver-perfil="verPerfil"
              @enviar-mp="enviarMp"
              @guardar="toggleGuardado"
              @contactar="abrirContacto"
            />
          </div>
        </section>
      </div>

      <section class="pl-card anuncios-mios" aria-labelledby="mis-anuncios-titulo">
        <div class="anuncios-mios__cabecera">
          <div>
            <span class="pl-kicker">Tu contenido</span>
            <h2 id="mis-anuncios-titulo" class="pl-page-title pl-page-title--small">Mis anuncios</h2>
            <p class="pl-lead">Publica hasta 3 anuncios activos en total, repartidos entre tus personajes.</p>
          </div>
        </div>

        <div v-if="cargandoMisAnuncios" class="pl-empty-state pl-empty-state--compact" role="status">
          <div class="spinner-border text-primary" aria-hidden="true"></div>
          <span>Cargando tus anuncios…</span>
        </div>

        <div v-else-if="errorMisAnuncios" class="pl-alert pl-alert--danger" role="alert">
          <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>
          <span>{{ errorMisAnuncios }}</span>
          <button type="button" class="pl-btn pl-btn--secondary pl-btn--sm" @click="cargarMisAnuncios()">
            Reintentar
          </button>
        </div>

        <template v-else>
          <div class="anuncios-mios__barra">
            <div class="pl-field">
              <label class="form-label" for="mis-anuncios-personaje">Personaje</label>
              <select
                id="mis-anuncios-personaje"
                v-model.number="personajeSeleccionadoId"
                class="form-select"
              >
                <option v-if="personajesPropios.length === 0" :value="null">Sin personajes</option>
                <option
                  v-for="personaje in personajesPropios"
                  :key="personaje.idPersonaje"
                  :value="personaje.idPersonaje"
                >
                  {{ personaje.nombre }}
                </option>
              </select>
            </div>
            <button
              type="button"
              class="pl-btn pl-btn--primary"
              :disabled="personajeSeleccionadoId === null"
              @click="abrirEditorDesdePanel()"
            >
              <i class="bi bi-plus-circle" aria-hidden="true"></i>
              Nuevo anuncio
            </button>
          </div>

          <p class="pl-field__hint">
            Los anuncios nuevos se crean inactivos. Actívalos aquí o desde el perfil del personaje.
          </p>

          <div v-if="misAnunciosFiltrados.length === 0" class="pl-empty-state pl-empty-state--compact">
            <span class="pl-empty-state__icon" aria-hidden="true"><i class="bi bi-megaphone"></i></span>
            <p class="mb-0">Este personaje todavía no tiene anuncios.</p>
          </div>

          <div v-else class="anuncios-grid">
            <TarjetaAnuncio
              v-for="anuncio in misAnunciosFiltrados"
              :key="anuncio.idAnuncio"
              :anuncio="anuncio"
              :acciones-publicas="false"
              @editar="abrirEditorDesdePanel($event)"
              @cambiar-activo="activarDesdePanel"
              @eliminar="pedirEliminar"
            />
          </div>
        </template>
      </section>
    </div>
  </main>

  <Footer />

  <!-- Perfil en modal, con el mismo patrón que el chat -->
  <div
    v-if="perfilPersonajeId"
    ref="perfilModalRef"
    class="modal-backdrop-custom perfil-modal-full"
    role="dialog"
    aria-modal="true"
    aria-label="Perfil del personaje"
    tabindex="-1"
    @click.self="perfilPersonajeId = null"
    @keydown.esc="perfilPersonajeId = null"
  >
    <div class="perfil-modal-container">
      <PerfilPersonajeView
        :personaje-id="perfilPersonajeId"
        :modo-modal="true"
        @cerrar="perfilPersonajeId = null"
      />
    </div>
  </div>

  <ModalFormulario
    v-if="modalEditor"
    :titulo="modalEditor.anuncioId === null ? 'Nuevo anuncio' : 'Editar anuncio'"
    ancho="md"
    @cerrar="cerrarEditor"
  >
    <form novalidate @submit.prevent="guardar()">
      <div class="pl-field">
        <span class="form-label">Contenido <span class="text-danger" aria-hidden="true">*</span></span>
        <RichTextEditor
          v-model="editor.contenido"
          id="anuncio-editor-contenido"
          etiqueta="Contenido del anuncio"
        />
      </div>

      <fieldset class="pl-field">
        <legend class="form-label">Categorías (opcional)</legend>
        <p id="anuncio-editor-categorias-hint" class="pl-field__hint">
          Selecciona las que describan tu anuncio.
        </p>
        <div class="editor-categorias" aria-describedby="anuncio-editor-categorias-hint">
          <div v-for="categoria in categoriasDisponibles" :key="categoria.idCategoria">
            <input
              :id="`anuncio-editor-categoria-${categoria.idCategoria}`"
              v-model="editor.categoriaIds"
              type="checkbox"
              :value="categoria.idCategoria"
            />
            <label :for="`anuncio-editor-categoria-${categoria.idCategoria}`">
              {{ categoria.nombre }}
            </label>
          </div>
        </div>
      </fieldset>

      <CamposAnuncio :editor="editor" @actualizar="actualizarCampos" />

      <p v-if="errorEditor" class="pl-alert pl-alert--danger mb-0" role="alert">
        <i class="bi bi-exclamation-circle-fill" aria-hidden="true"></i>{{ errorEditor }}
      </p>

      <div class="pl-form-acciones">
        <button type="button" class="pl-btn pl-btn--secondary" @click="cerrarEditor">Cancelar</button>
        <button type="submit" class="pl-btn pl-btn--primary" :disabled="guardando">
          <span v-if="guardando" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          {{ guardando ? 'Guardando…' : 'Guardar anuncio' }}
        </button>
      </div>
    </form>
  </ModalFormulario>

  <ModalConfirmacion
    v-if="confirmacionEliminar"
    titulo="Eliminar anuncio"
    :mensaje="`¿Eliminar el anuncio de «${confirmacionEliminar.nombrePersonaje}»? Esta acción no se puede deshacer.`"
    boton-confirmar="Eliminar"
    :peligro="true"
    @confirmar="confirmarEliminar()"
    @cancelar="confirmacionEliminar = null"
  />

  <ModalFormulario
    v-if="contacto"
    :titulo="`Contactar con ${contacto.anuncio.nombrePersonaje}`"
    ancho="md"
    @cerrar="contacto = null"
  >
    <form novalidate @submit.prevent="enviarContacto()">
      <p class="pl-field__hint">
        Se enviará un mensaje inicial a «{{ contacto.anuncio.nombrePersonaje }}» desde el personaje
        que elijas, y se abrirá la conversación.
      </p>

      <div class="pl-field">
        <label class="form-label" for="anuncio-contacto-personaje">Tu personaje</label>
        <select
          id="anuncio-contacto-personaje"
          v-model.number="contacto.personajeId"
          class="form-select"
        >
          <option
            v-for="personaje in personajesPropios"
            :key="personaje.idPersonaje"
            :value="personaje.idPersonaje"
          >
            {{ personaje.nombre }}
          </option>
        </select>
      </div>

      <div class="pl-field">
        <label class="form-label" for="anuncio-contacto-mensaje">Mensaje (opcional)</label>
        <textarea
          id="anuncio-contacto-mensaje"
          v-model="contacto.mensaje"
          class="form-control"
          rows="3"
          :maxlength="MAX_MENSAJE_CONTACTO"
          :aria-invalid="contacto.error ? 'true' : undefined"
          :aria-describedby="contacto.error ? 'anuncio-contacto-error' : undefined"
          @input="contacto.error = null"
        ></textarea>
        <p class="pl-field__hint">Hasta {{ MAX_MENSAJE_CONTACTO }} caracteres.</p>
      </div>

      <p
        v-if="contacto.error"
        id="anuncio-contacto-error"
        class="pl-field__error"
        role="alert"
      >
        <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
        {{ contacto.error }}
      </p>

      <div class="pl-form-acciones">
        <button type="button" class="pl-btn pl-btn--secondary" @click="contacto = null">
          Cancelar
        </button>
        <button type="submit" class="pl-btn pl-btn--primary" :disabled="contacto.enviando">
          <span v-if="contacto.enviando" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          <i v-else class="bi bi-send" aria-hidden="true"></i>
          {{ contacto.enviando ? 'Enviando…' : 'Enviar y abrir chat' }}
        </button>
      </div>
    </form>
  </ModalFormulario>

  <ModalAviso v-if="aviso" :mensaje="aviso" @cerrar="aviso = null" />
</template>

<style scoped>
.filtros-panel {
  margin-bottom: 1.5rem;
  overflow: hidden;
}

.filtros-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  min-height: 52px;
  padding: 0.85rem 1.15rem;
  border: 0;
  background: none;
  color: var(--pl-ink);
  font-size: 0.95rem;
  font-weight: 750;
  text-align: left;
  cursor: pointer;
  transition: background var(--pl-duration-fast) var(--pl-ease-standard);
}

.filtros-toggle:hover {
  background: var(--pl-surface-soft);
}

.filtros-toggle__titulo,
.filtros-toggle__meta {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.filtros-toggle__titulo i {
  color: var(--pl-primary-ink);
}

.filtros-toggle__meta {
  color: var(--pl-muted);
  font-size: 0.82rem;
  font-weight: 650;
}

.filtros-body {
  padding: 0 1.15rem 1.15rem;
  border-top: 1px solid var(--pl-border);
}

.filtros-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: 1rem 1.25rem;
  padding-top: 1.15rem;
}

.filtro .form-label,
.filtro legend.form-label {
  margin-bottom: 0.35rem;
  font-size: 0.85rem;
  font-weight: 700;
}

.filtro-edad {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.filtro-edad > div {
  flex: 1 1 0;
  min-width: 0;
}

.filtro-edad__separador {
  color: var(--pl-muted);
}

.filtro-categorias {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.filtro-categorias legend {
  float: none;
  width: 100%;
}

.filtro-categorias__lista,
.editor-categorias {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem 0.85rem;
  max-height: 12rem;
  overflow-y: auto;
  padding: 0.6rem 0.75rem;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface-soft);
}

.filtro-categorias__lista > div,
.editor-categorias > div {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  min-height: 24px;
  font-size: 0.85rem;
}

.filtro-categorias__lista label,
.editor-categorias label {
  margin: 0;
  color: var(--pl-ink);
  cursor: pointer;
}

.filtros-nota {
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
  margin: 0.9rem 0 0;
  color: var(--pl-muted);
  font-size: 0.84rem;
}

.filtros-acciones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1.25rem;
}

.anuncios-pestanas {
  display: flex;
  gap: 0.3rem;
  margin-bottom: 1.25rem;
  padding: 0.4rem;
  overflow-x: auto;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow-sm);
}

.anuncios-pestana {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  gap: 0.45rem;
  min-height: 44px;
  padding: 0.6rem 0.9rem;
  border: 1px solid transparent;
  border-radius: var(--pl-radius-md);
  color: var(--pl-muted);
  background: transparent;
  font-size: 0.9rem;
  font-weight: 700;
  white-space: nowrap;
  transition: background var(--pl-duration-fast) var(--pl-ease-standard), color var(--pl-duration-fast) var(--pl-ease-standard), border-color var(--pl-duration-fast) var(--pl-ease-standard);
}

.anuncios-pestana:hover {
  color: var(--pl-ink);
  background: var(--pl-surface-soft);
}

.anuncios-pestana.is-active {
  color: var(--pl-primary-ink);
  background: rgba(var(--pl-primary-rgb), 0.1);
  border-color: rgba(var(--pl-primary-rgb), 0.22);
}

.anuncios-resultados {
  scroll-margin-top: 88px;
}

.anuncios-resultados > section:focus-visible {
  outline: 3px solid rgba(var(--pl-primary-rgb), 0.24);
  outline-offset: 3px;
}

.resultados-count {
  margin: 0 0 1rem;
  color: var(--pl-muted);
  font-size: 0.9rem;
  font-weight: 650;
}

.anuncios-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
  gap: 1.25rem;
  align-items: stretch;
}

.anuncio-esqueleto {
  min-height: 260px;
  border-radius: var(--pl-radius-lg);
  background: linear-gradient(
    100deg,
    var(--pl-surface-soft) 30%,
    var(--pl-surface) 50%,
    var(--pl-surface-soft) 70%
  );
  background-size: 200% 100%;
  box-shadow: inset 0 0 0 1px var(--pl-border);
  animation: anuncio-esqueleto 1.4s ease-in-out infinite;
}

@keyframes anuncio-esqueleto {
  to {
    background-position: -200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .anuncio-esqueleto {
    animation: none;
  }
}

.anuncios-mas {
  display: flex;
  justify-content: center;
  margin-top: 1.5rem;
}

.recomendados-cabecera {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.recomendados-cabecera .pl-lead {
  margin-bottom: 0;
}

.recomendacion {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.recomendacion > :deep(.anuncio-card) {
  flex: 1 1 auto;
  margin: 0;
}

.recomendacion__explicacion {
  margin-top: 0.55rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid var(--pl-border);
  border-radius: var(--pl-radius-md);
  background: var(--pl-surface-soft);
  font-size: 0.82rem;
}

.recomendacion__afinidad {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  color: var(--pl-primary-ink);
  font-weight: 750;
}

.recomendacion__razones {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.85rem;
  margin: 0.45rem 0 0;
  padding: 0;
  list-style: none;
  color: var(--pl-muted);
}

.recomendacion__razones li {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
}

.recomendacion__razones i {
  color: var(--pl-primary-ink);
}

.recomendacion__sin-razones {
  margin: 0.4rem 0 0;
  color: var(--pl-muted);
}

.anuncios-mios {
  margin-top: 2.5rem;
  padding: 1.35rem;
}

.anuncios-mios__cabecera {
  margin-bottom: 1rem;
}

.anuncios-mios__cabecera .pl-page-title {
  margin-bottom: 0.35rem;
}

.anuncios-mios__barra {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.85rem;
  margin-bottom: 0.4rem;
}

.anuncios-mios__barra .pl-field {
  flex: 1 1 240px;
  margin-bottom: 0;
}

.anuncios-mios .pl-alert {
  align-items: center;
}

.anuncios-mios .pl-alert button {
  margin-left: auto;
}

.perfil-modal-full {
  position: fixed;
  z-index: 1080;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.5rem;
}

.perfil-modal-container {
  display: flex;
  flex-direction: column;
  width: min(100%, 1100px);
  max-height: calc(100vh - 3rem);
  overflow: hidden;
  border-radius: var(--pl-radius-lg);
  background: var(--pl-surface);
  box-shadow: var(--pl-shadow-lg);
}

@media (max-width: 575.98px) {
  .filtros-acciones {
    flex-direction: column;
  }

  .filtros-acciones .pl-btn {
    width: 100%;
  }

  .perfil-modal-full {
    padding: 0;
  }

  .perfil-modal-container {
    max-height: 100vh;
    border-radius: 0;
  }
}
</style>
