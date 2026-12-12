import type { ApiError } from '../types/api'

export function normalizeApiError(error: unknown): ApiError {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    const status = 'status' in error && typeof error.status === 'number' ? error.status : null
    return { message: error.message, status }
  }

  return { message: 'Something went wrong. Please try again.', status: null }
}
