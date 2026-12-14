import vine from '@vinejs/vine'
import type { FieldContext } from '@vinejs/vine/types'
import EntradaInvalidaException from '#exceptions/entrada_invalida_exception'

/**
 * Validadores de los endpoints de comentarios.
 *
 * Reproducen EXACTAMENTE las comprobaciones que hacía la ruta legada (es un refactor, no un
 * arreglo): por eso los campos son `vine.any()` con reglas que repiten la condición original
 * (`!valor`, `indexOf('@')`, `String(valor).length < 5`) y el valor pasa sin transformar.
 * El bodyparser ya recorta espacios y convierte '' en null antes de llegar aquí.
 */

/** `!valor`: falla con undefined, null, '', 0 y false, como el `if (!x)` legado. */
const noVacio = vine.createRule((valor: unknown, _opciones: undefined, campo: FieldContext) => {
  if (!valor) {
    campo.report('El campo es obligatorio', 'noVacio', campo)
  }
})

/** `String(valor).indexOf('@') === -1`, sin ninguna otra comprobación de formato. */
const contieneArroba = vine.createRule(
  (valor: unknown, _opciones: undefined, campo: FieldContext) => {
    if (String(valor).indexOf('@') === -1) {
      campo.report('El correo no contiene @', 'contieneArroba', campo)
    }
  }
)

/** `!valor || String(valor).length < minimo`. */
const longitudMinimaLegada = vine.createRule(
  (valor: unknown, opciones: { minimo: number }, campo: FieldContext) => {
    if (!valor || String(valor).length < opciones.minimo) {
      campo.report('El campo es demasiado corto', 'longitudMinimaLegada', campo)
    }
  }
)

type ErrorDeCampo = { campo: string; regla: string; mensaje: string }
type RespuestaLegada = { status: number; cuerpo: Record<string, unknown> }

/**
 * Reportero que convierte los errores de VineJS en la respuesta legada de cada campo.
 * La ruta legada devolvía el PRIMER error según un orden fijo; `elegir` repite ese orden.
 */
class ReporteroLegado {
  hasErrors = false
  errores: ErrorDeCampo[] = []

  constructor(private elegir: (errores: ErrorDeCampo[]) => RespuestaLegada) {}

  report(mensaje: string, regla: string, campo: FieldContext) {
    this.hasErrors = true
    this.errores.push({ campo: campo.wildCardPath, regla, mensaje })
  }

  createError() {
    const { status, cuerpo } = this.elegir(this.errores)
    return new EntradaInvalidaException(status, cuerpo, this.errores)
  }
}

function errorDe(errores: ErrorDeCampo[], campo: string) {
  return errores.find((error) => error.campo === campo)
}

/**
 * POST /posts/:slug/comentarios. Orden legado: nombre → correo → arroba → cuerpo.
 * BUG #10 conservado: cada error tiene un código y una forma distintos, y el cuerpo corto
 * responde 200.
 */
export const crearComentarioValidator = vine.create({
  autor_nombre: vine.any().use(noVacio()),
  autor_email: vine.any().use(noVacio()).use(contieneArroba()),
  cuerpo: vine.any().use(longitudMinimaLegada({ minimo: 5 })),
  padre_id: vine.any().nullable().optional(),
})

crearComentarioValidator.errorReporter = () =>
  new ReporteroLegado((errores) => {
    if (errorDe(errores, 'autor_nombre')) {
      return { status: 400, cuerpo: { error: 'El nombre es obligatorio' } }
    }
    const correo = errorDe(errores, 'autor_email')
    if (correo && correo.regla === 'contieneArroba') {
      return { status: 400, cuerpo: { errores: ['email no válido'] } }
    }
    if (correo) {
      return { status: 422, cuerpo: { message: 'Falta el email' } }
    }
    return { status: 200, cuerpo: { ok: false, motivo: 'comentario demasiado corto' } }
  })

/**
 * DELETE /comentarios/:id. Nunca falla: el correo y la cabecera de moderación son las
 * credenciales que el servicio comprueba (BUG #2 y #3 conservados).
 */
export const borrarComentarioValidator = vine.create({
  autor_email: vine.any().nullable().optional(),
  headers: vine.object({ 'x-clave-moderacion': vine.any().optional() }).allowUnknownProperties(),
})

/** PATCH /comentarios/:id, primer paso: el correo, que el servicio compara para autorizar. */
export const credencialEdicionValidator = vine.create({
  autor_email: vine.any().nullable().optional(),
})

/**
 * PATCH /comentarios/:id, segundo paso (después de autorizar, como en la ruta legada):
 * el cuerpo. BUG #12 conservado: basta con que no esté vacío, aunque tenga un carácter.
 */
export const editarComentarioValidator = vine.create({
  cuerpo: vine.any().use(noVacio()),
})

editarComentarioValidator.errorReporter = () =>
  new ReporteroLegado(() => ({ status: 400, cuerpo: { error: 'Falta el cuerpo' } }))
