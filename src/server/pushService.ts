import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import type { PushSubscription } from 'web-push';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof import('web-push');

export interface StoredPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  platform: 'android' | 'ios' | 'desktop';
  isInstalled: boolean;
  lang: 'ta' | 'en';
  subscribedAt: string;
}

export interface AppUpdateAnnouncement {
  id: string;
  title: string;
  body: string;
  targetTab: string;
  sentAt: string;
  deliveredCount: number;
}

const ALLOWED_PUSH_HOST_SUFFIXES = [
  'fcm.googleapis.com',
  'android.googleapis.com',
  'updates.push.services.mozilla.com',
  'push.services.mozilla.com',
  'notify.windows.com',
  'push.apple.com',
];

const ALLOWED_TARGET_TABS = new Set([
  'today',
  'calendar',
  'aanmega',
  'bakthi-paadal',
  'create-panchangam',
  'rasi',
  'create-jathagam',
  'jathagam',
  'porutham',
  'gold',
  'currency',
]);

const MAX_SUBSCRIPTIONS = 10000;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'vavaharmonic@gmail.com').trim().toLowerCase();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadFirebaseWebApiKey(): string | null {
  try {
    const configPath = path.resolve(__dirname, '../../firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return typeof parsed.apiKey === 'string' && parsed.apiKey.trim() ? parsed.apiKey.trim() : null;
  } catch {
    return null;
  }
}

const FIREBASE_WEB_API_KEY = loadFirebaseWebApiKey();

// Initialize VAPID keys from environment (or ephemeral in-memory fallback for preview)
let vapidPublicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
let vapidPrivateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
const vapidSubject = (process.env.VAPID_SUBJECT || 'mailto:vavaharmonic@gmail.com').trim();
const usingPersistentVapid = Boolean(vapidPublicKey && vapidPrivateKey);

if (!vapidPublicKey || !vapidPrivateKey) {
  const generated = webpush.generateVAPIDKeys();
  vapidPublicKey = generated.publicKey;
  vapidPrivateKey = generated.privateKey;
}

webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

const subscriptions = new Map<string, StoredPushSubscription>();

const recentAnnouncements: AppUpdateAnnouncement[] = [
  {
    id: 'upd-initial-1',
    title: 'சித்திரை தமிழ் நாட்காட்டி · புதிய புதுப்பிப்பு',
    body: 'பக்தி பாடல்கள், துல்லியமான சென்னை தங்கம் & வெள்ளி நேரலை விலை மற்றும் உலக நாணய ஏற்ற இறக்கக் குறியீடுகள் சேர்க்கப்பட்டுள்ளன.',
    targetTab: 'gold',
    sentAt: new Date().toISOString(),
    deliveredCount: 0,
  },
];

export function getVapidPublicKeyInfo(): {
  publicKey: string;
  persistentKeysConfigured: boolean;
  subscriberCount: number;
} {
  return {
    publicKey: vapidPublicKey,
    persistentKeysConfigured: usingPersistentVapid,
    subscriberCount: subscriptions.size,
  };
}

export function isAllowedPushEndpoint(endpoint: string): boolean {
  if (typeof endpoint !== 'string' || endpoint.length < 20 || endpoint.length > 2048) {
    return false;
  }
  try {
    const parsed = new URL(endpoint);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_PUSH_HOST_SUFFIXES.some(
      (suffix) => host === suffix || host.endsWith(`.${suffix}`)
    );
  } catch {
    return false;
  }
}

export function validatePushSubscriptionPayload(
  raw: unknown
): { endpoint: string; keys: { p256dh: string; auth: string } } | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as {
    endpoint?: unknown;
    keys?: { p256dh?: unknown; auth?: unknown };
  };
  if (typeof candidate.endpoint !== 'string' || !isAllowedPushEndpoint(candidate.endpoint)) {
    return null;
  }
  const p256dh = candidate.keys?.p256dh;
  const auth = candidate.keys?.auth;
  if (
    typeof p256dh !== 'string' ||
    typeof auth !== 'string' ||
    p256dh.length < 16 ||
    p256dh.length > 256 ||
    auth.length < 8 ||
    auth.length > 128
  ) {
    return null;
  }
  return {
    endpoint: candidate.endpoint,
    keys: { p256dh, auth },
  };
}

export function savePushSubscription(input: {
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } };
  platform?: unknown;
  isInstalled?: unknown;
  lang?: unknown;
}): { subscriberCount: number } {
  const platform =
    input.platform === 'android' || input.platform === 'ios' ? input.platform : 'desktop';
  const lang = input.lang === 'en' ? 'en' : 'ta';
  const isInstalled = input.isInstalled === true;

  if (!subscriptions.has(input.subscription.endpoint) && subscriptions.size >= MAX_SUBSCRIPTIONS) {
    const oldestKey = subscriptions.keys().next().value;
    if (oldestKey) subscriptions.delete(oldestKey);
  }

  subscriptions.set(input.subscription.endpoint, {
    endpoint: input.subscription.endpoint,
    keys: input.subscription.keys,
    platform,
    isInstalled,
    lang,
    subscribedAt: new Date().toISOString(),
  });

  return { subscriberCount: subscriptions.size };
}

export function removePushSubscription(endpoint: string): { removed: boolean; subscriberCount: number } {
  const removed = subscriptions.delete(endpoint);
  return { removed, subscriberCount: subscriptions.size };
}

export function sanitizeTargetTab(raw: unknown): string {
  if (typeof raw === 'string' && ALLOWED_TARGET_TABS.has(raw)) {
    return raw;
  }
  return 'today';
}

export async function sendPushToSingleSubscription(
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: { title: string; body: string; targetTab?: string; tag?: string }
): Promise<boolean> {
  const targetTab = sanitizeTargetTab(payload.targetTab);
  const bodyJson = JSON.stringify({
    title: payload.title.slice(0, 120),
    body: payload.body.slice(0, 400),
    url: `/?tab=${encodeURIComponent(targetTab)}`,
    tag: payload.tag || 'sithirai-update',
    icon: '/sithirai-pwa-192.png',
    badge: '/sithirai-pwa-192.png',
  });

  try {
    await webpush.sendNotification(sub as PushSubscription, bodyJson, {
      TTL: 60 * 60 * 12,
      urgency: 'normal',
    });
    return true;
  } catch (err) {
    const statusCode = (err as { statusCode?: number })?.statusCode;
    if (statusCode === 404 || statusCode === 410) {
      subscriptions.delete(sub.endpoint);
    }
    throw err;
  }
}

export async function broadcastPushUpdate(input: {
  title: string;
  body: string;
  targetTab?: string;
}): Promise<{
  announcement: AppUpdateAnnouncement;
  delivered: number;
  failed: number;
  totalSubscribers: number;
}> {
  const title = input.title.trim().slice(0, 120);
  const body = input.body.trim().slice(0, 400);
  const targetTab = sanitizeTargetTab(input.targetTab);
  const tag = `sithirai-update-${Date.now()}`;

  const targets = Array.from(subscriptions.values());
  let delivered = 0;
  let failed = 0;

  await Promise.all(
    targets.map(async (sub) => {
      try {
        await sendPushToSingleSubscription(
          { endpoint: sub.endpoint, keys: sub.keys },
          { title, body, targetTab, tag }
        );
        delivered += 1;
      } catch {
        failed += 1;
      }
    })
  );

  const announcement: AppUpdateAnnouncement = {
    id: `upd-${Date.now()}`,
    title,
    body,
    targetTab,
    sentAt: new Date().toISOString(),
    deliveredCount: delivered,
  };

  recentAnnouncements.unshift(announcement);
  if (recentAnnouncements.length > 20) {
    recentAnnouncements.length = 20;
  }

  return {
    announcement,
    delivered,
    failed,
    totalSubscribers: subscriptions.size,
  };
}

export function getRecentAnnouncements(): {
  announcements: AppUpdateAnnouncement[];
  subscriberCount: number;
} {
  return {
    announcements: recentAnnouncements,
    subscriberCount: subscriptions.size,
  };
}

export async function verifyAdminFirebaseToken(authHeader: string | undefined): Promise<{
  ok: boolean;
  email?: string;
  error?: string;
}> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, error: 'Missing Authorization Bearer token' };
  }
  if (!FIREBASE_WEB_API_KEY) {
    return { ok: false, error: 'Firebase Auth configuration unavailable on server' };
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return { ok: false, error: 'Invalid auth token' };
  }

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(6000),
      }
    );

    if (!res.ok) {
      return { ok: false, error: 'Unauthorized Firebase token' };
    }

    const data = (await res.json()) as {
      users?: Array<{ email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    const email = (user?.email || '').trim().toLowerCase();
    if (!email || !user?.emailVerified) {
      return { ok: false, error: 'Verified Google account required' };
    }
    if (email !== ADMIN_EMAIL) {
      return { ok: false, error: 'Only the app owner can broadcast updates to all devices' };
    }

    return { ok: true, email };
  } catch {
    return { ok: false, error: 'Unable to verify authentication right now' };
  }
}
