import { apiPaths } from '../config/app'
import type { LoginInput, LoginResponse, User } from '../types/api'
import { createResponseCache } from './cache'
import { api } from './client'
import { activeToken } from './session'

const currentUserRequests = createResponseCache<User>(0)

export async function login(input: LoginInput): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>(apiPaths.login, input)
  return data
}

export async function register(input: LoginInput): Promise<User> {
  const { data } = await api.post<{ user: User }>(apiPaths.register, input)
  return data.user
}

export function getCurrentUser(): Promise<User> {
  return currentUserRequests.read(activeToken() ?? '', async () => {
    const { data } = await api.get<{ user: User }>(apiPaths.currentUser)
    return data.user
  })
}
