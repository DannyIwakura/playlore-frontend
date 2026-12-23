<script setup lang="ts">
import { useId } from 'vue'
import {
  MAX_BUSCO,
  MAX_DISPONIBILIDAD,
  MAX_ZONA_HORARIA,
  opcionesFormato,
  opcionesRitmo,
  opcionesTipoEscena,
  type EditorAnuncio,
} from '../pages/Anuncios/anuncios'

/** Campos opcionales compartidos por el alta y la edición de anuncios RP. */
defineProps<{
  editor: EditorAnuncio
}>()

const emit = defineEmits<{
  actualizar: [cambios: Partial<EditorAnuncio>]
}>()

const uid = useId()
const id = (campo: string) => `${uid}-${campo}`

function onChange(campo: keyof EditorAnuncio, evento: Event) {
  const valor = (evento.target as HTMLInputElement | HTMLSelectElement).value
  emit('actualizar', { [campo]: valor } as Partial<EditorAnuncio>)
}
</script>

<template>
  <fieldset class="pl-field campos-anuncio">
    <legend class="form-label">Detalles de la escena (opcional)</legend>
    <p :id="id('hint')" class="pl-field__hint">
      Ayuda a que otras personas encuentren tu anuncio. Puedes dejarlo en blanco.
    </p>

    <div class="campos-anuncio__grid" :aria-describedby="id('hint')">
      <div class="pl-field campos-anuncio__campo">
        <label class="form-label" :for="id('tipo-escena')">Tipo de escena</label>
        <select
          :id="id('tipo-escena')"
          :value="editor.tipoEscena"
          class="form-select"
          name="tipoEscena"
          @change="onChange('tipoEscena', $event)"
        >
          <option v-for="opcion in opcionesTipoEscena" :key="opcion.value" :value="opcion.value">
            {{ opcion.label }}
          </option>
        </select>
      </div>

      <div class="pl-field campos-anuncio__campo">
        <label class="form-label" :for="id('ritmo')">Ritmo</label>
        <select
          :id="id('ritmo')"
          :value="editor.ritmo"
          class="form-select"
          name="ritmo"
          @change="onChange('ritmo', $event)"
        >
          <option v-for="opcion in opcionesRitmo" :key="opcion.value" :value="opcion.value">
            {{ opcion.label }}
          </option>
        </select>
      </div>

      <div class="pl-field campos-anuncio__campo">
        <label class="form-label" :for="id('formato')">Formato</label>
        <select
          :id="id('formato')"
          :value="editor.formato"
          class="form-select"
          name="formato"
          @change="onChange('formato', $event)"
        >
          <option v-for="opcion in opcionesFormato" :key="opcion.value" :value="opcion.value">
            {{ opcion.label }}
          </option>
        </select>
      </div>

      <div class="pl-field campos-anuncio__campo">
        <label class="form-label" :for="id('busco')">¿Qué buscas?</label>
        <input
          :id="id('busco')"
          :value="editor.busco"
          class="form-control"
          type="text"
          name="busco"
          :maxlength="MAX_BUSCO"
          placeholder="Ej.: un compañero de viaje, rivales, romance…"
          autocomplete="off"
          @input="onChange('busco', $event)"
        />
      </div>

      <div class="pl-field campos-anuncio__campo">
        <label class="form-label" :for="id('disponibilidad')">Disponibilidad</label>
        <input
          :id="id('disponibilidad')"
          :value="editor.disponibilidad"
          class="form-control"
          type="text"
          name="disponibilidad"
          :maxlength="MAX_DISPONIBILIDAD"
          placeholder="Ej.: tardes entre semana, fines de semana…"
          autocomplete="off"
          @input="onChange('disponibilidad', $event)"
        />
      </div>

      <div class="pl-field campos-anuncio__campo">
        <label class="form-label" :for="id('zona-horaria')">Zona horaria</label>
        <input
          :id="id('zona-horaria')"
          :value="editor.zonaHoraria"
          class="form-control"
          type="text"
          name="zonaHoraria"
          :maxlength="MAX_ZONA_HORARIA"
          placeholder="Ej.: CET (UTC+1)"
          autocomplete="off"
          @input="onChange('zonaHoraria', $event)"
        />
      </div>
    </div>
  </fieldset>
</template>

<style scoped>
.campos-anuncio {
  min-width: 0;
  padding: 0;
  border: 0;
}

.campos-anuncio legend {
  float: none;
  width: 100%;
}

.campos-anuncio__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
  gap: 0.55rem 0.85rem;
}

.campos-anuncio__campo {
  margin-bottom: 0;
}

.campos-anuncio__campo .form-label {
  margin-bottom: 0.3rem;
  font-size: 0.85rem;
  font-weight: 700;
}
</style>
