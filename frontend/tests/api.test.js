import { afterAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import { app, pool } from '../server.js'

afterAll(async () => {
  await pool.end()
})

describe('Job Portal API', () => {
  it('reports database health', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })

  it('returns open jobs', async () => {
    const response = await request(app).get('/api/jobs')
    expect(response.status).toBe(200)
    expect(Array.isArray(response.body)).toBe(true)
  })

  it('authenticates a demo candidate', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'candidate1@example.com',
      password: 'Talentra123!',
    })
    expect(response.status).toBe(200)
    expect(response.body.token).toBeTypeOf('string')
    expect(response.body.user.roleName).toBe('CANDIDATE')
  })

  it('rejects invalid credentials', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'candidate1@example.com',
      password: 'wrong-password',
    })
    expect(response.status).toBe(401)
  })

  it('requires authentication for profile access', async () => {
    const response = await request(app).get('/api/profile')
    expect(response.status).toBe(401)
  })

  it('rotates refresh tokens', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'candidate1@example.com',
      password: 'Talentra123!',
    })
    const firstRefresh = login.body.refreshToken
    const rotated = await request(app).post('/api/auth/refresh').send({ refreshToken: firstRefresh })
    expect(rotated.status).toBe(200)
    expect(rotated.body.refreshToken).not.toBe(firstRefresh)
    const reused = await request(app).post('/api/auth/refresh').send({ refreshToken: firstRefresh })
    expect(reused.status).toBe(401)
  })

  it('completes password reset and allows login with the new password', async () => {
    const email = `reset-${Date.now()}@example.com`
    const registered = await request(app).post('/api/auth/register').send({
      fullName: 'Reset Test',
      email,
      password: 'OldPassword123!',
      roleName: 'CANDIDATE',
    })
    expect(registered.status).toBe(201)
    const requested = await request(app).post('/api/auth/password-reset/request').send({ email })
    expect(requested.status).toBe(200)
    expect(requested.body.resetToken).toBeTypeOf('string')
    const completed = await request(app).post('/api/auth/password-reset/complete').send({
      token: requested.body.resetToken,
      password: 'NewPassword123!',
    })
    expect(completed.status).toBe(200)
    const login = await request(app).post('/api/auth/login').send({
      email,
      password: 'NewPassword123!',
    })
    expect(login.status).toBe(200)
  })

  it('loads wallet and subscription data for an authenticated account', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'candidate1@example.com',
      password: 'Talentra123!',
    })
    const wallet = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${login.body.token}`)
    expect(wallet.status).toBe(200)
    expect(wallet.body).toHaveProperty('balance')
    const subscriptions = await request(app)
      .get('/api/subscriptions')
      .set('Authorization', `Bearer ${login.body.token}`)
    expect(subscriptions.status).toBe(200)
    expect(Array.isArray(subscriptions.body.plans)).toBe(true)
  })

  it('loads administration users for an admin account', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'admin1@example.com',
      password: 'Talentra123!',
    })
    const response = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${login.body.token}`)
    expect(response.status).toBe(200)
    expect(Array.isArray(response.body)).toBe(true)
  })

  it('creates a demo payment order and credits the wallet', async () => {
    const login = await request(app).post('/api/auth/login').send({
      email: 'candidate1@example.com',
      password: 'Talentra123!',
    })
    const idempotencyKey = `test-${Date.now()}`
    const order = await request(app)
      .post('/api/payments/create-order')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({ amount: 100, currency: 'INR', idempotencyKey })
    expect(order.status).toBe(201)
    const webhook = await request(app)
      .post('/api/payments/webhook')
      .send({ idempotencyKey, status: 'SUCCEEDED' })
    expect(webhook.status).toBe(200)
    const wallet = await request(app)
      .get('/api/wallet')
      .set('Authorization', `Bearer ${login.body.token}`)
    expect(wallet.status).toBe(200)
    expect(Number(wallet.body.balance)).toBeGreaterThanOrEqual(100)
  })
})
