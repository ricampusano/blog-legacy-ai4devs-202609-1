import { ComentarioSchema } from '#database/schema'

/**
 * Comentario de un post. Modelo de dominio: nunca se devuelve al cliente tal cual, siempre
 * pasa por `ComentarioTransformer`.
 */
export default class Comentario extends ComentarioSchema {
  static table = 'comentarios'
}
