import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import {
  CLAVE_MODERACION_LEGADA,
  buscarComentario,
  insertarComentario,
  insertarPost,
} from '#tests/helpers/blog'

/**
 * Caracterización de DELETE /comentarios/:id.
 *
 * Fija el comportamiento de HOY, bugs incluidos («BUG» en el nombre del test).
 */
test.group('DELETE /comentarios/:id — caracterización', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('quien lo escribió lo borra con su correo: 200 {borrado:true}', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, autor_email: 'lucia.ferrer@ejemplo.es' })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .json({ autor_email: 'lucia.ferrer@ejemplo.es' })

    // Assert
    respuesta.assertStatus(200)
    assert.deepEqual(respuesta.body(), { borrado: true })
    assert.isNull(await buscarComentario(90001))
  })

  test('el correo se compara sin mayúsculas ni espacios', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, autor_email: 'lucia.ferrer@ejemplo.es' })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .json({ autor_email: '  Lucia.FERRER@ejemplo.es ' })

    // Assert
    respuesta.assertStatus(200)
    assert.deepEqual(respuesta.body(), { borrado: true })
    assert.isNull(await buscarComentario(90001))
  })

  test('BUG #2: borra también un comentario aprobado y visible con solo su correo', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, estado: 'aprobado' })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .json({ autor_email: 'lucia.ferrer@ejemplo.es' })

    // Assert
    respuesta.assertStatus(200)
    assert.isNull(await buscarComentario(90001))
  })

  test('BUG #3: la clave de moderación escrita en el código borra cualquier comentario', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .header('x-clave-moderacion', CLAVE_MODERACION_LEGADA)

    // Assert
    respuesta.assertStatus(200)
    assert.deepEqual(respuesta.body(), { borrado: true })
    assert.isNull(await buscarComentario(90001))
  })

  test('correo ajeno: 403 {error} y el comentario sigue ahí', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .json({ autor_email: 'otra.persona@ejemplo.es' })

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes borrar este comentario' })
    assert.isNotNull(await buscarComentario(90001))
  })

  test('sin credenciales: 403', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client.delete('/comentarios/90001')

    // Assert
    respuesta.assertStatus(403)
    assert.deepEqual(respuesta.body(), { error: 'No puedes borrar este comentario' })
    assert.isNotNull(await buscarComentario(90001))
  })

  test('clave de moderación incorrecta: 403', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .header('x-clave-moderacion', 'otra-clave')

    // Assert
    respuesta.assertStatus(403)
    assert.isNotNull(await buscarComentario(90001))
  })

  test('comentario inexistente: 404 {error}', async ({ client, assert }) => {
    // Act
    const respuesta = await client
      .delete('/comentarios/99999999')
      .json({ autor_email: 'lucia.ferrer@ejemplo.es' })

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Comentario no encontrado' })
  })

  test('id no numérico: 404 {error}', async ({ client, assert }) => {
    // Act
    const respuesta = await client
      .delete('/comentarios/abc')
      .header('x-clave-moderacion', CLAVE_MODERACION_LEGADA)

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Comentario no encontrado' })
  })

  test('BUG #23: el 404 va antes que la autorización (404 frente a 403 revela qué ids existen)', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001 })

    // Act
    const existe = await client.delete('/comentarios/90001')
    const noExiste = await client.delete('/comentarios/99999999')

    // Assert
    existe.assertStatus(403)
    noExiste.assertStatus(404)
    assert.deepEqual(noExiste.body(), { error: 'Comentario no encontrado' })
  })

  test('BUG #14: borrar un comentario deja sus respuestas huérfanas', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, estado: 'aprobado' })
    await insertarComentario({
      id: 90002,
      autor_email: 'otra.persona@ejemplo.es',
      estado: 'aprobado',
      padre_id: 90001,
    })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .json({ autor_email: 'lucia.ferrer@ejemplo.es' })

    // Assert
    respuesta.assertStatus(200)
    const respuestaHija = await buscarComentario(90002)
    assert.isNotNull(respuestaHija)
    assert.strictEqual(respuestaHija.padre_id, 90001)
  })

  test('BUG #24: borra un comentario de un post en borrador', async ({ client, assert }) => {
    // Arrange
    await insertarPost({ estado: 'borrador' })
    await insertarComentario({ id: 90001 })

    // Act
    const respuesta = await client
      .delete('/comentarios/90001')
      .json({ autor_email: 'lucia.ferrer@ejemplo.es' })

    // Assert
    respuesta.assertStatus(200)
    assert.isNull(await buscarComentario(90001))
  })
})
