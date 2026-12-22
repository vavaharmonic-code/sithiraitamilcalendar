import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowUp, Loader2, Pause, Play, SkipForward, X } from 'lucide-react';
import { motion, MotionConfig } from 'motion/react';
import { AanmegaThalamView } from './components/AanmegaThalamView';
import type { BakthiPlaybackSnapshot } from './components/BakthiAudioPlayer';
import { BakthiPaadalView } from './components/BakthiPaadalView';
import { ChithiraiAssistantWidget } from './components/ChithiraiAssistantWidget';
import { CreateJathagamView } from './components/CreateJathagamView';
import { CreatePanchangamModal } from './components/CreatePanchangamModal';
import { CurrencyConverterView } from './components/CurrencyConverterView';
import {
  DEVELOPER_EMAIL,
  DEVELOPER_PHOTO_DRIVE_FALLBACK,
  DEVELOPER_PHOTO_LOCAL,
  DEVELOPER_PROJECT_LINKS,
  DeveloperView,
} from './components/DeveloperView';
import { DailyPanchangamModal } from './components/DailyPanchangamModal';
import { DateScheduleModal } from './components/DateScheduleModal';
import { GoldSilverPriceView } from './components/GoldSilverPriceView';
import { AlaveeduMeasurementView } from './components/AlaveeduMeasurementView';
import { LiveWeatherWidget } from './components/LiveWeatherWidget';
import { ManaiyadiSasthiramView } from './components/ManaiyadiSasthiramView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileVaultView } from './components/ProfileVaultView';
import { PWAInstallButton, PWAInstallGuideModal } from './components/PWAInstallButton';
import { RasiPalanView } from './components/RasiPalanView';
import { ScanJathagamView } from './components/ScanJathagamView';
import { LanguageProvider } from './contexts/LanguageContext';
import { ShareImageProvider } from './contexts/ShareImageContext';
import {
  AlaveeduRealisticIcon,
  BakthiPaadalRealisticIcon,
  CalendarRealisticIcon,
  CurrencyRealisticIcon,
  DeepamRealisticIcon,
  GoldSilverRealisticIcon,
  InstallRealisticIcon,
  JathagamCreateRealisticIcon,
  JathagamScanRealisticIcon,
  ManaiyadiRealisticIcon,
  MoonRealisticIcon,
  PanchangamCreateRealisticIcon,
  PoruthamRealisticIcon,
  RefreshRealisticIcon,
  SunRealisticIcon,
  ZodiacRealisticIcon,
} from './components/RealisticIcons';
import {
  SmartPanchangamToolsModal,
  type SmartToolTab,
} from './components/SmartPanchangamToolsModal';
import { TamilCalendarView } from './components/TamilCalendarView';
import { ThirumanaPoruthamModal } from './components/ThirumanaPoruthamModal';
import { TodayPanchangamView } from './components/TodayPanchangamView';
import {
  computePanchangamForDate,
  formatIsoDate,
  parseIsoDate,
} from './data/tamilAstrologyData';
import { auth } from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import type { AppTab, LiveAppStats, ScheduledPlan, UserProfileData } from './types/calendar';
import {
  readCachedAppStats,
  subscribeLiveAppStats,
  syncDeviceInstallAndUsage,
} from './utils/installStats';
import { triggerHaptic } from './utils/haptics';
import { dispatchLocalPushNotification, playAlarmChime } from './utils/notifications';
import {
  isWebPushSupported,
  subscribeToBackgroundPush,
  syncExistingPushSubscription,
} from './utils/webPush';

const LOCAL_PROFILE_STORAGE_KEY = 'nithya_panchangam_local_profile_v1';
const SCHEDULED_PLANS_STORAGE_KEY = 'sithirai_scheduled_plans_v1';
const MUHURTHAM_NOTIFIED_STORAGE_KEY = 'sithirai_muhurtham_notified_v1';

function loadInitialScheduledPlans(): ScheduledPlan[] {
  try {
    const raw = localStorage.getItem(SCHEDULED_PLANS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ScheduledPlan[]) : [];
  } catch {
    return [];
  }
}

const DEFAULT_PROFILE: UserProfileData = {
  fullName: '',
  birthDate: '',
  birthTime: '',
  birthPlace: '',
  rasiId: 'mesham',
  nakshatramTa: 'அஸ்வினி',
  theme: 'dark',
  fontScale: 'normal',
  deviceViewMode: 'auto',
  language: 'ta',
  lowBandwidthMode: false,
  notifications: {
    enabled: false,
    nallaNeramAlert: true,
    rahuKalamAlert: true,
    festivalAlert: true,
    muhurthamAlert: true,
    chandrashtamamAlert: true,
    criticalUpdatesAlert: true,
    leadMinutes: 15,
  },
  widget: {
    platform: 'ios',
    size: 'large',
    style: 'obsidian',
    showNallaNeram: true,
    showRahuKalam: true,
    showPanchangamMeta: true,
    showUpcomingFestivals: true,
    showRasiSnippet: true,
  },
  personalNotes: '',
};

const CLEAR_DEFAULT_INPUTS_FLAG = 'sithirai_clear_default_inputs_v1';

function loadInitialProfile(): UserProfileData {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<UserProfileData>;
    const needsOneTimeScrub = !localStorage.getItem(CLEAR_DEFAULT_INPUTS_FLAG);
    let fullName = parsed.fullName ?? '';
    let birthDate = parsed.birthDate ?? '';
    let birthTime = parsed.birthTime ?? '';
    let birthPlace = parsed.birthPlace ?? '';

    if (needsOneTimeScrub) {
      localStorage.setItem(CLEAR_DEFAULT_INPUTS_FLAG, '1');
      if (
        fullName.trim().toLowerCase() === 'g. sakthivel' ||
        fullName.trim().toLowerCase() === 'sakthivel' ||
        fullName.trim() === 'ஜி. சக்திவேல்'
      ) {
        fullName = '';
      }
      if (birthDate === '1994-05-18') birthDate = '';
      if (birthTime === '06:30') birthTime = '';
      if (birthPlace === 'சென்னை') birthPlace = '';
    }

    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      fullName,
      birthDate,
      birthTime,
      birthPlace,
      fontScale: parsed.fontScale ?? 'normal',
      deviceViewMode: parsed.deviceViewMode ?? 'auto',
      language: 'ta',
      notifications: {
        ...DEFAULT_PROFILE.notifications,
        ...parsed.notifications,
        muhurthamAlert: parsed.notifications?.muhurthamAlert ?? true,
      },
      widget: {
        ...DEFAULT_PROFILE.widget,
        ...parsed.widget,
        showPanchangamMeta: parsed.widget?.showPanchangamMeta ?? true,
        showUpcomingFestivals: parsed.widget?.showUpcomingFestivals ?? true,
      },
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function detectDeviceLayout(): 'android-phone' | 'iphone-tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const w = window.innerWidth;
  const ua = navigator.userAgent.toLowerCase();
  const isIPad = /ipad/.test(ua) || (/macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const isPhone =
    !isIPad &&
    (/android|iphone|ipod|mobile|webos|blackberry|iemobile|opera mini/.test(ua) || w < 768);
  if (isPhone) {
    return 'android-phone';
  }
  if (isIPad || (w >= 768 && w <= 1180)) {
    return 'iphone-tablet';
  }
  return 'desktop';
}

const VALID_URL_TABS = new Set<AppTab>([
  'today',
  'calendar',
  'aanmega',
  'bakthi-paadal',
  'create-panchangam',
  'rasi',
  'create-jathagam',
  'jathagam',
  'porutham',
  'manaiyadi',
  'gold',
  'currency',
]);

function getInitialTabFromUrl(): AppTab {
  if (typeof window === 'undefined') return 'today';
  try {
    const param = new URLSearchParams(window.location.search).get('tab') as AppTab | null;
    if (param && VALID_URL_TABS.has(param)) return param;
  } catch {
    // Fallback to today
  }
  return 'today';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>(getInitialTabFromUrl);
  const [selectedIsoDate, setSelectedIsoDate] = useState<string>(() => formatIsoDate(new Date()));
  const [liveTime, setLiveTime] = useState<Date>(() => new Date());
  const [profile, setProfile] = useState<UserProfileData>(loadInitialProfile);
  const [modalOpen, setModalOpen] = useState(false);
  const [detectedDevice, setDetectedDevice] = useState<'android-phone' | 'iphone-tablet' | 'desktop'>(
    detectDeviceLayout
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [snoozeRemainingSeconds, setSnoozeRemainingSeconds] = useState<number | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [liveStats, setLiveStats] = useState<LiveAppStats>(readCachedAppStats);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showBottomInstallGuide, setShowBottomInstallGuide] = useState(false);
  const [scheduledPlans, setScheduledPlans] = useState<ScheduledPlan[]>(loadInitialScheduledPlans);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleModalDate, setScheduleModalDate] = useState<string>(() => formatIsoDate(new Date()));
  const [scheduleModalStartInForm, setScheduleModalStartInForm] = useState(false);
  const [activeAlarmPlan, setActiveAlarmPlan] = useState<ScheduledPlan | null>(null);
  const [scrollToInspectorTick, setScrollToInspectorTick] = useState(0);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [smartToolOpen, setSmartToolOpen] = useState(false);
  const [smartToolTab, setSmartToolTab] = useState<SmartToolTab>('finder');
  const [hasVisitedBakthi, setHasVisitedBakthi] = useState<boolean>(
    () => getInitialTabFromUrl() === 'bakthi-paadal'
  );
  const [bakthiPlayback, setBakthiPlayback] = useState<BakthiPlaybackSnapshot | null>(null);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    if (activeTab === 'bakthi-paadal') {
      setHasVisitedBakthi(true);
    }
  }, [activeTab]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Silent background Web Push registration (no on-screen bell UI)
  useEffect(() => {
    if (!isWebPushSupported()) return;
    const lang = profile.language;

    if (Notification.permission === 'granted') {
      void syncExistingPushSubscription(lang);
      return;
    }

    if (Notification.permission !== 'default') return;

    const PROMPTED_KEY = 'sithirai_bg_push_requested_v1';
    try {
      if (localStorage.getItem(PROMPTED_KEY)) return;
    } catch {
      // Ignore storage errors
    }

    const triggerSilentSubscribe = () => {
      try {
        localStorage.setItem(PROMPTED_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      void subscribeToBackgroundPush(lang).catch(() => {});
    };

    window.addEventListener('pointerdown', triggerSilentSubscribe, { once: true });
    return () => {
      window.removeEventListener('pointerdown', triggerSilentSubscribe);
    };
  }, [profile.language]);

  useEffect(() => {
    void syncDeviceInstallAndUsage();
    const unsubStats = subscribeLiveAppStats((stats) => {
      setLiveStats(stats);
    });
    const onInstalled = () => {
      void syncDeviceInstallAndUsage(true);
    };
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      unsubStats();
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveTime(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onResize = () => setDetectedDevice(detectDeviceLayout());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Storage quota full or restricted
    }
  }, [profile]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 360);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);


  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    root.style.fontSize =
      profile.fontScale === 'large' ? 'calc(100% + 4pt)' : 'calc(100% + 2pt)';

    if (profile.lowBandwidthMode) {
      root.classList.add('low-bandwidth');
    } else {
      root.classList.remove('low-bandwidth');
    }

    root.lang = profile.language === 'en' ? 'en' : 'ta';
    document.title =
      profile.language === 'en'
        ? 'Sithirai Tamil Calendar · Daily Panchangam & Horoscope'
        : 'சித்திரை தமிழ் நாட்காட்டி · தமிழ் பஞ்சாங்கம் & ராசி பலன்';

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', profile.theme === 'dark' ? '#0B0907' : '#F9F8F6');
    }
  }, [profile.theme, profile.fontScale, profile.lowBandwidthMode, profile.language]);

  const isEn = profile.language === 'en';
  const t = (ta: string, en: string) => (isEn ? en : ta);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const panchangam = useMemo(
    () => computePanchangamForDate(selectedIsoDate),
    [selectedIsoDate]
  );

  useEffect(() => {
    if (snoozeRemainingSeconds === null) return;
    if (snoozeRemainingSeconds <= 0) {
      setSnoozeRemainingSeconds(null);
      void dispatchLocalPushNotification(
        isEn
          ? `Nalla Neram Reminder · ${panchangam.tamilMonthEn} ${panchangam.tamilDay}`
          : `நல்ல நேரம் நினைவூட்டல் · ${panchangam.tamilMonthTa} ${panchangam.tamilDay}`,
        isEn
          ? `Reminder complete · Nalla Neram: ${panchangam.nallaNeram[0].labelEn}`
          : `நினைவூட்டல் நேரம் முடிந்தது · நல்ல நேரம்: ${panchangam.nallaNeram[0].labelTa}`
      );
      showToast(
        isEn
          ? `Nalla Neram Reminder · ${panchangam.nallaNeram[0].labelEn}`
          : `நல்ல நேரம் நினைவூட்டல் · ${panchangam.nallaNeram[0].labelTa}`
      );
      return;
    }
    const timer = window.setTimeout(() => {
      setSnoozeRemainingSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [snoozeRemainingSeconds, panchangam, isEn]);

  useEffect(() => {
    try {
      localStorage.setItem(SCHEDULED_PLANS_STORAGE_KEY, JSON.stringify(scheduledPlans));
    } catch {
      // Storage quota full or restricted
    }
  }, [scheduledPlans]);

  useEffect(() => {
    const nowIso = formatIsoDate(liveTime);
    const nowHhMm = `${String(liveTime.getHours()).padStart(2, '0')}:${String(
      liveTime.getMinutes()
    ).padStart(2, '0')}`;

    const duePlans = scheduledPlans.filter(
      (p) => p.isoDate === nowIso && p.alarmEnabled && !p.alarmFired && p.alarmTime === nowHhMm
    );
    if (duePlans.length === 0) return;

    const firstDue = duePlans[0];
    setScheduledPlans((prev) =>
      prev.map((p) =>
        duePlans.some((d) => d.id === p.id) ? { ...p, alarmFired: true } : p
      )
    );
    setActiveAlarmPlan(firstDue);
    playAlarmChime();
    void dispatchLocalPushNotification(
      isEn ? `Event Alarm · ${firstDue.alarmTime}` : `நிகழ்வு அலாரம் · ${firstDue.alarmTime}`,
      firstDue.notes ? `${firstDue.title} — ${firstDue.notes}` : firstDue.title
    );
    showToast(
      isEn
        ? `Alarm: ${firstDue.title} (${firstDue.alarmTime})`
        : `அலாரம்: ${firstDue.title} (${firstDue.alarmTime})`
    );
  }, [liveTime, scheduledPlans, isEn]);

  const todayIso = formatIsoDate(liveTime);
  const currentYear = liveTime.getFullYear();

  useEffect(() => {
    const muhurthamAlertEnabled = profile.notifications.muhurthamAlert ?? true;
    if (!profile.notifications.enabled || !muhurthamAlertEnabled) return;

    let notifiedKeys: string[] = [];
    try {
      const raw = localStorage.getItem(MUHURTHAM_NOTIFIED_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          notifiedKeys = parsed.filter((x): x is string => typeof x === 'string').slice(-30);
        }
      }
    } catch {
      notifiedKeys = [];
    }

    const todayPanchangam = computePanchangamForDate(todayIso);
    const tomorrowDate = parseIsoDate(todayIso);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const tomorrowIso = formatIsoDate(tomorrowDate);
    const tomorrowPanchangam = computePanchangamForDate(tomorrowIso);

    const newKeys = [...notifiedKeys];
    const notifyAsync = async () => {
      if (todayPanchangam.isAuspiciousMuhurtham && !newKeys.includes(`today_${todayIso}`)) {
        newKeys.push(`today_${todayIso}`);
        await dispatchLocalPushNotification(
          isEn
            ? `Subha Muhurtham Day · ${todayPanchangam.tamilMonthEn} ${todayPanchangam.tamilDay}`
            : `சுப முகூர்த்த தினம் · ${todayPanchangam.tamilMonthTa} ${todayPanchangam.tamilDay}`,
          isEn
            ? `Today (${todayPanchangam.gregorianLabelEn}) is Subha Muhurtham · Nalla Neram: ${todayPanchangam.nallaNeram[0].labelEn}`
            : `இன்று (${todayPanchangam.gregorianLabelTa}) சுப முகூர்த்த நாள் · நல்ல நேரம்: ${todayPanchangam.nallaNeram[0].labelTa}`,
          `muhurtham-today-${todayIso}`
        );
        showToast(
          isEn
            ? `Today is Subha Muhurtham · Nalla Neram ${todayPanchangam.nallaNeram[0].labelEn}`
            : `இன்று சுப முகூர்த்த தினம் · நல்ல நேரம் ${todayPanchangam.nallaNeram[0].labelTa}`
        );
      }

      if (
        tomorrowPanchangam.isAuspiciousMuhurtham &&
        !newKeys.includes(`tomorrow_${tomorrowIso}`)
      ) {
        newKeys.push(`tomorrow_${tomorrowIso}`);
        await dispatchLocalPushNotification(
          isEn
            ? `Tomorrow is Subha Muhurtham · ${tomorrowPanchangam.tamilMonthEn} ${tomorrowPanchangam.tamilDay}`
            : `நாளை சுப முகூர்த்த தினம் · ${tomorrowPanchangam.tamilMonthTa} ${tomorrowPanchangam.tamilDay}`,
          isEn
            ? `Tomorrow (${tomorrowPanchangam.gregorianLabelEn}) is Subha Muhurtham · Nalla Neram: ${tomorrowPanchangam.nallaNeram[0].labelEn}`
            : `நாளை (${tomorrowPanchangam.gregorianLabelTa}) சுப முகூர்த்த நாள் · நல்ல நேரம்: ${tomorrowPanchangam.nallaNeram[0].labelTa}`,
          `muhurtham-tomorrow-${tomorrowIso}`
        );
      }

      try {
        localStorage.setItem(MUHURTHAM_NOTIFIED_STORAGE_KEY, JSON.stringify(newKeys.slice(-30)));
      } catch {
        // Ignore storage errors
      }
    };

    void notifyAsync();
  }, [todayIso, profile.notifications.enabled, profile.notifications.muhurthamAlert, isEn]);

  const liveTimeLabel = useMemo(() => {
    return liveTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  }, [liveTime]);

  const handleShiftDate = (deltaDays: number) => {
    triggerHaptic('light');
    const d = parseIsoDate(selectedIsoDate);
    d.setDate(d.getDate() + deltaDays);
    const nextIso = formatIsoDate(d);
    if (nextIso >= '1900-01-01' && nextIso <= '2100-12-31') {
      setSelectedIsoDate(nextIso);
    }
  };

  const handleSnooze = () => {
    setSnoozeRemainingSeconds(300);
    setModalOpen(false);
    showToast(t('5 நிமிட நினைவூட்டல் அமைக்கப்பட்டது', '5-minute reminder set'));
  };

  const todaysSchedules = useMemo(
    () => scheduledPlans.filter((p) => p.isoDate === todayIso),
    [scheduledPlans, todayIso]
  );
  const selectedDateSchedules = useMemo(
    () => scheduledPlans.filter((p) => p.isoDate === selectedIsoDate),
    [scheduledPlans, selectedIsoDate]
  );
  const modalPlans = useMemo(
    () => scheduledPlans.filter((p) => p.isoDate === scheduleModalDate),
    [scheduledPlans, scheduleModalDate]
  );

  const handleOpenScheduleModal = (isoDate: string, startInForm = false) => {
    setScheduleModalDate(isoDate);
    setScheduleModalStartInForm(startInForm);
    setScheduleModalOpen(true);
  };

  const handleSavePlan = (
    draft: Omit<ScheduledPlan, 'id' | 'createdAt' | 'alarmFired'>
  ) => {
    const newPlan: ScheduledPlan = {
      ...draft,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      alarmFired: false,
      createdAt: new Date().toISOString(),
    };
    setScheduledPlans((prev) => [...prev, newPlan]);
    showToast(
      draft.alarmEnabled
        ? t(
            `திட்டம் & அலாரம் (${draft.alarmTime}) சேமிக்கப்பட்டது`,
            `Plan & Alarm (${draft.alarmTime}) saved`
          )
        : t('தேதித் திட்டம் சேமிக்கப்பட்டது', 'Date plan saved')
    );
  };

  const handleDeletePlan = (planId: string) => {
    setScheduledPlans((prev) => prev.filter((p) => p.id !== planId));
    if (activeAlarmPlan?.id === planId) {
      setActiveAlarmPlan(null);
    }
    showToast(t('திட்டம் நீக்கப்பட்டது', 'Plan deleted'));
  };

  const handleToggleAlarm = (planId: string) => {
    setScheduledPlans((prev) =>
      prev.map((p) =>
        p.id === planId
          ? { ...p, alarmEnabled: !p.alarmEnabled, alarmFired: false }
          : p
      )
    );
  };

  const handleViewPanchangamOnly = () => {
    setScheduleModalOpen(false);
    setScrollToInspectorTick((n) => n + 1);
  };

  const effectiveDeviceView: 'android-phone' | 'iphone-tablet' | 'desktop' =
    profile.deviceViewMode && profile.deviceViewMode !== 'auto'
      ? profile.deviceViewMode
      : detectedDevice;

  const containerMaxWidth =
    effectiveDeviceView === 'android-phone'
      ? 'max-w-2xl'
      : effectiveDeviceView === 'iphone-tablet'
      ? 'max-w-4xl'
      : 'max-w-7xl';

  const topNavRef = useRef<HTMLElement | null>(null);
  const topNavTileRefs = useRef<Partial<Record<AppTab, HTMLButtonElement | null>>>({});

  const scrollTopNavToTab = useCallback(
    (tabId: AppTab) => {
      window.requestAnimationFrame(() => {
        const nav = topNavRef.current;
        const tile = topNavTileRefs.current[tabId];
        if (!nav || !tile) return;
        const navRect = nav.getBoundingClientRect();
        const tileRect = tile.getBoundingClientRect();
        const tileCenterRelative =
          tileRect.left - navRect.left + nav.scrollLeft + tileRect.width / 2;
        const maxScrollLeft = Math.max(0, nav.scrollWidth - nav.clientWidth);
        const targetLeft = Math.min(
          maxScrollLeft,
          Math.max(0, tileCenterRelative - nav.clientWidth / 2)
        );
        nav.scrollTo({
          left: targetLeft,
          behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
        });
      });
    },
    [profile.lowBandwidthMode]
  );

  useEffect(() => {
    scrollTopNavToTab(activeTab);
  }, [activeTab, scrollTopNavToTab]);

  const selectTab = (tabId: AppTab) => {
    setActiveTab(tabId);
    scrollTopNavToTab(tabId);
    if (window.scrollY > 40) {
      window.requestAnimationFrame(() => {
        window.scrollTo({
          top: 0,
          behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
        });
      });
    }
  };

  const handleMobileBottomNav = (tabId: AppTab) => {
    triggerHaptic('light');
    selectTab(tabId);
    scrollTopNavToTab(tabId);
    window.requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
      });
    });
  };

  const handleRefreshApp = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setLiveTime(new Date());
    window.scrollTo({
      top: 0,
      behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
    });
    try {
      await syncDeviceInstallAndUsage();
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        await reg?.update();
      }
    } catch {
      // Ignore offline refresh update errors
    }
    window.setTimeout(() => {
      window.location.reload();
    }, 260);
  };

  const handleBottomInstall = async () => {
    if (isInstalled) return;
    if (isInstallable) {
      await install();
      return;
    }
    setShowBottomInstallGuide(true);
  };

  const primaryNavItems: { id: AppTab; label: string; icon: React.ReactNode }[] = [
    {
      id: 'today',
      label: t('இன்று', 'Today'),
      icon: <SunRealisticIcon className="w-4 h-4 min-[400px]:w-5 min-[400px]:h-5 sm:w-6 sm:h-6" />,
    },
    {
      id: 'calendar',
      label: t('நாட்காட்டி', 'Calendar'),
      icon: <CalendarRealisticIcon className="w-4 h-4 min-[400px]:w-5 min-[400px]:h-5 sm:w-6 sm:h-6" />,
    },
    {
      id: 'rasi',
      label: t('ராசி பலன்', 'Horoscope'),
      icon: <ZodiacRealisticIcon className="w-4 h-4 min-[400px]:w-5 min-[400px]:h-5 sm:w-6 sm:h-6" />,
    },
  ];

  const handleSetLanguage = (nextLang: 'ta' | 'en') => {
    if (profile.language === nextLang) return;
    triggerHaptic('light');
    setProfile((prev) => ({ ...prev, language: nextLang }));
    showToast(nextLang === 'en' ? 'Switched to English' : 'தமிழ் மொழிக்கு மாற்றப்பட்டது');
  };

  return (
    <LanguageProvider lang={profile.language} setLang={handleSetLanguage}>
    <ShareImageProvider onToast={showToast}>
    <MotionConfig reducedMotion={profile.lowBandwidthMode ? 'always' : 'user'}>
      <div
        className={`min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#F9F8F6] text-[#14110E] dark:bg-[#0B0907] dark:text-[#F8F4EE] ${
          effectiveDeviceView === 'android-phone' ? 'pb-24' : 'pb-20 md:pb-8'
        }`}
      >

      {/* Sticky Top Shell: App Bar + Maroon Scrollable Menu Boxes (Sticky on Desktop, Tablet & Mobile) */}
      <div className="sticky top-0 z-30 w-full bg-[#F9F8F6]/95 dark:bg-[#0B0907]/95 backdrop-blur-md">
      {/* Compact Top App Bar */}
      <header className="w-full border-b border-stone-200 dark:border-white/15">
        <div className={`${containerMaxWidth} mx-auto px-2.5 sm:px-6 h-[72px] sm:h-[84px] flex items-center justify-between gap-2 sm:gap-4`}>
          <button
            type="button"
            onClick={() => selectTab('today')}
            className="inline-flex items-center gap-2.5 sm:gap-3.5 min-w-0 text-left cursor-pointer"
          >
            <img
              src="/sithirai-pwa-192.png"
              alt={t('சித்திரை தமிழ் நாட்காட்டி', 'Sithirai Tamil Calendar')}
              width={56}
              height={56}
              className="w-11 h-11 min-[380px]:w-12 min-[380px]:h-12 sm:w-[56px] sm:h-[56px] rounded-full object-cover shrink-0 shadow-sm"
            />
            <span className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2 leading-tight font-bold tracking-tight text-amber-700 dark:text-[#F59E0B] min-w-0">
              <span className="inline-flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="text-[18px] min-[380px]:text-[20px] sm:text-[27px]">
                  {t('சித்திரை', 'Sithirai')}
                </span>
                <span className="sm:hidden font-mono-tabular font-extrabold text-[16px] min-[380px]:text-[18px] text-[#6B0F1A] dark:text-[#FDE68A]">
                  {currentYear}
                </span>
              </span>
              <span className="inline-flex items-baseline gap-1.5 text-[15px] min-[380px]:text-[17px] sm:text-[27px] whitespace-nowrap">
                <span>{t('தமிழ் நாட்காட்டி', 'Tamil Calendar')}</span>
                <span className="hidden sm:inline font-mono-tabular font-extrabold text-[#6B0F1A] dark:text-[#FDE68A]">
                  {currentYear}
                </span>
              </span>
            </span>
          </button>

          {/* Right Side: Live GPS Weather ("இன்றைய காலநிலை") */}
          <LiveWeatherWidget deviceView={effectiveDeviceView} onToast={showToast} />
        </div>
      </header>

      {/* Top Menu Band (Maroon Theme with Horizontally Swipeable Rounded-Corner Square Tiles) */}
      <div className={`${containerMaxWidth} w-full mx-auto px-2 sm:px-6 pt-2 pb-2 sm:pt-2.5 sm:pb-2.5`}>
        <div className="rounded-2xl bg-[#6B0F1A] text-[#FFF8F0] shadow-lg px-2.5 pt-2 pb-2 sm:px-4 sm:pt-2.5 sm:pb-2.5 transition-all duration-200">
          {/* Horizontally Scrollable Rounded-Corner Square Boxes (scrolls right-to-left on mobile) */}
          <nav
            ref={topNavRef}
            className="-mx-2.5 px-2.5 sm:mx-0 sm:px-0 flex flex-nowrap items-stretch gap-2.5 sm:gap-3 overflow-x-auto no-scrollbar snap-x snap-proximity touch-pan-x scroll-smooth pt-1.5 pb-2"
            aria-label={t('முதன்மை வழிசெலுத்தல்', 'Primary navigation')}
          >
            {[
              {
                key: 'today',
                label: t('இன்று', 'Today'),
                icon: <SunRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'today',
                onClick: () => selectTab('today'),
              },
              {
                key: 'calendar',
                label: t('நாட்காட்டி', 'Calendar'),
                icon: <CalendarRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'calendar',
                onClick: () => selectTab('calendar'),
              },
              {
                key: 'aanmega',
                label: t('ஆன்மீகம்', 'Aanmegam'),
                icon: <DeepamRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'aanmega',
                onClick: () => selectTab('aanmega'),
              },
              {
                key: 'bakthi-paadal',
                label: t('பக்தி பாடல்', 'Bakthi Paadal'),
                icon: <BakthiPaadalRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'bakthi-paadal',
                onClick: () => selectTab('bakthi-paadal'),
              },
              {
                key: 'create-panchangam',
                label: t('பஞ்சாங்கம் உருவாக்கு', 'Create Panchangam'),
                icon: <PanchangamCreateRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'create-panchangam',
                onClick: () => selectTab('create-panchangam'),
              },
              {
                key: 'rasi',
                label: t('ராசி பலன்', 'Horoscope'),
                icon: <ZodiacRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'rasi',
                onClick: () => selectTab('rasi'),
              },
              {
                key: 'create-jathagam',
                label: t('ஜாதகம் உருவாக்கு', 'Create Jathagam'),
                icon: <JathagamCreateRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'create-jathagam',
                onClick: () => selectTab('create-jathagam'),
              },
              {
                key: 'jathagam',
                label: t('ஜாதகம் ஸ்கேன்', 'Scan Jathagam'),
                icon: <JathagamScanRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'jathagam',
                onClick: () => selectTab('jathagam'),
              },
              {
                key: 'porutham',
                label: t('திருமணப் பொருத்தம்', 'Marriage Match'),
                icon: <PoruthamRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'porutham',
                onClick: () => selectTab('porutham'),
              },
              {
                key: 'manaiyadi',
                label: t('மனையடி சாஸ்திரம்', 'Manaiyadi Sasthiram'),
                icon: <ManaiyadiRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'manaiyadi',
                onClick: () => selectTab('manaiyadi'),
              },
              {
                key: 'alaveedu',
                label: t('அளவீடு', 'Measure'),
                icon: <AlaveeduRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'alaveedu',
                onClick: () => selectTab('alaveedu'),
              },
              {
                key: 'gold',
                label: t('தங்கம் வெள்ளி', 'Gold & Silver'),
                icon: <GoldSilverRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'gold',
                onClick: () => selectTab('gold'),
              },
              {
                key: 'currency',
                label: t('நாணய மாற்றி', 'Currency'),
                icon: <CurrencyRealisticIcon className="w-5 h-5 sm:w-6 sm:h-6" />,
                isActive: activeTab === 'currency',
                onClick: () => selectTab('currency'),
              },
              {
                key: 'developer',
                label: 'Developer',
                icon: (
                  <img
                    src={DEVELOPER_PHOTO_LOCAL}
                    alt="Developer"
                    width={28}
                    height={28}
                    onError={(e) => {
                      if (e.currentTarget.src !== DEVELOPER_PHOTO_DRIVE_FALLBACK) {
                        e.currentTarget.src = DEVELOPER_PHOTO_DRIVE_FALLBACK;
                      }
                    }}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-full object-cover shadow-xs"
                  />
                ),
                isActive: activeTab === 'developer',
                onClick: () => selectTab('developer'),
              },
            ].map((tile) => {
              const sizeClass =
                effectiveDeviceView === 'android-phone'
                  ? 'w-[86px] h-[86px]'
                  : 'w-[86px] h-[86px] sm:w-[96px] sm:h-[92px] md:w-[106px] md:h-[94px]';
              return (
                <button
                  key={tile.key}
                  ref={(el) => {
                    topNavTileRefs.current[tile.key as AppTab] = el;
                  }}
                  type="button"
                  aria-current={tile.isActive ? 'page' : undefined}
                  onClick={() => {
                    triggerHaptic('light');
                    tile.onClick();
                  }}
                  className={`${sizeClass} shrink-0 snap-start rounded-2xl px-1.5 py-2 flex flex-col items-center justify-center gap-1.5 text-center transition-all duration-200 active:scale-95 hover:-translate-y-0.5 cursor-pointer ${
                    tile.isActive
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-md'
                      : 'bg-gradient-to-b from-[#5A0E18] to-[#430810] hover:from-[#701320] hover:to-[#530C16] text-[#FDE8E8] shadow-sm'
                  }`}
                >
                  <span
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      tile.isActive ? 'bg-black/15' : 'bg-[#F59E0B]/15'
                    }`}
                  >
                    {tile.icon}
                  </span>
                  <span className="text-[9px] sm:text-[9.5px] md:text-[10px] font-semibold leading-[1.25] tracking-tight break-words w-full px-0.5">
                    {tile.label}
                  </span>
                </button>
              );
            })}
            {/* Right breathing spacer on mobile so last tile clears edge comfortably */}
            <span className="w-1 shrink-0 md:hidden" aria-hidden="true" />
          </nav>

          {/* Bottom Utility Strip: Tamil/EN Switch + Theme + Install (Left) & Live Active Users (Right) */}
          <div className="mt-1 pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 px-0.5 sm:px-1 text-[clamp(10px,2.6vw,12px)] text-[#FDE8E8]">
            <div className="flex items-center gap-2 min-w-0">
              {/* Language Switch with Clean Orange Gradient Active State */}
              <div
                role="group"
                aria-label={t('மொழி தேர்வு', 'Language selector')}
                className="inline-flex items-center p-0.5 rounded-xl bg-[#4E0B14] shadow-sm shrink-0"
              >
                <button
                  type="button"
                  onClick={() => handleSetLanguage('ta')}
                  aria-pressed={!isEn}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    !isEn
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                      : 'text-[#FDE8E8]/85 hover:text-white'
                  }`}
                >
                  தமிழ்
                </button>
                <button
                  type="button"
                  onClick={() => handleSetLanguage('en')}
                  aria-pressed={isEn}
                  className={`px-2 sm:px-2.5 py-1 rounded-lg font-bold transition-all duration-150 whitespace-nowrap cursor-pointer ${
                    isEn
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                      : 'text-[#FDE8E8]/85 hover:text-white'
                  }`}
                >
                  EN
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  setProfile((prev) => ({
                    ...prev,
                    theme: prev.theme === 'dark' ? 'light' : 'dark',
                  }))
                }
                title={
                  profile.theme === 'dark'
                    ? t('பகல் தோற்றம்', 'Light Mode')
                    : t('இரவு தோற்றம்', 'Dark Mode')
                }
                aria-label={t('இரவு / பகல் தோற்றத்தை மாற்று', 'Toggle dark / light theme')}
                className="min-h-[34px] min-w-[34px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-xl bg-[#4E0B14] hover:bg-[#821625] shadow-sm transition-all duration-200 active:scale-95 cursor-pointer"
              >
                {profile.theme === 'dark' ? (
                  <SunRealisticIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                ) : (
                  <MoonRealisticIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                )}
              </button>

              <PWAInstallButton iconOnly />
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {snoozeRemainingSeconds !== null && (
                <span className="hidden sm:inline text-xs font-mono-tabular font-semibold text-[#FCD34D] whitespace-nowrap">
                  {t('நினைவூட்டல்', 'Reminder')}: {Math.floor(snoozeRemainingSeconds / 60)}:
                  {String(snoozeRemainingSeconds % 60).padStart(2, '0')}
                </span>
              )}
              <div
                className="inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
                title={t(
                  'தற்போது நேரலையில் செயலியைப் பயன்படுத்துவோர்',
                  'Live active users currently using the app'
                )}
              >
                <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span>{t('பயன்படுத்துவோர்:', 'Active:')}</span>
                <span className="font-mono-tabular font-bold text-[#FCD34D]">
                  {liveStats.activeUsers.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      {/* Main Content */}
      <main className={`${containerMaxWidth} w-full mx-auto px-2 sm:px-6 pt-1.5 pb-4 sm:pt-2.5 sm:pb-5 flex-1 min-w-0`}>
        {/* Persistent Compact Bakthi Audio Mini-Bar when listening on another section */}
        {activeTab !== 'bakthi-paadal' && bakthiPlayback?.song && (
          <div className="mb-3 rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md px-3 py-2 flex items-center justify-between gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                selectTab('bakthi-paadal');
              }}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
            >
              <span className="w-8 h-8 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] flex items-center justify-center shrink-0">
                <BakthiPaadalRealisticIcon className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold leading-tight truncate">
                  {isEn ? bakthiPlayback.song.titleEn : bakthiPlayback.song.titleTa}
                </p>
                <p className="text-[10.5px] font-semibold text-[#F59E0B] dark:text-[#6B0F1A] leading-tight truncate">
                  {bakthiPlayback.isPlaying
                    ? t('பக்தி பாடல் ஒலிக்கிறது', 'Playing Bakthi Paadal')
                    : t('பக்தி பாடல் நிறுத்தப்பட்டுள்ளது', 'Bakthi Paadal Paused')}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => bakthiPlayback.togglePlay()}
                aria-label={bakthiPlayback.isPlaying ? t('நிறுத்து', 'Pause') : t('இசை', 'Play')}
                className="w-9 h-9 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-xs active:scale-95 transition-transform cursor-pointer"
              >
                {bakthiPlayback.isBuffering ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : bakthiPlayback.isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => bakthiPlayback.playNext()}
                aria-label={t('அடுத்த பாடல்', 'Next song')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#DCD4CA] hover:text-white dark:text-stone-700 dark:hover:text-[#14110E] active:scale-95 transition-transform cursor-pointer"
              >
                <SkipForward className="w-4 h-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => bakthiPlayback.stopAndClose()}
                aria-label={t('பாடலை நிறுத்து', 'Stop audio')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#B8ABA0] hover:text-rose-400 dark:text-stone-500 dark:hover:text-rose-600 active:scale-95 transition-transform cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Persistent BakthiPaadalView (kept mounted outside keyed motion.div so audio never stops across section changes) */}
        {hasVisitedBakthi && (
          <div className={activeTab === 'bakthi-paadal' ? 'block' : 'hidden'}>
            <BakthiPaadalView
              deviceView={effectiveDeviceView}
              onToast={showToast}
              onPlaybackChange={setBakthiPlayback}
            />
          </div>
        )}

        {activeTab !== 'bakthi-paadal' && (
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
        {activeTab === 'today' && (
          <TodayPanchangamView
            panchangam={panchangam}
            liveTime={liveTime}
            liveTimeLabel={liveTimeLabel}
            userRasiId={profile.rasiId}
            deviceView={effectiveDeviceView}
            todaysSchedules={todaysSchedules}
            selectedDateSchedules={selectedDateSchedules}
            activeAlarmPlan={activeAlarmPlan}
            onDismissAlarm={() => setActiveAlarmPlan(null)}
            onOpenScheduleModal={handleOpenScheduleModal}
            onDeletePlan={handleDeletePlan}
            onToggleAlarm={handleToggleAlarm}
            onShiftDate={handleShiftDate}
            onJumpToday={() => setSelectedIsoDate(formatIsoDate(new Date()))}
            onOpenModal={() => setModalOpen(true)}
            onSnooze={handleSnooze}
            onOpenRasiTab={() => selectTab('rasi')}
            onOpenProfileTab={() => selectTab('profile')}
            onOpenSmartTool={(tab) => {
              setSmartToolTab(tab);
              setSmartToolOpen(true);
            }}
            onToast={showToast}
          />
        )}

        {activeTab === 'calendar' && (
          <TamilCalendarView
            selectedIsoDate={selectedIsoDate}
            deviceView={effectiveDeviceView}
            scheduledPlans={scheduledPlans}
            scrollToInspectorTick={scrollToInspectorTick}
            onSelectDate={(iso) => setSelectedIsoDate(iso)}
            onOpenScheduleModal={handleOpenScheduleModal}
            onInspectSelected={() => setModalOpen(true)}
            onToast={showToast}
          />
        )}

        {activeTab === 'create-panchangam' && (
          <CreatePanchangamModal
            open
            inline
            defaultYear={parseIsoDate(selectedIsoDate).getFullYear()}
            defaultMonth={parseIsoDate(selectedIsoDate).getMonth() + 1}
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'rasi' && (
          <RasiPalanView
            panchangam={panchangam}
            userRasiId={profile.rasiId}
            deviceView={effectiveDeviceView}
            onSetUserRasi={(rasiId) => {
              setProfile((prev) => ({ ...prev, rasiId }));
              showToast(t('உங்கள் ராசி புதுப்பிக்கப்பட்டது', 'Your Rasi has been updated'));
            }}
            onToast={showToast}
          />
        )}

        {activeTab === 'create-jathagam' && (
          <CreateJathagamView
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'jathagam' && (
          <ScanJathagamView
            defaultRasiId={profile.rasiId}
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'porutham' && (
          <ThirumanaPoruthamModal
            open
            inline
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'manaiyadi' && (
          <ManaiyadiSasthiramView
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'alaveedu' && (
          <AlaveeduMeasurementView
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'aanmega' && (
          <AanmegaThalamView
            panchangam={panchangam}
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'gold' && (
          <GoldSilverPriceView
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'currency' && (
          <CurrencyConverterView
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'developer' && (
          <DeveloperView
            deviceView={effectiveDeviceView}
            onToast={showToast}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileVaultView
            user={user}
            authReady={authReady}
            profile={profile}
            selectedIsoDate={selectedIsoDate}
            deviceView={effectiveDeviceView}
            onUpdateProfile={(next) => setProfile(next)}
            onToast={showToast}
          />
        )}
        </motion.div>
        )}
      </main>

      {/* Decent App Footer: Developer Info, Copyright & Common Disclaimer */}
      <footer className={`${containerMaxWidth} w-full mx-auto px-2 sm:px-6 pb-4`}>
        <div className="rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md px-4 py-5 sm:px-6 sm:py-6 text-center space-y-3 transition-all duration-200 hover:shadow-xl">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                selectTab('developer');
              }}
              className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#F59E0B] dark:text-amber-700 hover:underline cursor-pointer"
            >
              <img
                src={DEVELOPER_PHOTO_LOCAL}
                alt="G. Sakthivel"
                width={22}
                height={22}
                onError={(e) => {
                  if (e.currentTarget.src !== DEVELOPER_PHOTO_DRIVE_FALLBACK) {
                    e.currentTarget.src = DEVELOPER_PHOTO_DRIVE_FALLBACK;
                  }
                }}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-full object-cover"
              />
              <span>Developed by G. Sakthivel</span>
            </button>
            <p className="text-xs text-[#DCD4CA] dark:text-stone-700">
              <a
                href="tel:+918939285768"
                className="font-mono-tabular font-semibold hover:text-[#F59E0B] dark:hover:text-amber-700 transition-colors"
              >
                +91 8939285768
              </a>
              <span className="mx-1.5 text-stone-500 dark:text-stone-400">·</span>
              <span>Karaikal, Puducherry, India</span>
              <span className="mx-1.5 text-stone-500 dark:text-stone-400">·</span>
              <a
                href={`mailto:${DEVELOPER_EMAIL}`}
                className="font-medium hover:text-[#F59E0B] dark:hover:text-amber-700 transition-colors"
              >
                {DEVELOPER_EMAIL}
              </a>
            </p>
            <div className="pt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs">
              {DEVELOPER_PROJECT_LINKS.map((project, idx) => (
                <span key={project.href} className="inline-flex items-center gap-2">
                  {idx > 0 && (
                    <span className="text-stone-500 dark:text-stone-400" aria-hidden="true">
                      ·
                    </span>
                  )}
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#FCD34D] dark:text-[#6B0F1A] hover:underline transition-colors"
                  >
                    {project.label}
                  </a>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 dark:border-stone-200 max-w-3xl mx-auto space-y-1.5">
            <p className="text-[11px] sm:text-xs leading-relaxed text-[#B8ABA0] dark:text-stone-600">
              <span className="font-semibold text-[#DCD4CA] dark:text-stone-800">
                {t('பொது அறிவிப்பு (Disclaimer):', 'Disclaimer:')}
              </span>{' '}
              {t(
                'இந்தச் செயலியில் வழங்கப்படும் நல்ல நேரம், பண்டிகை மற்றும் ராசி பலன் தகவல்கள் பாரம்பரிய வாக்கிய / திருக்கணித முறைகளை அடிப்படையாகக் கொண்டு உருவாக்கப்பட்டுள்ளது.',
                'The auspicious timings (Nalla Neram), festivals, and horoscope predictions provided in this app are calculated based on traditional Vakya / Thirukanitha Panchangam systems.'
              )}
            </p>
            <p className="text-[11px] font-medium text-stone-400 dark:text-stone-500">
              © {new Date().getFullYear()}{' '}
              {t(
                'சித்திரை தமிழ் நாட்காட்டி · அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.',
                'Sithirai Tamil Calendar · All rights reserved.'
              )}
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile / Android-Phone Fixed Bottom Thumb-Zone Navigation (with Refresh & Auto-Disabled Install) */}
      <nav
        className={`${
          effectiveDeviceView === 'android-phone' ? 'block' : 'md:hidden'
        } fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200 dark:border-white/15 bg-[#F9F8F6]/95 dark:bg-[#0B0907]/95 backdrop-blur-md pb-safe`}
        aria-label={t('கைபேசி வழிசெலுத்தல்', 'Mobile navigation')}
      >
        <div
          className={`${
            effectiveDeviceView === 'android-phone' ? 'max-w-[460px] mx-auto' : ''
          } grid grid-cols-5 h-[68px] items-center px-1`}
        >
          {primaryNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleMobileBottomNav(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-all duration-200 active:scale-95 cursor-pointer ${
                  isActive
                    ? 'text-amber-700 dark:text-[#F59E0B]'
                    : 'text-stone-600 dark:text-stone-400'
                }`}
              >
                <span
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-[#6B0F1A] dark:bg-white shadow-sm'
                      : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span className="text-[11.5px] min-[390px]:text-[12.5px] font-semibold tracking-tight whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Refresh Icon */}
          <button
            type="button"
            onClick={() => void handleRefreshApp()}
            aria-label={t('புதுப்பி', 'Refresh')}
            title={t('புதுப்பி', 'Refresh')}
            className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-stone-600 dark:text-stone-300 hover:text-amber-700 dark:hover:text-[#F59E0B] transition-all duration-200 active:scale-95 cursor-pointer"
          >
            <span
              className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform duration-300 ${
                isRefreshing ? 'animate-spin' : ''
              }`}
            >
              <RefreshRealisticIcon className="w-5 h-5" />
            </span>
            <span className="text-[11.5px] min-[390px]:text-[12.5px] font-semibold tracking-tight whitespace-nowrap">
              {t('புதுப்பி', 'Refresh')}
            </span>
          </button>

          {/* Install Icon (automatically disabled once installed from browser) */}
          <button
            type="button"
            disabled={isInstalled}
            onClick={() => void handleBottomInstall()}
            aria-disabled={isInstalled}
            aria-label={
              isInstalled
                ? t('நிறுவப்பட்டது', 'Installed')
                : isIOS
                ? t('ஐபோனில் நிறுவு', 'Install on iPhone')
                : t('நிறுவு', 'Install')
            }
            title={isInstalled ? t('நிறுவப்பட்டது', 'Installed') : t('செயலி நிறுவு', 'Install App')}
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-all duration-200 ${
              isInstalled
                ? 'opacity-40 grayscale cursor-not-allowed text-stone-500 dark:text-stone-500'
                : 'text-stone-600 dark:text-stone-300 hover:text-amber-700 dark:hover:text-[#F59E0B] active:scale-95 cursor-pointer'
            }`}
          >
            <span className="w-9 h-9 rounded-full flex items-center justify-center">
              <InstallRealisticIcon className="w-5 h-5" />
            </span>
            <span className="text-[11.5px] min-[390px]:text-[12.5px] font-semibold tracking-tight whitespace-nowrap">
              {isInstalled ? t('நிறுவப்பட்டது', 'Installed') : t('நிறுவு', 'Install')}
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom Install Guide Modal (for iOS / browsers without prompt) */}
      <PWAInstallGuideModal
        open={showBottomInstallGuide}
        onClose={() => setShowBottomInstallGuide(false)}
      />

      {/* Daily Panchangam Modal */}
      <DailyPanchangamModal
        open={modalOpen}
        panchangam={panchangam}
        liveTimeLabel={liveTimeLabel}
        onClose={() => setModalOpen(false)}
        onSnooze={handleSnooze}
        onToast={showToast}
      />

      {/* Date Schedule & Alarm Modal (Viewport Centered) */}
      <DateScheduleModal
        open={scheduleModalOpen}
        isoDate={scheduleModalDate}
        plansForDate={modalPlans}
        startInForm={scheduleModalStartInForm}
        onClose={() => setScheduleModalOpen(false)}
        onViewPanchangamOnly={handleViewPanchangamOnly}
        onSavePlan={handleSavePlan}
        onDeletePlan={handleDeletePlan}
        onToggleAlarm={handleToggleAlarm}
        onToast={showToast}
      />

      {/* Smart Panchangam Tech Tools Modal (Auspicious Finder, Live Soolam Compass, Date & Birth Star) */}
      <SmartPanchangamToolsModal
        open={smartToolOpen}
        initialTab={smartToolTab}
        panchangam={panchangam}
        userRasiId={profile.rasiId}
        onClose={() => setSmartToolOpen(false)}
        onJumpToDate={(iso) => {
          setSelectedIsoDate(iso);
          selectTab('today');
          window.scrollTo({
            top: 0,
            behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
          });
          showToast(
            t(
              'தேர்ந்தெடுக்கப்பட்ட நாளின் பஞ்சாங்கம் திறக்கப்பட்டது',
              'Opened Panchangam for the selected date'
            )
          );
        }}
      />

      {/* Floating Back-to-Top Button (appears only when scrolled, stacked above Assistant button) */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
            })
          }
          aria-label={t('மேலே செல்', 'Back to top')}
          title={t('மேலே செல்', 'Back to top')}
          className="fixed bottom-36 md:bottom-20 right-4 z-30 w-10 h-10 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white shadow-xl flex items-center justify-center transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      {/* Official AI Agent: சித்திரை உதவியாளர் (Chithirai Assistant) */}
      <ChithiraiAssistantWidget
        activeTab={activeTab}
        selectedIsoDate={selectedIsoDate}
        panchangam={panchangam}
        userRasiId={profile.rasiId}
        scheduledPlans={scheduledPlans}
        deviceView={effectiveDeviceView}
        onNavigateTab={(tab) => {
          selectTab(tab);
          window.scrollTo({
            top: 0,
            behavior: profile.lowBandwidthMode ? 'auto' : 'smooth',
          });
        }}
        onToast={showToast}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-50 max-w-sm rounded-xl bg-[#171411] text-amber-300 dark:bg-white dark:text-[#14110E] px-4 py-3 text-xs font-semibold shadow-2xl"
        >
          {toastMessage}
        </div>
      )}

      <OfflineIndicator />
      </div>
    </MotionConfig>
    </ShareImageProvider>
    </LanguageProvider>
  );
}
