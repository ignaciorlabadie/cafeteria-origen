import type { CodegenConfig } from '@graphql-codegen/cli';

/**
 * GraphQL Code Generator (spec 001, D6).
 *
 * El SDL es la única fuente de verdad: los tipos de los resolvers se generan
 * desde acá con `npm run codegen` y el archivo generado se versiona. CI
 * verifica que regenerarlo no produzca diferencias.
 */
const config: CodegenConfig = {
  schema: ['src/graphql/schema.graphql', 'src/graphql/schema.test.graphql'],
  generates: {
    'src/graphql/generated/tipos.ts': {
      plugins: ['typescript', 'typescript-resolvers'],
      config: {
        // Contexto de cada petición (usuario de la sesión y loaders).
        contextType: '../contexto#Contexto',
        // `yo` devuelve el usuario de la sesión; `Resena`, la fila de `comentarios` (spec 007).
        mappers: { Usuario: '../../tipos#UsuarioSesion', Resena: '../../tipos#Comentario', Producto: '../../tipos#ProductoConPrecio', Pedido: '../../tipos#PedidoFila', ItemPedido: '../../tipos#ItemFila', Mesa: '../../tipos#MesaFila' },
        // Enums como uniones de texto ('ADMIN' | 'BARISTA' ...), sin enums de TS.
        enumsAsTypes: true,
        useTypeImports: true,
        strictScalars: true,
        scalars: { ID: { input: 'string', output: 'string' } },
      },
    },
  },
};

export default config;
