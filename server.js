import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const app = express();
const PORT = process.env.PORT || 8080;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function decodeJwtPayload(jwt) {
  const parts = jwt.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format');
  }

  let payload = parts[1];
  payload += '='.repeat((4 - (payload.length % 4)) % 4);
  const decoded = Buffer.from(payload, 'base64').toString('utf-8');
  return JSON.parse(decoded);
}

function getUser(req) {
  const oidcData = req.headers['x-amzn-oidc-data'];

  if (!oidcData) {
    return {
      mode: 'public',
      claims: {
        name: 'Local Dev',
        email: 'dev@localhost',
        sub: 'local-dev-id'
      }
    };
  }

  try {
    return {
      mode: 'sso',
      claims: decodeJwtPayload(oidcData)
    };
  } catch {
    return {
      mode: 'invalid-oidc',
      claims: {
        name: 'Unknown User',
        email: 'unknown@invalid',
        sub: 'invalid-sub'
      }
    };
  }
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/me', (req, res) => {
  const user = getUser(req);
  res.json(user);
});

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'todo-reminder-miniapp' });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Miniapp listening on port ${PORT}`);
});
