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

  const futureEvent = {
    id: 'event-1',
    name: 'Summer Jazz Festival',
    date: '2099-07-14T19:00:00.000Z',
    price: 45,
  };

  const pastEvent = {
    id: 'past-event',
    name: 'Yesterday Concert',
    date: '2000-01-01T19:00:00.000Z',
    price: 30,
  };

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
    })),
    __authMock: auth,
    __bookingDbMock: {
      from,
      bookings,
      getAvailableSeats: () => availableSeats,
      reset: (seats = 10) => {
        availableSeats = seats;
        bookings.length = 0;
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
    bookings: Array<Record<string, unknown>>;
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
      .send({ eventId: 'event-1', quantity: 3 });

    expect(response.status).toBe(201);
    expect(bookingDbMock.bookings[0].total_price).toBe(135);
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
});
