import { PostSchema } from '#database/schema'

/**
 * Post del blog. Por ahora solo lo usan los endpoints de comentarios, para comprobar que el
 * post existe y está publicado; los endpoints de posts siguen en `start/routes.ts`.
 */
export default class Post extends PostSchema {
  static table = 'posts'
}
