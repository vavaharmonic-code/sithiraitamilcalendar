// Client-side W3C Web Push helper for Chrome & Installed PWAs (works even when app is closed)

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectPlatform(): 'android' | 'ios' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!isWebPushSupported()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

async function fetchVapidPublicKey(): Promise<{
  publicKey: string;
  persistentKeysConfigured: boolean;
  subscriberCount: number;
}> {
  const res = await fetch('/api/push/vapid-public-key', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Unable to fetch push configuration from server.');
  }
  return (await res.json()) as {
    publicKey: string;
    persistentKeysConfigured: boolean;
    subscriberCount: number;
  };
}

async function uploadSubscriptionToServer(
  subscription: PushSubscription,
  lang: 'ta' | 'en'
): Promise<number> {
  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: subscription.toJSON(),
      platform: detectPlatform(),
      isInstalled: detectStandalone(),
      lang,
    }),
  });
  if (!res.ok) {
    const errJson = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errJson.error || 'Failed to register push subscription.');
  }
  const data = (await res.json()) as { subscriberCount?: number };
  return typeof data.subscriberCount === 'number' ? data.subscriberCount : 1;
}

export async function subscribeToBackgroundPush(lang: 'ta' | 'en'): Promise<{
  subscription: PushSubscription;
  subscriberCount: number;
}> {
  if (!isWebPushSupported()) {
    throw new Error('Push notifications are not supported in this browser.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      permission === 'denied'
        ? 'Notifications are blocked in browser settings.'
        : 'Notification permission was not granted.'
    );
  }

  const { publicKey } = await fetchVapidPublicKey();
  const applicationServerKey = urlBase64ToUint8Array(publicKey);

  const reg = await navigator.serviceWorker.ready;
  let subscription = await reg.pushManager.getSubscription();

  // If an existing subscription uses an outdated VAPID key, rotate cleanly
  if (subscription) {
    try {
      const existingKey = subscription.options?.applicationServerKey;
      if (existingKey) {
        const existingBytes = new Uint8Array(existingKey);
        const mismatch =
          existingBytes.length !== applicationServerKey.length ||
          existingBytes.some((b, idx) => b !== applicationServerKey[idx]);
        if (mismatch) {
          await subscription.unsubscribe();
          subscription = null;
        }
      }
    } catch {
      // Proceed with existing or fresh subscription
    }
  }

  if (!subscription) {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: applicationServerKey as unknown as BufferSource,
    });
  }

  const subscriberCount = await uploadSubscriptionToServer(subscription, lang);
  return { subscription, subscriberCount };
}

export async function syncExistingPushSubscription(lang: 'ta' | 'en'): Promise<boolean> {
  if (!isWebPushSupported() || Notification.permission !== 'granted') return false;
  try {
    const { publicKey } = await fetchVapidPublicKey();
    const applicationServerKey = urlBase64ToUint8Array(publicKey);
    const reg = await navigator.serviceWorker.ready;
    let subscription = await reg.pushManager.getSubscription();

    if (subscription) {
      const existingKey = subscription.options?.applicationServerKey;
      if (existingKey) {
        const existingBytes = new Uint8Array(existingKey);
        const mismatch =
          existingBytes.length !== applicationServerKey.length ||
          existingBytes.some((b, idx) => b !== applicationServerKey[idx]);
        if (mismatch) {
          await subscription.unsubscribe();
          subscription = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: applicationServerKey as unknown as BufferSource,
          });
        }
      }
    } else {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as unknown as BufferSource,
      });
    }

    await uploadSubscriptionToServer(subscription, lang);
    return true;
  } catch {
    return false;
  }
}

export async function unsubscribeFromBackgroundPush(): Promise<void> {
  const sub = await getActivePushSubscription();
  if (!sub) return;
  const endpoint = sub.endpoint;
  try {
    await sub.unsubscribe();
  } finally {
    await fetch('/api/push/unsubscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpoint }),
    }).catch(() => {});
  }
}

export async function sendSelfTestPush(lang: 'ta' | 'en'): Promise<void> {
  const sub = await getActivePushSubscription();
  if (!sub) {
    throw new Error('Enable notifications first.');
  }
  const res = await fetch('/api/push/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      subscription: sub.toJSON(),
      lang,
    }),
  });
  if (!res.ok) {
    const errJson = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errJson.error || 'Could not send test push.');
  }
}
