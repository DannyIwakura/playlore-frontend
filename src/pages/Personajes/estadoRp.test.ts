import { describe, expect, it } from 'vitest'
import {
  claseEstadoRp,
  esEstadoRpValido,
  etiquetasEstadoRp,
  estadoRpEfectivo,
  MAX_MENSAJE_ESTADO_RP,
  mensajeEstadoRpDesdeEditor,
  textoPlanoEstadoRp,
  validarMensajeEstadoRp,
} from './estadoRp'

describe('estadoRp (F13)', () => {
  it('trata los valores heredados null o desconocidos como DISPONIBLE', () => {
    expect(estadoRpEfectivo(null)).toBe('DISPONIBLE')
    expect(estadoRpEfectivo(undefined)).toBe('DISPONIBLE')
    expect(estadoRpEfectivo('NO_MOLESTAR')).toBe('NO_MOLESTAR')
    expect(esEstadoRpValido('BUSCANDO_ROL')).toBe(true)
    expect(esEstadoRpValido('OTRO')).toBe(false)
  })

  it('ofrece etiqueta y variante visual para los cinco estados', () => {
    for (const estado of Object.keys(etiquetasEstadoRp) as (keyof typeof etiquetasEstadoRp)[]) {
      expect(etiquetasEstadoRp[estado]).toBeTruthy()
      expect(claseEstadoRp(estado)).toMatch(/^pl-status-pill--/)
    }
  })

  it('convierte HTML a texto plano y recorta espacios', () => {
    expect(textoPlanoEstadoRp('<p>  Buscando <b>compañeros</b>&nbsp;de viaje  </p>'))
      .toBe('Buscando compañeros de viaje')
    expect(textoPlanoEstadoRp('A &amp; B &lt;3')).toBe('A & B <3')
  })

  it('valida el límite de 140 caracteres y devuelve null para mensajes vacíos', () => {
    expect(validarMensajeEstadoRp('a'.repeat(MAX_MENSAJE_ESTADO_RP))).toBeNull()
    expect(validarMensajeEstadoRp('a'.repeat(MAX_MENSAJE_ESTADO_RP + 1)))
      .toContain(String(MAX_MENSAJE_ESTADO_RP))
    expect(mensajeEstadoRpDesdeEditor('   <p></p>  ')).toBeNull()
    expect(mensajeEstadoRpDesdeEditor('  Buscando rol  ')).toBe('Buscando rol')
  })
})
