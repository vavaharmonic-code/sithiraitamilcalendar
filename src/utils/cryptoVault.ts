// Client-side End-to-End Encryption (Web Crypto API: PBKDF2-SHA256 + AES-GCM-256)
// Plaintext user data never leaves the browser before encryption.

const KEY_CHECK_PLAINTEXT = 'TAMIL_CALENDAR_E2EE_VERIFIED_V1';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toBase64(bytes);
}

export function generateRecoveryPassphrase(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    if (i > 0 && i % 4 === 0) out += '-';
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export async function deriveAesKey(passphrase: string, saltBase64: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: fromBase64(saltBase64),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptJson<T>(key: CryptoKey, payload: T): Promise<{ iv: string; ciphertext: string }> {
  const ivBuffer = new ArrayBuffer(12);
  const iv = new Uint8Array(ivBuffer);
  crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted)),
  };
}

export async function decryptJson<T>(key: CryptoKey, ivBase64: string, ciphertextBase64: string): Promise<T> {
  const iv = fromBase64(ivBase64);
  const ciphertext = fromBase64(ciphertextBase64);
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  const jsonText = new TextDecoder().decode(decrypted);
  return JSON.parse(jsonText) as T;
}

export async function createKeyCheck(key: CryptoKey): Promise<{ keyCheckIv: string; keyCheckCipher: string }> {
  const { iv, ciphertext } = await encryptJson(key, { token: KEY_CHECK_PLAINTEXT });
  return { keyCheckIv: iv, keyCheckCipher: ciphertext };
}

export async function verifyKeyCheck(key: CryptoKey, keyCheckIv: string, keyCheckCipher: string): Promise<boolean> {
  try {
    const res = await decryptJson<{ token: string }>(key, keyCheckIv, keyCheckCipher);
    return res.token === KEY_CHECK_PLAINTEXT;
  } catch {
    return false;
  }
}
