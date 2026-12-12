import type {
  ApiError,
  Booking,
  BookingStatus,
  CreateBookingInput,
  CreateEventInput,
  Event,
  EventQuery,
  LoginInput,
  LoginResponse,
  Role,
  UpdateEventInput,
  User,
} from '../src/types/api'

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? true
    : false
type Expect<T extends true> = T

export type ApiContracts = [
  Expect<Equal<Role, 'USER' | 'ADMIN'>>,
  Expect<Equal<BookingStatus, 'confirmed' | 'cancelled'>>,
  Expect<Equal<User, { id: string; email: string; role: Role }>>,
  Expect<Equal<LoginInput, { email: string; password: string }>>,
  Expect<Equal<LoginResponse, { accessToken: string; user: User }>>,
  Expect<Equal<Event['price'], number>>,
  Expect<Equal<Event['date'], string>>,
  Expect<Equal<CreateEventInput, Omit<Event, 'id'>>>,
  Expect<Equal<UpdateEventInput, Partial<CreateEventInput>>>,
  Expect<Equal<EventQuery['sortBy'], 'date' | 'name' | 'price' | undefined>>,
  Expect<Equal<EventQuery['sortOrder'], 'asc' | 'desc' | undefined>>,
  Expect<Equal<CreateBookingInput, { eventId: string; quantity: number }>>,
  Expect<Equal<Booking['user_id'], string>>,
  Expect<Equal<Booking['event_id'], string>>,
  Expect<Equal<Booking['total_price'], number>>,
  Expect<Equal<Booking['status'], BookingStatus>>,
  Expect<Equal<ApiError['message'], string>>,
  Expect<Equal<ApiError['status'], number | null>>,
]
