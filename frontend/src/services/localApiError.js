export function createLocalApiError(detail, status = 400) {
  const err = new Error(detail || 'Request failed')
  err.name = 'ApiError'
  err.status = status
  err.detail = detail || 'Request failed'
  err.message = err.detail
  return err
}

export function toLocalApiError(error, fallback = 'Something went wrong. Please try again.', fallbackStatus = 400) {
  if (error && typeof error === 'object' && typeof error.detail === 'string' && typeof error.status === 'number') {
    return error
  }
  const message = error?.message || fallback
  const status = error?.status || (error?.code === 'VALIDATION_ERROR' ? 400 : fallbackStatus)
  return createLocalApiError(message, status)
}
