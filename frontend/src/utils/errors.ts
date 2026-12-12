import { apiErrorKinds } from '../types/api'
import type { ApiError, ApiErrorKind } from '../types/api'

export function normalizeApiError(error: unknown): ApiError {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    const status = 'status' in error && typeof error.status === 'number' ? error.status : null
    const providedKind = 'kind' in error ? error.kind : undefined
    const kind: ApiErrorKind = apiErrorKinds.find((candidate) => candidate === providedKind) ?? 'unknown'
    const retryable = 'retryable' in error && error.retryable === true
    return { message: error.message, status, kind, retryable }
  }

  return { message: 'Something went wrong. Please try again.', status: null, kind: 'unknown', retryable: false }
}
