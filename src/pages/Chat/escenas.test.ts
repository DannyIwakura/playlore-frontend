import { describe, expect, it } from 'vitest'
import {
  formatoExpiracionEscena,
  MAX_GANCHO,
  MAX_MENSAJE_UNION,
  opcionesEscenaDuracion,
  textoPlanoGancho,
  validarGancho,
} from './escenas'

describe('escenas (F15)', () => {
  it('sanea el gancho a texto plano y valida el límite de 140 caracteres', () => {
    expect(textoPlanoGancho('<p>  Buscamos <b>compañeros</b>&nbsp;de viaje  </p>'))
      .toBe('Buscamos compañeros de viaje')
    expect(validarGancho('a'.repeat(MAX_GANCHO))).toBeNull()
    expect(validarGancho('a'.repeat(MAX_GANCHO + 1))).toContain(String(MAX_GANCHO))
    expect(MAX_MENSAJE_UNION).toBe(500)
  })

  it('ofrece las cinco duraciones admitidas por el backend', () => {
    expect(opcionesEscenaDuracion.map((o) => o.value)).toEqual([
      '1H', '24H', '7D', '30D', 'INDEFINIDA',
    ])
  })

  it('formatea la expiración y muestra «Sin caducidad» cuando no hay fecha', () => {
    expect(formatoExpiracionEscena(null)).toBe('Sin caducidad')
    expect(formatoExpiracionEscena('no-es-fecha')).toBe('Sin caducidad')
    expect(formatoExpiracionEscena('2026-12-24T18:30:00Z')).toMatch(/^Hasta /)
  })
})
