import { type SchemaRules } from '@adonisjs/lucid/types/schema_generator'

export default {
  tables: {
    comentarios: {
      columns: {
        /**
         * `creado_en` se guarda como texto `YYYY-MM-DD HH:mm:ss` sin zona horaria, y el contrato
         * público lo devuelve tal cual. Como `DateTime`, Lucid lo releería en la zona del proceso
         * y lo reformatearía: la respuesta pasaría a depender de `TZ`. Se tipa como texto.
         */
        creado_en: { tsType: 'string', decorators: [{ name: '@column' }] },
      },
    },
  },
} satisfies SchemaRules
