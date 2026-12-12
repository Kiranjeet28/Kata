import { Buffer } from 'node:buffer'
import type { Booking, Event, LoginInput, Role, User } from '../src/types/api.ts'

export const testApiUrl = 'http://kata.test/api'
export const testPassword = 'test-password-only'

export function makeUser(role: Role = 'USER', suffix = role.toLowerCase()): User {
  return { id: suffix + '-id', email: suffix + '@example.test', role }
}

export const regularUser = makeUser()
export const adminUser = makeUser('ADMIN')

export function credentials(user: User): LoginInput {
  return { email: user.email, password: testPassword }
}

export function tokenFor(user: User) {
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString('base64url')
  const claims = { sub: user.id, role: user.role, exp: 4_102_444_800 }
  return [encode({ alg: 'HS256', typ: 'JWT' }), encode(claims), 'test-signature'].join('.')
}

export function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 'event-1',
    eventCode: 'KATA-1',
    name: 'Late Night Jazz',
    venue: 'Riverside Hall',
    category: 'concert',
    date: '2099-07-14T19:00:00.000Z',
    price: 45,
    availableSeats: 20,
    ...overrides,
  }
}

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'booking-1',
    event_id: 'event-1',
    user_id: regularUser.id,
    quantity: 2,
    total_price: 90,
    booking_date: '2026-12-13T07:00:00.000Z',
    status: 'confirmed',
    ...overrides,
  }
}
