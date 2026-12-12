import request from 'supertest';
import app from '../../src/app';

jest.mock('@supabase/supabase-js', () => {
  const auth = {
    signUp: jest.fn(),
    signInWithPassword: jest.fn(),
    getUser: jest.fn(),
  };

  let availableSeats = 10;
  const bookings: Array<Record<string, unknown>> = [];
  const ticketHolds: Array<Record<string, unknown>> = [];

  const futureEvent = {
    id: 'event-1',
    event_code: 'EVT-00000000000000000000000000000001',
    name: 'Summer Jazz Festival',
    venue: 'Riverside Hall',
    category: 'concert',
    date: '2099-07-14T19:00:00.000Z',
    price: 45,
  };

  const pastEvent = {
    id: 'past-event',
    name: 'Yesterday Concert',
    date: '2000-01-01T19:00:00.000Z',
    price: 30,
  };

  const rpc = jest.fn(async (
    functionName: string,
    parameters: Record<string, unknown>,
  ) => {
    if (functionName === 'add_event_seats') {
      const seats = Number(parameters.p_seats);
      if (!Number.isInteger(seats) || seats < 1) {
        return { data: null, error: { message: 'Seats must be a positive whole number' } };
      }
      availableSeats += seats;
      return {
        data: {
          ...futureEvent,
          available_seats: availableSeats,
        },
        error: null,
      };
    }

    if (functionName === 'cancel_booking') {
      const bookingId = String(parameters.p_booking_id);
      const booking = bookings.find((item) => item.id === bookingId);
      if (!booking) {
        return { data: null, error: { message: 'Booking not found' } };
      }
      if (booking.status === 'cancelled') {
        return { data: booking, error: null };
      }
      booking.status = 'cancelled';
      availableSeats += Number(booking.quantity);
      return { data: booking, error: null };
    }

    if (functionName === 'hold_tickets') {
      const eventId = String(parameters.p_event_id);
      const quantity = Number(parameters.p_quantity);
      if (!Number.isInteger(quantity) || quantity < 1) {
        return {
          data: null,
          error: { message: 'Quantity must be a positive whole number' },
        };
      }
      if (eventId === 'past-event') {
        return {
          data: null,
          error: { message: 'Cannot hold tickets for a past event' },
        };
      }
      const heldQuantity = ticketHolds
        .filter((hold) =>
          hold.event_id === eventId &&
          hold.status === 'held',
        )
        .reduce((total, hold) => total + Number(hold.quantity), 0);
      if (quantity > availableSeats - heldQuantity) {
        return {
          data: null,
          error: { message: 'Requested quantity exceeds available seats' },
        };
      }
      const hold = {
        id: 'hold-1',
        user_id: 'user-1',
        event_id: eventId,
        quantity,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        status: 'held',
      };
      ticketHolds.push(hold);
      return { data: hold, error: null };
    }

    if (functionName === 'confirm_ticket_hold') {
      const holdId = String(parameters.p_hold_id);
      const hold = ticketHolds.find((item) => item.id === holdId);
      if (!hold || hold.status !== 'held') {
        return { data: null, error: { message: 'Ticket hold not found' } };
      }
      if (new Date(String(hold.expires_at)).getTime() <= Date.now()) {
        hold.status = 'expired';
        return { data: null, error: { message: 'Ticket hold has expired' } };
      }
      hold.status = 'confirmed';
      const quantity = Number(hold.quantity);
      availableSeats -= quantity;
      const booking = {
        id: 'booking-1',
        user_id: 'user-1',
        event_id: hold.event_id,
        quantity,
        total_price: futureEvent.price * quantity,
        booking_date: new Date().toISOString(),
        status: 'confirmed',
      };
      bookings.push(booking);
      return { data: booking, error: null };
    }

    if (functionName === 'cancel_ticket_hold') {
      const holdId = String(parameters.p_hold_id);
      const hold = ticketHolds.find((item) => item.id === holdId);
      if (!hold || hold.status !== 'held') {
        return { data: null, error: { message: 'Ticket hold not found' } };
      }
      hold.status = 'cancelled';
      return { data: hold, error: null };
    }

    if (functionName !== 'book_tickets') {
      return { data: null, error: { message: 'Unknown RPC function' } };
    }

    const eventId = String(parameters.p_event_id);
    const quantity = Number(parameters.p_quantity);
    if (!Number.isInteger(quantity) || quantity < 1) {
      return {
        data: null,
        error: { message: 'Quantity must be a positive whole number' },
      };
    }
    if (eventId === 'past-event') {
      return {
        data: null,
        error: { message: 'Cannot book tickets for a past event' },
      };
    }
    const idempotencyKey = parameters.p_idempotency_key
      ? String(parameters.p_idempotency_key)
      : null;
    if (idempotencyKey) {
      const existing = bookings.find((booking) =>
        booking.event_id === eventId &&
        booking.idempotency_key === idempotencyKey,
      );
      if (existing) {
        return { data: existing, error: null };
      }
    }
    const heldQuantity = ticketHolds
      .filter((hold) =>
        hold.event_id === eventId &&
        hold.status === 'held',
      )
      .reduce((total, hold) => total + Number(hold.quantity), 0);
    if (quantity > availableSeats - heldQuantity) {
      return {
        data: null,
        error: { message: 'Requested quantity exceeds available seats' },
      };
    }

    const booking = {
      id: 'booking-1',
      user_id: 'user-1',
      event_id: eventId,
      quantity,
      total_price: futureEvent.price * quantity,
      booking_date: new Date().toISOString(),
      status: 'confirmed',
      idempotency_key: idempotencyKey,
    };
    bookings.push(booking);
    availableSeats -= quantity;
    return { data: booking, error: null };
  });

  const from = jest.fn((table: string) => {
    const query: Record<string, jest.Mock> = {};
    let eventId = '';

    query.select = jest.fn(() => query);
    query.eq = jest.fn((column: string, value: string) => {
      if (column === 'id') {
        eventId = value;
      }
      return query;
    });
    let filterUserId = '';
    query.eq = jest.fn((column: string, value: string) => {
      if (column === 'id') {
        eventId = value;
      }
      if (column === 'user_id') {
        filterUserId = value;
      }
      return query;
    });
    query.order = jest.fn(async () => ({
      data: table === 'bookings'
        ? bookings.filter((booking) => booking.user_id === filterUserId)
        : [],
      error: null,
    }));
    query.single = jest.fn(async () => ({
      data:
        table === 'bookings'
          ? bookings[bookings.length - 1] ?? null
          : futureEvent,
      error: null,
    }));
    query.maybeSingle = jest.fn(async () => ({
      data:
        table === 'events'
          ? eventId === 'past-event'
            ? pastEvent
            : { ...futureEvent, available_seats: availableSeats }
          : null,
      error: null,
    }));
    query.insert = jest.fn((
      records: Array<Record<string, unknown>> | Record<string, unknown>,
    ) => {
      if (table === 'bookings') {
        const record = Array.isArray(records) ? records[0] : records;
        bookings.push({ id: 'booking-1', ...record });
      }
      return query;
    });
    query.update = jest.fn((values: Record<string, unknown>) => {
      if (table === 'events' && typeof values.available_seats === 'number') {
        availableSeats = values.available_seats;
      }
      return query;
    });

    return query;
  });

  return {
    createClient: jest.fn(() => ({
      auth,
      from,
      rpc,
    })),
    __authMock: auth,
    __bookingDbMock: {
      from,
      rpc,
      bookings,
      ticketHolds,
      getAvailableSeats: () => availableSeats,
      reset: (seats = 10) => {
        availableSeats = seats;
        bookings.length = 0;
        ticketHolds.length = 0;
      },
    },
  };
});

type AuthMock = {
  getUser: jest.Mock;
};

const authMock = (jest.requireMock('@supabase/supabase-js') as {
  __authMock: AuthMock;
}).__authMock;

const bookingDbMock = (jest.requireMock('@supabase/supabase-js') as {
  __bookingDbMock: {
    rpc: jest.Mock;
    bookings: Array<Record<string, unknown>>;
    ticketHolds: Array<Record<string, unknown>>;
    getAvailableSeats: () => number;
    reset: (seats?: number) => void;
  };
}).__bookingDbMock;

const authorizedUser = {
  id: 'user-1',
  email: 'person@example.com',
  app_metadata: { role: 'USER' },
};

describe('ticket booking API', () => {
  beforeEach(() => {
    authMock.getUser.mockReset();
    authMock.getUser.mockResolvedValue({
      data: { user: authorizedUser },
      error: null,
    });
    bookingDbMock.reset(10);
  });

  it('creates a booking through the ticket booking API', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toBeDefined();
  });

  it('rejects a booking when the requested quantity is missing', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1' });

    expect(response.status).toBe(400);
  });

  it('rejects a booking when the requested quantity is not a whole number', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 1.5 });

    expect(response.status).toBe(400);
  });

  it('rejects a booking when the requested quantity is less than one', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 0 });

    expect(response.status).toBe(400);
  });

  it('rejects a booking when the quantity exceeds available seats', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 11 });

    expect(response.status).toBe(400);
  });

  it('rejects booking tickets for an event in the past', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'past-event', quantity: 1 });

    expect(response.status).toBe(400);
  });

  it('calculates and stores the total booking price', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 3, price: 1 });

    expect(response.status).toBe(201);
    expect(bookingDbMock.bookings[0].total_price).toBe(135);
  });

  it('returns the existing booking and does not change seats on an idempotent retry', async () => {
    const firstResponse = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .set('Idempotency-Key', 'booking-retry-1')
      .send({ eventId: 'event-1', quantity: 2 });

    const retryResponse = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .set('Idempotency-Key', 'booking-retry-1')
      .send({ eventId: 'event-1', quantity: 2, price: 1 });

    expect(firstResponse.status).toBe(201);
    expect(retryResponse.status).toBe(201);
    expect(retryResponse.body.booking.id).toBe(firstResponse.body.booking.id);
    expect(bookingDbMock.bookings).toHaveLength(1);
    expect(bookingDbMock.getAvailableSeats()).toBe(8);
  });

  it('stores the user ID, event ID, ticket quantity, and total price', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 2 });

    expect(response.status).toBe(201);
    expect(bookingDbMock.bookings[0]).toEqual(
      expect.objectContaining({
        user_id: 'user-1',
        event_id: 'event-1',
        quantity: 2,
        total_price: 90,
      }),
    );
  });

  it('stores the booking date and time', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 1 });

    expect(response.status).toBe(201);
    expect(new Date(String(bookingDbMock.bookings[0].booking_date)).toISOString())
      .toBe(bookingDbMock.bookings[0].booking_date);
  });

  it('stores the booking status', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 1 });

    expect(response.status).toBe(201);
    expect(bookingDbMock.bookings[0].status).toBe('confirmed');
  });

  it('reduces available seats after a successful booking', async () => {
    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 4 });

    expect(response.status).toBe(201);
    expect(bookingDbMock.getAvailableSeats()).toBe(6);
  });

  it('does not change available seats for invalid booking requests', async () => {
    bookingDbMock.reset(10);

    const quantityResponse = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 11 });

    const pastEventResponse = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'past-event', quantity: 1 });

    expect(quantityResponse.status).toBe(400);
    expect(pastEventResponse.status).toBe(400);
    expect(bookingDbMock.getAvailableSeats()).toBe(10);
  });

  it('does not change available seats when the atomic booking transaction fails', async () => {
    bookingDbMock.reset(10);
    bookingDbMock.rpc.mockResolvedValueOnce({
      data: null,
      error: { message: 'Database transaction failed' },
    });

    const response = await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 2 });

    expect(response.status).toBe(500);
    expect(bookingDbMock.getAvailableSeats()).toBe(10);
  });

  it('does not oversell when multiple booking requests arrive together', async () => {
    bookingDbMock.reset(10);

    const responses = await Promise.all([
      request(app)
        .post('/api/bookings')
        .set('Authorization', 'Bearer user-access-token')
        .send({ eventId: 'event-1', quantity: 6 }),
      request(app)
        .post('/api/bookings')
        .set('Authorization', 'Bearer user-access-token')
        .send({ eventId: 'event-1', quantity: 6 }),
    ]);

    expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
    expect(responses.filter((response) => response.status === 400)).toHaveLength(1);
    expect(bookingDbMock.getAvailableSeats()).toBe(4);
  });

  it('creates a temporary quantity hold', async () => {
    const response = await request(app)
      .post('/api/bookings/holds')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 3 });

    expect(response.status).toBe(201);
    expect(response.body.hold).toEqual(
      expect.objectContaining({
        id: 'hold-1',
        event_id: 'event-1',
        quantity: 3,
        status: 'held',
      }),
    );
  });

  it('prevents other holds from exceeding seats already held', async () => {
    await request(app)
      .post('/api/bookings/holds')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 8 });

    const response = await request(app)
      .post('/api/bookings/holds')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 3 });

    expect(response.status).toBe(400);
  });

  it('confirms a valid hold and consumes the held seats', async () => {
    await request(app)
      .post('/api/bookings/holds')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 3 });

    const response = await request(app)
      .post('/api/bookings/holds/hold-1/confirm')
      .set('Authorization', 'Bearer user-access-token');

    expect(response.status).toBe(201);
    expect(bookingDbMock.getAvailableSeats()).toBe(7);
  });

  it('cancels a hold without consuming seats', async () => {
    await request(app)
      .post('/api/bookings/holds')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 3 });

    const response = await request(app)
      .delete('/api/bookings/holds/hold-1')
      .set('Authorization', 'Bearer user-access-token');

    expect(response.status).toBe(204);
    expect(bookingDbMock.ticketHolds[0].status).toBe('cancelled');
  });

  it('books tickets through the event-specific API with tickets in the body', async () => {
    const response = await request(app)
      .post('/api/events/event-1/book')
      .set('Authorization', 'Bearer user-access-token')
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.booking.quantity).toBe(2);
  });

  it('returns only the logged-in user bookings', async () => {
    await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 2 });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', 'Bearer user-access-token');

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
  });

  it('allows only the booking owner to cancel a booking and restores seats', async () => {
    await request(app)
      .post('/api/bookings')
      .set('Authorization', 'Bearer user-access-token')
      .send({ eventId: 'event-1', quantity: 2 });

    const response = await request(app)
      .post('/api/bookings/booking-1/cancel')
      .set('Authorization', 'Bearer user-access-token');

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('cancelled');
    expect(bookingDbMock.getAvailableSeats()).toBe(10);
  });

  it('adds seats to an event through the Admin API', async () => {
    authMock.getUser.mockResolvedValue({
      data: {
        user: {
          id: 'admin-id',
          email: 'admin@example.com',
          app_metadata: { role: 'ADMIN' },
        },
      },
      error: null,
    });

    const response = await request(app)
      .post('/api/events/event-1/add-seats')
      .set('Authorization', 'Bearer admin-access-token')
      .send({ seats: 5 });

    expect(response.status).toBe(200);
    expect(bookingDbMock.getAvailableSeats()).toBe(15);
  });
});
