import { Exception } from '@adonisjs/core/exceptions'

/**
 * Quien hace la petición no puede actuar sobre el recurso. `app/exceptions/handler.ts` la
 * responde como `403 { error: <mensaje> }`, la forma que el contrato de los comentarios tiene hoy.
 */
export default class AccesoDenegadoException extends Exception {
  static status = 403
}
