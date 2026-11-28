import { createError } from 'h3'

/**
 * Uniform error helpers — every API error flows through these so responses
 * keep a consistent shape: { statusCode, statusMessage, message }.
 */
export const apiError = (statusCode: number, message: string) =>
  createError({ statusCode, statusMessage: message, message })

export const badRequest = (message = 'Bad request') => apiError(400, message)
export const unauthorized = (message = 'Authentication required') => apiError(401, message)
export const forbidden = (message = 'Forbidden') => apiError(403, message)
export const notFound = (message = 'Not found') => apiError(404, message)
export const conflict = (message = 'Conflict') => apiError(409, message)
export const tooMany = (message = 'Too many requests') => apiError(429, message)
