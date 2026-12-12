import request from 'supertest';
import app from '../../src/app';

jest.mock('@supabase/supabase-js', () => {
  const auth = {
    signUp: jest.fn(),
    signInWithPassword: jest.fn(),
    getUser: jest.fn(),
  };

  return {
    createClient: jest.fn(() => ({ auth })),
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
  app_metadata: { role: 'USER' },
};

describe('authentication API', () => {
  beforeEach(() => {
    authMock.signUp.mockReset();
    authMock.signInWithPassword.mockReset();
    authMock.getUser.mockReset();
  });

  it('registers a user without accepting a client-supplied role or returning the password', async () => {
    authMock.signUp.mockResolvedValue({
      data: {
        user: { ...testUser, app_metadata: {} },
        session: null,
      },
      error: null,
    });

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        email: testUser.email,
        password: 'a-valid-password',
        role: 'Admin',
      });

    expect(response.status).toBe(201);
    expect(authMock.signUp).toHaveBeenCalledWith({
      email: testUser.email,
      password: 'a-valid-password',
    });
    expect(response.body.user).toEqual({
      id: testUser.id,
      email: testUser.email,
      role: 'USER',
    });
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordHash');
    expect(JSON.stringify(response.body)).not.toContain('a-valid-password');
  });

  it('returns an access token after successful login', async () => {
    authMock.signInWithPassword.mockResolvedValue({
      data: {
        user: testUser,
        session: { access_token: 'signed-access-token' },
      },
      error: null,
    });

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: testUser.email, password: 'a-valid-password' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      accessToken: 'signed-access-token',
      user: { id: testUser.id, email: testUser.email },
    });
    expect(authMock.signInWithPassword).toHaveBeenCalledWith({
      email: testUser.email,
      password: 'a-valid-password',
    });
  });

  it('rejects protected requests without a bearer token', async () => {
    const response = await request(app).get('/api/auth/admin');

    expect(response.status).toBe(401);
  });

  it('rejects bearer tokens that Supabase cannot verify', async () => {
    authMock.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: 'Invalid token' },
    });

    const response = await request(app)
      .get('/api/auth/admin')
      .set('Authorization', 'Bearer invalid-access-token');

    expect(response.status).toBe(401);
    expect(authMock.getUser).toHaveBeenCalledWith('invalid-access-token');
  });

  it('allows User access to user routes but denies User access to Admin routes', async () => {
    authMock.getUser.mockResolvedValue({
      data: { user: testUser },
      error: null,
    });

    const userResponse = await request(app)
      .get('/api/auth/user')
      .set('Authorization', 'Bearer user-access-token');
    const adminResponse = await request(app)
      .get('/api/auth/admin')
      .set('Authorization', 'Bearer user-access-token');

    expect(userResponse.status).toBe(200);
    expect(adminResponse.status).toBe(403);
  });

  it('allows Admin access to Admin routes', async () => {
    authMock.getUser.mockResolvedValue({
      data: { user: { ...testUser, app_metadata: { role: 'ADMIN' } } },
      error: null,
    });

    const response = await request(app)
      .get('/api/auth/admin')
      .set('Authorization', 'Bearer admin-access-token');

    expect(response.status).toBe(200);
  });
});
