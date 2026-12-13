import request from 'supertest';
import app from '../../src/app';

jest.mock('@supabase/supabase-js', () => {
  const auth = {
    signUp: jest.fn(),
    signInWithPassword: jest.fn(),
    getUser: jest.fn(),
  };
  const eventQueries: Array<Record<string, jest.Mock>> = [];
  let eventInsertError: { code: string; message: string } | null = null;
  const buildQuery = () => {
    const record = {
      id: 'event-1',
      event_code: 'EVT-00000000000000000000000000000001',
      name: 'Summer Jazz Festival',
      venue: 'Riverside Hall',
      category: 'concert',
      date: '2099-07-14T19:00:00.000Z',
      price: 45,
      available_seats: 120,
    };
    const query: Record<string, jest.Mock> = {};
    query.select = jest.fn(() => query);
    query.gt = jest.fn(() => query);
    query.ilike = jest.fn(() => query);
    query.eq = jest.fn(() => query);
    query.gte = jest.fn(() => query);
    query.lt = jest.fn(() => query);
    query.lte = jest.fn(() => query);
    query.order = jest.fn(async () => ({ data: [], error: null, count: 0 }));
    query.range = jest.fn(() => query);
    query.insert = jest.fn(() => query);
    query.update = jest.fn(() => query);
    query.delete = jest.fn(() => query);
    query.single = jest.fn(async () => ({
      data: eventInsertError ? null : record,
      error: eventInsertError,
    }));
    query.maybeSingle = jest.fn(async () => ({ data: record, error: null }));
    eventQueries.push(query);
    return query;
  };
  const from = jest.fn(() => buildQuery());

  return {
    createClient: jest.fn(() => ({
      auth,
      from,
    })),
    __authMock: auth,
    __eventDbMock: {
      from,
      queries: eventQueries,
      setInsertError: (error: { code: string; message: string } | null) => {
        eventInsertError = error;
      },
    },
  };
});

type AuthMock = {
  signUp: jest.Mock;
  signInWithPassword: jest.Mock;
  getUser: jest.Mock;
};

const authMock = (jest.requireMock('@supabase/supabase-js') as {
  __authMock: AuthMock;
}).__authMock;
type EventQueryMock = Record<string, jest.Mock>;
const eventDbMock = (jest.requireMock('@supabase/supabase-js') as {
  __eventDbMock: {
    from: jest.Mock;
    queries: EventQueryMock[];
    setInsertError: (error: { code: string; message: string } | null) => void;
  };
}).__eventDbMock;

const testUser = {
  id: 'user-id',
  email: 'person@example.com',
};

const event = {
  name: 'Summer Jazz Festival',
  venue: 'Riverside Hall',
  category: 'concert',
  date: '2099-07-14T19:00:00.000Z',
  price: 45,
  availableSeats: 120,
};

const authResult = (role: 'ADMIN' | 'USER') => ({
  data: {
    user: { ...testUser, app_metadata: { role } },
  },
  error: null,
});

describe('events API', () => {
  beforeEach(() => {
    authMock.getUser.mockReset();
    eventDbMock.from.mockClear();
    eventDbMock.queries.length = 0;
    eventDbMock.setInsertError(null);
  });

  it('applies an inclusive UTC date range before returning search results', async () => {
    authMock.getUser.mockResolvedValueOnce(authResult('USER'));
    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', 'Bearer user-access-token')
      .query({ startDate: '2099-07-01', endDate: '2099-07-31', name: 'Jazz' });

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].gte).toHaveBeenCalledWith('date', '2099-07-01T00:00:00.000Z');
    expect(eventDbMock.queries[0].lt).toHaveBeenCalledWith('date', '2099-08-01T00:00:00.000Z');
  });

  it('uses the database-generated event code and ignores attempted overrides', async () => {
    authMock.getUser.mockResolvedValue(authResult('ADMIN'));
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin-access-token')
      .send({ ...event, eventCode: 'JAZZ-2099' });
    const updated = await request(app)
      .put('/api/events/event-1')
      .set('Authorization', 'Bearer admin-access-token')
      .send({ name: 'Updated Jazz Festival', eventCode: 'JAZZ-FINAL' });

    expect(created.status).toBe(201);
    expect(updated.status).toBe(200);
    expect(eventDbMock.queries[0].insert.mock.calls[0][0]).not.toHaveProperty('event_code');
    expect(eventDbMock.queries[0].insert.mock.calls[0][0]).not.toHaveProperty('eventCode');
    expect(eventDbMock.queries[1].update).toHaveBeenCalledWith({ name: 'Updated Jazz Festival' });
    expect(created.body.event.eventCode).toMatch(/^EVT-/);
    expect(updated.body.event.eventCode).toBe(created.body.event.eventCode);
  });

  it('allows only Admin users to add an event', async () => {
    authMock.getUser
      .mockResolvedValueOnce(authResult('USER'))
      .mockResolvedValueOnce(authResult('ADMIN'));

    const userResponse = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer user-access-token')
      .send(event);
    const adminResponse = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin-access-token')
      .send(event);

    expect(userResponse.status).toBe(403);
    expect(userResponse.body).toEqual({ error: 'Insufficient permissions' });
    expect(adminResponse.status).toBe(201);
    expect(adminResponse.body.event).toMatchObject({
      id: 'event-1',
      eventCode: 'EVT-00000000000000000000000000000001',
      category: 'concert',
      availableSeats: 120,
    });
    expect(eventDbMock.queries[0].insert).toHaveBeenCalledWith({
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: event.date,
      price: event.price,
      available_seats: event.availableSeats,
    });
  });

  it('returns a safe conflict response for a generated event-code collision', async () => {
    authMock.getUser.mockResolvedValue(authResult('ADMIN'));
    eventDbMock.setInsertError({
      code: '23505',
      message: 'duplicate key violates events_event_code_unique_idx',
    });

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin-access-token')
      .send(event);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event code already exists' });
  });

  it('returns all upcoming events', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(response.headers['content-security-policy']).toContain(
      "script-src 'self'",
    );
    expect(response.body).toEqual({ events: [] });
  });

  it('searches events by name', async () => {
    const response = await request(app).get('/api/events?name=Summer%20Jazz');

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].ilike).toHaveBeenCalledWith(
      'name',
      '%Summer Jazz%',
    );
  });

  it('supports the named event search endpoint', async () => {
    authMock.getUser.mockResolvedValue(authResult('USER'));

    const response = await request(app)
      .get('/api/events/search')
      .set('Authorization', 'Bearer user-access-token')
      .query({ name: 'Summer Jazz', minPrice: 20, maxPrice: 60 });

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].ilike).toHaveBeenCalledWith(
      'name',
      '%Summer Jazz%',
    );
    expect(eventDbMock.queries[0].gte).toHaveBeenCalledWith('price', 20);
    expect(eventDbMock.queries[0].lte).toHaveBeenCalledWith('price', 60);
  });

  it('filters events by venue', async () => {
    const response = await request(app).get(
      '/api/events?venue=Riverside%20Hall',
    );

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].eq).toHaveBeenCalledWith(
      'venue',
      'Riverside Hall',
    );
  });

  it('filters events by category', async () => {
    const response = await request(app).get('/api/events?category=concert');

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].eq).toHaveBeenCalledWith(
      'category',
      'concert',
    );
  });

  it('rejects categories outside the supported set and negative seat counts', async () => {
    authMock.getUser.mockResolvedValue(authResult('ADMIN'));

    const invalidCategoryResponse = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin-access-token')
      .send({ ...event, category: 'music' });
    const invalidSeatsResponse = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin-access-token')
      .send({ ...event, availableSeats: -1 });
    const eventWithoutSeats = {
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: event.date,
      price: event.price,
    };
    const missingSeatsResponse = await request(app)
      .post('/api/events')
      .set('Authorization', 'Bearer admin-access-token')
      .send(eventWithoutSeats);

    expect(invalidCategoryResponse.status).toBe(400);
    expect(invalidSeatsResponse.status).toBe(400);
    expect(missingSeatsResponse.status).toBe(400);
  });

  it('filters events by exact date', async () => {
    const response = await request(app).get('/api/events?date=2099-07-14');

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].gte).toHaveBeenCalledWith(
      'date',
      '2099-07-14T00:00:00.000Z',
    );
    expect(eventDbMock.queries[0].lt).toHaveBeenCalledWith(
      'date',
      '2099-07-15T00:00:00.000Z',
    );
  });

  it('filters events by minimum and maximum price', async () => {
    const response = await request(app).get(
      '/api/events?minPrice=20&maxPrice=60',
    );

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].gte).toHaveBeenCalledWith('price', 20);
    expect(eventDbMock.queries[0].lte).toHaveBeenCalledWith('price', 60);
  });

  it('paginates and sorts when pagination is requested', async () => {
    const response = await request(app).get(
      '/api/events?page=2&limit=10&sortBy=price&sortOrder=desc',
    );

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].range).toHaveBeenCalledWith(10, 19);
    expect(eventDbMock.queries[0].order).toHaveBeenCalledWith('price', {
      ascending: false,
    });
    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 10,
      total: 0,
      totalPages: 0,
    });
  });

  it('uses the query builder for user-provided search text', async () => {
    const search = "x'); drop table events; --";
    const response = await request(app)
      .get('/api/events')
      .query({ name: search });

    expect(response.status).toBe(200);
    expect(eventDbMock.queries[0].ilike).toHaveBeenCalledWith(
      'name',
      `%${search}%`,
    );
  });

  it('returns a consistent error payload for invalid list parameters', async () => {
    const response = await request(app).get('/api/events?page=0');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid event filters' });
  });

  it('returns a consistent error payload for malformed JSON', async () => {
    const response = await request(app)
      .post('/api/events')
      .set('Content-Type', 'application/json')
      .send('{"name":');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Invalid JSON request body' });
  });

  it('returns a consistent error payload for unknown event routes', async () => {
    const response = await request(app).get('/api/events/not-found');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not found' });
  });

  it('allows only Admin users to update an event', async () => {
    authMock.getUser
      .mockResolvedValueOnce(authResult('USER'))
      .mockResolvedValueOnce(authResult('ADMIN'));

    const userResponse = await request(app)
      .put('/api/events/event-1')
      .set('Authorization', 'Bearer user-access-token')
      .send(event);
    const adminResponse = await request(app)
      .put('/api/events/event-1')
      .set('Authorization', 'Bearer admin-access-token')
      .send(event);

    expect(userResponse.status).toBe(403);
    expect(userResponse.body).toEqual({ error: 'Insufficient permissions' });
    expect(adminResponse.status).toBe(200);
    expect(eventDbMock.queries[0].update).toHaveBeenCalledWith({
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: event.date,
      price: event.price,
      available_seats: event.availableSeats,
    });
  });

  it('allows only Admin users to delete an event', async () => {
    authMock.getUser
      .mockResolvedValueOnce(authResult('USER'))
      .mockResolvedValueOnce(authResult('ADMIN'));

    const userResponse = await request(app)
      .delete('/api/events/event-1')
      .set('Authorization', 'Bearer user-access-token');
    const adminResponse = await request(app)
      .delete('/api/events/event-1')
      .set('Authorization', 'Bearer admin-access-token');

    expect(userResponse.status).toBe(403);
    expect(userResponse.body).toEqual({ error: 'Insufficient permissions' });
    expect(adminResponse.status).toBe(204);
  });
});
