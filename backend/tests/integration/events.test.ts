import request from 'supertest';
import app from '../../src/app';

jest.mock('@supabase/supabase-js', () => {
  const auth = {
    signUp: jest.fn(),
    signInWithPassword: jest.fn(),
    getUser: jest.fn(),
  };
  const buildQuery = () => {
    const record = {
      id: 'event-1',
      name: 'Summer Jazz Festival',
      venue: 'Riverside Hall',
      category: 'Music',
      date: '2099-07-14T19:00:00.000Z',
      price: 45,
    };
    const query: Record<string, jest.Mock> = {};
    query.select = jest.fn(() => query);
    query.gt = jest.fn(() => query);
    query.ilike = jest.fn(() => query);
    query.eq = jest.fn(() => query);
    query.gte = jest.fn(() => query);
    query.lt = jest.fn(() => query);
    query.lte = jest.fn(() => query);
    query.order = jest.fn(async () => ({ data: [], error: null }));
    query.insert = jest.fn(() => query);
    query.update = jest.fn(() => query);
    query.delete = jest.fn(() => query);
    query.single = jest.fn(async () => ({ data: record, error: null }));
    query.maybeSingle = jest.fn(async () => ({ data: record, error: null }));
    return query;
  };

  return {
    createClient: jest.fn(() => ({
      auth,
      from: jest.fn(() => buildQuery()),
    })),
    __authMock: auth,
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

const testUser = {
  id: 'user-id',
  email: 'person@example.com',
};

const event = {
  name: 'Summer Jazz Festival',
  venue: 'Riverside Hall',
  category: 'Music',
  date: '2099-07-14T19:00:00.000Z',
  price: 45,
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
    expect(adminResponse.status).toBe(201);
  });

  it('returns all upcoming events', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
  });

  it('searches events by name', async () => {
    const response = await request(app).get('/api/events?name=Summer%20Jazz');

    expect(response.status).toBe(200);
  });

  it('filters events by venue', async () => {
    const response = await request(app).get(
      '/api/events?venue=Riverside%20Hall',
    );

    expect(response.status).toBe(200);
  });

  it('filters events by category', async () => {
    const response = await request(app).get('/api/events?category=Music');

    expect(response.status).toBe(200);
  });

  it('filters events by exact date', async () => {
    const response = await request(app).get('/api/events?date=2099-07-14');

    expect(response.status).toBe(200);
  });

  it('filters events by minimum and maximum price', async () => {
    const response = await request(app).get(
      '/api/events?minPrice=20&maxPrice=60',
    );

    expect(response.status).toBe(200);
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
    expect(adminResponse.status).toBe(200);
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
    expect(adminResponse.status).toBe(204);
  });
});
