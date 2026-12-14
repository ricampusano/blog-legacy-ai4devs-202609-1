import { BaseTransformer } from '@adonisjs/core/transformers'
import type Comentario from '#models/comentario'

/**
 * Respuesta de un borrado: solo confirma que se hizo, sin datos del comentario.
 */
export default class ComentarioBorradoTransformer extends BaseTransformer<Comentario> {
  toObject() {
    return { borrado: true }
  }
}
