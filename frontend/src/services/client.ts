import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'
import { apiBaseUrl, apiPaths, apiTimeoutMs, httpStatus } from '../config/app'
import type { ApiError } from '../types/api'
import { normalizeApiError } from '../utils/errors'
import { activeToken, readToken, writeToken } from './session'

export type ApiRequestOptions = AxiosRequestConfig & { requiresSession?: boolean }
export const authenticatedRequest = { requiresSession: true } satisfies ApiRequestOptions

export const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: apiTimeoutMs,
  allowAbsoluteUrls: false,
  headers: { Accept: 'application/json' },
  transitional: { clarifyTimeoutError: true },
})

api.interceptors.request.use((request) => {
  const token = activeToken()
  if (!token && readToken()) writeToken(null)

  if ((request as ApiRequestOptions).requiresSession && token) {
    request.headers.set('Authorization', 'Bearer ' + token)
  } else {
    request.headers.delete('Authorization')
  }
  return request
}, undefined, { synchronous: true })

function normalizeRequestError(error: unknown): ApiError {
  if (!axios.isAxiosError<{ error?: unknown }>(error)) return normalizeApiError(error)
  const response = error.response
  if (response) {
    const { status, data } = response
    const message = typeof data?.error === 'string' && data.error.trim() ? data.error : undefined
    if (status === httpStatus.forbidden) {
      return { status, kind: 'forbidden', message: 'You do not have permission to perform this action.', retryable: false }
    }
    if (status === httpStatus.unauthorized) {
      return { status, kind: 'unauthorized', message: message ?? 'Please sign in to continue.', retryable: false }
    }
    if (status >= 500) {
      const path = error.config?.url
      const eventRead = error.config?.method === 'get' && (path === apiPaths.events || path === apiPaths.searchEvents)
      return {
        status,
        kind: 'server',
        message: eventRead ? 'Events are temporarily unavailable' : 'The service is temporarily unavailable. Please try again.',
        retryable: true,
      }
    }
    return { status, kind: 'http', message: message ?? 'The request could not be completed.', retryable: false }
  }

  if (error.code === 'ERR_CANCELED' || (error.code === 'ECONNABORTED' && /aborted/i.test(error.message))) {
    return { status: null, kind: 'aborted', message: 'The request was cancelled.', retryable: false }
  }
  if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
    return { status: null, kind: 'timeout', message: 'The request timed out. Please try again.', retryable: true }
  }
  if (error.request || ['ERR_NETWORK', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN'].includes(error.code ?? '')) {
    return { status: null, kind: 'network', message: 'Unable to connect. Check your connection and try again.', retryable: true }
  }
  return normalizeApiError(null)
}

api.interceptors.response.use(undefined, (error: unknown) => {
  const normalized = normalizeRequestError(error)
  const token = readToken()

  if (token && normalized.kind === 'unauthorized' && axios.isAxiosError(error) &&
      error.config?.headers.get('Authorization') === 'Bearer ' + token) {
    writeToken(null)
  }

  return Promise.reject(normalized)
})
