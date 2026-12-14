import db from '@adonisjs/lucid/services/db'

/**
 * Datos de prueba de la rebanada de comentarios. Los ids son altos (9000+) para no chocar con
 * la semilla; cada test corre dentro de una transacción global, así que nada queda guardado.
 */

export const CLAVE_MODERACION_LEGADA = 'dev-secret-cambiar'

/** Las ocho columnas que hoy devuelve la API para un comentario, en el orden de la tabla. */
export const CAMPOS_COMENTARIO = [
  'id',
  'post_id',
  'autor_nombre',
  'autor_email',
  'cuerpo',
  'estado',
  'creado_en',
  'padre_id',
]

/** Forma de `creado_en`: texto `YYYY-MM-DD HH:mm:ss`, sin zona horaria. */
export const FORMA_FECHA_SQL = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/

export function unPost(cambios: Record<string, unknown> = {}) {
  return {
    id: 9001,
    titulo: 'Post de prueba',
    slug: 'post-de-prueba',
    resumen: 'Resumen de prueba',
    cuerpo: '## Cuerpo de prueba',
    imagen_portada: null,
    estado: 'publicado',
    publicado_en: '2026-01-01 10:00:00',
    autor_id: 1,
    categoria_id: 1,
    autor_nombre: 'Marta Ruiz Calvo',
    autor_email: 'marta.ruiz@corriente.es',
    categoria_nombre: 'Noticias',
    etiquetas: 'Artículos',
    created_at: '2026-01-01 10:00:00',
    updated_at: '2026-01-01 10:00:00',
    ...cambios,
  }
}

export function unComentario(cambios: Record<string, unknown> = {}) {
  return {
    id: 90001,
    post_id: 9001,
    autor_nombre: 'Lucía Ferrer',
    autor_email: 'lucia.ferrer@ejemplo.es',
    cuerpo: 'Un comentario suficientemente largo.',
    estado: 'pendiente',
    creado_en: '2026-02-01 09:30:00',
    padre_id: null,
    ...cambios,
  }
}

export async function insertarPost(cambios: Record<string, unknown> = {}) {
  const post = unPost(cambios)
  await db.table('posts').insert(post)
  return post
}

export async function insertarComentario(cambios: Record<string, unknown> = {}) {
  const comentario = unComentario(cambios)
  await db.table('comentarios').insert(comentario)
  return comentario
}

export async function buscarComentario(id: number) {
  return db.from('comentarios').where('id', id).first()
}

export async function contarComentarios() {
  const fila = await db.from('comentarios').count('* as total').first()
  return Number(fila.total)
}
