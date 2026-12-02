import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type { AllocationMap, CauseId } from './src/types.ts';
import { extractReceiptHybrid } from './server/gemini.ts';
import {
  consumeOAuthExchangeCode,
  createOAuthExchangeCode,
  hashPassword,
  requireAuth,
  signAuthToken,
  signOAuthState,
  verifyAuthToken,
  verifyOAuthState,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  buildImpactState,
  consumeAllocationToken,
  createAllocationToken,
  createUser,
  findUserByEmail,
  hashBuffer,
  hashIdentifier,
  isAnyHashUsed,
  normalizeTicketNumber,
  readStore,
  recordContribution,
  recordHashesUsed,
  upsertOAuthUser,
  writeStore,
} from './server/store.ts';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

const VALID_CAUSES: CauseId[] = [
  'pens',
  'books',
  'backpacks',
  'clothes_tablets',
  'school_bus',
];

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getBaseAppUrl(): string {
  const configured = process.env.APP_URL;
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/$/, '');
  }
  const port = Number(process.env.PORT) || 3000;
  return `http://localhost:${port}`;
}

function renderPopupPostMessageHtml(payload: Record<string, unknown>, messageText: string): string {
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="fr">
  <head>
    <meta charset="utf-8" />
    <title>SOS Merci — Authentification</title>
    <style>
      body { font-family: system-ui, sans-serif; background: #F8FAFC; color: #0E0868; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; text-align: center; }
    </style>
  </head>
  <body>
    <p>${messageText}</p>
    <script>
      if (window.opener) {
        window.opener.postMessage(${safeJson}, '*');
        window.close();
      } else {
        window.location.href = '/';
      }
    </script>
  </body>
</html>`;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/auth/register', (req, res) => {
    const { name, email, password } = req.body as {
      name?: unknown;
      email?: unknown;
      password?: unknown;
    };

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      name.trim().length < 2 ||
      !isValidEmail(email.trim()) ||
      password.length < 6
    ) {
      return res.status(400).json({ errorCode: 'INVALID_CREDENTIALS_FORMAT' });
    }

    const store = readStore();
    if (findUserByEmail(store, email)) {
      return res.status(409).json({ errorCode: 'EMAIL_ALREADY_EXISTS' });
    }

    const passwordHash = hashPassword(password);
    const created = createUser(store, name, email, passwordHash);
    writeStore(store);

    const user = { id: created.id, name: created.name, email: created.email };
    const token = signAuthToken(user);
    return res.status(201).json({ token, user });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body as {
      email?: unknown;
      password?: unknown;
    };

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ errorCode: 'INVALID_INPUT' });
    }

    const store = readStore();
    const found = findUserByEmail(store, email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return res.status(401).json({ errorCode: 'INVALID_LOGIN' });
    }

    const user = { id: found.id, name: found.name, email: found.email };
    const token = signAuthToken(user);
    return res.json({ token, user });
  });

  // Google (Gmail) OAuth URL
  app.get('/api/auth/oauth/google/url', (_req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return res.status(503).json({ errorCode: 'OAUTH_NOT_CONFIGURED', provider: 'google' });
    }

    const redirectUri = `${getBaseAppUrl()}/api/auth/oauth/google/callback`;
    const state = signOAuthState('google');
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
      state,
    });

    return res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  });

  // Google (Gmail) OAuth Callback
  app.get(['/api/auth/oauth/google/callback', '/api/auth/oauth/google/callback/'], async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';

    if (!code || !verifyOAuthState(state, 'google')) {
      return res
        .status(400)
        .send(
          renderPopupPostMessageHtml(
            { type: 'OAUTH_AUTH_ERROR', provider: 'google' },
            'Connexion Google annulée ou invalide.'
          )
        );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      return res
        .status(503)
        .send(
          renderPopupPostMessageHtml(
            { type: 'OAUTH_AUTH_ERROR', provider: 'google' },
            'Configuration Google OAuth manquante.'
          )
        );
    }

    try {
      const redirectUri = `${getBaseAppUrl()}/api/auth/oauth/google/callback`;
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        throw new Error('GOOGLE_TOKEN_EXCHANGE_FAILED');
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        throw new Error('GOOGLE_ACCESS_TOKEN_MISSING');
      }

      const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });

      if (!profileRes.ok) {
        throw new Error('GOOGLE_PROFILE_FAILED');
      }

      const profile = (await profileRes.json()) as {
        sub?: string;
        name?: string;
        email?: string;
      };

      if (!profile.sub) {
        throw new Error('GOOGLE_SUB_MISSING');
      }

      const store = readStore();
      const storedUser = upsertOAuthUser(
        store,
        'google',
        profile.sub,
        profile.name || profile.email || 'Donateur SOS',
        profile.email
      );
      writeStore(store);

      const exchangeCode = createOAuthExchangeCode({
        id: storedUser.id,
        name: storedUser.name,
        email: storedUser.email,
      });

      return res.send(
        renderPopupPostMessageHtml(
          { type: 'OAUTH_AUTH_SUCCESS', provider: 'google', exchangeCode },
          'Connexion réussie. Cette fenêtre va se fermer automatiquement.'
        )
      );
    } catch (err) {
      console.error('Google OAuth error:', err);
      return res
        .status(500)
        .send(
          renderPopupPostMessageHtml(
            { type: 'OAUTH_AUTH_ERROR', provider: 'google' },
            'Échec de la connexion avec Google.'
          )
        );
    }
  });

  // Facebook OAuth URL
  app.get('/api/auth/oauth/facebook/url', (_req, res) => {
    const appId = process.env.FACEBOOK_APP_ID;
    const appSecret = process.env.FACEBOOK_APP_SECRET;
    if (!appId || !appSecret) {
      return res.status(503).json({ errorCode: 'OAUTH_NOT_CONFIGURED', provider: 'facebook' });
    }

    const redirectUri = `${getBaseAppUrl()}/api/auth/oauth/facebook/callback`;
    const state = signOAuthState('facebook');
    const params = new URLSearchParams({
      client_id: appId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'email,public_profile',
      state,
    });

    return res.json({ url: `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}` });
  });

  // Facebook OAuth Callback
  app.get(['/api/auth/oauth/facebook/callback', '/api/auth/oauth/facebook/callback/'], async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';

    if (!code || !verifyOAuthState(state, 'facebook')) {
      return res
        .status(400)
        .send(
          renderPopupPostMessageHtml(
            { type: 'OAUTH_AUTH_ERROR', provider: 'facebook' },
            'Connexion Facebook annulée ou invalide.'
          )
        );
    }

    const appId = process.env.FACEBOOK_APP_ID;
    const appSecret = process.env.FACEBOOK_APP_SECRET;
    if (!appId || !appSecret) {
      return res
        .status(503)
        .send(
          renderPopupPostMessageHtml(
            { type: 'OAUTH_AUTH_ERROR', provider: 'facebook' },
            'Configuration Facebook OAuth manquante.'
          )
        );
    }

    try {
      const redirectUri = `${getBaseAppUrl()}/api/auth/oauth/facebook/callback`;
      const tokenParams = new URLSearchParams({
        client_id: appId,
        client_secret: appSecret,
        redirect_uri: redirectUri,
        code,
      });

      const tokenRes = await fetch(
        `https://graph.facebook.com/v19.0/oauth/access_token?${tokenParams.toString()}`
      );
      if (!tokenRes.ok) {
        throw new Error('FACEBOOK_TOKEN_EXCHANGE_FAILED');
      }

      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) {
        throw new Error('FACEBOOK_ACCESS_TOKEN_MISSING');
      }

      const profileRes = await fetch(
        `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(
          tokenJson.access_token
        )}`
      );
      if (!profileRes.ok) {
        throw new Error('FACEBOOK_PROFILE_FAILED');
      }

      const profile = (await profileRes.json()) as {
        id?: string;
        name?: string;
        email?: string;
      };

      if (!profile.id) {
        throw new Error('FACEBOOK_ID_MISSING');
      }

      const store = readStore();
      const storedUser = upsertOAuthUser(
        store,
        'facebook',
        profile.id,
        profile.name || profile.email || 'Donateur SOS',
        profile.email
      );
      writeStore(store);

      const exchangeCode = createOAuthExchangeCode({
        id: storedUser.id,
        name: storedUser.name,
        email: storedUser.email,
      });

      return res.send(
        renderPopupPostMessageHtml(
          { type: 'OAUTH_AUTH_SUCCESS', provider: 'facebook', exchangeCode },
          'Connexion réussie. Cette fenêtre va se fermer automatiquement.'
        )
      );
    } catch (err) {
      console.error('Facebook OAuth error:', err);
      return res
        .status(500)
        .send(
          renderPopupPostMessageHtml(
            { type: 'OAUTH_AUTH_ERROR', provider: 'facebook' },
            'Échec de la connexion avec Facebook.'
          )
        );
    }
  });

  // Exchange one-time OAuth code for Bearer session token
  app.post('/api/auth/oauth/exchange', (req, res) => {
    const { exchangeCode } = req.body as { exchangeCode?: unknown };
    if (typeof exchangeCode !== 'string' || !exchangeCode) {
      return res.status(400).json({ errorCode: 'INVALID_EXCHANGE_CODE' });
    }
    const result = consumeOAuthExchangeCode(exchangeCode);
    if (!result) {
      return res.status(401).json({ errorCode: 'EXCHANGE_EXPIRED' });
    }
    return res.json(result);
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    return res.json({ user: req.user });
  });

  app.get('/api/impact', (req, res) => {
    const header = req.headers.authorization;
    const token = header && header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
    const user = token ? verifyAuthToken(token) : null;
    const store = readStore();
    res.json(buildImpactState(store, user?.id));
  });

  app.post('/api/receipt/analyze', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { fileBase64, mimeType } = req.body as {
        fileBase64?: unknown;
        mimeType?: unknown;
      };

      if (typeof fileBase64 !== 'string' || typeof mimeType !== 'string') {
        return res.status(400).json({ errorCode: 'INVALID_PAYLOAD' });
      }

      const normalizedMime = mimeType.toLowerCase() === 'image/jpg' ? 'image/jpeg' : mimeType.toLowerCase();
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        return res.status(400).json({ errorCode: 'UNSUPPORTED_FILE_TYPE' });
      }

      const cleanBase64 = fileBase64.includes(',') ? fileBase64.split(',')[1] : fileBase64;
      const buffer = Buffer.from(cleanBase64, 'base64');
      if (!buffer.length || buffer.length > MAX_FILE_BYTES) {
        return res.status(400).json({ errorCode: 'INVALID_FILE_SIZE' });
      }

      const fileHash = hashBuffer(buffer);
      const store = readStore();

      // Prevent uploading the exact same receipt file twice
      if (isAnyHashUsed(store, [fileHash])) {
        return res.status(409).json({ errorCode: 'DUPLICATE_TICKET' });
      }

      const extraction = await extractReceiptHybrid(buffer, cleanBase64, normalizedMime);

      const ticketHash = extraction.ticketNumber
        ? hashIdentifier(`ticket:${normalizeTicketNumber(extraction.ticketNumber)}`)
        : null;

      // Prevent uploading the same ticket number twice
      if (ticketHash && isAnyHashUsed(store, [ticketHash])) {
        return res.status(409).json({ errorCode: 'DUPLICATE_TICKET' });
      }

      if (extraction.isBlurry && extraction.amountDt < 1) {
        return res.json({
          status: 'unreadable',
          amountDt: 0,
          foundDonationLine: false,
          matchedLine: '',
          ticketHash,
          fileHash,
        });
      }

      if (!extraction.foundDonationLine || extraction.amountDt < 1) {
        return res.json({
          status: 'no_donation_line',
          amountDt: extraction.amountDt,
          foundDonationLine: extraction.foundDonationLine,
          matchedLine: extraction.matchedLine,
          ticketHash,
          fileHash,
        });
      }

      // Mark ticket as used immediately once successfully read so it cannot be uploaded twice
      recordHashesUsed(store, [fileHash, ticketHash]);
      writeStore(store);

      const allocationToken = createAllocationToken(
        [fileHash, ticketHash].filter((h): h is string => Boolean(h)),
        extraction.amountDt
      );

      return res.json({
        status: 'ok',
        amountDt: extraction.amountDt,
        foundDonationLine: true,
        matchedLine: extraction.matchedLine,
        ticketHash,
        fileHash,
        allocationToken,
      });
    } catch (err: unknown) {
      const anyErr = err as { status?: number; message?: string };
      const message = anyErr?.message || 'UNKNOWN_ERROR';
      const status = anyErr?.status;
      if (message === 'GEMINI_API_KEY_MISSING') {
        console.error('Receipt analysis error: GEMINI_API_KEY_MISSING');
        return res.status(503).json({ errorCode: 'GEMINI_NOT_CONFIGURED' });
      }
      if (status === 503 || status === 429) {
        return res.status(503).json({ errorCode: 'MODEL_BUSY' });
      }
      console.error('Receipt analysis error:', status ?? '', message);
      return res.status(500).json({ errorCode: 'ANALYSIS_FAILED' });
    }
  });

  app.post('/api/allocations', requireAuth, (req: AuthenticatedRequest, res) => {
    try {
      const {
        amountDt,
        allocations,
        fileHash,
        ticketHash,
        allocationToken,
        isSample,
      } = req.body as {
        amountDt?: unknown;
        allocations?: unknown;
        fileHash?: unknown;
        ticketHash?: unknown;
        allocationToken?: unknown;
        isSample?: unknown;
      };

      if (
        typeof amountDt !== 'number' ||
        !Number.isFinite(amountDt) ||
        amountDt < 1 ||
        amountDt > 10000 ||
        !allocations ||
        typeof allocations !== 'object'
      ) {
        return res.status(400).json({ errorCode: 'INVALID_ALLOCATION' });
      }

      const allocationRecord = allocations as Partial<AllocationMap>;
      let totalAllocated = 0;
      const sanitized: AllocationMap = {
        pens: 0,
        books: 0,
        backpacks: 0,
        clothes_tablets: 0,
        school_bus: 0,
      };

      for (const cause of VALID_CAUSES) {
        const val = allocationRecord[cause] ?? 0;
        if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
          return res.status(400).json({ errorCode: 'INVALID_ALLOCATION_VALUE' });
        }
        const rounded = Math.round(val * 100) / 100;
        sanitized[cause] = rounded;
        totalAllocated += rounded;
      }

      if (Math.abs(totalAllocated - amountDt) > 0.01) {
        return res.status(400).json({ errorCode: 'ALLOCATION_SUM_MISMATCH' });
      }

      const store = readStore();

      const tokenCheck = consumeAllocationToken(
        typeof allocationToken === 'string' ? allocationToken : undefined
      );

      if (!tokenCheck.valid || tokenCheck.amountDt !== amountDt) {
        return res.status(403).json({ errorCode: 'INVALID_ALLOCATION_TOKEN' });
      }

      for (const cause of VALID_CAUSES) {
        store.demoTotalsByCause[cause] =
          Math.round((store.demoTotalsByCause[cause] + sanitized[cause]) * 100) / 100;
      }
      store.demoDonorCount += 1;
      if (req.user) {
        recordContribution(store, req.user, amountDt, sanitized);
      }

      writeStore(store);
      return res.json(buildImpactState(store, req.user?.id));
    } catch (err) {
      console.error('Allocation error:', err);
      return res.status(500).json({ errorCode: 'ALLOCATION_FAILED' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SOS Merci server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
