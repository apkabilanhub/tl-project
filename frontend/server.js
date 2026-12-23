import { buildTimeline, buildRoadmap } from './portalFeatures.js'
import express from 'express'
import cors from 'cors'
import mysql from 'mysql2/promise'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import Redis from 'ioredis'
import multer from 'multer'
import swaggerUi from 'swagger-ui-express'
import pino from 'pino'
import pinoHttp from 'pino-http'
import { createServer } from 'node:http'
import { Server as SocketServer } from 'socket.io'
import { Client as ElasticsearchClient } from '@elastic/elasticsearch'
import * as pdfParse from 'pdf-parse'
import mammoth from 'mammoth'
import Stripe from 'stripe'
import nodemailer from 'nodemailer'

const app = express()
const logger = pino({ level: process.env.LOG_LEVEL || 'info' })
app.use(pinoHttp({ logger }))
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}))
const allowedOrigins = (process.env.CORS_ORIGINS || 'http://127.0.0.1:5173,http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
app.use(cors({ origin: allowedOrigins, credentials: true }))
app.use(express.json({
  limit: '1mb',
  verify: (request, _response, buffer) => {
    request.rawBody = buffer
  },
}))
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
}))

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again later.' },
})

app.post('/api/auth/password-reset/complete', loginLimiter, async (request, response) => {
  const token = String(request.body.token || '').trim()
  const password = String(request.body.password || '')
  if (!token || password.length < 8) {
    return response.status(400).json({ error: 'A reset token and password of at least 8 characters are required' })
  }
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const resetHash = crypto.createHash('sha256').update(token).digest('hex')
    const [[reset]] = await connection.query(
      `SELECT id, user_id FROM password_reset_token
       WHERE reset_token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP()
       FOR UPDATE`,
      [resetHash],
    )
    if (!reset) {
      await connection.rollback()
      return response.status(400).json({ error: 'Reset token is invalid or expired' })
    }
    const passwordHash = await bcrypt.hash(password, 10)
    await connection.query(
      'UPDATE users SET password_hash = ? WHERE user_id = ?',
      [passwordHash, reset.user_id],
    )
    await connection.query(
      'UPDATE credential SET password_hash = ? WHERE user_id = ?',
      [passwordHash, reset.user_id],
    )
    await connection.query(
      'UPDATE password_reset_token SET used_at = UTC_TIMESTAMP() WHERE id = ?',
      [reset.id],
    )
    await connection.query(
      'UPDATE refresh_session SET revoked_at = UTC_TIMESTAMP() WHERE user_id = ? AND revoked_at IS NULL',
      [reset.user_id],
    )
    await connection.commit()
    response.json({ message: 'Password reset successfully' })
  } catch (error) {
    await connection.rollback()
    logger.error({ err: error }, 'Password reset completion failed')
    response.status(500).json({ error: 'Password reset could not be completed' })
  } finally {
    connection.release()
  }
})

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'job_portal',
  waitForConnections: true,
  connectionLimit: 10,
})

const jwtSecret = process.env.JWT_SECRET || 'job-portal-development-secret-change-in-production'
const refreshSecret = process.env.REFRESH_TOKEN_SECRET || 'job-portal-refresh-secret-change-in-production'
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null
const mailer = process.env.SMTP_HOST ? nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true',
  auth: process.env.SMTP_USER ? {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  } : undefined,
}) : null

let redis = null
if (process.env.REDIS_URL) {
  redis = new Redis(process.env.REDIS_URL)
  redis.on('error', (error) => logger.error({ err: error }, 'Redis connection error'))
}

let elastic = null
if (process.env.ELASTIC_URL) {
  elastic = new ElasticsearchClient({
    node: process.env.ELASTIC_URL,
    ...(process.env.ELASTIC_API_KEY ? { auth: { apiKey: process.env.ELASTIC_API_KEY } } : {}),
  })
}

async function cacheGet(key) {
  if (!redis) return null
  const value = await redis.get(key).catch(() => null)
  return value ? JSON.parse(value) : null
}

async function cacheSet(key, value, ttlSeconds = 60) {
  if (redis) await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds).catch(() => null)
}

async function invalidateJobsCache() {
  if (!redis) return
  const keys = await redis.keys('jobs:*').catch(() => [])
  if (keys.length) await redis.del(...keys).catch(() => null)
}

function emitNotification(room, payload) {
  app.get('socketServer')?.to(room).emit('notification', payload)
}

const requestMetrics = { total: 0, byStatus: {} }
app.use((request, response, next) => {
  requestMetrics.total += 1
  response.on('finish', () => {
    requestMetrics.byStatus[response.statusCode] = (requestMetrics.byStatus[response.statusCode] || 0) + 1
  })
  next()
})

const uploadDirectory = path.resolve(process.env.UPLOAD_DIRECTORY || 'uploads')
fs.mkdirSync(uploadDirectory, { recursive: true })
const resumeUpload = multer({
  dest: uploadDirectory,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_request, file, callback) => {
    const allowed = ['application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    callback(allowed.includes(file.mimetype) ? null : new Error('Only PDF, DOC, and DOCX resumes are allowed'), allowed.includes(file.mimetype))
  },
})

function authRequired(request, response, next) {
  const authorization = request.headers.authorization
  if (!authorization?.startsWith('Bearer ')) {
    return response.status(401).json({ error: 'Authentication required' })
  }
  try {
    request.user = jwt.verify(authorization.slice(7), jwtSecret)
    return next()
  } catch {
    return response.status(401).json({ error: 'Invalid or expired session' })
  }
}

function allowRoles(...roles) {
  return (request, response, next) => {
    if (!roles.includes(request.user.roleName)) {
      return response.status(403).json({ error: 'You do not have permission for this action' })
    }
    return next()
  }
}

async function findUserByEmail(email) {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.email, u.full_name, u.role_name, u.password_hash,
            c.candidate_id, e.employer_id, r.recruiter_id
     FROM users u
     LEFT JOIN candidates c ON c.user_id = u.user_id
     LEFT JOIN employers e ON e.user_id = u.user_id
     LEFT JOIN recruiters r ON r.user_id = u.user_id
     WHERE LOWER(u.email) = LOWER(?) LIMIT 1`,
    [email],
  )
  return rows[0]
}

async function findUserById(userId) {
  const [rows] = await pool.query(
    `SELECT u.user_id, u.email, u.full_name, u.role_name,
            c.candidate_id, e.employer_id, r.recruiter_id
     FROM users u
     LEFT JOIN candidates c ON c.user_id = u.user_id
     LEFT JOIN employers e ON e.user_id = u.user_id
     LEFT JOIN recruiters r ON r.user_id = u.user_id
     WHERE u.user_id = ? LIMIT 1`,
    [userId],
  )
  return rows[0]
}

const swaggerDocument = {
  openapi: '3.0.3',
  info: { title: 'Talentra API', version: '1.0.0' },
  servers: [{ url: 'http://localhost:4000' }],
  paths: {
    '/api/health': { get: { summary: 'API and database health', responses: { 200: { description: 'Healthy' } } } },
    '/api/jobs': { get: { summary: 'Search open jobs', parameters: [{ name: 'q', in: 'query', schema: { type: 'string' } }, { name: 'location', in: 'query', schema: { type: 'string' } }, { name: 'type', in: 'query', schema: { type: 'string' } }], responses: { 200: { description: 'Open job list' } } } },
    '/api/auth/login': { post: { summary: 'Login', responses: { 200: { description: 'Access and refresh tokens' } } } },
  },
}
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument))
app.use('/uploads', express.static(uploadDirectory, { dotfiles: 'deny', index: false }))

app.get('/api/health', async (_request, response) => {
  try {
    await pool.query('SELECT 1')
    response.json({ status: 'ok', service: 'job-portal-api', redis: redis ? 'configured' : 'memory-fallback' })
  } catch {
    response.status(503).json({ error: 'Database unavailable' })
  }
})

app.post('/api/auth/login', loginLimiter, async (request, response) => {
  const email = String(request.body.email || '').trim().toLowerCase()
  const password = String(request.body.password || '')
  if (!email || !password) {
    return response.status(400).json({ error: 'Email and password are required' })
  }

  try {
    const user = await findUserByEmail(email)
    if (!user || !await bcrypt.compare(password, user.password_hash)) {
      return response.status(401).json({ error: 'Incorrect email or password' })
    }

    const payload = {
      userId: user.user_id,
      candidateId: user.candidate_id || null,
      employerId: user.employer_id || null,
      recruiterId: user.recruiter_id || null,
      roleName: user.role_name,
    }
    const token = jwt.sign(payload, jwtSecret, { expiresIn: '15m' })
    const refreshToken = jwt.sign(payload, refreshSecret, { expiresIn: '7d' })
    const refreshHash = crypto.createHash('sha256').update(refreshToken).digest('hex')
    await pool.query(
      `INSERT INTO refresh_session(user_id, refresh_token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))`,
      [user.user_id, refreshHash],
    ).catch(() => null)
    response.json({
      token,
      refreshToken,
      user: {
        userId: user.user_id,
        email: user.email,
        fullName: user.full_name,
        roleName: user.role_name,
        candidateId: user.candidate_id || null,
        employerId: user.employer_id || null,
        recruiterId: user.recruiter_id || null,
      },
    })
  } catch {
    response.status(500).json({ error: 'Login could not be completed' })
  }
})

app.post('/api/auth/refresh', async (request, response) => {
  const refreshToken = String(request.body.refreshToken || '')
  if (!refreshToken) return response.status(400).json({ error: 'Refresh token is required' })
  let payload
  try {
    payload = jwt.verify(refreshToken, refreshSecret)
  } catch {
    return response.status(401).json({ error: 'Refresh token is invalid or expired' })
  }
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex')
    const [[session]] = await connection.query(
      `SELECT id FROM refresh_session
       WHERE refresh_token_hash = ? AND user_id = ? AND revoked_at IS NULL
         AND expires_at > UTC_TIMESTAMP()
       FOR UPDATE`,
      [hash, payload.userId],
    )
    if (!session) {
      await connection.rollback()
      return response.status(401).json({ error: 'Refresh session is invalid or revoked' })
    }
    const [revoked] = await connection.query(
      'UPDATE refresh_session SET revoked_at = UTC_TIMESTAMP() WHERE id = ? AND revoked_at IS NULL',
      [session.id],
    )
    if (revoked.affectedRows !== 1) {
      await connection.rollback()
      return response.status(401).json({ error: 'Refresh session is invalid or revoked' })
    }
    const accessPayload = {
      userId: payload.userId,
      candidateId: payload.candidateId,
      employerId: payload.employerId,
      recruiterId: payload.recruiterId,
      roleName: payload.roleName,
    }
    const nextRefreshToken = crypto.randomBytes(48).toString('hex')
    const nextRefreshHash = crypto.createHash('sha256').update(nextRefreshToken).digest('hex')
    await connection.query(
      `INSERT INTO refresh_session(user_id, refresh_token_hash, expires_at)
       VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 7 DAY))`,
      [payload.userId, nextRefreshHash],
    )
    await connection.commit()
    response.json({
      token: jwt.sign(accessPayload, jwtSecret, { expiresIn: '15m' }),
      refreshToken: nextRefreshToken,
    })
  } catch (error) {
    await connection.rollback()
    logger.error({ err: error }, 'Refresh session validation failed')
    response.status(500).json({ error: 'Refresh session could not be validated' })
  } finally {
    connection.release()
  }
})

app.post('/api/auth/logout', authRequired, async (request, response) => {
  const refreshToken = String(request.body.refreshToken || '')
  if (refreshToken) {
    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex')
    await pool.query(
      'UPDATE refresh_session SET revoked_at = UTC_TIMESTAMP() WHERE refresh_token_hash = ? AND user_id = ?',
      [hash, request.user.userId],
    ).catch(() => null)
  }
  response.json({ message: 'Signed out successfully' })
})

app.post('/api/auth/password-reset/request', loginLimiter, async (request, response) => {
  const email = String(request.body.email || '').trim().toLowerCase()
  if (!email) return response.status(400).json({ error: 'Email is required' })
  let resetToken
  try {
    const user = await findUserByEmail(email)
    if (user) {
      resetToken = crypto.randomBytes(32).toString('hex')
      const resetHash = crypto.createHash('sha256').update(resetToken).digest('hex')
      await pool.query(
        `INSERT INTO password_reset_token(user_id, reset_token_hash, expires_at)
         VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL 30 MINUTE))`,
        [user.user_id, resetHash],
      )
      if (mailer) {
        await mailer.sendMail({
          from: process.env.EMAIL_FROM || 'no-reply@jobportal.local',
          to: email,
          subject: 'Reset your Talentra password',
          text: `Use this reset token to set a new password: ${resetToken}`,
        })
      } else if (process.env.NODE_ENV === 'production') {
        return response.status(503).json({ error: 'Password reset email is not configured' })
      }
    }
    response.json({
      message: 'If the account exists, password reset instructions have been sent.',
      ...(resetToken && process.env.NODE_ENV !== 'production' ? { resetToken } : {}),
    })
  } catch {
    response.status(500).json({ error: 'Password reset request could not be processed' })
  }
})

app.get('/api/auth/me', authRequired, async (request, response) => {
  const user = await findUserById(request.user.userId)
  if (!user) return response.status(401).json({ error: 'Account no longer exists' })
  response.json({
    userId: user.user_id,
    email: user.email,
    fullName: user.full_name,
    roleName: user.role_name,
    candidateId: user.candidate_id || null,
    employerId: user.employer_id || null,
    recruiterId: user.recruiter_id || null,
  })
})

app.post('/api/auth/register', async (request, response) => {
  const fullName = String(request.body.fullName || '').trim()
  const email = String(request.body.email || '').trim().toLowerCase().replace(/\s/g, '')
  const password = String(request.body.password || '')
  const city = String(request.body.city || '').trim()
  const roleName = String(request.body.roleName || 'CANDIDATE').toUpperCase()

  if (!fullName || !email || password.length < 8 || !['CANDIDATE', 'EMPLOYER', 'RECRUITER', 'CONSULTANT'].includes(roleName)) {
    return response.status(400).json({ error: 'Provide a name, valid email, role, and password of at least 8 characters' })
  }

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const passwordHash = await bcrypt.hash(password, 10)
    const [userResult] = await connection.query(
      'INSERT INTO users(email, full_name, role_name, password_hash) VALUES (?, ?, ?, ?)',
      [email, fullName, roleName, passwordHash],
    )
    const userId = userResult.insertId

    let candidateId = null
    let employerId = null
    let recruiterId = null

    if (roleName === 'CANDIDATE') {
      const nameParts = fullName.split(/\s+/)
      const [candidateResult] = await connection.query(
        `INSERT INTO candidates(user_id, first_name, last_name, gender, city, registration_date)
         VALUES (?, ?, ?, 'not_specified', ?, CURRENT_DATE)`,
        [userId, nameParts[0], nameParts.slice(1).join(' ') || '.', city || null],
      )
      candidateId = candidateResult.insertId
      await connection.query(
        `INSERT INTO candidate_profiles(candidate_id, highest_qualification, total_experience,
                                         current_job_title, expected_salary)
         VALUES (?, NULL, 0, NULL, 0)`,
        [candidateId],
      )
    } else if (roleName === 'EMPLOYER') {
      const [employerResult] = await connection.query(
        'INSERT INTO employers(user_id, company_name) VALUES (?, ?)',
        [userId, `${fullName} Organisation`],
      )
      employerId = employerResult.insertId
    } else {
      const [recruiterResult] = await connection.query(
        'INSERT INTO recruiters(user_id, recruiter_name, email) VALUES (?, ?, ?)',
        [userId, fullName, email],
      )
      recruiterId = recruiterResult.insertId
    }

    await connection.query(
      'INSERT INTO credential(user_id, password_hash) VALUES (?, ?)',
      [userId, passwordHash],
    )
    await connection.commit()

    const payload = { userId, candidateId, employerId, recruiterId, roleName, email }
    response.status(201).json({
      token: jwt.sign(payload, jwtSecret, { expiresIn: '8h' }),
      user: { userId, email, fullName, roleName, candidateId, employerId, recruiterId },
    })
  } catch (error) {
    await connection.rollback()
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ error: 'An account already exists with that email' })
    }
    response.status(500).json({ error: 'Account registration failed' })
  } finally {
    connection.release()
  }
})

app.get('/api/stats', async (_request, response) => {
  try {
    const [[row]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM job_postings WHERE availability_status = 'OPEN') AS openJobs,
        (SELECT COUNT(*) FROM applications) AS applications,
        (SELECT COUNT(*) FROM candidates) AS candidates,
        (SELECT COUNT(*) FROM companies) AS companies
    `)
    response.json(row)
  } catch {
    response.status(500).json({ error: 'Could not load dashboard statistics' })
  }
})

app.get('/api/jobs', async (request, response) => {
  const search = String(request.query.q || '').trim().toLowerCase()
  const location = String(request.query.location || '').trim().toLowerCase()
  const type = String(request.query.type || '').trim()
  const company = String(request.query.company || '').trim().toLowerCase()
  const companyId = request.query.companyId === undefined ? 0 : Number(request.query.companyId)
  const minExperience = Number(request.query.minExperience || 0)
  const minSalary = Number(request.query.minSalary || 0)
  const maxSalary = Number(request.query.maxSalary || 0)
  if ((request.query.companyId !== undefined && (!Number.isSafeInteger(companyId) || companyId < 1)) ||
      [minExperience, minSalary, maxSalary].some((value) => !Number.isFinite(value) || value < 0)) {
    return response.status(400).json({ error: 'Invalid job filters' })
  }
  const cacheKey = `jobs:${JSON.stringify({ search, location, type, company, companyId, minExperience, minSalary, maxSalary })}`
  const cached = await cacheGet(cacheKey)
  if (cached) return response.json(cached)
  try {
    const [jobs] = await pool.query(
      `SELECT j.job_id, j.job_title, j.job_type, j.experience_required,
              j.salary_min, j.salary_max, j.availability_status,
              j.job_description, j.responsibilities, j.requirements, j.benefits,
              c.company_id, c.company_name, cl.city,
              (SELECT GROUP_CONCAT(DISTINCT s.skill_name ORDER BY s.skill_name SEPARATOR ', ')
               FROM job_skills js JOIN skills s ON s.skill_id = js.skill_id
               WHERE js.job_id = j.job_id) AS skills
       FROM job_postings j
       JOIN companies c ON c.company_id = j.company_id
       LEFT JOIN company_locations cl ON cl.location_id = (
         SELECT MIN(loc.location_id) FROM company_locations loc WHERE loc.company_id = c.company_id
       )
       WHERE j.availability_status = 'OPEN'
         AND (? = '' OR LOWER(j.job_title) LIKE CONCAT('%', ?, '%')
              OR LOWER(c.company_name) LIKE CONCAT('%', ?, '%')
              OR EXISTS (
                SELECT 1 FROM job_skills js JOIN skills s ON s.skill_id = js.skill_id
                WHERE js.job_id = j.job_id AND LOWER(s.skill_name) LIKE CONCAT('%', ?, '%')
              ))
         AND (? = '' OR EXISTS (
           SELECT 1 FROM company_locations loc WHERE loc.company_id = c.company_id
             AND (LOWER(COALESCE(loc.city, '')) LIKE CONCAT('%', ?, '%')
                  OR LOWER(COALESCE(loc.state, '')) LIKE CONCAT('%', ?, '%'))
         ))
         AND (? = '' OR j.job_type = ?)
         AND (? = '' OR LOWER(c.company_name) LIKE CONCAT('%', ?, '%'))
         AND (? = 0 OR c.company_id = ?)
         AND j.experience_required >= ?
         AND (? = 0 OR j.salary_min >= ?)
         AND (? = 0 OR j.salary_max <= ?)
       ORDER BY j.posted_date DESC, j.job_id DESC`,
      [search, search, search, search, location, location, location, type, type,
       company, company, companyId, companyId, minExperience, minSalary, minSalary, maxSalary, maxSalary],
    )
    await cacheSet(cacheKey, jobs, 60)
    response.json(jobs)
  } catch {
    response.status(500).json({ error: 'Could not load jobs' })
  }
})

app.get('/api/jobs/:jobId', async (request, response) => {
  const id = Number(request.params.jobId)
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Invalid job ID' })
  try {
    const [[job]] = await pool.query(
      `SELECT j.job_id, j.job_title, j.job_type, j.experience_required,
              j.salary_min, j.salary_max, j.availability_status, j.job_description,
              j.responsibilities, j.requirements, j.benefits, c.company_id, c.company_name,
              (SELECT city FROM company_locations WHERE company_id = c.company_id ORDER BY location_id LIMIT 1) AS city,
              (SELECT GROUP_CONCAT(DISTINCT s.skill_name ORDER BY s.skill_name SEPARATOR ', ')
               FROM job_skills js JOIN skills s ON s.skill_id = js.skill_id WHERE js.job_id = j.job_id) AS skills
       FROM job_postings j JOIN companies c ON c.company_id = j.company_id
       WHERE j.job_id = ? AND j.availability_status = 'OPEN'`, [id],
    )
    return job ? response.json(job) : response.status(404).json({ error: 'Job not found' })
  } catch {
    return response.status(500).json({ error: 'Could not load job details' })
  }
})

app.get('/api/companies/:companyId', async (request, response) => {
  const id = Number(request.params.companyId)
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Invalid company ID' })
  try {
    const [[company]] = await pool.query(
      'SELECT company_id, company_name, industry, founded_year, website, company_description FROM companies WHERE company_id = ?', [id],
    )
    if (!company) return response.status(404).json({ error: 'Company not found' })
    const [locations] = await pool.query(
      'SELECT city, state, country FROM company_locations WHERE company_id = ? ORDER BY location_id', [id],
    )
    const [jobTypes] = await pool.query(
      `SELECT job_type, COUNT(*) AS count FROM job_postings WHERE company_id = ?
       AND availability_status = 'OPEN' GROUP BY job_type ORDER BY count DESC, job_type`, [id],
    )
    response.json({ ...company, locations, jobTypes })
  } catch {
    response.status(500).json({ error: 'Could not load company profile' })
  }
})

app.get('/api/companies', async (_request, response) => {
  try {
    const [companies] = await pool.query(
      `SELECT c.company_id, c.company_name, c.industry, c.founded_year, c.website,
              c.company_description, cl.city, cl.state, cl.country,
              (SELECT COUNT(*) FROM job_postings j WHERE j.company_id = c.company_id
               AND j.availability_status = 'OPEN') AS open_roles
       FROM companies c
       LEFT JOIN company_locations cl ON cl.location_id = (
         SELECT MIN(loc.location_id) FROM company_locations loc WHERE loc.company_id = c.company_id
       )
       ORDER BY c.company_name ASC`,
    )
    response.json(companies)
  } catch {
    response.status(500).json({ error: 'Could not load companies' })
  }
})

app.get('/api/saved', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  try {
    const [jobs] = await pool.query(
      `SELECT j.job_id, j.job_title, j.job_type, j.experience_required,
              j.salary_min, j.salary_max, j.job_description, j.responsibilities,
              j.requirements, j.benefits, c.company_name, cl.city,
              sj.saved_at
       FROM saved_job sj
       JOIN job_postings j ON j.job_id = sj.job_id
       JOIN companies c ON c.company_id = j.company_id
       LEFT JOIN company_locations cl ON cl.company_id = c.company_id
       WHERE sj.candidate_id = ?
       ORDER BY sj.saved_at DESC`,
      [request.user.candidateId],
    )
    response.json(jobs)
  } catch {
    response.status(500).json({ error: 'Could not load saved jobs' })
  }
})

app.post('/api/saved', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const jobId = Number(request.body.jobId)
  if (!Number.isInteger(jobId) || jobId < 1) {
    return response.status(400).json({ error: 'A valid job ID is required' })
  }
  try {
    await pool.query(
      'INSERT IGNORE INTO saved_job(candidate_id, job_id) VALUES (?, ?)',
      [request.user.candidateId, jobId],
    )
    response.status(201).json({ message: 'Job saved' })
  } catch {
    response.status(500).json({ error: 'Could not save job' })
  }
})

app.delete('/api/saved/:jobId', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const jobId = Number(request.params.jobId)
  try {
    await pool.query(
      'DELETE FROM saved_job WHERE candidate_id = ? AND job_id = ?',
      [request.user.candidateId, jobId],
    )
    response.json({ message: 'Job removed from saved jobs' })
  } catch {
    response.status(500).json({ error: 'Could not remove saved job' })
  }
})

app.get('/api/resume', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  try {
    const [[profile]] = await pool.query(
      `SELECT cp.resume_link, cp.highest_qualification, cp.total_experience,
              cp.current_job_title, cp.expected_salary,
              c.first_name, c.last_name, c.city
       FROM candidates c
       JOIN candidate_profiles cp ON cp.candidate_id = c.candidate_id
       WHERE c.candidate_id = ?`,
      [request.user.candidateId],
    )
    const [resumes] = await pool.query(
      `SELECT id, resume_title, resume_language, resume_url, version_number,
              is_primary, created_at
       FROM candidate_resume
       WHERE candidate_id = ? AND deleted_at IS NULL
       ORDER BY is_primary DESC, version_number DESC`,
      [request.user.candidateId],
    )
    response.json({ profile: profile || {}, resumes })
  } catch {
    response.status(500).json({ error: 'Could not load resume data' })
  }
})

app.post('/api/resume', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const title = String(request.body.title || '').trim().slice(0, 150)
  const language = String(request.body.language || 'en').trim().slice(0, 10)
  const url = String(request.body.url || '').trim().slice(0, 255)
  if (!title) return response.status(400).json({ error: 'Resume title is required' })
  try {
    const [[latest]] = await pool.query(
      'SELECT COALESCE(MAX(version_number), 0) AS version FROM candidate_resume WHERE candidate_id = ?',
      [request.user.candidateId],
    )
    await pool.query(
      `UPDATE candidate_resume SET is_primary = FALSE
       WHERE candidate_id = ?`,
      [request.user.candidateId],
    )
    await pool.query(
      `INSERT INTO candidate_resume
       (candidate_id, resume_language, resume_title, resume_url, version_number, is_primary)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [request.user.candidateId, language, title, url || null, latest.version + 1],
    )
    if (url) {
      await pool.query(
        'UPDATE candidate_profiles SET resume_link = ? WHERE candidate_id = ?',
        [url, request.user.candidateId],
      )
    }
    response.status(201).json({ message: 'Resume saved successfully' })
  } catch {
    response.status(500).json({ error: 'Resume could not be saved' })
  }
})

app.post('/api/resume/upload', authRequired, allowRoles('CANDIDATE'), resumeUpload.single('resume'), async (request, response) => {
  if (!request.file) return response.status(400).json({ error: 'A PDF, DOC, or DOCX resume file is required' })
  try {
    const publicUrl = `/uploads/${request.file.filename}`
    const [[latest]] = await pool.query(
      'SELECT COALESCE(MAX(version_number), 0) AS version FROM candidate_resume WHERE candidate_id = ?',
      [request.user.candidateId],
    )
    await pool.query(
      'UPDATE candidate_resume SET is_primary = FALSE WHERE candidate_id = ?',
      [request.user.candidateId],
    )
    await pool.query(
      `INSERT INTO candidate_resume
       (candidate_id, resume_language, resume_title, resume_url, version_number, is_primary)
       VALUES (?, 'en', ?, ?, ?, TRUE)`,
      [request.user.candidateId, request.file.originalname, publicUrl, latest.version + 1],
    )
    await pool.query(
      'UPDATE candidate_profiles SET resume_link = ? WHERE candidate_id = ?',
      [publicUrl, request.user.candidateId],
    )
    let parsedText = ''
    if (request.file.mimetype === 'application/pdf') {
      try {
        if (pdfParse.PDFParse) {
          const parser = new pdfParse.PDFParse({ data: fs.readFileSync(request.file.path) })
          const result = await parser.getText()
          parsedText = result.text || ''
          await parser.destroy()
        }
      } catch {
        parsedText = ''
      }
    } else if (request.file.mimetype.includes('wordprocessing')) {
      try {
        parsedText = (await mammoth.extractRawText({ path: request.file.path })).value || ''
      } catch {
        parsedText = ''
      }
    }
    const extractedEmails = parsedText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []
    const extractedPhones = parsedText.match(/(?:\+?\d[\d\s().-]{7,}\d)/g) || []
    const knownSkills = ['SQL', 'Python', 'JavaScript', 'React', 'Node.js', 'Java', 'AWS', 'Power BI', 'Excel', 'Figma', 'Recruiting']
    const extractedSkills = knownSkills.filter((skill) => parsedText.toLowerCase().includes(skill.toLowerCase()))
    const [[resumeRow]] = await pool.query(
      'SELECT id FROM candidate_resume WHERE candidate_id = ? AND is_primary = TRUE ORDER BY id DESC LIMIT 1',
      [request.user.candidateId],
    )
    await pool.query(
      `INSERT INTO resume_parsed_data
       (resume_id, candidate_id, parsed_text, extracted_email, extracted_phone,
        extracted_skills, parsing_status, parsed_at)
       VALUES (?, ?, ?, ?, ?, ?, 'COMPLETED', UTC_TIMESTAMP())`,
      [
        resumeRow.id,
        request.user.candidateId,
        parsedText.slice(0, 100000) || null,
        extractedEmails[0] || null,
        extractedPhones[0]?.trim().slice(0, 30) || null,
        JSON.stringify(extractedSkills),
      ],
    )
    response.status(201).json({
      message: 'Resume uploaded successfully',
      resumeUrl: publicUrl,
      fileName: request.file.originalname,
    })
  } catch {
    fs.unlink(request.file.path, () => null)
    response.status(500).json({ error: 'Resume upload could not be saved' })
  }
})

app.get('/api/admin/overview', authRequired, allowRoles('ADMIN'), async (_request, response) => {
  try {
    const [[stats]] = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM candidates) AS candidates,
        (SELECT COUNT(*) FROM companies) AS companies,
        (SELECT COUNT(*) FROM job_postings) AS jobs,
        (SELECT COUNT(*) FROM applications) AS applications,
        (SELECT COUNT(*) FROM gig_requests) AS gigs,
        (SELECT COUNT(*) FROM audit_log) AS audit_events
    `)
    const [roles] = await pool.query(
      'SELECT role_name, COUNT(*) AS count FROM users GROUP BY role_name ORDER BY role_name',
    )
    response.json({ stats, roles })
  } catch {
    response.status(500).json({ error: 'Could not load administration overview' })
  }
})

app.get('/api/admin/users', authRequired, allowRoles('ADMIN'), async (_request, response) => {
  try {
    const [users] = await pool.query(
      'SELECT user_id, email, full_name, role_name FROM users ORDER BY full_name',
    )
    response.json(users)
  } catch {
    response.status(500).json({ error: 'Users could not be loaded' })
  }
})

app.patch('/api/admin/users/:userId/role', authRequired, allowRoles('ADMIN'), async (request, response) => {
  const userId = Number(request.params.userId)
  const roleName = String(request.body.roleName || '').toUpperCase()
  const allowed = ['CANDIDATE', 'EMPLOYER', 'RECRUITER', 'CONSULTANT', 'ADMIN']
  if (!Number.isInteger(userId) || userId < 1 || !allowed.includes(roleName)) {
    return response.status(400).json({ error: 'A valid user and role are required' })
  }
  if (userId === request.user.userId && roleName !== 'ADMIN') {
    return response.status(400).json({ error: 'You cannot remove your own administrator role' })
  }
  try {
    const [result] = await pool.query(
      'UPDATE users SET role_name = ? WHERE user_id = ?',
      [roleName, userId],
    )
    if (result.affectedRows !== 1) return response.status(404).json({ error: 'User not found' })
    response.json({ message: 'User role updated' })
  } catch {
    response.status(500).json({ error: 'User role could not be updated' })
  }
})

app.post('/api/jobs', authRequired, allowRoles('EMPLOYER', 'RECRUITER', 'ADMIN'), async (request, response) => {
  const title = String(request.body.jobTitle || '').trim()
  const jobType = String(request.body.jobType || 'Full-time')
  const experience = Number(request.body.experienceRequired || 0)
  const salaryMin = Number(request.body.salaryMin || 0)
  const salaryMax = Number(request.body.salaryMax || salaryMin)
  if (!title || salaryMax < salaryMin || experience < 0) {
    return response.status(400).json({ error: 'A valid title, experience, and salary range are required' })
  }

  try {
    const [recruiter] = await pool.query(
      'SELECT recruiter_id FROM recruiters WHERE user_id = ? LIMIT 1',
      [request.user.userId],
    )
    const [organisation] = await pool.query(
      'SELECT organisation_id FROM organisations LIMIT 1',
    )
    const [company] = await pool.query(
      'SELECT company_id FROM companies LIMIT 1',
    )
    const [category] = await pool.query(
      'SELECT category_id FROM job_categories LIMIT 1',
    )
    if (!organisation[0] || !company[0] || !category[0]) {
      return response.status(500).json({ error: 'Job master data is not configured' })
    }

    const [result] = await pool.query(
      `INSERT INTO job_postings
       (organisation_id, company_id, recruiter_id, category_id, job_title, job_type,
       experience_required, salary_min, salary_max, posted_date, availability_status,
       job_description, responsibilities, requirements, benefits)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_DATE, 'OPEN', ?, ?, ?, ?)`,
      [
        organisation[0].organisation_id,
        company[0].company_id,
        recruiter[0]?.recruiter_id || null,
        category[0].category_id,
        title,
        jobType,
        experience,
        salaryMin,
        salaryMax,
        String(request.body.jobDescription || '').trim().slice(0, 4000) || null,
        String(request.body.responsibilities || '').trim().slice(0, 4000) || null,
        String(request.body.requirements || '').trim().slice(0, 4000) || null,
        String(request.body.benefits || '').trim().slice(0, 4000) || null,
      ],
    )
    await invalidateJobsCache()
    response.status(201).json({ jobId: result.insertId, message: 'Job posted successfully' })
  } catch {
    response.status(500).json({ error: 'Job could not be posted' })
  }
})

app.get('/api/candidates/:candidateId/matches', authRequired, async (request, response) => {
  const candidateId = Number(request.params.candidateId)
  if (request.user.roleName !== 'CANDIDATE' && candidateId !== request.user.candidateId) {
    return response.status(403).json({ error: 'Candidate match data is restricted' })
  }
  if (request.user.roleName === 'CANDIDATE' && candidateId !== request.user.candidateId) {
    return response.status(403).json({ error: 'You can only view your own matches' })
  }
  try {
    await pool.query('CALL refresh_candidate_job_matches_for_candidate(?)', [candidateId])
    const [matches] = await pool.query(
      `SELECT m.job_id, j.job_title, m.skill_match_score, m.experience_score,
              m.education_score, m.location_score, m.salary_score,
              m.final_score, m.candidate_rank
       FROM candidate_job_matches m
       JOIN job_postings j ON j.job_id = m.job_id
       WHERE m.candidate_id = ?
       ORDER BY m.candidate_rank, m.job_id`,
      [candidateId],
    )
    response.json(matches)
  } catch {
    response.status(500).json({ error: 'Could not calculate candidate matches' })
  }
})

app.get('/api/applications', authRequired, async (request, response) => {
  let candidateId = Number(request.query.candidateId || 0)
  if (request.user.roleName === 'CANDIDATE') candidateId = request.user.candidateId
  try {
    const [applications] = await pool.query(
      `SELECT a.application_id, a.status, a.application_date,
              a.resume_url, a.cover_letter, a.submitted_via,
              c.candidate_id, c.first_name, c.last_name, c.city,
              j.job_id, j.job_title, j.job_type,
              co.company_name
       FROM applications a
       JOIN candidates c ON c.candidate_id = a.candidate_id
       JOIN job_postings j ON j.job_id = a.job_id
       JOIN companies co ON co.company_id = j.company_id
       WHERE (? = 0 OR a.candidate_id = ?)
       ORDER BY a.application_date DESC`,
      [candidateId, candidateId],
    )
    response.json(applications)
  } catch {
    response.status(500).json({ error: 'Could not load applications' })
  }
})

app.get('/api/applications/:applicationId/timeline', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const id = Number(request.params.applicationId)
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Invalid application ID' })
  try {
    const [[application]] = await pool.query(
      'SELECT application_date FROM applications WHERE application_id = ? AND candidate_id = ?',
      [id, request.user.candidateId],
    )
    if (!application) return response.status(404).json({ error: 'Application not found' })
    const [history] = await pool.query(
      `SELECT new_status, changed_at FROM application_status_history
       WHERE application_id = ? ORDER BY changed_at, history_id`, [id],
    )
    response.json(buildTimeline(application, history))
  } catch {
    response.status(500).json({ error: 'Could not load application timeline' })
  }
})

app.get('/api/recruiter/dashboard', authRequired, allowRoles('RECRUITER'), async (request, response) => {
  try {
    const [jobs] = await pool.query(
      `SELECT j.job_id, j.job_title, j.availability_status, c.company_name,
              COUNT(a.application_id) AS applications
       FROM recruiters r JOIN job_postings j ON j.recruiter_id = r.recruiter_id
       JOIN companies c ON c.company_id = j.company_id
       LEFT JOIN applications a ON a.job_id = j.job_id
       WHERE r.user_id = ?
       GROUP BY j.job_id, j.job_title, j.availability_status, c.company_name
       ORDER BY applications DESC, j.job_id DESC`, [request.user.userId],
    )
    const [statuses] = await pool.query(
      `SELECT a.status, COUNT(*) AS count FROM recruiters r
       JOIN job_postings j ON j.recruiter_id = r.recruiter_id
       JOIN applications a ON a.job_id = j.job_id WHERE r.user_id = ? GROUP BY a.status`,
      [request.user.userId],
    )
    response.json({ jobs, statuses })
  } catch {
    response.status(500).json({ error: 'Could not load recruiter dashboard' })
  }
})

app.get('/api/career-roadmap', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const id = Number(request.query.jobId)
  if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Select a valid job' })
  try {
    const [[job]] = await pool.query(
      `SELECT job_id, job_title FROM job_postings WHERE job_id = ? AND availability_status = 'OPEN'`, [id],
    )
    if (!job) return response.status(404).json({ error: 'Job not found' })
    const [required] = await pool.query(
      'SELECT s.skill_name FROM job_skills js JOIN skills s ON s.skill_id = js.skill_id WHERE js.job_id = ? ORDER BY s.skill_name', [id],
    )
    const [owned] = await pool.query(
      'SELECT s.skill_name FROM candidate_skills cs JOIN skills s ON s.skill_id = cs.skill_id WHERE cs.candidate_id = ?',
      [request.user.candidateId],
    )
    response.json(buildRoadmap(job, required.map((s) => s.skill_name), owned.map((s) => s.skill_name)))
  } catch {
    response.status(500).json({ error: 'Could not load career roadmap' })
  }
})

app.post('/api/applications', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const jobId = Number(request.body.jobId)
  const resumeUrl = String(request.body.resumeUrl || '').trim().slice(0, 255)
  const coverLetter = String(request.body.coverLetter || '').trim().slice(0, 3000)
  const consent = request.body.consent === true
  if (!Number.isInteger(jobId) || jobId < 1) {
    return response.status(400).json({ error: 'A valid job ID is required' })
  }
  if (coverLetter.length < 20) {
    return response.status(400).json({ error: 'Add a cover note of at least 20 characters' })
  }
  if (!consent) {
    return response.status(400).json({ error: 'Consent is required before submitting' })
  }
  try {
    await pool.query(
      `INSERT INTO applications
       (candidate_id, job_id, status, resume_url, cover_letter, submitted_via)
       VALUES (?, ?, 'APPLIED', ?, ?, 'WEB')`,
      [request.user.candidateId, jobId, resumeUrl || null, coverLetter],
    )
    response.status(201).json({ message: 'Application submitted successfully' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ error: 'You have already applied for this job' })
    }
    response.status(400).json({ error: 'Application could not be submitted' })
  }
})

app.patch('/api/applications/:applicationId/status', authRequired, allowRoles('EMPLOYER', 'RECRUITER'), async (request, response) => {
  const applicationId = Number(request.params.applicationId)
  const status = String(request.body.status || '').toUpperCase()
  const allowed = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'SELECTED', 'REJECTED', 'WITHDRAWN', 'COMPLETED']
  if (!Number.isInteger(applicationId) || !allowed.includes(status)) {
    return response.status(400).json({ error: 'Valid application ID and status are required' })
  }
  try {
    const [[application]] = await pool.query(
      `SELECT c.user_id FROM applications a
       JOIN candidates c ON c.candidate_id = a.candidate_id
       WHERE a.application_id = ?`,
      [applicationId],
    )
    await pool.query(
      'UPDATE applications SET status = ? WHERE application_id = ?',
      [status, applicationId],
    )
    await pool.query(
      'INSERT INTO application_status_history(application_id, old_status, new_status) VALUES (?, NULL, ?)',
      [applicationId, status],
    )
    if (application) {
      emitNotification(`user:${application.user_id}`, {
        notification_id: `application-${applicationId}-${Date.now()}`,
        title: 'Application status updated',
        message: `Your application moved to ${status}`,
      })
    }
    response.json({ message: `Application moved to ${status}` })
  } catch {
    response.status(500).json({ error: 'Application status could not be updated' })
  }
})

app.patch('/api/applications/:applicationId/withdraw', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const applicationId = Number(request.params.applicationId)
  if (!Number.isInteger(applicationId) || applicationId < 1) {
    return response.status(400).json({ error: 'A valid application ID is required' })
  }
  try {
    const [result] = await pool.query(
      `UPDATE applications
       SET status = 'WITHDRAWN'
       WHERE application_id = ? AND candidate_id = ? AND status NOT IN ('WITHDRAWN', 'COMPLETED', 'REJECTED')`,
      [applicationId, request.user.candidateId],
    )
    if (result.affectedRows !== 1) {
      return response.status(409).json({ error: 'This application cannot be withdrawn' })
    }
    await pool.query(
      'INSERT INTO application_status_history(application_id, old_status, new_status) VALUES (?, NULL, ?)',
      [applicationId, 'WITHDRAWN'],
    )
    response.json({ message: 'Application withdrawn successfully' })
  } catch {
    response.status(500).json({ error: 'Application could not be withdrawn' })
  }
})

app.get('/api/candidates', authRequired, allowRoles('EMPLOYER', 'RECRUITER', 'CONSULTANT'), async (_request, response) => {
  try {
    const [candidates] = await pool.query(
      `SELECT c.candidate_id, c.first_name, c.last_name, c.city,
              cp.highest_qualification, cp.total_experience, cp.current_job_title,
              cp.expected_salary,
              GROUP_CONCAT(DISTINCT s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
       FROM candidates c
       LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.candidate_id
       LEFT JOIN candidate_skills cs ON cs.candidate_id = c.candidate_id
       LEFT JOIN skills s ON s.skill_id = cs.skill_id
       GROUP BY c.candidate_id, c.first_name, c.last_name, c.city,
                cp.highest_qualification, cp.total_experience,
                cp.current_job_title, cp.expected_salary
       ORDER BY c.candidate_id`
    )
    response.json(candidates)
  } catch {
    response.status(500).json({ error: 'Could not load candidates' })
  }
})

app.get('/api/profile', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  try {
    const [[profile]] = await pool.query(
      `SELECT c.candidate_id, c.first_name, c.last_name, c.city,
              cp.highest_qualification, cp.total_experience, cp.current_job_title,
              cp.expected_salary, cp.resume_link
       FROM candidates c
       LEFT JOIN candidate_profiles cp ON cp.candidate_id = c.candidate_id
       WHERE c.candidate_id = ?`,
      [request.user.candidateId],
    )
    response.json(profile || {})
  } catch {
    response.status(500).json({ error: 'Could not load profile' })
  }
})

app.put('/api/profile', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const city = String(request.body.city || '').trim()
  const qualification = String(request.body.highestQualification || '').trim()
  const experience = Number(request.body.totalExperience || 0)
  const jobTitle = String(request.body.currentJobTitle || '').trim()
  const expectedSalary = Number(request.body.expectedSalary || 0)
  if (experience < 0 || expectedSalary < 0) {
    return response.status(400).json({ error: 'Experience and salary cannot be negative' })
  }
  try {
    await pool.query(
      'UPDATE candidates SET city = ? WHERE candidate_id = ?',
      [city || null, request.user.candidateId],
    )
    await pool.query(
      `UPDATE candidate_profiles
       SET highest_qualification = ?, total_experience = ?, current_job_title = ?, expected_salary = ?
       WHERE candidate_id = ?`,
      [qualification || null, experience, jobTitle || null, expectedSalary, request.user.candidateId],
    )
    response.json({ message: 'Profile updated successfully' })
  } catch {
    response.status(500).json({ error: 'Profile could not be updated' })
  }
})

app.post('/api/recruiter/applications/:applicationId/notes', authRequired, allowRoles('EMPLOYER', 'RECRUITER', 'ADMIN'), async (request, response) => {
  const applicationId = Number(request.params.applicationId)
  const noteText = String(request.body.noteText || '').trim().slice(0, 3000)
  if (!Number.isInteger(applicationId) || noteText.length < 2) {
    return response.status(400).json({ error: 'A valid application and note are required' })
  }
  try {
    await pool.query(
      `INSERT INTO recruiter_application_note
       (application_id, recruiter_user_id, note_text, is_private)
       VALUES (?, ?, ?, TRUE)`,
      [applicationId, request.user.userId, noteText],
    )
    response.status(201).json({ message: 'Recruiter note added' })
  } catch {
    response.status(500).json({ error: 'Recruiter note could not be saved' })
  }
})

app.post('/api/recruiter/applications/:applicationId/interviews', authRequired, allowRoles('EMPLOYER', 'RECRUITER', 'ADMIN'), async (request, response) => {
  const applicationId = Number(request.params.applicationId)
  const scheduledAt = String(request.body.scheduledAt || '')
    .replace('T', ' ')
    .replace(/Z$/, '')
    .replace(/([+-]\d{2}):(\d{2})$/, '')
  const durationMinutes = Number(request.body.durationMinutes || 60)
  const meetingUrl = String(request.body.meetingUrl || '').trim().slice(0, 2048)
  const notes = String(request.body.notes || '').trim().slice(0, 2000)
  if (!Number.isInteger(applicationId) || !scheduledAt || durationMinutes < 15) {
    return response.status(400).json({ error: 'Application, schedule, and duration are required' })
  }
  try {
    await pool.query(
      `INSERT INTO interview_schedule
       (application_id, interviewer_user_id, scheduled_at, duration_minutes, meeting_url, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [applicationId, request.user.userId, scheduledAt, durationMinutes, meetingUrl || null, notes || null],
    )
    await pool.query(
      'UPDATE applications SET status = ? WHERE application_id = ?',
      ['INTERVIEW', applicationId],
    )
    response.status(201).json({ message: 'Interview scheduled' })
  } catch {
    response.status(500).json({ error: 'Interview could not be scheduled' })
  }
})

app.patch('/api/recruiter/applications/bulk-status', authRequired, allowRoles('EMPLOYER', 'RECRUITER', 'ADMIN'), async (request, response) => {
  const applicationIds = Array.isArray(request.body.applicationIds) ? request.body.applicationIds.map(Number).filter(Number.isInteger) : []
  const status = String(request.body.status || '').toUpperCase()
  const allowed = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'SELECTED', 'REJECTED', 'WITHDRAWN', 'COMPLETED']
  if (!applicationIds.length || !allowed.includes(status)) {
    return response.status(400).json({ error: 'Application IDs and a valid status are required' })
  }
  try {
    await pool.query(
      'UPDATE applications SET status = ? WHERE application_id IN (?)',
      [status, applicationIds],
    )
    await pool.query(
      `INSERT INTO application_status_history(application_id, old_status, new_status)
       SELECT application_id, NULL, ? FROM applications WHERE application_id IN (?)`,
      [status, applicationIds],
    )
    response.json({ message: `${applicationIds.length} applications moved to ${status}` })
  } catch {
    response.status(500).json({ error: 'Bulk status update failed' })
  }
})

app.post('/api/payments/create-order', authRequired, async (request, response) => {
  const amount = Number(request.body.amount || 0)
  const currency = String(request.body.currency || 'INR').toUpperCase()
  const idempotencyKey = String(request.body.idempotencyKey || '').trim()
  if (amount <= 0 || !idempotencyKey) {
    return response.status(400).json({ error: 'Amount and idempotency key are required' })
  }
  const requestHash = crypto.createHash('sha256').update(JSON.stringify({ amount, currency })).digest('hex')
  try {
    const [existing] = await pool.query(
      `SELECT provider_reference, response_payload, status FROM payment_idempotency
       WHERE idempotency_key = ? AND payment_provider = 'demo'`,
      [idempotencyKey],
    )
    if (existing.length) return response.json(existing[0].response_payload || { orderId: existing[0].provider_reference })

    let providerReference
    let payload
    if (stripe) {
      const intent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100),
        currency: currency.toLowerCase(),
        metadata: { idempotencyKey },
        automatic_payment_methods: { enabled: true },
      })
      providerReference = intent.id
      payload = {
        orderId: intent.id,
        clientSecret: intent.client_secret,
        amount,
        currency,
        status: 'CREATED',
        userId: request.user.userId,
      }
    } else {
      providerReference = `demo_order_${crypto.randomBytes(12).toString('hex')}`
      payload = {
        orderId: providerReference,
        amount,
        currency,
        status: 'CREATED',
        userId: request.user.userId,
      }
    }
    await pool.query(
      `INSERT INTO payment_idempotency
       (idempotency_key, payment_provider, request_hash, provider_reference, response_payload, status)
       VALUES (?, ?, ?, ?, ?, 'CREATED')`,
      [idempotencyKey, stripe ? 'stripe' : 'demo', requestHash, providerReference, JSON.stringify(payload)],
    )
    response.status(201).json(payload)
  } catch {
    response.status(500).json({ error: 'Payment order could not be created' })
  }
})

app.post('/api/payments/webhook', async (request, response) => {
  let idempotencyKey
  let status
  if (stripe) {
    const signature = request.headers['stripe-signature']
    if (!signature || !request.rawBody) {
      return response.status(400).json({ error: 'Stripe signature is required' })
    }
    try {
      const event = stripe.webhooks.constructEvent(
        request.rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET,
      )
      idempotencyKey = event.data.object.metadata?.idempotencyKey
      status = event.type === 'payment_intent.succeeded'
        ? 'SUCCEEDED'
        : event.type === 'payment_intent.payment_failed'
          ? 'FAILED'
          : event.type === 'payment_intent.canceled'
            ? 'REFUNDED'
            : null
    } catch {
      return response.status(400).json({ error: 'Stripe webhook signature is invalid' })
    }
  } else {
    idempotencyKey = String(request.body.idempotencyKey || '').trim()
    status = String(request.body.status || '').toUpperCase()
  }
  if (!idempotencyKey || !['SUCCEEDED', 'FAILED', 'REFUNDED'].includes(status)) {
    return response.status(400).json({ error: 'Idempotency key and valid status are required' })
  }
  try {
    await pool.query(
      'UPDATE payment_idempotency SET status = ? WHERE idempotency_key = ?',
      [status, idempotencyKey],
    )
    if (status === 'SUCCEEDED') {
      const [[payment]] = await pool.query(
        `SELECT provider_reference, response_payload
         FROM payment_idempotency
         WHERE idempotency_key = ?`,
        [idempotencyKey],
      )
      if (payment) {
        const payload = typeof payment.response_payload === 'string'
          ? JSON.parse(payment.response_payload)
          : payment.response_payload
        const amount = Number(payload?.amount || 0)
        const userId = Number(payload?.userId || 0)
        if (amount > 0 && userId > 0) {
          const connection = await pool.getConnection()
          try {
            await connection.beginTransaction()
            await connection.query(
              'INSERT INTO wallets(user_id, balance) VALUES (?, 0) ON DUPLICATE KEY UPDATE wallet_id=LAST_INSERT_ID(wallet_id)',
              [userId],
            )
            const [[wallet]] = await connection.query(
              'SELECT wallet_id FROM wallets WHERE user_id = ?',
              [userId],
            )
            await connection.query(
              'UPDATE wallets SET balance = balance + ? WHERE wallet_id = ?',
              [amount, wallet.wallet_id],
            )
            await connection.query(
              `INSERT IGNORE INTO payment_transactions
               (wallet_id, amount, payment_reference, payment_status)
               VALUES (?, ?, ?, 'COMPLETED')`,
              [wallet.wallet_id, amount, payment.provider_reference],
            )
            await connection.query(
              `INSERT INTO wallet_ledger
               (wallet_id, entry_type, amount, reference_type, reference_id)
               VALUES (?, 'CREDIT', ?, 'PAYMENT', NULL)`,
              [wallet.wallet_id, amount],
            )
            await connection.commit()
          } catch (error) {
            await connection.rollback()
            throw error
          } finally {
            connection.release()
          }
        }
      }
    }
    response.json({ received: true, status })
  } catch {
    response.status(500).json({ error: 'Webhook could not be processed' })
  }
})

app.get('/api/notifications', authRequired, async (request, response) => {
  try {
    const [notifications] = await pool.query(
      `SELECT notification_id, title, message, read_at, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC LIMIT 20`,
      [request.user.userId],
    )
    response.json(notifications)
  } catch {
    response.status(500).json({ error: 'Could not load notifications' })
  }
})

app.get('/api/gigs', async (_request, response) => {
  try {
    const [gigs] = await pool.query(
      `SELECT gig_request_id, title, start_at, end_at, status
       FROM gig_requests
       WHERE status = 'OPEN'
       ORDER BY start_at DESC`,
    )
    response.json(gigs)
  } catch {
    response.status(500).json({ error: 'Could not load gig requests' })
  }
})

app.post('/api/gigs/:gigId/applications', authRequired, allowRoles('CANDIDATE'), async (request, response) => {
  const gigId = Number(request.params.gigId)
  if (!Number.isInteger(gigId) || gigId < 1) {
    return response.status(400).json({ error: 'A valid gig ID is required' })
  }
  try {
    await pool.query(
      `INSERT INTO gig_applications(gig_request_id, applicant_user_id, application_status)
       VALUES (?, ?, 'APPLIED')`,
      [gigId, request.user.userId],
    )
    response.status(201).json({ message: 'Gig application submitted' })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return response.status(409).json({ error: 'You have already applied for this gig' })
    }
    response.status(500).json({ error: 'Gig application could not be submitted' })
  }
})

app.get('/api/wallet', authRequired, async (request, response) => {
  try {
    await pool.query(
      'INSERT INTO wallets(user_id, balance) VALUES (?, 0) ON DUPLICATE KEY UPDATE wallet_id=wallet_id',
      [request.user.userId],
    )
    const [[wallet]] = await pool.query(
      'SELECT wallet_id, balance FROM wallets WHERE user_id = ?',
      [request.user.userId],
    )
    const [ledger] = await pool.query(
      `SELECT entry_type, amount, reference_type, reference_id, created_at
       FROM wallet_ledger WHERE wallet_id = ? ORDER BY created_at DESC LIMIT 50`,
      [wallet.wallet_id],
    )
    response.json({ balance: wallet.balance, ledger })
  } catch {
    response.status(500).json({ error: 'Wallet could not be loaded' })
  }
})

app.get('/api/subscriptions', authRequired, async (request, response) => {
  try {
    const [plans] = await pool.query(
      'SELECT plan_id, plan_name, credit_limit, monthly_price FROM subscription_plans ORDER BY monthly_price',
    )
    const [assignments] = await pool.query(
      `SELECT sl.licence_id, sp.plan_name, sl.start_date, sl.end_date
       FROM licence_assignments la
       JOIN subscription_licences sl ON sl.licence_id = la.licence_id
       JOIN subscription_plans sp ON sp.plan_id = sl.plan_id
       WHERE la.user_id = ? ORDER BY sl.start_date DESC`,
      [request.user.userId],
    )
    response.json({ plans, assignments })
  } catch {
    response.status(500).json({ error: 'Subscriptions could not be loaded' })
  }
})

app.post('/api/subscriptions', authRequired, async (request, response) => {
  const planId = Number(request.body.planId)
  if (!Number.isInteger(planId) || planId < 1) {
    return response.status(400).json({ error: 'A valid plan ID is required' })
  }
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const [[plan]] = await connection.query(
      'SELECT plan_id FROM subscription_plans WHERE plan_id = ?',
      [planId],
    )
    if (!plan) {
      await connection.rollback()
      return response.status(404).json({ error: 'Subscription plan not found' })
    }
    const licenceKey = `LIC-${crypto.randomBytes(12).toString('hex').toUpperCase()}`
    const [licence] = await connection.query(
      `INSERT INTO subscription_licences(plan_id, licence_key, start_date, end_date)
       VALUES (?, ?, CURRENT_DATE, DATE_ADD(CURRENT_DATE, INTERVAL 1 MONTH))`,
      [planId, licenceKey],
    )
    await connection.query(
      'INSERT INTO licence_assignments(licence_id, user_id) VALUES (?, ?)',
      [licence.insertId, request.user.userId],
    )
    await connection.commit()
    response.status(201).json({ message: 'Subscription activated', licenceKey })
  } catch (error) {
    await connection.rollback()
    logger.error({ err: error }, 'Subscription activation failed')
    response.status(500).json({ error: 'Subscription could not be activated' })
  } finally {
    connection.release()
  }
})

app.get('/api/consultant/sourcing', authRequired, allowRoles('CONSULTANT'), async (request, response) => {
  try {
    const [requests] = await pool.query(
      `SELECT sr.sourcing_id, sr.job_id, sr.request_status, sr.created_at,
              j.job_title, c.company_name
       FROM sourcing_requests sr
       JOIN job_postings j ON j.job_id = sr.job_id
       JOIN companies c ON c.company_id = j.company_id
       WHERE sr.consultant_user_id = ?
       ORDER BY sr.created_at DESC`,
      [request.user.userId],
    )
    response.json(requests)
  } catch {
    response.status(500).json({ error: 'Sourcing requests could not be loaded' })
  }
})

app.post('/api/consultant/sourcing/:sourcingId/shortlist', authRequired, allowRoles('CONSULTANT'), async (request, response) => {
  const sourcingId = Number(request.params.sourcingId)
  const candidateId = Number(request.body.candidateId)
  if (!Number.isInteger(sourcingId) || !Number.isInteger(candidateId)) {
    return response.status(400).json({ error: 'A valid sourcing request and candidate are required' })
  }
  try {
    const [[requestRow]] = await pool.query(
      'SELECT sourcing_id FROM sourcing_requests WHERE sourcing_id = ? AND consultant_user_id = ?',
      [sourcingId, request.user.userId],
    )
    if (!requestRow) return response.status(404).json({ error: 'Sourcing request not found' })
    await pool.query(
      `INSERT INTO consultant_shortlists(sourcing_id, candidate_id, decision)
       VALUES (?, ?, 'PENDING')`,
      [sourcingId, candidateId],
    )
    response.status(201).json({ message: 'Candidate shortlisted' })
  } catch {
    response.status(500).json({ error: 'Candidate could not be shortlisted' })
  }
})

app.get('/api/roles', async (_request, response) => {
  try {
    const [roles] = await pool.query(
      `SELECT role_name, COUNT(*) AS user_count
       FROM users
       GROUP BY role_name
       ORDER BY role_name`,
    )
    response.json(roles)
  } catch {
    response.status(500).json({ error: 'Could not load roles' })
  }
})

app.get('/api/metrics', authRequired, allowRoles('ADMIN'), (_request, response) => {
  response.json({
    uptimeSeconds: Math.round(process.uptime()),
    memory: process.memoryUsage(),
    requests: requestMetrics,
  })
})

app.get('/api/search/jobs', async (request, response) => {
    const query = String(request.query.q || '').trim()
    if (!query) return response.status(400).json({ error: 'Search query is required' })
    if (!elastic) {
      const [jobs] = await pool.query(
        `SELECT j.job_id, j.job_title, j.job_type, j.experience_required,
                j.salary_min, j.salary_max, c.company_name, cl.city,
                1 AS relevance
         FROM job_postings j
         JOIN companies c ON c.company_id = j.company_id
         LEFT JOIN company_locations cl ON cl.company_id = c.company_id
         WHERE j.availability_status = 'OPEN'
           AND (j.job_title LIKE CONCAT('%', ?, '%') OR c.company_name LIKE CONCAT('%', ?, '%'))
         ORDER BY relevance DESC
         LIMIT 50`,
        [query, query],
      )
      return response.json({ engine: 'mysql-fallback', jobs })
    }
    try {
      const result = await elastic.search({
        index: 'job_portal_jobs',
        size: 50,
        query: {
          bool: {
            should: [
              { match: { job_title: { query, boost: 3 } } },
              { match: { company_name: { query, boost: 2 } } },
              { match: { skills: query } },
            ],
            minimum_should_match: 1,
          },
        },
      })
      response.json({
        engine: 'elasticsearch',
        jobs: result.hits.hits.map((hit) => ({ job_id: hit._id, relevance: hit._score, ...hit._source })),
      })
    } catch (error) {
      logger.error({ err: error }, 'Elasticsearch search failed')
      response.status(503).json({ error: 'Search service unavailable; use /api/jobs for database fallback' })
    }
})

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    return response.status(400).json({ error: 'Resume upload is invalid or larger than 5 MB' })
  }
  if (error) return response.status(400).json({ error: error.message || 'Request could not be processed' })
  return response.status(500).json({ error: 'Unexpected server error' })
})

app.use((_request, response) => {
  response.status(404).json({ error: 'API route not found' })
})

export { app, pool }

if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 4000)
  const httpServer = createServer(app)
  const socketServer = new SocketServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  })
  socketServer.use((socket, next) => {
    const token = socket.handshake.auth?.token
    if (!token) return next(new Error('Authentication required'))
    try {
      socket.user = jwt.verify(token, jwtSecret)
      return next()
    } catch {
      return next(new Error('Invalid or expired session'))
    }
  })
  socketServer.on('connection', (socket) => {
    socket.join(`role:${socket.user.roleName}`)
    socket.join(`user:${socket.user.userId}`)
    socket.on('notification:read', (notificationId) => {
      if (Number.isInteger(Number(notificationId))) socket.emit('notification:read:ack', { notificationId: Number(notificationId) })
    })
  })
  app.set('socketServer', socketServer)
  httpServer.listen(port, () => {
    console.log(`Talentra API listening on http://localhost:${port}`)
  })
}
