import crypto from 'crypto';

const SECRET = process.env.ADMIN_SESSION_SECRET ?? 'dev-secret';
const PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH ?? '';

export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function signToken(payload: object): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token: string): object | null {
  try {
    const [data, sig] = token.split('.');
    if (!data || !sig) return null;
    const expected = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
    if (sig.length !== expected.length) return null;
    if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function checkAdminToken(request: Request): boolean {
  const token = request.headers.get('x-admin-token');
  if (!token) return false;
  return verifyToken(token) !== null;
}

export function checkPassword(password: string): boolean {
  const hash = hashPassword(password);
  if (hash.length !== PASSWORD_HASH.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(hash, 'utf8'),
    Buffer.from(PASSWORD_HASH, 'utf8')
  );
}