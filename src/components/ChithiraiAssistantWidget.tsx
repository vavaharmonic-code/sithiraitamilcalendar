import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ImagePlus,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import type { AppTab, PanchangamDay, ScheduledPlan } from '../types/calendar';
import { triggerHaptic } from '../utils/haptics';

type AssistantTabId =
  | 'today'
  | 'calendar'
  | 'aanmeegam'
  | 'bhakti_songs'
  | 'panchangam_builder'
  | 'rasi_palan'
  | 'jathagam_create'
  | 'jathagam_scan'
  | 'porutham'
  | 'manaiyadi'
  | 'measurements'
  | 'gold_silver';

interface NavigationAction {
  tab: AssistantTabId;
  labelTa: string;
  labelEn: string;
  reason?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
  navigationAction?: NavigationAction | null;
  isError?: boolean;
}

interface ChithiraiAssistantWidgetProps {
  activeTab: AppTab;
  selectedIsoDate: string;
  panchangam: PanchangamDay;
  userRasiId: string;
  scheduledPlans: ScheduledPlan[];
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onNavigateTab: (tab: AppTab) => void;
  onToast: (msg: string) => void;
}

const ASSISTANT_TAB_TO_APP_TAB: Record<AssistantTabId, AppTab> = {
  today: 'today',
  calendar: 'calendar',
  aanmeegam: 'aanmega',
  bhakti_songs: 'bakthi-paadal',
  panchangam_builder: 'create-panchangam',
  rasi_palan: 'rasi',
  jathagam_create: 'create-jathagam',
  jathagam_scan: 'jathagam',
  porutham: 'porutham',
  manaiyadi: 'manaiyadi',
  measurements: 'alaveedu',
  gold_silver: 'gold',
};

const APP_TAB_TO_ASSISTANT_TAB: Partial<Record<AppTab, AssistantTabId>> = {
  today: 'today',
  calendar: 'calendar',
  aanmega: 'aanmeegam',
  'bakthi-paadal': 'bhakti_songs',
  'create-panchangam': 'panchangam_builder',
  rasi: 'rasi_palan',
  'create-jathagam': 'jathagam_create',
  jathagam: 'jathagam_scan',
  porutham: 'porutham',
  manaiyadi: 'manaiyadi',
  alaveedu: 'measurements',
  gold: 'gold_silver',
};

/** Safe lightweight inline renderer for **bold** and *italic* without HTML injection. */
function renderInlineFormatting(line: string, keyPrefix: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold text-[#FDE68A] dark:text-[#6B0F1A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <span
          key={`${keyPrefix}-c-${idx}`}
          className="px-1 py-0.5 rounded bg-white/10 dark:bg-amber-100 font-mono-tabular text-[11px]"
        >
          {part.slice(1, -1)}
        </span>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function SafeMessageBody({ text, isUser }: { text: string; isUser: boolean }) {
  if (isUser) {
    return <p className="whitespace-pre-wrap break-words leading-relaxed">{text}</p>;
  }

  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 break-words leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${idx}`} className="h-1" />;
        }
        const isBullet = /^[-•*]\s+/.test(line);
        if (isBullet) {
          const content = line.replace(/^[-•*]\s+/, '');
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-1">
              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#F59E0B] shrink-0" />
              <span className="flex-1">{renderInlineFormatting(content, `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={`p-${idx}`}>{renderInlineFormatting(line, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

/** Compress selected image client-side so Jathagam uploads stay fast and under payload limits. */
async function compressImageForAssistant(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });

  // Load into an Image to resize if larger than 1280px
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported image format'));
    el.src = dataUrl;
  });

  const maxSide = 1280;
  let targetW = img.width;
  let targetH = img.height;
  if (Math.max(targetW, targetH) > maxSide) {
    const scale = maxSide / Math.max(targetW, targetH);
    targetW = Math.round(targetW * scale);
    targetH = Math.round(targetH * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const clean = dataUrl.split(',')[1] || '';
    return { base64: clean, mimeType: file.type || 'image/jpeg', previewUrl: dataUrl };
  }

  ctx.drawImage(img, 0, 0, targetW, targetH);
  const compressed = canvas.toDataURL('image/jpeg', 0.82);
  return {
    base64: compressed.split(',')[1] || '',
    mimeType: 'image/jpeg',
    previewUrl: compressed,
  };
}

export const ChithiraiAssistantWidget: React.FC<ChithiraiAssistantWidgetProps> = ({
  activeTab,
  selectedIsoDate,
  panchangam,
  userRasiId,
  scheduledPlans,
  deviceView,
  onNavigateTab,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingImage, setPendingImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isCompactPhone = deviceView === 'android-phone';

  useEffect(() => {
    if (open) {
      window.setTimeout(() => {
        scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 60);
    }
  }, [open, messages, loading]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const currentPanchangamContext = useMemo(
    () => ({
      isoDate: panchangam.isoDate,
      gregorianLabelTa: panchangam.gregorianLabelTa,
      gregorianLabelEn: panchangam.gregorianLabelEn,
      tamilYearTa: panchangam.tamilYearTa,
      tamilYearEn: panchangam.tamilYearEn,
      tamilMonthTa: panchangam.tamilMonthTa,
      tamilMonthEn: panchangam.tamilMonthEn,
      tamilDay: panchangam.tamilDay,
      weekdayTa: panchangam.weekdayTa,
      weekdayEn: panchangam.weekdayEn,
      thithiTa: panchangam.thithiTa,
      thithiEn: panchangam.thithiEn,
      pakshamTa: panchangam.pakshamTa,
      pakshamEn: panchangam.pakshamEn,
      nakshatramTa: panchangam.nakshatramTa,
      nakshatramEn: panchangam.nakshatramEn,
      yogamTa: panchangam.yogamTa,
      yogamEn: panchangam.yogamEn,
      karanamTa: panchangam.karanamTa,
      karanamEn: panchangam.karanamEn,
      nallaNeram: panchangam.nallaNeram,
      gowriNallaNeram: panchangam.gowriNallaNeram,
      rahuKalam: panchangam.rahuKalam,
      yamagandam: panchangam.yamagandam,
      kuligai: panchangam.kuligai,
      sunrise: panchangam.sunrise,
      sunset: panchangam.sunset,
      soolamTa: panchangam.soolamTa,
      soolamEn: panchangam.soolamEn,
      pariharamTa: panchangam.pariharamTa,
      pariharamEn: panchangam.pariharamEn,
      chandrashtamamTa: panchangam.chandrashtamamTa,
      chandrashtamamEn: panchangam.chandrashtamamEn,
      lagnamTa: panchangam.lagnamTa,
      lagnamEn: panchangam.lagnamEn,
      isAuspiciousMuhurtham: panchangam.isAuspiciousMuhurtham,
      festivals: panchangam.festivals.map((f) => ({
        category: f.category,
        titleTa: f.titleTa,
        titleEn: f.titleEn,
        descriptionTa: f.descriptionTa,
        descriptionEn: f.descriptionEn,
      })),
    }),
    [panchangam]
  );

  const appData = useMemo(
    () => ({
      currentAppTab: activeTab,
      currentAssistantTab: APP_TAB_TO_ASSISTANT_TAB[activeTab] ?? activeTab,
      selectedIsoDate,
      userRasiId,
      scheduledPlansCountForSelectedDate: scheduledPlans.filter(
        (p) => p.isoDate === selectedIsoDate
      ).length,
      goldSilverRates: null,
    }),
    [activeTab, selectedIsoDate, userRasiId, scheduledPlans]
  );

  const quickPrompts = useMemo(
    () =>
      isEn
        ? [
            'Today Nalla Neram & Rahu Kalam',
            'Open Vaasthu / Calendar',
            'Check Gold & Silver rate',
            'Open Thirumana Porutham',
          ]
        : [
            'இன்றைய நல்ல நேரம் & ராகு காலம்',
            'நாட்காட்டி & வாஸ்து நாள் திறக்கவும்',
            'தங்கம் வெள்ளி விலை என்ன?',
            'திருமணப் பொருத்தம் திறக்கவும்',
          ],
    [isEn]
  );

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onToast(
        t(
          'தயவுசெய்து ஜாதகப் படத்தை (JPEG/PNG/WebP) தேர்ந்தெடுக்கவும்.',
          'Please select an image file (JPEG/PNG/WebP).'
        )
      );
      return;
    }
    try {
      const compressed = await compressImageForAssistant(file);
      setPendingImage({ ...compressed, name: file.name });
      triggerHaptic('light');
      inputRef.current?.focus();
    } catch {
      onToast(
        t(
          'படத்தைப் படிக்க முடியவில்லை. வேறு படத்தை முயற்சிக்கவும்.',
          'Could not read that image. Please try another photo.'
        )
      );
    }
  };

  const handleNavigate = (nav: NavigationAction) => {
    triggerHaptic('light');
    const targetTab = ASSISTANT_TAB_TO_APP_TAB[nav.tab];
    if (!targetTab) return;
    onNavigateTab(targetTab);
    setOpen(false);
    onToast(
      isEn
        ? `Opened ${nav.labelEn}`
        : `${nav.labelTa} பகுதி திறக்கப்பட்டது`
    );
  };

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? inputValue).trim();
    const attached = pendingImage;
    if ((!text && !attached) || loading) return;

    triggerHaptic('light');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text:
        text ||
        (isEn
          ? 'Please analyze this Jathagam / horoscope image.'
          : 'இந்த ஜாதகப் படத்தைப் பார்த்து விவரங்களைச் சொல்லவும்.'),
      imagePreview: attached?.previewUrl,
    };

    const historyPayload = messages
      .filter((m) => !m.isError)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInputValue('');
    setPendingImage(null);
    setLoading(true);

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
          imageBase64: attached?.base64,
          imageMimeType: attached?.mimeType,
          appLang: lang,
          currentPanchangamContext,
          appData,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data?.error === 'string' && data.error.trim()
            ? data.error
            : t(
                'பதில் பெற முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.',
                'Unable to get a response right now. Please try again.'
              )
        );
      }

      const navAction: NavigationAction | null = data?.navigationAction ?? null;
      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text:
          typeof data?.reply === 'string' && data.reply.trim()
            ? data.reply
            : t('மன்னிக்கவும், பதில் இல்லை.', 'Sorry, no response received.'),
        navigationAction: navAction,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errMsg =
        err instanceof Error
          ? err.message
          : t(
              'இணைப்புச் சிக்கல். மீண்டும் முயற்சிக்கவும்.',
              'Connection issue. Please try again.'
            );
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: errMsg,
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Chithirai Assistant Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            setOpen(true);
          }}
          aria-label={t('சித்திரை உதவியாளர்', 'Chithirai Assistant')}
          title={t('சித்திரை உதவியாளர் (AI)', 'Chithirai Assistant')}
          className="fixed bottom-20 md:bottom-6 right-4 z-40 h-12 rounded-full bg-gradient-to-r from-[#6B0F1A] to-[#8C1D2A] hover:brightness-110 text-[#FDE68A] shadow-xl px-4 flex items-center gap-2 transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </span>
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
            {t('உதவியாளர்', 'Assistant')}
          </span>
        </button>
      )}

      {/* Assistant Drawer / Modal */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-label={t('சித்திரை உதவியாளர்', 'Chithirai Assistant')}
            className={`fixed z-50 flex flex-col overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl ${
              isCompactPhone
                ? 'inset-x-2 bottom-2 top-14 rounded-3xl'
                : 'inset-x-2 bottom-2 top-12 sm:inset-auto sm:bottom-6 sm:right-6 sm:w-[400px] sm:h-[600px] sm:max-h-[82vh] rounded-3xl'
            }`}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#6B0F1A] to-[#4A0912] text-[#FFF8F0] px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-full bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Sparkles className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                    {t('சித்திரை உதவியாளர்', 'Chithirai Assistant')}
                  </h2>
                  <p className="text-[11px] text-[#FCD34D] truncate">
                    {t(
                      'சித்திரை தமிழ் நாட்காட்டி · வழிகாட்டி',
                      'Sithirai Tamil Calendar Guide'
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setMessages([]);
                      setPendingImage(null);
                    }}
                    title={t('புதிய உரையாடல்', 'New chat')}
                    aria-label={t('புதிய உரையாடல்', 'New chat')}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#FDE8E8]/85 hover:text-white hover:bg-white/15 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title={t('மூடு', 'Close')}
                  aria-label={t('மூடு', 'Close')}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[#FDE8E8]/90 hover:text-white hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Active Date Grounding Strip */}
            <div className="bg-[#231E1A] dark:bg-amber-50/90 px-4 py-2 text-[11px] text-[#DCD4CA] dark:text-stone-700 flex items-center justify-between gap-2 shrink-0">
              <span className="truncate font-semibold">
                {isEn
                  ? `${panchangam.gregorianLabelEn} · ${panchangam.tamilMonthEn} ${panchangam.tamilDay}`
                  : `${panchangam.gregorianLabelTa} · ${panchangam.tamilMonthTa} ${panchangam.tamilDay}`}
              </span>
              <span className="text-[#F59E0B] dark:text-amber-700 font-semibold whitespace-nowrap shrink-0">
                {t('நேரலைத் தகவல்', 'Live context')}
              </span>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3 panchangam-scroll">
              {messages.length === 0 && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#24201C] dark:bg-[#F6F2EC] p-4 space-y-1.5 shadow-sm">
                    <p className="text-sm font-bold text-[#F59E0B] dark:text-[#6B0F1A]">
                      {t(
                        'வணக்கம்! நான் சித்திரை உதவியாளர்.',
                        'Vanakkam! I am Chithirai Assistant.'
                      )}
                    </p>
                    <p className="text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700">
                      {t(
                        'இன்றைய நல்ல நேரம், ராகு காலம், திதி, நட்சத்திரம், வாஸ்து நாட்கள், ஜாதகப் பட ஆய்வு அல்லது செயலியின் எந்தப் பகுதியையும் திறக்க என்னிடம் கேளுங்கள்.',
                        'Ask me about today’s Nalla Neram, Rahu Kalam, Thithi, Star, Vaasthu dates, upload a Jathagam chart image, or ask me to open any tab in the app.'
                      )}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold text-[#B8ABA0] dark:text-stone-500 px-1">
                      {t('விரைவுக் கேள்விகள்', 'Quick questions')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {quickPrompts.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void sendMessage(q)}
                          className="rounded-xl bg-[#2A241F] hover:bg-[#3A312A] text-[#FDE68A] dark:bg-amber-50 dark:hover:bg-amber-100 dark:text-[#6B0F1A] px-3 py-2 text-xs font-semibold text-left shadow-sm transition-all active:scale-95 cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} gap-1.5`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] shadow-sm ${
                        isUser
                          ? 'bg-gradient-to-b from-[#6B0F1A] to-[#520A13] text-[#FFF8F0] rounded-br-sm'
                          : msg.isError
                          ? 'bg-rose-950/70 text-rose-200 dark:bg-rose-50 dark:text-rose-800 rounded-bl-sm'
                          : 'bg-[#24201C] text-[#F8F4EE] dark:bg-[#F5F2EC] dark:text-[#14110E] rounded-bl-sm'
                      }`}
                    >
                      {msg.imagePreview && (
                        <img
                          src={msg.imagePreview}
                          alt={t('இணைக்கப்பட்ட ஜாதகப் படம்', 'Attached image')}
                          className="mb-2 max-h-40 w-auto rounded-xl object-contain bg-black/20"
                        />
                      )}
                      <SafeMessageBody text={msg.text} isUser={isUser} />
                    </div>

                    {msg.navigationAction && (
                      <button
                        type="button"
                        onClick={() => handleNavigate(msg.navigationAction!)}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white font-bold text-xs px-3.5 py-2 shadow-md transition-all active:scale-95 cursor-pointer"
                      >
                        <span>
                          {isEn
                            ? `Open ${msg.navigationAction.labelEn}`
                            : `${msg.navigationAction.labelTa} திறக்கவும்`}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-start">
                  <div className="rounded-2xl rounded-bl-sm bg-[#24201C] dark:bg-[#F5F2EC] px-3.5 py-2.5 text-xs text-[#FCD34D] dark:text-[#6B0F1A] font-semibold flex items-center gap-2 shadow-sm">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>{t('சிந்திக்கிறது...', 'Checking details...')}</span>
                  </div>
                </div>
              )}
              <div ref={scrollEndRef} />
            </div>

            {/* Attached Image Preview */}
            {pendingImage && (
              <div className="px-3.5 py-2 bg-[#231E1A] dark:bg-amber-50 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={pendingImage.previewUrl}
                    alt={pendingImage.name}
                    className="w-10 h-10 rounded-lg object-cover shrink-0"
                  />
                  <span className="text-xs font-medium text-[#FDE8E8] dark:text-stone-700 truncate">
                    {pendingImage.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingImage(null)}
                  aria-label={t('படத்தை நீக்கு', 'Remove image')}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-stone-400 hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="p-3 bg-[#1E1A16] dark:bg-[#F7F4EF] flex items-center gap-2 shrink-0"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileSelect(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                title={t('ஜாதகப் படம் இணை', 'Attach Jathagam image')}
                aria-label={t('ஜாதகப் படம் இணை', 'Attach Jathagam image')}
                className="w-10 h-10 rounded-xl bg-[#2A241F] hover:bg-[#3A312A] text-[#F59E0B] dark:bg-white dark:hover:bg-amber-50 dark:text-[#6B0F1A] flex items-center justify-center shrink-0 shadow-sm active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t(
                  'தமிழில் அல்லது ஆங்கிலத்தில் கேளுங்கள்...',
                  'Ask in Tamil or English...'
                )}
                disabled={loading}
                className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#2A241F] text-xs sm:text-sm text-[#F8F4EE] placeholder:text-stone-400 dark:bg-white dark:text-[#14110E] dark:placeholder:text-stone-500 shadow-sm focus:outline-none"
              />

              <button
                type="submit"
                disabled={loading || (!inputValue.trim() && !pendingImage)}
                aria-label={t('அனுப்பு', 'Send')}
                className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white flex items-center justify-center shrink-0 shadow-md active:scale-95 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
