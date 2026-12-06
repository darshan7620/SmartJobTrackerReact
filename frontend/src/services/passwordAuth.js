const PBKDF2_PREFIX = 'pbkdf2_sha256';
const PBKDF2_ITERATIONS = 120000;
const PBKDF2_HASH_BYTES = 32;

const textEncoder = new TextEncoder();

function toBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let i = 0; i < arr.length; i += 1) binary += String.fromCharCode(arr[i]);
  return btoa(binary);
}

function fromBase64(base64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(base64, 'base64'));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function getSubtle() {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('Secure password hashing is unavailable in this browser.');
  return subtle;
}

export function isPbkdf2Hash(value) {
  return typeof value === 'string' && value.startsWith(`${PBKDF2_PREFIX}$`);
}

export function encodePbkdf2Hash({ iterations = PBKDF2_ITERATIONS, saltBase64, hashBase64 }) {
  return `${PBKDF2_PREFIX}$${iterations}$${saltBase64}$${hashBase64}`;
}

export function parsePbkdf2Hash(value) {
  if (!isPbkdf2Hash(value)) return null;
  const parts = String(value).split('$');
  if (parts.length !== 4) return null;
  const iterations = Number(parts[1]);
  if (!Number.isInteger(iterations) || iterations <= 0) return null;
  return { algorithm: parts[0], iterations, saltBase64: parts[2], hashBase64: parts[3] };
}

export async function hashPassword(password) {
  const subtle = await getSubtle();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const key = await subtle.importKey('raw', textEncoder.encode(String(password)), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    PBKDF2_HASH_BYTES * 8,
  );
  return encodePbkdf2Hash({
    iterations: PBKDF2_ITERATIONS,
    saltBase64: toBase64(salt),
    hashBase64: toBase64(new Uint8Array(bits)),
  });
}

export async function verifyPbkdf2Password(password, storedHash) {
  const parsed = parsePbkdf2Hash(storedHash);
  if (!parsed) return false;
  const subtle = await getSubtle();
  const salt = fromBase64(parsed.saltBase64);
  const expected = fromBase64(parsed.hashBase64);
  const key = await subtle.importKey('raw', textEncoder.encode(String(password)), { name: 'PBKDF2' }, false, ['deriveBits']);
  const bits = await subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: parsed.iterations, hash: 'SHA-256' },
    key,
    expected.length * 8,
  );
  return timingSafeEqual(new Uint8Array(bits), expected);
}

// Known seeded demo credentials from MIGRATION_BASELINE.md / database seed.
// Used only to safely migrate known bcrypt-seeded demo accounts to browser-verifiable PBKDF2 format.
const SEEDED_DEMO_CREDENTIALS = [
  {
    id: 1,
    username: 'hrmanager',
    email: 'hr@smartjobtracker.com',
    role: 'HR',
    password: 'Hr@12345',
    bcryptHash: '$2a$10$XQQ041ckd8zeW6y7XtbkzOV8pnw68FO1K76zCfXZjcZk/ui9gMkJm',
  },
  {
    id: 2,
    username: 'janec',
    email: 'jane@example.com',
    role: 'CANDIDATE',
    password: 'Candidate@123',
    bcryptHash: '$2a$10$BR9RtugQc/Rkwybh7XRgq.YGU6B42EvFScr0hE/.6G3OdTnGv6Ome',
  },
];

export function getSeededDemoCredentialMatch(user, password) {
  return SEEDED_DEMO_CREDENTIALS.find((entry) => {
    const idMatch = Number(user?.id) === entry.id;
    const usernameMatch = String(user?.username || '').toLowerCase() === entry.username;
    const emailMatch = String(user?.email || '').toLowerCase() === entry.email;
    const roleMatch = String(user?.role || '') === entry.role;
    const hashMatch = !user?.passwordHash || user.passwordHash === entry.bcryptHash || isPbkdf2Hash(user.passwordHash);
    return (idMatch || (usernameMatch && emailMatch && roleMatch)) && hashMatch && password === entry.password;
  }) || null;
}

export async function verifyUserPassword(user, password) {
  const storedHash = user?.passwordHash;
  if (isPbkdf2Hash(storedHash)) {
    return { valid: await verifyPbkdf2Password(password, storedHash), migratedHash: null };
  }

  // Safe migration path for known seeded demo credentials only.
  const demoMatch = getSeededDemoCredentialMatch(user, password);
  if (demoMatch) {
    if (!storedHash || storedHash === demoMatch.bcryptHash || isPbkdf2Hash(storedHash)) {
      const migratedHash = await hashPassword(password);
      return { valid: true, migratedHash };
    }
  }

  // Unknown bcrypt/legacy hash: do not overwrite or guess.
  if (typeof storedHash === 'string' && storedHash.startsWith('$2')) {
    return { valid: false, migratedHash: null, unsupportedLegacyHash: true };
  }

  return { valid: false, migratedHash: null };
}
