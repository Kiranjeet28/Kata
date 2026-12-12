import { permissions } from '../config/app'
import type { Role } from '../types/api'

export function canManageEvents(role: Role | null): boolean {
  return role !== null && permissions.manageEvents.includes(role)
}
