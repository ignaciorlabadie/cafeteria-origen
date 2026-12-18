import { describe, expect, it } from 'vitest'

/**
 * Código fuente del menú (sin los tests), leído como texto por Vite.
 * Las claves son rutas relativas a este archivo: `../../api/graphql.ts`.
 */
const fuentes = Object.entries(
  import.meta.glob<string>('../../**/*.{ts,tsx}', {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
).filter(([ruta]) => !ruta.startsWith('../../test/'))

describe('código fuente del menú', () => {
  it('CA-7: lee los archivos de src (control del propio test)', () => {
    const rutas = fuentes.map(([ruta]) => ruta)

    expect(rutas).toContain('../../App.tsx')
    expect(rutas).toContain('../../api/cliente.ts')
  })

  it('CA-7: el único archivo que llama a fetch( es src/api/graphql.ts', () => {
    const conFetch = fuentes
      .filter(([, texto]) => /\bfetch\(/.test(texto))
      .map(([ruta]) => ruta)

    expect(conFetch).toEqual(['../../api/graphql.ts'])
  })

  it('CA-7: ningún archivo usa dangerouslySetInnerHTML ni innerHTML', () => {
    const inseguros = fuentes
      .filter(([, texto]) => /dangerouslySetInnerHTML|innerHTML/.test(texto))
      .map(([ruta]) => ruta)

    expect(inseguros).toEqual([])
  })
})
