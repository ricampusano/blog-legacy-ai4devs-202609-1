import { inject } from '@adonisjs/core'
import type { HttpContext } from '@adonisjs/core/http'
import { ComentarioService } from '#services/comentario_service'
import ComentarioTransformer from '#transformers/comentario_transformer'
import ComentarioBorradoTransformer from '#transformers/comentario_borrado_transformer'
import {
  borrarComentarioValidator,
  crearComentarioValidator,
  credencialEdicionValidator,
  editarComentarioValidator,
} from '#validators/comentario'

/**
 * Endpoints de comentarios. Las respuestas van sin el envoltorio `data` porque el contrato
 * actual no lo tiene.
 */
@inject()
export default class ComentariosController {
  constructor(protected comentarios: ComentarioService) {}

  /** POST /posts/:slug/comentarios. El 404 del post va antes que la validación. */
  async store({ params, request, response, serialize }: HttpContext) {
    const post = await this.comentarios.buscarPostPublicado(params.slug)
    const datos = await request.validateUsing(crearComentarioValidator)
    const comentario = await this.comentarios.crear(post, datos)

    response.status(201)
    return serialize.withoutWrapping({ comentario: ComentarioTransformer.transform(comentario) })
  }

  /** DELETE /comentarios/:id */
  async destroy({ params, request, serialize }: HttpContext) {
    const { autor_email: email, headers } = await request.validateUsing(borrarComentarioValidator)
    const comentario = await this.comentarios.borrar(params.id, {
      clave: headers['x-clave-moderacion'],
      email,
    })

    return serialize.withoutWrapping(ComentarioBorradoTransformer.transform(comentario))
  }

  /** PATCH /comentarios/:id. La autorización va antes que la validación del cuerpo. */
  async update({ params, request, serialize }: HttpContext) {
    const { autor_email: email } = await request.validateUsing(credencialEdicionValidator)
    const comentario = await this.comentarios.autorizarEdicion(params.id, email)
    const { cuerpo } = await request.validateUsing(editarComentarioValidator)
    const actualizado = await this.comentarios.editar(comentario, cuerpo)

    return serialize.withoutWrapping({ comentario: ComentarioTransformer.transform(actualizado) })
  }
}
