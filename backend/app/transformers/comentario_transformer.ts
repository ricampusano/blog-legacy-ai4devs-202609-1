import { BaseTransformer } from '@adonisjs/core/transformers'
import type Comentario from '#models/comentario'

/**
 * Forma pública de un comentario: las ocho columnas de la tabla, en snake_case y en el orden
 * en que la ruta legada devolvía la fila cruda.
 *
 * BUG #1 conservado: incluye `autor_email` y `estado`, que CLAUDE.md prohíbe exponer.
 * Quitarlos es la «contención» del hallazgo #1: otra tarea, con su propio test.
 */
export default class ComentarioTransformer extends BaseTransformer<Comentario> {
  toObject() {
    return {
      id: this.resource.id,
      post_id: this.resource.postId,
      autor_nombre: this.resource.autorNombre,
      autor_email: this.resource.autorEmail,
      cuerpo: this.resource.cuerpo,
      estado: this.resource.estado,
      creado_en: this.resource.creadoEn,
      padre_id: this.resource.padreId,
    }
  }
}
