import { apiPaths } from '../config/app'
import type { LoginInput, LoginResponse, User } from '../types/api'
import { api, authenticatedRequest } from './client'
import { currentUserRequests } from './queryCache'
import { expectField, expectResponse, isLogin, isUser } from './response'
import { activeToken, writeToken } from './session'

export async function login({ email, password }: LoginInput): Promise<LoginResponse> {
  const { data } = await api.post<unknown>(apiPaths.login, { email, password })
  return expectResponse(data, isLogin, 'authentication')
}

export async function register({ email, password }: LoginInput): Promise<User> {
  const { data } = await api.post<unknown>(apiPaths.register, { email, password })
  return expectField(data, 'user', isUser, 'authentication')
}

export function getCurrentUser(): Promise<User> {
  return currentUserRequests.read(activeToken() ?? '', async () => {
    const { data } = await api.get<unknown>(apiPaths.currentUser, authenticatedRequest)
    return expectField(data, 'user', isUser, 'authentication')
  })
}

export function logout(): void {
  writeToken(null)
}
