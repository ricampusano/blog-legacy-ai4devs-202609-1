import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import {
  CAMPOS_COMENTARIO,
  CLAVE_MODERACION_LEGADA,
  buscarComentario,
  insertarComentario,
  insertarPost,
} from '#tests/helpers/blog'

/**
 * Caracterización de PATCH /comentarios/:id.
 *
 * Fija el comportamiento de HOY, bugs incluidos («BUG» en el nombre del test).
 */
test.group('PATCH /comentarios/:id — caracterización', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('quien lo escribió edita su comentario pendiente: 200 con la fila completa', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client.patch('/comentarios/90001').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(200)
    const cuerpo = respuesta.body()
    assert.deepEqual(Object.keys(cuerpo), ['comentario'])
    assert.deepEqual(Object.keys(cuerpo.comentario), CAMPOS_COMENTARIO)
    assert.deepEqual(cuerpo.comentario, {
      id: 90001,
      post_id: 9001,
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
      estado: 'pendiente',
      creado_en: '2026-02-01 09:30:00',
      padre_id: null,
    })
    assert.notProperty(cuerpo, 'data')
    const guardado = await buscarComentario(90001)
    assert.strictEqual(guardado.cuerpo, 'Cuerpo corregido.')
  })

  test('BUG #1: la respuesta incluye el correo de quien comenta', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client.patch('/comentarios/90001').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(200)
    assert.property(respuesta.body().comentario, 'autor_email')
  })

  test('BUG #12: un cuerpo de un solo carácter se acepta', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client.patch('/comentarios/90001').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'x',
    })

    // Assert
    respuesta.assertStatus(200)
    assert.strictEqual(respuesta.body().comentario.cuerpo, 'x')
  })

  test('BUG #12: el correo se compara distinguiendo mayúsculas (DELETE no lo hace)', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client.patch('/comentarios/90001').json({
      autor_email: 'Lucia.Ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes editar este comentario' })
    const guardado = await buscarComentario(90001)
    assert.strictEqual(guardado.cuerpo, 'Un comentario suficientemente largo.')
  })

  test('comentario ya aprobado: 403 aunque el correo sea el suyo (frontera)', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, estado: 'aprobado' })

    // Act
    const respuesta = await client.patch('/comentarios/90001').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes editar este comentario' })
  })

  test('BUG #12: la clave de moderación no sirve para editar', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .patch('/comentarios/90001')
      .header('x-clave-moderacion', CLAVE_MODERACION_LEGADA)
      .json({ cuerpo: 'Cuerpo corregido.' })

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes editar este comentario' })
  })

  test('correo ajeno: 403', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client.patch('/comentarios/90001').json({
      autor_email: 'otra.persona@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes editar este comentario' })
  })

  test('comentario inexistente: 404 {error}', async ({ client, assert }) => {
    // Act
    const respuesta = await client.patch('/comentarios/99999999').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Comentario no encontrado' })
  })

  test('id no numérico: 404 {error}', async ({ client, assert }) => {
    // Act
    const respuesta = await client.patch('/comentarios/abc').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Cuerpo corregido.',
    })

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Comentario no encontrado' })
  })

  test('sin cuerpo, con el correo correcto: 400 {error}', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .patch('/comentarios/90001')
      .json({ autor_email: 'lucia.ferrer@ejemplo.es' })

    // Assert
    respuesta.assertStatus(400)
    assert.deepEqual(respuesta.body(), { error: 'Falta el cuerpo' })
  })

  test('la autorización va antes que la validación: sin cuerpo y correo ajeno da 403', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .patch('/comentarios/90001')
      .json({ autor_email: 'otra.persona@ejemplo.es' })

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes editar este comentario' })
  })
})
