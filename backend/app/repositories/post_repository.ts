import Post from '#models/post'

/**
 * Acceso a datos de los posts que necesitan los endpoints de comentarios.
 */
export class PostRepository {
  /** Un post con ese slug y estado exactamente 'publicado'; los borradores no cuentan. */
  buscarPublicadoPorSlug(slug: string) {
    return Post.query().where('slug', slug).where('estado', 'publicado').first()
  }
}
