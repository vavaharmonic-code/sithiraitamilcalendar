import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { LiveAppStats } from '../types/calendar';

const DEVICE_ID_KEY = 'sithirai_device_id_v1';
const TAB_SESSION_ID_KEY = 'sithirai_tab_session_id_v1';
const REGISTERED_USER_KEY = 'sithirai_stats_registered_v1';
const REGISTERED_INSTALL_KEY = 'sithirai_stats_installed_v1';
const CACHED_STATS_KEY = 'sithirai_cached_app_stats_v1';

const HEARTBEAT_INTERVAL_MS = 30_000;
const ACTIVE_SESSION_WINDOW_MS = 90_000;
const STALE_SESSION_PURGE_MS = 125_000;

let fallbackSessionId: string | null = null;

function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  return `${prefix}_${randomPart}`.slice(0, 48);
}

function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const safeId = generateSafeId('dev');
    localStorage.setItem(DEVICE_ID_KEY, safeId);
    return safeId;
  } catch {
    return generateSafeId('dev');
  }
}

function getOrCreateTabSessionId(platform: 'android' | 'ios' | 'desktop'): string {
  const storageKey = `${TAB_SESSION_ID_KEY}_${platform}`;
  try {
    const existing = sessionStorage.getItem(storageKey);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const safeId = generateSafeId('sess');
    sessionStorage.setItem(storageKey, safeId);
    return safeId;
  } catch {
    if (!fallbackSessionId) {
      fallbackSessionId = generateSafeId('sess');
    }
    return fallbackSessionId;
  }
}

function detectPlatform(): 'android' | 'ios' | 'desktop' {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

export function isAppRunningInstalled(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function readCachedAppStats(): LiveAppStats {
  try {
    const raw = localStorage.getItem(CACHED_STATS_KEY);
    if (!raw) {
      return {
        activeUsers: 1,
        totalUsers: 1,
        installedCount: isAppRunningInstalled() ? 1 : 0,
      };
    }
    const parsed = JSON.parse(raw) as Partial<LiveAppStats>;
    return {
      activeUsers: 1,
      totalUsers: typeof parsed.totalUsers === 'number' && parsed.totalUsers >= 0 ? parsed.totalUsers : 1,
      installedCount:
        typeof parsed.installedCount === 'number' && parsed.installedCount >= 0
          ? parsed.installedCount
          : 0,
    };
  } catch {
    return { activeUsers: 1, totalUsers: 1, installedCount: 0 };
  }
}

function saveCachedAppStats(stats: Pick<LiveAppStats, 'totalUsers' | 'installedCount'>): void {
  try {
    localStorage.setItem(CACHED_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota issues
  }
}

export async function syncDeviceInstallAndUsage(forceInstalled = false): Promise<void> {
  if (typeof window === 'undefined') return;
  const installedNow = forceInstalled || isAppRunningInstalled();

  try {
    const alreadyRegistered = localStorage.getItem(REGISTERED_USER_KEY) === '1';
    const alreadyInstalled = localStorage.getItem(REGISTERED_INSTALL_KEY) === '1';
    if (alreadyRegistered && (!installedNow || alreadyInstalled)) {
      return;
    }
  } catch {
    // Continue to Firestore check
  }

  const deviceId = getOrCreateDeviceId();
  const platform = detectPlatform();
  const installRef = doc(db, 'appInstalls', deviceId);
  const statsRef = doc(db, 'appStats', 'global');

  try {
    await runTransaction(db, async (tx) => {
      const [installSnap, statsSnap] = await Promise.all([
        tx.get(installRef),
        tx.get(statsRef),
      ]);

      const currentStats = statsSnap.exists()
        ? (statsSnap.data() as { totalUsers?: number; installedCount?: number })
        : null;
      const baseUsers = typeof currentStats?.totalUsers === 'number' ? currentStats.totalUsers : 0;
      const baseInstalled =
        typeof currentStats?.installedCount === 'number' ? currentStats.installedCount : 0;

      if (!installSnap.exists()) {
        tx.set(installRef, {
          deviceId,
          platform,
          isInstalled: installedNow,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const nextUsers = baseUsers + 1;
        const nextInstalled = baseInstalled + (installedNow ? 1 : 0);

        if (!statsSnap.exists()) {
          tx.set(statsRef, {
            totalUsers: 1,
            installedCount: installedNow ? 1 : 0,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(statsRef, {
            totalUsers: nextUsers,
            installedCount: nextInstalled,
            updatedAt: serverTimestamp(),
          });
        }
      } else {
        const record = installSnap.data() as { isInstalled?: boolean };
        if (installedNow && record.isInstalled === false) {
          tx.update(installRef, {
            isInstalled: true,
            updatedAt: serverTimestamp(),
          });

          if (!statsSnap.exists()) {
            tx.set(statsRef, {
              totalUsers: 1,
              installedCount: 1,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.update(statsRef, {
              totalUsers: baseUsers,
              installedCount: baseInstalled + 1,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
    });

    try {
      localStorage.setItem(REGISTERED_USER_KEY, '1');
      if (installedNow) {
        localStorage.setItem(REGISTERED_INSTALL_KEY, '1');
      }
    } catch {
      // Ignore storage restrictions
    }
  } catch {
    // Gracefully degrade to local cached stats without interrupting the user
  }
}

export function subscribeLiveAppStats(onChange: (stats: LiveAppStats) => void): () => void {
  const cached = readCachedAppStats();
  let latestTotals = {
    totalUsers: cached.totalUsers,
    installedCount: cached.installedCount,
  };
  let latestActiveUsers = 1;

  const emit = () => {
    onChange({
      activeUsers: latestActiveUsers,
      totalUsers: latestTotals.totalUsers,
      installedCount: latestTotals.installedCount,
    });
  };

  emit();

  const statsRef = doc(db, 'appStats', 'global');
  const unsubStats = onSnapshot(
    statsRef,
    (snap) => {
      if (!snap.exists()) return;
      const data = snap.data() as { totalUsers?: unknown; installedCount?: unknown };
      latestTotals = {
        totalUsers: typeof data.totalUsers === 'number' ? data.totalUsers : latestTotals.totalUsers,
        installedCount:
          typeof data.installedCount === 'number' ? data.installedCount : latestTotals.installedCount,
      };
      saveCachedAppStats(latestTotals);
      emit();
    },
    () => {
      // Retain cached totals if Firestore is offline or temporarily unavailable
    }
  );

  const platform = detectPlatform();
  const sessionId = getOrCreateTabSessionId(platform);
  const sessionRef = doc(db, 'liveSessions', sessionId);
  let sessionDocCreated = false;
  let disposed = false;

  const sendHeartbeat = async () => {
    if (disposed || typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') return;
    try {
      if (!sessionDocCreated) {
        await setDoc(sessionRef, {
          sessionId,
          platform,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
        sessionDocCreated = true;
      } else {
        await updateDoc(sessionRef, {
          platform,
          isActive: true,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('No document to update') || msg.includes('not-found')) {
        sessionDocCreated = false;
        try {
          await setDoc(sessionRef, {
            sessionId,
            platform,
            isActive: true,
            updatedAt: serverTimestamp(),
          });
          sessionDocCreated = true;
        } catch {
          // Ignore transient offline error
        }
      }
    }
  };

  const deactivateSession = () => {
    if (!sessionDocCreated) return;
    void updateDoc(sessionRef, {
      isActive: false,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Best-effort cleanup on page close
    });
  };

  void sendHeartbeat();

  const heartbeatTimer = window.setInterval(() => {
    void sendHeartbeat();
  }, HEARTBEAT_INTERVAL_MS);

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      void sendHeartbeat();
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', deactivateSession);
  window.addEventListener('beforeunload', deactivateSession);

  const activeSessionsQuery = query(
    collection(db, 'liveSessions'),
    where('isActive', '==', true)
  );

  const unsubSessions = onSnapshot(
    activeSessionsQuery,
    (snapshot) => {
      let maxServerNowMs = 0;
      const docsWithTimes: { id: string; ref: typeof sessionRef; updatedAtMs: number | null }[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as { updatedAt?: unknown };
        const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : null;
        if (ts !== null && ts > maxServerNowMs) {
          maxServerNowMs = ts;
        }
        docsWithTimes.push({
          id: docSnap.id,
          ref: docSnap.ref,
          updatedAtMs: ts,
        });
      });

      const referenceNowMs = maxServerNowMs > 0 ? maxServerNowMs : Date.now();
      let liveCount = 0;

      for (const item of docsWithTimes) {
        if (item.updatedAtMs === null) {
          // Pending local write (current tab)
          liveCount += 1;
        } else if (referenceNowMs - item.updatedAtMs <= ACTIVE_SESSION_WINDOW_MS) {
          liveCount += 1;
        } else if (referenceNowMs - item.updatedAtMs > STALE_SESSION_PURGE_MS && item.id !== sessionId) {
          void deleteDoc(item.ref).catch(() => {});
        }
      }

      latestActiveUsers = Math.max(1, liveCount);
      emit();
    },
    () => {
      // Fall back to at least 1 active user (current visitor) without throwing
      latestActiveUsers = Math.max(1, latestActiveUsers);
      emit();
    }
  );

  return () => {
    disposed = true;
    window.clearInterval(heartbeatTimer);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    window.removeEventListener('pagehide', deactivateSession);
    window.removeEventListener('beforeunload', deactivateSession);
    deactivateSession();
    unsubStats();
    unsubSessions();
  };
}
