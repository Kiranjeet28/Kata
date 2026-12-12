import axios from 'axios'
import { apiBaseUrl, apiPaths, httpStatus } from '../config/app'
import { normalizeApiError } from '../utils/errors'
import { activeToken, readToken, writeToken } from './session'

export const api = axios.create({ baseURL: apiBaseUrl })

api.interceptors.request.use((request) => {
  const token = activeToken()
  if (!token && readToken()) writeToken(null)

  if (token && request.url !== apiPaths.login && request.url !== apiPaths.register) {
    request.headers.set('Authorization', 'Bearer ' + token)
  }
  return request
}, undefined, { synchronous: true })

api.interceptors.response.use(undefined, (error: unknown) => {
  const failure = axios.isAxiosError<{ error?: unknown }>(error) ? error : null
  const response = failure?.response
  const message = response?.data?.error
  const normalized = normalizeApiError(error)
  if (response) normalized.status = response.status
  if (typeof message === 'string' && message) normalized.message = message
  const token = readToken()

  if (token && normalized.status === httpStatus.unauthorized &&
      failure?.config?.headers.get('Authorization') === 'Bearer ' + token) {
    writeToken(null)
  }

  return Promise.reject(normalized)
})
