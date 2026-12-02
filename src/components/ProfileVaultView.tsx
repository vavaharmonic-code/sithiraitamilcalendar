import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  LogIn,
  LogOut,
  Plus,
  Trash2,
  Unlock,
} from 'lucide-react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useLanguage } from '../contexts/LanguageContext';
import { RASI_LIST } from '../data/tamilAstrologyData';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  CustomReminderPayload,
  DeviceViewMode,
  EncryptedProfileDoc,
  EncryptedReminderDoc,
  ThemeMode,
  UserProfileData,
} from '../types/calendar';
import {
  createKeyCheck,
  decryptJson,
  deriveAesKey,
  encryptJson,
  generateRecoveryPassphrase,
  generateSalt,
  verifyKeyCheck,
} from '../utils/cryptoVault';
import { requestPushPermission } from '../utils/notifications';
import {
  CloudRealisticIcon,
  KeyRealisticIcon,
  LockVaultRealisticIcon,
  ShieldRealisticIcon,
  SmartphoneRealisticIcon,
  SunRealisticIcon,
  TabletRealisticIcon,
} from './RealisticIcons';

interface ProfileVaultViewProps {
  user: User | null;
  authReady: boolean;
  profile: UserProfileData;
  selectedIsoDate: string;
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onUpdateProfile: (next: UserProfileData) => void;
  onToast: (msg: string) => void;
}

export const ProfileVaultView: React.FC<ProfileVaultViewProps> = ({
  user,
  authReady,
  profile,
  selectedIsoDate,
  deviceView = 'desktop',
  onUpdateProfile,
  onToast,
}) => {
  const { isEn, setLang, t } = useLanguage();
  const [passphrase, setPassphrase] = useState('');
  const [vaultKey, setVaultKey] = useState<CryptoKey | null>(null);
  const [vaultSalt, setVaultSalt] = useState<string | null>(null);
  const [remoteDoc, setRemoteDoc] = useState<EncryptedProfileDoc | null>(null);
  const [vaultState, setVaultState] = useState<
    'local' | 'needs_setup' | 'locked' | 'unlocked'
  >('local');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  const [reminders, setReminders] = useState<CustomReminderPayload[]>([]);
  const [newReminderTitle, setNewReminderTitle] = useState('');
  const [newReminderDate, setNewReminderDate] = useState(selectedIsoDate);
  const [newReminderTiming, setNewReminderTiming] = useState('நல்ல நேரம்');

  const selectedRasi = RASI_LIST.find((r) => r.id === profile.rasiId) ?? RASI_LIST[0];

  const formatTimingOption = (val: string) => {
    if (!isEn) return val;
    if (val === 'நல்ல நேரம்') return 'Nalla Neram';
    if (val === 'கௌரி நல்ல நேரம்') return 'Gowri Nalla Neram';
    if (val === 'சூரிய உதயம்') return 'Sunrise';
    return val;
  };

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setVaultKey(null);
      setRemoteDoc(null);
      setVaultState('local');
      setReminders([]);
      return;
    }

    let cancelled = false;
    const loadRemoteProfile = async () => {
      const path = `users/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as EncryptedProfileDoc;
          setRemoteDoc(data);
          setVaultSalt(data.keySalt);
          setVaultState('locked');
        } else {
          setRemoteDoc(null);
          setVaultState('needs_setup');
        }
      } catch (error) {
        if (!cancelled) {
          handleFirestoreError(error, OperationType.GET, path);
        }
      }
    };

    void loadRemoteProfile();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!authReady || !user || !user.emailVerified || !vaultKey || vaultState !== 'unlocked') {
      return;
    }

    const path = `users/${user.uid}/reminders`;
    const q = query(collection(db, 'users', user.uid, 'reminders'), orderBy('targetDate', 'asc'));

    const unsub = onSnapshot(
      q,
      async (snapshot) => {
        const decryptedList: CustomReminderPayload[] = [];
        for (const docSnap of snapshot.docs) {
          const enc = docSnap.data() as EncryptedReminderDoc;
          try {
            const payload = await decryptJson<CustomReminderPayload>(
              vaultKey,
              enc.iv,
              enc.ciphertext
            );
            decryptedList.push({ ...payload, id: docSnap.id });
          } catch {
            // Skip mismatched key entries
          }
        }
        setReminders(decryptedList);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return () => unsub();
  }, [authReady, user, vaultKey, vaultState]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onToast(t('கணக்கு வெற்றிகரமாக இணைக்கப்பட்டது', 'Account connected successfully'));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t('உள்நுழைவு ரத்து செய்யப்பட்டது.', 'Sign-in was cancelled.')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setVaultKey(null);
    setPassphrase('');
    setVaultState('local');
    onToast(t('வெற்றிகரமாக வெளியேறியது', 'Signed out successfully'));
  };

  const handleCreateOrUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !passphrase.trim() || passphrase.trim().length < 6) {
      setErrorMsg(
        t(
          'குறைந்தது 6 எழுத்துகள் கொண்ட கடவுச்சொல் தேவை.',
          'Passphrase must be at least 6 characters.'
        )
      );
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    const path = `users/${user.uid}`;

    try {
      if (vaultState === 'locked' && remoteDoc) {
        const derived = await deriveAesKey(passphrase.trim(), remoteDoc.keySalt);
        const ok = await verifyKeyCheck(
          derived,
          remoteDoc.keyCheckIv,
          remoteDoc.keyCheckCipher
        );
        if (!ok) {
          setErrorMsg(t('தவறான மறைகுறியாக்கக் கடவுச்சொல்.', 'Incorrect encryption passphrase.'));
          setBusy(false);
          return;
        }
        const decryptedProfile = await decryptJson<UserProfileData>(
          derived,
          remoteDoc.iv,
          remoteDoc.ciphertext
        );
        setVaultKey(derived);
        setVaultSalt(remoteDoc.keySalt);
        setVaultState('unlocked');
        onUpdateProfile({ ...decryptedProfile, language: profile.language });
        onToast(
          t('மறைகுறியாக்கப்பட்ட சுயவிவரம் திறக்கப்பட்டது', 'Encrypted profile unlocked')
        );
      } else {
        const salt = generateSalt();
        const derived = await deriveAesKey(passphrase.trim(), salt);
        const { iv, ciphertext } = await encryptJson(derived, profile);
        const { keyCheckIv, keyCheckCipher } = await createKeyCheck(derived);

        const payload: EncryptedProfileDoc = {
          ownerId: user.uid,
          encryptionVersion: 'AES-GCM-256-v1',
          keySalt: salt,
          iv,
          ciphertext,
          keyCheckIv,
          keyCheckCipher,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(doc(db, 'users', user.uid), payload);
        setVaultKey(derived);
        setVaultSalt(salt);
        setRemoteDoc(payload);
        setVaultState('unlocked');
        onToast(
          t(
            'மறைகுறியாக்கப்பட்ட சுயவிவரம் மேகக்கணியில் சேமிக்கப்பட்டது',
            'Encrypted profile saved to cloud'
          )
        );
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
      setErrorMsg(
        error instanceof Error
          ? error.message
          : t('மறைகுறியாக்கத்தில் பிழை ஏற்பட்டது.', 'Encryption error occurred.')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSyncEncryptedProfile = async (nextProfile: UserProfileData) => {
    onUpdateProfile(nextProfile);
    if (!user || !vaultKey || !vaultSalt || vaultState !== 'unlocked') {
      onToast(t('உள்ளூர் சாதனத்தில் சேமிக்கப்பட்டது', 'Saved locally on this device'));
      return;
    }

    setBusy(true);
    setErrorMsg(null);
    const path = `users/${user.uid}`;
    try {
      const { iv, ciphertext } = await encryptJson(vaultKey, nextProfile);
      await setDoc(
        doc(db, 'users', user.uid),
        {
          iv,
          ciphertext,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setRemoteDoc((prev) => (prev ? { ...prev, iv, ciphertext } : prev));
      onToast(
        t(
          'அனைத்து சாதனங்களுக்கும் மறைகுறியாக்கப்பட்டு ஒத்திசைக்கப்பட்டது',
          'Encrypted and synced across devices'
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setBusy(false);
    }
  };

  const handleAddEncryptedReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !vaultKey || vaultState !== 'unlocked') return;
    const cleanTitle = newReminderTitle.trim().slice(0, 120);
    if (!cleanTitle) return;

    setBusy(true);
    const reminderId = `rem_${Date.now()}`;
    const path = `users/${user.uid}/reminders/${reminderId}`;

    try {
      const payload: CustomReminderPayload = {
        id: reminderId,
        title: cleanTitle,
        targetDate: newReminderDate,
        timingLabel: newReminderTiming,
        notifyBeforeMinutes: profile.notifications.leadMinutes,
        notes: t('தனிப்பட்ட சுப நினைவூட்டல்', 'Personal auspicious reminder'),
      };
      const { iv, ciphertext } = await encryptJson(vaultKey, payload);
      await setDoc(doc(db, 'users', user.uid, 'reminders', reminderId), {
        ownerId: user.uid,
        targetDate: newReminderDate,
        iv,
        ciphertext,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewReminderTitle('');
      onToast(t('மறைகுறியாக்கப்பட்ட நினைவூட்டல் சேர்க்கப்பட்டது', 'Encrypted reminder added'));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!user) return;
    const path = `users/${user.uid}/reminders/${reminderId}`;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'reminders', reminderId));
      onToast(t('நினைவூட்டல் நீக்கப்பட்டது', 'Reminder deleted'));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  const handleGenerateKey = async () => {
    const generated = generateRecoveryPassphrase();
    setPassphrase(generated);
    try {
      await navigator.clipboard.writeText(generated);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2500);
    } catch {
      // Clipboard optional
    }
  };

  const isAndroidPhone = deviceView === 'android-phone';
  const isTablet = deviceView === 'iphone-tablet';
  const cardRadius = isTablet ? 'rounded-3xl' : 'rounded-2xl';
  const mainGridClass = isAndroidPhone
    ? 'grid grid-cols-1 gap-5 items-start'
    : 'grid grid-cols-1 xl:grid-cols-12 gap-6 items-start';
  const leftColSpan = isAndroidPhone ? '' : 'xl:col-span-7';
  const rightColSpan = isAndroidPhone ? '' : 'xl:col-span-5';

  return (
    <div className="space-y-6">
      <div className={mainGridClass}>
        {/* Left: Personal Profile & Astrology Preferences */}
        <section className={`${leftColSpan} ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-5 sm:p-6 space-y-5 transition-all duration-200 hover:shadow-xl`}>
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/12 dark:border-stone-200">
            <div>
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words text-[#F8F4EE] dark:text-[#14110E]">
                {t('தனிப்பயன் சுயவிவரம்', 'Personal Profile')}
              </h2>
              <p className="text-xs text-[#B8ABA0] dark:text-stone-600 mt-0.5">
                {t(
                  'உங்கள் ராசி, நட்சத்திரம் மற்றும் தோற்ற அமைப்புகளை மாற்றவும்',
                  'Customize your Rasi, Nakshatram, language, and display settings'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 dark:text-emerald-700">
              <span className="w-9 h-9 rounded-full bg-emerald-500/20 dark:bg-emerald-100 flex items-center justify-center">
                <ShieldRealisticIcon className="w-6 h-6" />
              </span>
              <span>{t('பாதுகாப்பான சேமிப்பு', 'Secure Storage')}</span>
            </div>
          </div>

          <div className={`grid ${isAndroidPhone ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'} gap-4`}>
            <div>
              <label className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t('முழுப் பெயர்', 'Full Name')}
              </label>
              <input
                type="text"
                maxLength={80}
                value={profile.fullName}
                onChange={(e) => onUpdateProfile({ ...profile, fullName: e.target.value })}
                placeholder={t('பெயரை உள்ளிடவும்', 'Enter name')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-[#F3F1ED] dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t('பிறந்த ஊர்', 'Birth Place')}
              </label>
              <input
                type="text"
                maxLength={80}
                value={profile.birthPlace}
                onChange={(e) => onUpdateProfile({ ...profile, birthPlace: e.target.value })}
                placeholder={t('பிறந்த ஊரை உள்ளிடவும்', 'Enter birth place')}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-[#F3F1ED] dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t('பிறந்த தேதி', 'Birth Date')}
              </label>
              <input
                type="date"
                value={profile.birthDate}
                onChange={(e) => onUpdateProfile({ ...profile, birthDate: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] text-sm font-mono-tabular text-[#F8F4EE] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t('பிறந்த நேரம்', 'Birth Time')}
              </label>
              <input
                type="time"
                value={profile.birthTime}
                onChange={(e) => onUpdateProfile({ ...profile, birthTime: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] text-sm font-mono-tabular text-[#F8F4EE] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t('ராசி', 'Rasi')}
              </label>
              <select
                value={profile.rasiId}
                onChange={(e) => {
                  const nextRasi = RASI_LIST.find((r) => r.id === e.target.value) ?? RASI_LIST[0];
                  onUpdateProfile({
                    ...profile,
                    rasiId: nextRasi.id,
                    nakshatramTa: nextRasi.nakshatramsTa[0],
                  });
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm"
              >
                {RASI_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.symbol} {isEn ? r.nameEn : r.nameTa}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t('ஜென்ம நட்சத்திரம்', 'Birth Star (Nakshatram)')}
              </label>
              <select
                value={profile.nakshatramTa}
                onChange={(e) => onUpdateProfile({ ...profile, nakshatramTa: e.target.value })}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm"
              >
                {selectedRasi.nakshatramsTa.map((n, idx) => (
                  <option key={n} value={n}>
                    {isEn ? (selectedRasi.nakshatramsEn[idx] ?? n) : n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Language, Theme, Font Scale & Device View Preference */}
          <div className="pt-4 border-t border-white/12 dark:border-stone-200 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                  {t('மொழி (Language)', 'Language')}
                </span>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#100E0C] dark:bg-stone-200/80">
                  {(
                    [
                      { id: 'ta', label: 'தமிழ்' },
                      { id: 'en', label: 'English' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLang(opt.id)}
                      className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        profile.language === opt.id
                          ? 'bg-[#2A2520] text-[#F59E0B] dark:bg-white dark:text-amber-700 shadow-sm'
                          : 'text-stone-400 hover:text-white dark:text-stone-600 dark:hover:text-[#14110E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                  {t('திரை தோற்றம்', 'Theme')}
                </span>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#100E0C] dark:bg-stone-200/80">
                  {(['dark', 'light'] as ThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onUpdateProfile({ ...profile, theme: mode })}
                      className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        profile.theme === mode
                          ? 'bg-[#2A2520] text-[#F59E0B] dark:bg-white dark:text-amber-700 shadow-sm'
                          : 'text-stone-400 hover:text-white dark:text-stone-600 dark:hover:text-[#14110E]'
                      }`}
                    >
                      {mode === 'dark'
                        ? t('இரவு தோற்றம்', 'Dark')
                        : t('பகல் தோற்றம்', 'Light')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                  {t('எழுத்து அளவு', 'Font Size')}
                </span>
                <div className="grid grid-cols-2 p-1 rounded-xl bg-[#100E0C] dark:bg-stone-200/80">
                  {(
                    [
                      { id: 'normal', label: t('இயல்பு', 'Normal') },
                      { id: 'large', label: t('பெரியது', 'Large') },
                    ] as const
                  ).map((opt) => {
                    const active = (profile.fontScale ?? 'normal') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateProfile({ ...profile, fontScale: opt.id })}
                        className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2A2520] text-[#F59E0B] dark:bg-white dark:text-amber-700 shadow-sm'
                            : 'text-stone-400 hover:text-white dark:text-stone-600 dark:hover:text-[#14110E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#DCD4CA] dark:text-stone-700 mb-1.5">
                {t(
                  'சாதனக் காட்சி (ஆண்ட்ராய்டு / ஐபோன் டேப்லெட்)',
                  'Device Layout (Android / iPhone / Tablet)'
                )}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'auto' as DeviceViewMode,
                      label: t('தானியங்கி', 'Auto'),
                      icon: <SunRealisticIcon className="w-5 h-5" />,
                    },
                    {
                      id: 'android-phone' as DeviceViewMode,
                      label: t('ஆண்ட்ராய்டு கைபேசி', 'Android Phone'),
                      icon: <SmartphoneRealisticIcon className="w-5 h-5" />,
                    },
                    {
                      id: 'iphone-tablet' as DeviceViewMode,
                      label: t('ஐபோன் / ஐபேட் டேப்லெட்', 'iPhone / iPad Tablet'),
                      icon: <TabletRealisticIcon className="w-5 h-5" />,
                    },
                  ] as const
                ).map((opt) => {
                  const isSelected = (profile.deviceViewMode ?? 'auto') === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          deviceViewMode: opt.id,
                          widget:
                            opt.id === 'android-phone'
                              ? { ...profile.widget, platform: 'android' }
                              : opt.id === 'iphone-tablet'
                              ? { ...profile.widget, platform: 'ios' }
                              : profile.widget,
                        })
                      }
                      className={`min-h-[48px] px-3 py-2 rounded-xl inline-flex items-center gap-2 text-xs font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#F59E0B]/20 text-[#F59E0B] dark:bg-amber-100 dark:text-amber-800 shadow-md'
                          : 'bg-[#24201C] text-[#DCD4CA] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:text-stone-700 dark:hover:bg-stone-200 shadow-sm'
                      }`}
                    >
                      <span className="w-8 h-8 rounded-full bg-amber-500/20 dark:bg-white flex items-center justify-center shrink-0">
                        {opt.icon}
                      </span>
                      <span className="text-left leading-tight">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Push Notification & Subha Muhurtham Alert Toggles */}
          <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 space-y-3">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                  {t('அறிவிப்புகள் இயக்கு (Push)', 'Enable Push Notifications')}
                </div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t(
                    'சுப முகூர்த்தம் மற்றும் நிகழ்வு அலாரம் நினைவூட்டல்களைப் பெற',
                    'Receive Subha Muhurtham and scheduled event alarm alerts'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.notifications.enabled}
                onChange={async (e) => {
                  const wantEnable = e.target.checked;
                  if (wantEnable) {
                    const perm = await requestPushPermission();
                    if (perm === 'denied') {
                      onToast(
                        t(
                          'உலாவி அமைப்பில் அறிவிப்பு அனுமதியை (Notifications) இயக்கவும்',
                          'Please enable notification permissions in browser settings'
                        )
                      );
                    } else if (perm === 'unsupported') {
                      onToast(
                        t(
                          'இந்த உலாவியில் புஷ் அறிவிப்பு ஆதரவு இல்லை',
                          'Push notifications are not supported in this browser'
                        )
                      );
                    } else {
                      onToast(
                        t('அறிவிப்புகள் வெற்றிகரமாக இயக்கப்பட்டன', 'Notifications enabled successfully')
                      );
                    }
                  }
                  onUpdateProfile({
                    ...profile,
                    notifications: {
                      ...profile.notifications,
                      enabled: wantEnable,
                    },
                  });
                }}
                className="w-5 h-5 accent-amber-500 shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-4 pt-3 border-t border-white/10 dark:border-stone-200 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                  {t('சுப முகூர்த்த தின அறிவிப்பு', 'Subha Muhurtham Day Alert')}
                </div>
                <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                  {t(
                    'இன்றும் நாளையும் சுப முகூர்த்த தினம் எனில் தானாக நினைவூட்டும்',
                    'Automatically alerts you when today or tomorrow is a Subha Muhurtham day'
                  )}
                </div>
              </div>
              <input
                type="checkbox"
                checked={profile.notifications.muhurthamAlert ?? true}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    notifications: {
                      ...profile.notifications,
                      muhurthamAlert: e.target.checked,
                    },
                  })
                }
                className="w-5 h-5 accent-amber-500 shrink-0"
              />
            </label>
          </div>

          <label className="flex items-center justify-between gap-4 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                {t('குறைந்த இணைய வேகப் பயன்முறை', 'Low-Bandwidth Mode')}
              </div>
              <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                {t(
                  'மெதுவான இணைய இணைப்பிலும் வேகமாக இயங்க அனிமேஷன்களைக் குறைக்கிறது',
                  'Reduces motion and visual load for faster performance on slower networks'
                )}
              </div>
            </div>
            <input
              type="checkbox"
              checked={profile.lowBandwidthMode}
              onChange={(e) =>
                onUpdateProfile({ ...profile, lowBandwidthMode: e.target.checked })
              }
              className="w-5 h-5 accent-amber-500 shrink-0"
            />
          </label>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSyncEncryptedProfile(profile)}
            className="w-full min-h-[48px] rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-60 text-white text-sm font-bold transition-all cursor-pointer"
          >
            {vaultState === 'unlocked'
              ? t('மறைகுறியாக்கி மேகக்கணியில் சேமி', 'Encrypt & Save to Cloud')
              : t('சுயவிவரத்தை சேமி', 'Save Profile')}
          </button>
        </section>

        {/* Right: End-to-End Encryption Vault & Cross-Device Cloud Sync */}
        <section className={`${rightColSpan} ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-5 sm:p-6 space-y-5 transition-all duration-200 hover:shadow-xl`}>
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
              <LockVaultRealisticIcon className="w-6 h-6" />
            </span>
            <div>
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words text-[#F8F4EE] dark:text-[#14110E]">
                {t('மறைகுறியாக்கப்பட்ட சேமிப்பகம்', 'Encrypted Cloud Vault')}
              </h2>
              <p className="text-xs text-[#B8ABA0] dark:text-stone-600 mt-0.5">
                {t(
                  'உங்கள் தகவல்கள் சாதனத்திலேயே பாதுகாப்பாக மறைகுறியாக்கப்படுகின்றன',
                  'Your personal details are encrypted locally on your device before syncing'
                )}
              </p>
            </div>
          </div>

          {!user ? (
            <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-4 space-y-3">
              <div className="flex items-center gap-3 text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]">
                <span className="w-10 h-10 rounded-full bg-sky-500/20 dark:bg-sky-100 flex items-center justify-center shrink-0">
                  <CloudRealisticIcon className="w-6 h-6" />
                </span>
                <span>
                  {t(
                    'அனைத்து சாதனங்களிலும் ஒத்திசைக்க உள்நுழையவும்',
                    'Sign in to sync across all devices'
                  )}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700">
                {t(
                  'கூகுள் கணக்கின் மூலம் உள்நுழைந்து, உங்கள் தனிப்பட்ட மறைகுறியாக்கக் கடவுச்சொல்லை அமைக்கவும்.',
                  'Sign in with Google and set a private encryption passphrase to securely sync your profile and reminders.'
                )}
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleGoogleSignIn()}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-sm font-bold transition-all cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center">
                  <LogIn className="w-4 h-4" />
                </span>
                <span>{t('கூகுள் மூலம் உள்நுழை', 'Sign in with Google')}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs text-[#B8ABA0] dark:text-stone-600">
                    {t('இணைக்கப்பட்ட கணக்கு', 'Connected Account')}
                  </div>
                  <div className="text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E] truncate">
                    {user.email}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[44px] px-3.5 rounded-full bg-[#171411] text-stone-200 dark:bg-white dark:text-[#14110E] shadow-sm text-xs font-semibold inline-flex items-center gap-2 cursor-pointer shrink-0"
                >
                  <span className="w-7 h-7 rounded-full bg-amber-500/20 text-[#F59E0B] dark:bg-amber-100 dark:text-amber-700 flex items-center justify-center">
                    <LogOut className="w-4 h-4" />
                  </span>
                  <span>{t('வெளியேறு', 'Sign Out')}</span>
                </button>
              </div>

              {vaultState !== 'unlocked' ? (
                <form
                  onSubmit={(e) => void handleCreateOrUnlockVault(e)}
                  className="rounded-xl bg-amber-950/40 dark:bg-amber-50 shadow-sm p-4 space-y-3"
                >
                  <div className="flex items-center gap-3 text-sm font-bold text-[#F59E0B] dark:text-amber-800">
                    <span className="w-10 h-10 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center shrink-0">
                      <KeyRealisticIcon className="w-6 h-6" />
                    </span>
                    <span>
                      {vaultState === 'locked'
                        ? t('மறைகுறியாக்கப்பட்ட பெட்டகத்தைத் திற', 'Unlock Encrypted Vault')
                        : t('புதிய மறைகுறியாக்கக் கடவுச்சொல் அமை', 'Create Encryption Passphrase')}
                    </span>
                  </div>

                  <input
                    type="password"
                    value={passphrase}
                    onChange={(e) => setPassphrase(e.target.value)}
                    placeholder={t(
                      'கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்)',
                      'Passphrase (min 6 characters)'
                    )}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#171411] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-white dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm"
                  />

                  {vaultState === 'needs_setup' && (
                    <button
                      type="button"
                      onClick={() => void handleGenerateKey()}
                      className="text-xs font-semibold text-[#F59E0B] dark:text-amber-700 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span className="w-7 h-7 rounded-full bg-amber-500/20 dark:bg-amber-100 flex items-center justify-center">
                        {copiedKey ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </span>
                      <span>
                        {copiedKey
                          ? t('பாதுகாப்புச் சாவி நகலெடுக்கப்பட்டது!', 'Recovery key copied!')
                          : t(
                              'வலுவான பாதுகாப்புச் சாவியை உருவாக்கி நகலெடு',
                              'Generate & copy strong recovery key'
                            )}
                      </span>
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[48px] rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-sm font-bold transition-all cursor-pointer"
                  >
                    {vaultState === 'locked'
                      ? t('திறந்து சுயவிவரத்தைப் பெறு', 'Unlock & Load Profile')
                      : t('மறைகுறியாக்கி சேமி', 'Encrypt & Save')}
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-xl bg-emerald-950/60 text-emerald-200 dark:bg-emerald-50 dark:text-emerald-900 shadow-sm p-3.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 text-xs font-semibold">
                      <span className="w-9 h-9 rounded-full bg-emerald-500/20 text-emerald-300 dark:bg-emerald-100 dark:text-emerald-700 flex items-center justify-center shrink-0">
                        <Unlock className="w-4 h-4" />
                      </span>
                      <span>{t('மறைகுறியாக்கப் பெட்டகம் திறக்கப்பட்டது', 'Encrypted Vault Unlocked')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setVaultKey(null);
                        setVaultState('locked');
                      }}
                      className="text-xs font-semibold underline text-emerald-200 dark:text-emerald-800 cursor-pointer"
                    >
                      {t('பூட்டு', 'Lock')}
                    </button>
                  </div>

                  {/* Zero-Knowledge Ciphertext Preview */}
                  {remoteDoc && (
                    <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shadow-sm p-3.5 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-600">
                        {t(
                          'மேகக்கணியில் சேமிக்கப்பட்ட மறைகுறியாக்கத் தரவு',
                          'Encrypted Payload Stored in Cloud'
                        )}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-[#DCD4CA] dark:text-stone-700 break-all">
                        {remoteDoc.iv.slice(0, 18)}... · {remoteDoc.ciphertext.slice(0, 42)}...
                      </div>
                    </div>
                  )}

                  {/* Encrypted Personal Auspicious Reminders */}
                  <div className="pt-2 border-t border-white/12 dark:border-stone-200 space-y-3">
                    <div className="text-sm font-bold text-[#F8F4EE] dark:text-[#14110E]">
                      {t('தனிப்பட்ட சுப நினைவூட்டல்கள்', 'Personal Auspicious Reminders')}
                    </div>

                    <form onSubmit={(e) => void handleAddEncryptedReminder(e)} className="space-y-2.5">
                      <input
                        type="text"
                        maxLength={120}
                        value={newReminderTitle}
                        onChange={(e) => setNewReminderTitle(e.target.value)}
                        placeholder={t(
                          'எ.கா: கிரகப்பிரவேசம், கார்த்திகை பூஜை...',
                          'e.g., Housewarming, Karthigai Pooja...'
                        )}
                        className="w-full min-h-[44px] px-3 rounded-xl bg-[#24201C] text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-[#F3F1ED] dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          value={newReminderDate}
                          onChange={(e) => setNewReminderDate(e.target.value)}
                          className="min-h-[44px] px-3 rounded-xl bg-[#24201C] text-xs font-mono-tabular text-[#F8F4EE] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm"
                        />
                        <select
                          value={newReminderTiming}
                          onChange={(e) => setNewReminderTiming(e.target.value)}
                          className="min-h-[44px] px-2.5 rounded-xl bg-[#24201C] text-xs text-[#F8F4EE] dark:bg-[#F3F1ED] dark:text-[#14110E] shadow-sm"
                        >
                          <option value="நல்ல நேரம்">{t('நல்ல நேரம்', 'Nalla Neram')}</option>
                          <option value="கௌரி நல்ல நேரம்">
                            {t('கௌரி நல்ல நேரம்', 'Gowri Nalla Neram')}
                          </option>
                          <option value="சூரிய உதயம்">{t('சூரிய உதயம்', 'Sunrise')}</option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        disabled={busy || !newReminderTitle.trim()}
                        className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        <span className="w-7 h-7 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center">
                          <Plus className="w-4 h-4" />
                        </span>
                        <span>{t('நினைவூட்டலைச் சேர்', 'Add Reminder')}</span>
                      </button>
                    </form>

                    {reminders.length > 0 && (
                      <ul className="divide-y divide-white/12 dark:divide-stone-200">
                        {reminders.map((rem) => (
                          <li
                            key={rem.id}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E] truncate">
                                {rem.title}
                              </div>
                              <div className="text-[#B8ABA0] dark:text-stone-600 font-mono-tabular">
                                {rem.targetDate} · {formatTimingOption(rem.timingLabel)}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteReminder(rem.id)}
                              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full bg-[#24201C] text-stone-300 hover:text-rose-400 dark:bg-[#F3F1ED] dark:text-stone-600 dark:hover:text-rose-600 shadow-sm cursor-pointer"
                              aria-label={t('நினைவூட்டலை நீக்கு', 'Delete reminder')}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-950/60 text-rose-200 dark:bg-rose-50 dark:text-rose-900 shadow-sm p-3 text-xs">
              {errorMsg}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
