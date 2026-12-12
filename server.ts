import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import bcrypt from 'bcryptjs';

const PORT = 3000;
const HOST = '0.0.0.0';
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral in-memory fallback signing key when SESSION_SECRET is unset
const SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

type UserRole = 'trainee' | 'coach';

interface StoredUser {
  id: string;
  collectionId: string;
  collectionName: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  verified: boolean;
  emailVisibility: boolean;
  passwordHash: string;
  created: string;
  updated: string;
}

const COACH_USER_ID = 'coach_enrique';
const COACH_EMAIL = 'enriquecrivera@gmail.com';
const COACH_IDENTITIES = new Set([
  COACH_EMAIL,
  'enrique_coach',
  'enriquecrivera',
  'enrique',
  'coach',
]);
const RESERVED_COACH_USERNAMES = new Set([
  'enrique_coach',
  'enriquecrivera',
  'enrique',
  'coach',
  'admin',
]);
const usersById = new Map<string, StoredUser>();
let claimedCoachPasswordHash: string | null = null;
const coachCreatedAt = new Date().toISOString();

function getEnvCoachPasscode(): string {
  const raw = (process.env.COACH_PASSCODE ?? '').trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"') && raw.length >= 2) ||
    (raw.startsWith("'") && raw.endsWith("'") && raw.length >= 2)
  ) {
    return raw.slice(1, -1).trim();
  }
  return raw;
}

function getCoachRecord() {
  return {
    id: COACH_USER_ID,
    collectionId: '_pb_users_auth_',
    collectionName: 'users',
    username: 'enrique_coach',
    email: COACH_EMAIL,
    name: 'Enrique Castillo',
    role: 'coach' as const,
    verified: true,
    emailVisibility: false,
    created: coachCreatedAt,
    updated: coachCreatedAt,
  };
}

function timingSafeSecretEqual(a: string, b: string): boolean {
  const aDigest = crypto.createHash('sha256').update(a).digest();
  const bDigest = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aDigest, bDigest);
}

async function verifyCoachPassword(
  password: string
): Promise<'unconfigured' | 'valid' | 'invalid'> {
  const envPasscode = getEnvCoachPasscode();
  if (envPasscode) {
    return timingSafeSecretEqual(password, envPasscode) ? 'valid' : 'invalid';
  }
  if (claimedCoachPasswordHash) {
    return (await bcrypt.compare(password, claimedCoachPasswordHash)) ? 'valid' : 'invalid';
  }
  return 'unconfigured';
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    collectionId: user.collectionId,
    collectionName: user.collectionName,
    username: user.username,
    email: user.email,
    name: user.name,
    role: user.role,
    verified: user.verified,
    emailVisibility: user.emailVisibility,
    created: user.created,
    updated: user.updated,
  };
}

function signToken(userId: string, role: UserRole): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7;
  const payload = Buffer.from(
    JSON.stringify({ id: userId, role, type: 'auth', collectionId: '_pb_users_auth_', exp })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyToken(token: string): { userId: string; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      id?: string;
      role?: string;
      exp?: number;
    };
    if (!parsed.id || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    const role: UserRole = parsed.role === 'coach' ? 'coach' : 'trainee';
    return { userId: parsed.id, role };
  } catch {
    return null;
  }
}

function parseCookieToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1).trim();
    if (k === 'pb_auth_token') {
      return decodeURIComponent(v);
    }
  }
  return null;
}

function setAuthCookie(res: express.Response, token: string) {
  res.setHeader(
    'Set-Cookie',
    `pb_auth_token=${encodeURIComponent(token)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${60 * 60 * 24 * 7}`
  );
}

function clearAuthCookie(res: express.Response) {
  res.setHeader(
    'Set-Cookie',
    'pb_auth_token=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0'
  );
}

function isSameOriginMutation(req: express.Request): boolean {
  const origin = req.headers.origin;
  const rawHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString();
  const host = rawHost.split(',')[0].trim();
  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) return true;
    } catch {
      return false;
    }
  }
  return Boolean(req.headers['x-requested-with'] || req.headers.authorization);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ code: 200, message: 'API is healthy.' });
  });

  // PocketBase-compatible auth-methods endpoint
  app.get('/api/collections/users/auth-methods', (_req, res) => {
    res.json({
      mfa: { enabled: false, duration: 0 },
      otp: { enabled: false, duration: 0 },
      password: {
        enabled: true,
        identityFields: ['username', 'email'],
      },
      oauth2: {
        enabled: false,
        providers: [],
      },
      // Legacy PocketBase fields for SDK compatibility
      usernamePassword: true,
      emailPassword: true,
      authProviders: [],
    });
  });

  // PocketBase-compatible user registration endpoint
  app.post('/api/collections/users/records', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawUsername = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const passwordConfirm = typeof body.passwordConfirm === 'string' ? body.passwordConfirm : '';

    if (!/^[a-z0-9_.-]{3,32}$/.test(rawUsername)) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to create record.',
        data: {
          username: {
            code: 'validation_invalid_format',
            message: 'Username must be 3–32 characters (letters, numbers, _, ., -).',
          },
        },
      });
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to create record.',
        data: {
          email: {
            code: 'validation_is_email',
            message: 'Must be a valid email address.',
          },
        },
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to create record.',
        data: {
          password: {
            code: 'validation_min_text_constraint',
            message: 'Password must be at least 8 characters.',
          },
        },
      });
    }

    if (password !== passwordConfirm) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to create record.',
        data: {
          passwordConfirm: {
            code: 'validation_values_mismatch',
            message: 'Passwords do not match.',
          },
        },
      });
    }

    if (RESERVED_COACH_USERNAMES.has(rawUsername)) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to create record.',
        data: {
          username: {
            code: 'validation_not_unique',
            message: 'This username is reserved.',
          },
        },
      });
    }

    if (rawEmail && rawEmail === COACH_EMAIL) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to create record.',
        data: {
          email: {
            code: 'validation_not_unique',
            message: 'This email is reserved for the coach account.',
          },
        },
      });
    }

    for (const existing of usersById.values()) {
      if (existing.username === rawUsername) {
        return res.status(400).json({
          code: 400,
          message: 'Failed to create record.',
          data: {
            username: {
              code: 'validation_not_unique',
              message: 'This username is already taken.',
            },
          },
        });
      }
      if (rawEmail && existing.email === rawEmail) {
        return res.status(400).json({
          code: 400,
          message: 'Failed to create record.',
          data: {
            email: {
              code: 'validation_not_unique',
              message: 'This email is already registered.',
            },
          },
        });
      }
    }

    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash(password, 10);
    const id = `usr_${crypto.randomBytes(8).toString('hex')}`;

    // Always force role to 'trainee' on public signup
    const newUser: StoredUser = {
      id,
      collectionId: '_pb_users_auth_',
      collectionName: 'users',
      username: rawUsername,
      email: rawEmail || `${rawUsername}@users.kikefit.local`,
      name: rawName || rawUsername,
      role: 'trainee',
      verified: true,
      emailVisibility: false,
      passwordHash,
      created: now,
      updated: now,
    };

    usersById.set(id, newUser);
    return res.status(200).json(sanitizeUser(newUser));
  });

  // PocketBase-compatible password login endpoint
  app.post('/api/collections/users/auth-with-password', async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const identity =
      typeof body.identity === 'string' ? body.identity.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!identity || !password) {
      return res.status(400).json({
        code: 400,
        message: 'Identity and password are required.',
        data: {},
      });
    }

    if (COACH_IDENTITIES.has(identity)) {
      const check = await verifyCoachPassword(password);
      if (check === 'unconfigured') {
        return res.status(400).json({
          code: 400,
          message: 'Coach password is not set yet. Use Coach sign in to set it up first.',
          data: {},
        });
      }
      if (check !== 'valid') {
        return res.status(400).json({
          code: 400,
          message: 'Failed to authenticate.',
          data: {},
        });
      }
      const token = signToken(COACH_USER_ID, 'coach');
      setAuthCookie(res, token);
      return res.json({
        token,
        record: getCoachRecord(),
      });
    }

    let matchedUser: StoredUser | undefined;
    for (const u of usersById.values()) {
      if (u.username === identity || u.email === identity) {
        matchedUser = u;
        break;
      }
    }

    if (!matchedUser) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to authenticate.',
        data: {},
      });
    }

    const validPassword = await bcrypt.compare(password, matchedUser.passwordHash);
    if (!validPassword) {
      return res.status(400).json({
        code: 400,
        message: 'Failed to authenticate.',
        data: {},
      });
    }

    const token = signToken(matchedUser.id, matchedUser.role);
    setAuthCookie(res, token);
    return res.json({
      token,
      record: sanitizeUser(matchedUser),
    });
  });

  // PocketBase-compatible auth-refresh endpoint
  app.post('/api/collections/users/auth-refresh', (req, res) => {
    if (!isSameOriginMutation(req)) {
      return res.status(403).json({ code: 403, message: 'Invalid origin.', data: {} });
    }
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();
    const rawToken = bearer || parseCookieToken(req.headers.cookie);

    if (!rawToken) {
      return res.status(401).json({ code: 401, message: 'Not authenticated.', data: {} });
    }

    const verified = verifyToken(rawToken);
    if (!verified) {
      return res.status(401).json({ code: 401, message: 'Invalid or expired token.', data: {} });
    }

    if (verified.userId === COACH_USER_ID && verified.role === 'coach') {
      const freshToken = signToken(COACH_USER_ID, 'coach');
      setAuthCookie(res, freshToken);
      return res.json({
        token: freshToken,
        record: getCoachRecord(),
      });
    }

    const user = usersById.get(verified.userId);
    if (!user) {
      return res.status(401).json({ code: 401, message: 'User not found.', data: {} });
    }

    const freshToken = signToken(user.id, user.role);
    setAuthCookie(res, freshToken);
    return res.json({
      token: freshToken,
      record: sanitizeUser(user),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!isSameOriginMutation(req)) {
      return res.status(403).json({ code: 403, message: 'Invalid origin.' });
    }
    clearAuthCookie(res);
    return res.json({ ok: true });
  });

  // Coach status: reports whether first-run coach password setup is still unclaimed
  app.get('/api/coach/status', (_req, res) => {
    const envConfigured = Boolean(getEnvCoachPasscode());
    res.json({
      envConfigured,
      needsSetup: !envConfigured && !claimedCoachPasswordHash,
    });
  });

  // Atomic first-run coach password setup (locks once claimed or when COACH_PASSCODE env is set)
  app.post('/api/coach/claim', async (req, res) => {
    if (!isSameOriginMutation(req)) {
      return res.status(403).json({ code: 403, message: 'Invalid origin.' });
    }
    if (getEnvCoachPasscode() || claimedCoachPasswordHash) {
      return res.status(409).json({
        code: 409,
        message: 'Coach credentials are already configured.',
      });
    }
    const body = req.body as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const passwordConfirm = typeof body.passwordConfirm === 'string' ? body.passwordConfirm : '';

    if (password.length < 8) {
      return res.status(400).json({
        code: 400,
        message: 'Coach password must be at least 8 characters.',
      });
    }
    if (password !== passwordConfirm) {
      return res.status(400).json({
        code: 400,
        message: 'Passwords do not match.',
      });
    }

    claimedCoachPasswordHash = await bcrypt.hash(password, 10);
    const token = signToken(COACH_USER_ID, 'coach');
    setAuthCookie(res, token);
    return res.json({
      token,
      record: getCoachRecord(),
    });
  });

  // Coach password login (verifies COACH_PASSCODE env first, then claimed fallback hash)
  app.post('/api/coach/login', async (req, res) => {
    if (!isSameOriginMutation(req)) {
      return res.status(403).json({ code: 403, message: 'Invalid origin.' });
    }
    const body = req.body as Record<string, unknown>;
    const identity =
      typeof body.identity === 'string' ? body.identity.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      return res.status(400).json({ code: 400, message: 'Coach password is required.' });
    }
    if (identity && !COACH_IDENTITIES.has(identity)) {
      return res.status(401).json({
        code: 401,
        message: `Invalid coach email. Use ${COACH_EMAIL}.`,
      });
    }

    const check = await verifyCoachPassword(password);
    if (check === 'unconfigured') {
      return res.status(400).json({
        code: 400,
        message: 'Coach password has not been configured yet.',
      });
    }
    if (check !== 'valid') {
      return res.status(401).json({
        code: 401,
        message: 'Invalid coach password.',
      });
    }

    const token = signToken(COACH_USER_ID, 'coach');
    setAuthCookie(res, token);
    return res.json({
      token,
      record: getCoachRecord(),
    });
  });

  // Server-enforced coach role verification endpoint
  app.get('/api/coach/session', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const bearer = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : authHeader.trim();
    const rawToken = bearer || parseCookieToken(req.headers.cookie);

    if (!rawToken) {
      return res.status(401).json({ code: 401, message: 'Not authenticated.' });
    }
    const verified = verifyToken(rawToken);
    if (!verified) {
      return res.status(401).json({ code: 401, message: 'Invalid or expired token.' });
    }
    if (verified.role !== 'coach') {
      return res.status(403).json({ code: 403, message: 'Coach access required.' });
    }
    return res.json({ ok: true, record: getCoachRecord() });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if ((req.method !== 'GET' && req.method !== 'HEAD') || req.path.startsWith('/api/')) {
        return next();
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`KikeFit server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
