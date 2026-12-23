import { describe, expect, it } from 'vitest'
import {
  combinarLoteAnuncios,
  contenidoPlano,
  datosOpcionalesDesdeEditor,
  editorAnuncioVacio,
  editorDesdeAnuncio,
  edadInvalida,
  filtrosAnunciosVacios,
  idsExcluidos,
  idsNumericos,
  mapearFiltrosAParams,
  normalizarRecomendados,
  serializarParamsAnuncios,
  validarCamposOpcionales,
  MAX_BUSCO,
  MAX_DISPONIBILIDAD,
  MAX_EXCLUIDOS,
  MAX_ZONA_HORARIA,
  TAMANIO_LOTE,
  type AnuncioDTO,
  type FiltrosAnuncios,
} from './anuncios'

function anuncio(idAnuncio: number): AnuncioDTO {
  return {
    idAnuncio,
    contenido: '<p>Anuncio</p>',
    activo: true,
    fechaCreacion: '2026-11-25T10:00:00Z',
    personajeId: idAnuncio + 100,
    nombrePersonaje: `Personaje ${idAnuncio}`,
    avatarPersonaje: null,
    genero: null,
    raza: null,
    clase: null,
    edadPersonaje: null,
    online: true,
    usuarioId: 1,
    tipoEscena: null,
    ritmo: null,
    formato: null,
    busco: null,
    disponibilidad: null,
    zonaHoraria: null,
    guardado: false,
    contactos: 0,
    categorias: [],
  }
}

function filtros(parciales: Partial<FiltrosAnuncios> = {}): FiltrosAnuncios {
  return { ...filtrosAnunciosVacios(), ...parciales }
}

describe('anuncios (utilidades puras)', () => {
  describe('filtrosAnunciosVacios', () => {
    it('activa «solo conectados» por defecto y deja vacíos los filtros F12/F13', () => {
      expect(filtrosAnunciosVacios()).toEqual({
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
      })
    })
  })

  describe('idsNumericos', () => {
    it('acepta números y cadenas numéricas, sin duplicados ni valores inválidos', () => {
      expect(idsNumericos([1, '2', 2, ' 3 ', 0, -4, 'abc', null, undefined, '', true, 1.5])).toEqual([1, 2, 3])
    })

    it('devuelve una lista vacía si no recibe un array', () => {
      expect(idsNumericos(null)).toEqual([])
      expect(idsNumericos(undefined)).toEqual([])
      expect(idsNumericos('1,2' as unknown as number[])).toEqual([])
    })
  })

  describe('edadInvalida', () => {
    it('acepta edades enteras no negativas y excluye las demás', () => {
      expect(edadInvalida('')).toBe(false)
      expect(edadInvalida(null)).toBe(false)
      expect(edadInvalida(0)).toBe(false)
      expect(edadInvalida(' 18 ')).toBe(false)
      expect(edadInvalida(-1)).toBe(true)
      expect(edadInvalida(1.5)).toBe(true)
      expect(edadInvalida('abc')).toBe(true)
    })
  })

  describe('mapearFiltrosAParams', () => {
    it('omite los filtros vacíos y mantiene el tamaño del lote', () => {
      expect(mapearFiltrosAParams(filtros())).toEqual({
        size: TAMANIO_LOTE,
        soloOnline: true,
      })
    })

    it('recorta el texto, convierte la edad y envía las categorías como lista', () => {
      const params = mapearFiltrosAParams(
        filtros({
          nombre: '  Aelin  ',
          genero: 'Femenino',
          raza: 'Elfo',
          clase: 'Maga',
          edadMin: '18',
          edadMax: 120,
          categoriaIds: [3, '5' as unknown as number, 3],
          soloOnline: false,
        }),
      )

      expect(params).toEqual({
        size: TAMANIO_LOTE,
        nombre: 'Aelin',
        genero: 'Femenino',
        raza: 'Elfo',
        clase: 'Maga',
        edadMin: 18,
        edadMax: 120,
        categoriaIds: [3, 5],
      })
    })

    it('envía los filtros estructurados F12 solo cuando son válidos', () => {
      const params = mapearFiltrosAParams(
        filtros({
          tipoEscena: 'CAMPANA',
          ritmo: 'LENTO',
          formato: 'VOZ',
        }),
      )
      expect(params).toMatchObject({
        tipoEscena: 'CAMPANA',
        ritmo: 'LENTO',
        formato: 'VOZ',
      })

      const invalidos = mapearFiltrosAParams(
        filtros({
          tipoEscena: 'OTRO' as unknown as 'ONE_SHOT',
          ritmo: '' ,
          formato: 'VOZ',
        }),
      )
      expect(invalidos).not.toHaveProperty('tipoEscena')
      expect(invalidos).not.toHaveProperty('ritmo')
      expect(invalidos.formato).toBe('VOZ')
    })

    it('añade estadoRp y soloBuscandoRol solo cuando son válidos', () => {
      expect(mapearFiltrosAParams(filtros({
        estadoRp: 'EN_ESCENA',
        soloBuscandoRol: true,
      }))).toMatchObject({ estadoRp: 'EN_ESCENA', soloBuscandoRol: true })

      const invalido = mapearFiltrosAParams(filtros({
        estadoRp: 'DESCONOCIDO' as unknown as 'DISPONIBLE',
      }))
      expect(invalido).not.toHaveProperty('estadoRp')
      expect(invalido).not.toHaveProperty('soloBuscandoRol')
    })

    it('añade los ids ya vistos como lista segura y recortada', () => {
      const params = mapearFiltrosAParams(
        filtros(),
        [1, '2', 3.5, 'x', 1, ...Array.from({ length: 110 }, (_, i) => i + 10)],
      )

      expect(params.excluirIds).toHaveLength(MAX_EXCLUIDOS)
      expect(params.excluirIds).toEqual(
        expect.arrayContaining([1, 2]),
      )
      expect(Array.isArray(params.excluirIds)).toBe(true)
    })

    it('permite cambiar el tamaño del lote', () => {
      expect(mapearFiltrosAParams(filtros(), [], 9).size).toBe(9)
    })
  })

  describe('serializarParamsAnuncios', () => {
    it('repite la clave de las listas, sin los corchetes que añade Axios', () => {
      const params = mapearFiltrosAParams(
        filtros({ categoriaIds: [1, 2], tipoEscena: 'CASUAL' }),
        [7, 8],
      )
      const query = serializarParamsAnuncios(params)

      expect(query).toContain('categoriaIds=1&categoriaIds=2')
      expect(query).toContain('excluirIds=7&excluirIds=8')
      expect(query).toContain('tipoEscena=CASUAL')
      expect(query).not.toContain('%5B%5D')
      expect(query).toContain('soloOnline=true')
      expect(query).toContain('size=9')
    })
  })

  describe('combinarLoteAnuncios', () => {
    it('concatena sin repetir y devuelve los ids acumulados', () => {
      const actuales = [anuncio(1), anuncio(2)]
      const resultado = combinarLoteAnuncios(actuales, [anuncio(2), anuncio(3)], true)

      expect(resultado.anuncios.map((a) => a.idAnuncio)).toEqual([1, 2, 3])
      expect(resultado.idsVistos).toEqual([1, 2, 3])
      expect(resultado.hayMas).toBe(true)
      expect(actuales.map((a) => a.idAnuncio)).toEqual([1, 2])
    })

    it('apaga «Ver más» cuando el lote no aporta anuncios nuevos', () => {
      const resultado = combinarLoteAnuncios([anuncio(1)], [anuncio(1)], true)
      expect(resultado.hayMas).toBe(false)
      expect(resultado.anuncios).toHaveLength(1)
    })

    it('respeta hayMas=false del backend', () => {
      const resultado = combinarLoteAnuncios([], [anuncio(7)], false)
      expect(resultado.hayMas).toBe(false)
      expect(idsExcluidos(resultado.anuncios)).toEqual([7])
    })
  })

  describe('campos opcionales del editor F12', () => {
    it('nace vacío y se rellena desde un anuncio existente', () => {
      expect(editorAnuncioVacio()).toEqual({
        tipoEscena: '',
        ritmo: '',
        formato: '',
        busco: '',
        disponibilidad: '',
        zonaHoraria: '',
      })
      const base = {
        ...anuncio(1),
        tipoEscena: 'ONE_SHOT' as const,
        ritmo: 'RAPIDO' as const,
        formato: 'CHAT' as const,
        busco: 'Compañeros',
        disponibilidad: 'Tardes',
        zonaHoraria: 'CET',
      }
      expect(editorDesdeAnuncio(base)).toEqual({
        tipoEscena: 'ONE_SHOT',
        ritmo: 'RAPIDO',
        formato: 'CHAT',
        busco: 'Compañeros',
        disponibilidad: 'Tardes',
        zonaHoraria: 'CET',
      })
    })

    it('normaliza los campos vacíos a null y recorta espacios', () => {
      expect(datosOpcionalesDesdeEditor(editorAnuncioVacio())).toEqual({
        tipoEscena: null,
        ritmo: null,
        formato: null,
        busco: null,
        disponibilidad: null,
        zonaHoraria: null,
      })
      expect(datosOpcionalesDesdeEditor({
        tipoEscena: 'CASUAL',
        ritmo: '',
        formato: 'TEXTO',
        busco: '  Alguien para explorar  ',
        disponibilidad: '   ',
        zonaHoraria: 'UTC+2',
      })).toEqual({
        tipoEscena: 'CASUAL',
        ritmo: null,
        formato: 'TEXTO',
        busco: 'Alguien para explorar',
        disponibilidad: null,
        zonaHoraria: 'UTC+2',
      })
    })

    it('rechaza enum inválido o textos que superen los límites', () => {
      expect(validarCamposOpcionales(editorAnuncioVacio())).toBeNull()
      expect(validarCamposOpcionales({
        ...editorAnuncioVacio(),
        tipoEscena: 'INVALIDO' as unknown as 'ONE_SHOT',
      })).toContain('tipo de escena')
      expect(validarCamposOpcionales({
        ...editorAnuncioVacio(),
        busco: 'a'.repeat(MAX_BUSCO + 1),
      })).toContain(`${MAX_BUSCO}`)
      expect(validarCamposOpcionales({
        ...editorAnuncioVacio(),
        disponibilidad: 'a'.repeat(MAX_DISPONIBILIDAD + 1),
      })).toContain(`${MAX_DISPONIBILIDAD}`)
      expect(validarCamposOpcionales({
        ...editorAnuncioVacio(),
        zonaHoraria: 'a'.repeat(MAX_ZONA_HORARIA + 1),
      })).toContain(`${MAX_ZONA_HORARIA}`)
    })
  })

  it('extrae texto plano del HTML del editor para validarlo', () => {
    expect(contenidoPlano('<p>   Hola <strong>mundo</strong>&nbsp;</p>')).toBe('Hola mundo')
    expect(contenidoPlano('<p><br></p>')).toBe('')
  })

  describe('normalizarRecomendados (F14)', () => {
    it('ordena por afinidad, acota el score y limpia razones', () => {
      const resultado = normalizarRecomendados([
        { anuncio: anuncio(1), score: 20, razones: ['  En línea  ', '', 'En línea'] },
        { anuncio: anuncio(2), score: 140, razones: ['Coincidís en Fantasía'] },
        { anuncio: anuncio(3), score: -10, razones: null },
        { anuncio: null, score: 90, razones: ['Inválido'] },
        { anuncio: anuncio(2), score: 99, razones: ['Duplicado'] },
      ])
      expect(resultado.map((r) => r.anuncio.idAnuncio)).toEqual([2, 1, 3])
      expect(resultado[0].score).toBe(100)
      expect(resultado[0].razones).toEqual(['Coincidís en Fantasía'])
      expect(resultado[1].score).toBe(20)
      expect(resultado[1].razones).toEqual(['En línea'])
      expect(resultado[2].score).toBe(0)
      expect(resultado[2].razones).toEqual([])
    })

    it('devuelve una lista vacía si la respuesta no es un array', () => {
      expect(normalizarRecomendados(null)).toEqual([])
      expect(normalizarRecomendados({ anuncios: [] })).toEqual([])
    })
  })
})
