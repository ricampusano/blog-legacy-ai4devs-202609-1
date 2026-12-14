import { errors } from '@vinejs/vine'

/**
 * Error de validación con el código y el cuerpo exactos que el contrato legado de cada campo
 * tiene hoy (400 `{error}`, 422 `{message}`, 400 `{errores}` o incluso 200 `{ok:false}`).
 *
 * Lo crean los reporteros de `app/validators/comentario.ts` y lo responde
 * `app/exceptions/handler.ts`. Que la forma no sea uniforme es el BUG #10 de la auditoría:
 * se conserva a propósito hasta que se decida corregirlo en su propia tarea.
 */
export default class EntradaInvalidaException extends errors.E_VALIDATION_ERROR {
  constructor(
    public status: number,
    public cuerpo: Record<string, unknown>,
    messages: unknown[]
  ) {
    super(messages)
    this.status = status
  }
}
