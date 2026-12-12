import { apiPaths } from '../config/app'
import type { CreateEventInput, Event, UpdateEventInput, User } from '../types/api'
import { api, authenticatedRequest } from './client'
import { invalidateEventQueries } from './queryCache'
import { expectField, isEvent, isUser } from './response'

export async function getAdminUser(): Promise<User> {
  const { data } = await api.get<unknown>(apiPaths.adminUser, authenticatedRequest)
  return expectField(data, 'user', isUser, 'authentication')
}

function changedEvent(data: unknown): Event {
  invalidateEventQueries()
  return expectField(data, 'event', isEvent, 'events')
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const { data } = await api.post<unknown>(apiPaths.events, input, authenticatedRequest)
  return changedEvent(data)
}

export async function updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
  const { data } = await api.put<unknown>(apiPaths.event(id), input, authenticatedRequest)
  return changedEvent(data)
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(apiPaths.event(id), authenticatedRequest)
  invalidateEventQueries()
}

export async function addEventSeats(id: string, seats: number): Promise<Event> {
  const { data } = await api.post<unknown>(apiPaths.addEventSeats(id), { seats }, authenticatedRequest)
  return changedEvent(data)
}
