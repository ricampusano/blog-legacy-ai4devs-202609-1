import { inject } from '@adonisjs/core'
import type Comentario from '#models/comentario'
import type Post from '#models/post'
import { ComentarioRepository } from '#repositories/comentario_repository'
import { PostRepository } from '#repositories/post_repository'
import AccesoDenegadoException from '#exceptions/acceso_denegado_exception'
import RecursoNoEncontradoException from '#exceptions/recurso_no_encontrado_exception'

/**
 * BUG #3 conservado: clave de moderación escrita en el código (antes en `start/routes.ts`).
 * Sacarla a variables de entorno es otra tarea, con su propio test.
 */
const CLAVE_MODERACION = 'dev-secret-cambiar'

/** Tal como sale de `crearComentarioValidator` (campos `vine.any()`, sin transformar). */
type DatosComentario = {
  autor_nombre?: unknown
  autor_email?: unknown
  cuerpo?: unknown
  padre_id?: unknown
}

/**
 * Reglas de negocio de los comentarios. Es el único sitio que muta estado.
 *
 * Reproduce el comportamiento de la ruta legada, bugs incluidos: este cambio es un refactor.
 */
@inject()
export class ComentarioService {
  constructor(
    protected comentarios: ComentarioRepository,
    protected posts: PostRepository
  ) {}

  async buscarPostPublicado(slug: string): Promise<Post> {
    const post = await this.posts.buscarPublicadoPorSlug(slug)
    if (!post) {
      throw new RecursoNoEncontradoException('Post no encontrado')
    }
    return post
  }

  /**
   * Crea el comentario como 'pendiente'. `creado_en` es la hora UTC como texto sin zona
   * (BUG #25 conservado). BUG #8 conservado: `padre_id` se guarda sin comprobarlo.
   */
  async crear(post: Post, datos: DatosComentario): Promise<Comentario> {
    await this.comentarios.crear({
      postId: post.id,
      autorNombre: datos.autor_nombre,
      autorEmail: datos.autor_email,
      cuerpo: datos.cuerpo,
      estado: 'pendiente',
      creadoEn: new Date().toISOString().slice(0, 19).replace('T', ' '),
      padreId: datos.padre_id ?? null,
    })
    return this.comentarios.ultimo()
  }

  /**
   * Puede borrar quien traiga la clave de moderación o un correo igual al del comentario,
   * sin distinguir mayúsculas ni espacios. BUG #2, #14 y #24 conservados: el correo basta
   * como credencial, el borrado es físico y deja huérfanas las respuestas, y no se mira el
   * estado del post.
   */
  async borrar(id: string, credenciales: { clave: unknown; email: unknown }): Promise<Comentario> {
    const comentario = await this.buscar(id)

    const email = credenciales.email === undefined ? '' : credenciales.email
    const esModerador = credenciales.clave === CLAVE_MODERACION
    const esAutor =
      String(comentario.autorEmail).toLowerCase().trim() === String(email).toLowerCase().trim()

    if (!esModerador && !esAutor) {
      throw new AccesoDenegadoException('No puedes borrar este comentario')
    }

    await this.comentarios.borrar(comentario)
    return comentario
  }

  /**
   * BUG #12 conservado: la regla no es la de `borrar`. Compara el correo tal cual (con
   * mayúsculas), no acepta la clave de moderación y exige que el comentario siga pendiente.
   */
  async autorizarEdicion(id: string, email: unknown): Promise<Comentario> {
    const comentario = await this.buscar(id)
    const correo = email === undefined ? '' : email

    if (comentario.autorEmail !== correo || comentario.estado !== 'pendiente') {
      throw new AccesoDenegadoException('No puedes editar este comentario')
    }
    return comentario
  }

  /** Cambia el cuerpo y relee la fila de la base, como hacía la ruta legada. */
  async editar(comentario: Comentario, cuerpo: unknown): Promise<Comentario | null> {
    await this.comentarios.actualizarCuerpo(comentario, cuerpo)
    return this.comentarios.buscarPorId(comentario.id)
  }

  protected async buscar(id: string): Promise<Comentario> {
    const comentario = await this.comentarios.buscarPorId(id)
    if (!comentario) {
      throw new RecursoNoEncontradoException('Comentario no encontrado')
    }
    return comentario
  }
}
