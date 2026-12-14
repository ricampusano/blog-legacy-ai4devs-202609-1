import Comentario from '#models/comentario'

export type DatosNuevoComentario = {
  postId: number
  autorNombre: unknown
  autorEmail: unknown
  cuerpo: unknown
  estado: string
  creadoEn: string
  padreId: unknown
}

/**
 * Todo el acceso a datos de los comentarios.
 */
export class ComentarioRepository {
  buscarPorId(id: string | number) {
    return Comentario.find(id)
  }

  /**
   * Los valores de entrada llegan tal cual los aceptó el validador (la ruta legada tampoco
   * los convertía), así que se asignan sin tipar.
   */
  async crear(datos: DatosNuevoComentario) {
    await Comentario.create(datos as Partial<Comentario>)
  }

  /**
   * BUG #4 conservado: la ruta legada no leía el comentario recién insertado, sino la última
   * fila de la tabla. Con dos inserciones a la vez puede devolver el comentario de otra
   * persona. Arreglarlo es otra tarea, con su propio test.
   */
  ultimo() {
    return Comentario.query().orderBy('id', 'desc').firstOrFail()
  }

  async borrar(comentario: Comentario) {
    await comentario.delete()
  }

  async actualizarCuerpo(comentario: Comentario, cuerpo: unknown) {
    comentario.cuerpo = cuerpo as string
    await comentario.save()
  }
}
