import { Exception } from '@adonisjs/core/exceptions'

/**
 * El recurso pedido no existe (o no es visible). `app/exceptions/handler.ts` la responde como
 * `404 { error: <mensaje> }`, la forma que el contrato de los comentarios tiene hoy.
 */
export default class RecursoNoEncontradoException extends Exception {
  static status = 404
}
