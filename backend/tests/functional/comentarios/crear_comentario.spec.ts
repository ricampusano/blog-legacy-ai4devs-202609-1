import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'
import {
  CAMPOS_COMENTARIO,
  FORMA_FECHA_SQL,
  buscarComentario,
  contarComentarios,
  insertarComentario,
  insertarPost,
} from '#tests/helpers/blog'

/**
 * Caracterización de POST /posts/:slug/comentarios.
 *
 * Fija el comportamiento de HOY, bugs incluidos. Los tests marcados con «BUG» documentan
 * un defecto que se conserva a propósito: arreglarlo es otra tarea, con su propio test.
 */
test.group('POST /posts/:slug/comentarios — caracterización', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('crea el comentario pendiente y devuelve 201 con la fila completa', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    const antes = await contarComentarios()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(201)
    const cuerpo = respuesta.body()
    assert.deepEqual(Object.keys(cuerpo), ['comentario'])
    const comentario = cuerpo.comentario
    assert.deepEqual(Object.keys(comentario), CAMPOS_COMENTARIO)
    assert.isNumber(comentario.id)
    assert.strictEqual(comentario.post_id, 9001)
    assert.strictEqual(comentario.autor_nombre, 'Lucía Ferrer')
    assert.strictEqual(comentario.cuerpo, 'Un comentario suficientemente largo.')
    assert.strictEqual(comentario.estado, 'pendiente')
    assert.isString(comentario.creado_en)
    assert.match(comentario.creado_en, FORMA_FECHA_SQL)
    assert.isNull(comentario.padre_id)
    assert.notProperty(cuerpo, 'data')

    assert.equal(await contarComentarios(), antes + 1)
    const guardado = await buscarComentario(comentario.id)
    assert.deepEqual(guardado, comentario)
  })

  test('BUG #1: la respuesta incluye el correo de quien comenta y el estado interno', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'Lucia.Ferrer@Ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(201)
    assert.strictEqual(respuesta.body().comentario.autor_email, 'Lucia.Ferrer@Ejemplo.es')
    assert.strictEqual(respuesta.body().comentario.estado, 'pendiente')
  })

  test('guarda y devuelve padre_id cuando se envía', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, estado: 'aprobado' })

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Una respuesta suficientemente larga.',
      padre_id: 90001,
    })

    // Assert
    respuesta.assertStatus(201)
    assert.strictEqual(respuesta.body().comentario.padre_id, 90001)
  })

  test('padre_id enviado como texto numérico se guarda y se devuelve como número', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    await insertarComentario({ id: 90001, estado: 'aprobado' })

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Una respuesta suficientemente larga.',
      padre_id: '90001',
    })

    // Assert
    respuesta.assertStatus(201)
    assert.strictEqual(respuesta.body().comentario.padre_id, 90001)
  })

  test('BUG #8: acepta un padre_id que no existe', async ({ client, assert }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Una respuesta suficientemente larga.',
      padre_id: 123456,
    })

    // Assert
    respuesta.assertStatus(201)
    assert.strictEqual(respuesta.body().comentario.padre_id, 123456)
  })

  test('cuerpo de exactamente 5 caracteres: se acepta (frontera)', async ({ client }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Hola!',
    })

    // Assert
    respuesta.assertStatus(201)
    respuesta.assertBodyContains({ comentario: { cuerpo: 'Hola!' } })
  })

  test('un cuerpo de cinco espacios se rechaza: el bodyparser recorta y lo deja en null', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: '     ',
    })

    // Assert
    respuesta.assertStatus(200)
    assert.deepEqual(respuesta.body(), { ok: false, motivo: 'comentario demasiado corto' })
  })

  test('los espacios de los extremos se recortan antes de guardar', async ({ client }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: '  Lucía Ferrer  ',
      autor_email: ' lucia.ferrer@ejemplo.es ',
      cuerpo: '   Hola!   ',
    })

    // Assert
    respuesta.assertStatus(201)
    respuesta.assertBodyContains({
      comentario: {
        autor_nombre: 'Lucía Ferrer',
        autor_email: 'lucia.ferrer@ejemplo.es',
        cuerpo: 'Hola!',
      },
    })
  })

  test('post inexistente: 404 {error} y no guarda nada', async ({ client, assert }) => {
    // Arrange
    const antes = await contarComentarios()

    // Act
    const respuesta = await client.post('/posts/no-existe/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Post no encontrado' })
    assert.equal(await contarComentarios(), antes)
  })

  test('post en borrador: 404, igual que si no existiera (frontera)', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost({ estado: 'borrador' })

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Post no encontrado' })
  })

  test('el 404 del post va antes que la validación de la entrada', async ({ client, assert }) => {
    // Act
    const respuesta = await client.post('/posts/no-existe/comentarios').json({})

    // Assert
    respuesta.assertStatus(404)
    assert.deepEqual(respuesta.body(), { error: 'Post no encontrado' })
  })

  test('sin nombre: 400 {error}', async ({ client, assert }) => {
    // Arrange
    await insertarPost()
    const antes = await contarComentarios()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(400)
    assert.deepEqual(respuesta.body(), { error: 'El nombre es obligatorio' })
    assert.equal(await contarComentarios(), antes)
  })

  test('nombre vacío: 400 {error}', async ({ client, assert }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: '',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(400)
    assert.deepEqual(respuesta.body(), { error: 'El nombre es obligatorio' })
  })

  test('BUG #10: sin correo responde 422 {message}, con otra forma que el resto', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(422)
    assert.deepEqual(respuesta.body(), { message: 'Falta el email' })
  })

  test('BUG #10: correo sin arroba responde 400 {errores: [...]}', async ({ client, assert }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer.ejemplo.es',
      cuerpo: 'Un comentario suficientemente largo.',
    })

    // Assert
    respuesta.assertStatus(400)
    assert.deepEqual(respuesta.body(), { errores: ['email no válido'] })
  })

  test('BUG #10: cuerpo de 4 caracteres responde 200 {ok:false} y no guarda nada', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()
    const antes = await contarComentarios()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
      cuerpo: 'Hola',
    })

    // Assert
    respuesta.assertStatus(200)
    assert.deepEqual(respuesta.body(), { ok: false, motivo: 'comentario demasiado corto' })
    assert.equal(await contarComentarios(), antes)
  })

  test('sin cuerpo: 200 {ok:false}', async ({ client, assert }) => {
    // Arrange
    await insertarPost()

    // Act
    const respuesta = await client.post('/posts/post-de-prueba/comentarios').json({
      autor_nombre: 'Lucía Ferrer',
      autor_email: 'lucia.ferrer@ejemplo.es',
    })

    // Assert
    respuesta.assertStatus(200)
    assert.deepEqual(respuesta.body(), { ok: false, motivo: 'comentario demasiado corto' })
  })

  test('con varios errores gana el primero del orden: nombre, correo, arroba, cuerpo', async ({
    client,
    assert,
  }) => {
    // Arrange
    await insertarPost()

    // Act
    const sinNada = await client.post('/posts/post-de-prueba/comentarios').json({})
    const sinCorreoNiCuerpo = await client
      .post('/posts/post-de-prueba/comentarios')
      .json({ autor_nombre: 'Lucía Ferrer' })
    const sinArrobaNiCuerpo = await client
      .post('/posts/post-de-prueba/comentarios')
      .json({ autor_nombre: 'Lucía Ferrer', autor_email: 'sin-arroba' })

    // Assert
    sinNada.assertStatus(400)
    assert.deepEqual(sinNada.body(), { error: 'El nombre es obligatorio' })
    sinCorreoNiCuerpo.assertStatus(422)
    assert.deepEqual(sinCorreoNiCuerpo.body(), { message: 'Falta el email' })
    sinArrobaNiCuerpo.assertStatus(400)
    assert.deepEqual(sinArrobaNiCuerpo.body(), { errores: ['email no válido'] })
  })
})
