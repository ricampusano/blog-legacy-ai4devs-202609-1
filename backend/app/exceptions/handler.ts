import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import AccesoDenegadoException from '#exceptions/acceso_denegado_exception'
import EntradaInvalidaException from '#exceptions/entrada_invalida_exception'
import RecursoNoEncontradoException from '#exceptions/recurso_no_encontrado_exception'

export default class HttpExceptionHandler extends ExceptionHandler {
  /**
   * In debug mode, the exception handler will display verbose errors
   * with pretty printed stack traces.
   */
  protected debug = !app.inProduction

  /**
   * The method is used for handling errors and returning
   * response to the client
   */
  async handle(error: unknown, ctx: HttpContext) {
    if (error instanceof RecursoNoEncontradoException || error instanceof AccesoDenegadoException) {
      return ctx.response.status(error.status).send({ error: error.message })
    }

    if (error instanceof EntradaInvalidaException) {
      return ctx.response.status(error.status).send(error.cuerpo)
    }

    return super.handle(error, ctx)
  }

  /**
   * The method is used to report error to the logging service or
   * the a third party error monitoring service.
   *
   * @note You should not attempt to send a response from this method.
   */
  async report(error: unknown, ctx: HttpContext) {
    /**
     * Respuestas esperadas del contrato (404, 403 y entrada inválida): se responden, pero no se
     * registran como errores. La ruta legada tampoco las registraba.
     */
    if (
      error instanceof RecursoNoEncontradoException ||
      error instanceof AccesoDenegadoException ||
      error instanceof EntradaInvalidaException
    ) {
      return
    }

    return super.report(error, ctx)
  }
}
