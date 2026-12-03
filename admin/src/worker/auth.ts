import { SignJWT, createRemoteJWKSet, jwtVerify } from 'jose';

export interface SessionUser {
  id: number;
  username: string;
  role: 'admin' | 'editor';
}

const PBKDF2_ITERATIONS = 10000; // Tuned to stay under Cloudflare Workers Free 10ms CPU limit

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toHex(salt)}$${toHex(bits)}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<{ valid: boolean; needsUpgrade: boolean }> {
  if (storedHash.startsWith('pbkdf2$')) {
    const [, iterStr, saltHex, hashHex] = storedHash.split('$');
    const iterations = Number.parseInt(iterStr || '0', 10);
    if (!iterations || !saltHex || !hashHex) return { valid: false, needsUpgrade: false };
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: fromHex(saltHex).buffer as ArrayBuffer, iterations, hash: 'SHA-256' },
      key,
      256
    );
    return { valid: toHex(bits) === hashHex, needsUpgrade: false };
  }

  // Legacy SHA-256 hex support (auto-upgrades to PBKDF2 on first successful login)
  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
    const valid = toHex(digest) === storedHash.toLowerCase();
    return { valid, needsUpgrade: valid };
  }

  return { valid: false, needsUpgrade: false };
}

export async function signSessionToken(user: SessionUser, secret: string): Promise<string> {
  return new SignJWT({ id: user.id, username: user.username, role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('12h')
    .sign(new TextEncoder().encode(secret));
}

export async function verifySessionToken(
  token: string,
  secret: string
): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
    if (typeof payload.id === 'number' && typeof payload.username === 'string') {
      return {
        id: payload.id,
        username: payload.username,
        role: payload.role === 'admin' ? 'admin' : 'editor',
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function verifyCloudflareAccessJwt(
  jwtToken: string,
  teamDomain?: string,
  aud?: string
): Promise<{ email: string } | null> {
  if (!jwtToken || !teamDomain || !aud) return null;
  try {
    const jwks = createRemoteJWKSet(new URL(`https://${teamDomain}/cdn-cgi/access/certs`));
    const { payload } = await jwtVerify(jwtToken, jwks, {
      audience: aud,
      issuer: `https://${teamDomain}`,
    });
    if (typeof payload.email === 'string') {
      return { email: payload.email };
    }
    return null;
  } catch {
    return null;
  }
}
