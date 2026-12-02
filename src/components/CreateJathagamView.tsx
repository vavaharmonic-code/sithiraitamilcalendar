import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Download,
  FileDown,
  FileImage,
  Keyboard,
  MapPin,
  Mic,
  RefreshCw,
  Square,
  Trash2,
  User,
  Volume2,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { CreatedJathagamData, PanchangamSystem } from '../types/jathagam';
import {
  generateCreatedJathagamPdf,
  generateCreatedJathagamPng,
  triggerFileDownload,
} from '../utils/createJathagamExport';
import { triggerHaptic } from '../utils/haptics';
import { JathagamCreateRealisticIcon } from './RealisticIcons';
import { LocationDropdownSelector } from './LocationDropdownSelector';

interface CreateJathagamViewProps {
  defaultName?: string;
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function pickSupportedRecordingMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return 'audio/webm';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Failed to encode recorded audio'));
    reader.readAsDataURL(blob);
  });
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binaryStr = window.atob(base64);
  const len = binaryStr.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryStr.charCodeAt(i);
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

const CREATED_HISTORY_KEY = 'sithirai_created_jathagams_v2';
const LEGACY_CREATED_HISTORY_KEY = 'sithirai_created_jathagams_v1';

function loadSavedCreated(): CreatedJathagamData[] {
  try {
    // Purge legacy pre-Thirukanitha cached charts so users never see inaccurate old entries
    localStorage.removeItem(LEGACY_CREATED_HISTORY_KEY);
    const raw = localStorage.getItem(CREATED_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CreatedJathagamData[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveCreatedToStorage(items: CreatedJathagamData[]): void {
  try {
    localStorage.setItem(CREATED_HISTORY_KEY, JSON.stringify(items.slice(0, 6)));
  } catch {
    // Ignore storage quota issues
  }
}

export const CreateJathagamView: React.FC<CreateJathagamViewProps> = ({
  deviceView,
  onToast,
}) => {
  const { lang, isEn, t } = useLanguage();

  const [inputMode, setInputMode] = useState<'manual' | 'voice'>('manual');
  const [name, setName] = useState<string>('');
  const [gender, setGender] = useState<'male' | 'female' | ''>('');
  const [dob, setDob] = useState<string>('');
  const [tob, setTob] = useState<string>('');
  const [pob, setPob] = useState<string>('');
  const [panchangamType, setPanchangamType] = useState<PanchangamSystem>('thirukanitham');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [selectedCityEn, setSelectedCityEn] = useState<string>('');

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdData, setCreatedData] = useState<CreatedJathagamData | null>(null);
  const [previewPngUrl, setPreviewPngUrl] = useState<string | null>(null);
  const [previewMeta, setPreviewMeta] = useState<{ width: number; height: number } | null>(null);
  const [isRenderingPreview, setIsRenderingPreview] = useState<boolean>(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState<boolean>(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState<boolean>(false);
  const [savedItems, setSavedItems] = useState<CreatedJathagamData[]>(loadSavedCreated);

  // Tamil / English Voice Horoscope Assistant ("குரல் ஜாதகம்") state
  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const [voiceLang, setVoiceLang] = useState<'ta' | 'en'>('ta');
  const [useAudioFallback, setUseAudioFallback] = useState<boolean>(!speechSupported);
  const [voicePhase, setVoicePhase] = useState<'idle' | 'listening' | 'extracting'>('idle');
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);

  // "பலன் கேட்க" (Listen to Prediction) state
  const [isTtsLoading, setIsTtsLoading] = useState<boolean>(false);
  const [isTtsPlaying, setIsTtsPlaying] = useState<boolean>(false);
  const [predictionTa, setPredictionTa] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const userCancelledRef = useRef<boolean>(false);
  const resultSectionRef = useRef<HTMLElement | null>(null);

  // Continuous voice capture refs (never stops until Name + Date + Time + Place are all collected or user manually stops)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceSessionActiveRef = useRef<boolean>(false);
  const accumulatedSpeechRef = useRef<string>('');
  const lastCheckedSpeechRef = useRef<string>('');
  const liveCheckTimerRef = useRef<number | null>(null);
  const isCheckingLiveRef = useRef<boolean>(false);
  const restartTimerRef = useRef<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordAutoStopRef = useRef<number | null>(null);

  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsCacheRef = useRef<{ id: string; predictionTa: string; audioUrl: string | null } | null>(
    null
  );

  // Latest form values ref so continuous voice callbacks always merge cleanly
  const latestFormRef = useRef({ name, gender, dob, tob, pob, panchangamType });
  useEffect(() => {
    latestFormRef.current = { name, gender, dob, tob, pob, panchangamType };
  }, [name, gender, dob, tob, pob, panchangamType]);

  const stopBrowserSpeechSynthesis = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, []);

  const stopTtsPlayback = useCallback(() => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    stopBrowserSpeechSynthesis();
    if (ttsAudioRef.current) {
      try {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.currentTime = 0;
      } catch {
        // Ignore media reset errors
      }
    }
    setIsTtsLoading(false);
    setIsTtsPlaying(false);
  }, [stopBrowserSpeechSynthesis]);

  const clearVoiceTimers = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recordAutoStopRef.current !== null) {
      window.clearTimeout(recordAutoStopRef.current);
      recordAutoStopRef.current = null;
    }
    if (liveCheckTimerRef.current !== null) {
      window.clearTimeout(liveCheckTimerRef.current);
      liveCheckTimerRef.current = null;
    }
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const cleanupMediaStream = useCallback(() => {
    clearVoiceTimers();
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, [clearVoiceTimers]);

  const stopContinuousVoiceSession = useCallback(() => {
    voiceSessionActiveRef.current = false;
    clearVoiceTimers();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    cleanupMediaStream();
  }, [cleanupMediaStream, clearVoiceTimers]);

  useEffect(() => {
    return () => {
      if (abortRef.current) {
        userCancelledRef.current = true;
        abortRef.current.abort();
        abortRef.current = null;
      }
      stopContinuousVoiceSession();
      stopTtsPlayback();
      if (ttsCacheRef.current?.audioUrl) {
        URL.revokeObjectURL(ttsCacheRef.current.audioUrl);
        ttsCacheRef.current = null;
      }
    };
  }, [stopContinuousVoiceSession, stopTtsPlayback]);

  // Reset playing audio & displayed prediction whenever the viewed Jathagam changes
  useEffect(() => {
    stopTtsPlayback();
    if (createdData && ttsCacheRef.current?.id === createdData.id) {
      setPredictionTa(ttsCacheRef.current.predictionTa);
    } else {
      setPredictionTa(null);
    }
  }, [createdData, stopTtsPlayback]);

  // Render crisp lossless PNG sheet preview whenever createdData or language changes
  useEffect(() => {
    if (!createdData) {
      setPreviewPngUrl(null);
      setPreviewMeta(null);
      return;
    }

    let cancelled = false;
    setIsRenderingPreview(true);

    generateCreatedJathagamPng(createdData, lang)
      .then((rendered) => {
        if (cancelled) return;
        setPreviewPngUrl(rendered.dataUrl);
        setPreviewMeta({ width: rendered.width, height: rendered.height });
      })
      .catch(() => {
        if (!cancelled) setPreviewPngUrl(null);
      })
      .finally(() => {
        if (!cancelled) setIsRenderingPreview(false);
      });

    return () => {
      cancelled = true;
    };
  }, [createdData, lang]);

  const handleCancel = useCallback(() => {
    triggerHaptic('light');
    userCancelledRef.current = true;
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsGenerating(false);
    setErrorMsg(null);
    onToast(t('ஜாதகம் உருவாக்கம் ரத்து செய்யப்பட்டது', 'Jathagam creation cancelled'));
  }, [onToast, t]);

  const runCreateJathagam = useCallback(
    async (input: {
      name: string;
      gender: 'male' | 'female' | '';
      dob: string;
      tob: string;
      pob: string;
      panchangamType: PanchangamSystem;
    }) => {
      const cleanName = input.name.trim();
      const cleanPob = input.pob.trim();

      if (!cleanName || !input.dob || !input.tob || !cleanPob) {
        setErrorMsg(
          t(
            'பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த இடம் ஆகிய அனைத்தையும் உள்ளிடவும்.',
            'Please enter Name, Date of Birth, Time of Birth, and Place of Birth.'
          )
        );
        return;
      }

      const birthYear = Number(input.dob.split('-')[0]);
      if (!Number.isInteger(birthYear) || birthYear < 1900 || birthYear > 2100) {
        setErrorMsg(
          t(
            'பிறந்த ஆண்டு 1900 முதல் 2100-க்குள் இருக்க வேண்டும் (எ.கா: 1978). தேதியைச் சரிபார்க்கவும்.',
            'Birth year must be between 1900 and 2100 (e.g., 1978). Please check the date.'
          )
        );
        return;
      }

      triggerHaptic('medium');
      if (abortRef.current) {
        abortRef.current.abort();
      }
      userCancelledRef.current = false;
      setIsGenerating(true);
      setErrorMsg(null);

      const controller = new AbortController();
      abortRef.current = controller;
      const timeoutId = window.setTimeout(() => controller.abort(), 90_000);

      try {
        const response = await fetch('/api/jathagam/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            name: cleanName,
            gender: input.gender,
            dob: input.dob,
            tob: input.tob,
            pob: cleanPob,
            panchangamType: input.panchangamType,
          }),
        });

        const rawText = await response.text();
        let payload: { result?: CreatedJathagamData; error?: string } = {};
        try {
          payload = JSON.parse(rawText) as { result?: CreatedJathagamData; error?: string };
        } catch {
          throw new Error(
            t(
              'ஜாதகத்தை உருவாக்க முடியவில்லை. சற்று நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.',
              'Could not create the Jathagam right now. Please try again.'
            )
          );
        }

        if (!response.ok || !payload.result) {
          throw new Error(
            payload.error ||
              t(
                'ஜாதகத்தை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
                'Could not create the Jathagam. Please try again.'
              )
          );
        }

        if (userCancelledRef.current) return;

        setCreatedData(payload.result);
        setSavedItems((prev) => {
          const next = [payload.result!, ...prev.filter((i) => i.id !== payload.result!.id)].slice(
            0,
            6
          );
          saveCreatedToStorage(next);
          return next;
        });
        onToast(
          t(
            'உங்கள் ஜாதகம் தயாராகிவிட்டது — "பலன் கேட்க" மூலம் முழுப் பலனையும் கேட்கலாம்',
            'Your Jathagam is ready — tap Listen to Prediction for full Tamil audio'
          )
        );

        window.setTimeout(() => {
          resultSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      } catch (err) {
        if (userCancelledRef.current) return;
        const isTimeout = err instanceof DOMException && err.name === 'AbortError';
        const msg = isTimeout
          ? t(
              'நேரம் முடிந்துவிட்டது. மீண்டும் முயற்சிக்கவும்.',
              'Request timed out. Please try again.'
            )
          : err instanceof Error
          ? err.message
          : t('இணைப்புப் பிழை ஏற்பட்டது', 'Connection error occurred');
        setErrorMsg(msg);
      } finally {
        window.clearTimeout(timeoutId);
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsGenerating(false);
      }
    },
    [onToast, t]
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runCreateJathagam({ name, gender, dob, tob, pob, panchangamType });
  };

  // Extract details from transcript/audio.
  // When `keepListeningIfIncomplete` is true, recording stays active until ALL 4 fields (Name, DOB, Time, Place) are captured!
  const processVoiceExtraction = useCallback(
    async (
      payload: { transcript?: string; audioBase64?: string; mimeType?: string },
      options: { keepListeningIfIncomplete: boolean; resumeAudioRecorderOnMissing?: () => void }
    ): Promise<boolean> => {
      const prev = latestFormRef.current;

      if (!options.keepListeningIfIncomplete) {
        setVoicePhase('extracting');
      }
      setVoiceError(null);
      setErrorMsg(null);

      try {
        const res = await fetch('/api/jathagam/voice-extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            preferredPanchangamType: prev.panchangamType,
          }),
        });

        const data = (await res.json()) as {
          transcript?: string;
          extracted?: {
            name?: string;
            dob?: string;
            tob?: string;
            place?: string;
            panchangamType?: PanchangamSystem;
            gender?: 'male' | 'female' | '';
          };
          panchangamMentioned?: boolean;
          error?: string;
        };

        if (!res.ok || !data.extracted) {
          throw new Error(
            data.error ||
              t(
                'குரல் விவரங்களைப் பிரித்தெடுக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
                'Could not extract voice details. Please try again.'
              )
          );
        }

        if (data.transcript && !options.keepListeningIfIncomplete) {
          setLiveTranscript(data.transcript);
        }

        const latest = latestFormRef.current;
        const nextName = data.extracted.name?.trim() || latest.name;
        const nextDob = data.extracted.dob?.trim() || latest.dob;
        const nextTob = data.extracted.tob?.trim() || latest.tob;
        const nextPob = data.extracted.place?.trim() || latest.pob;
        const nextPanchangam: PanchangamSystem = data.panchangamMentioned
          ? data.extracted.panchangamType === 'vakya'
            ? 'vakya'
            : 'thirukanitham'
          : latest.panchangamType;
        const nextGender: 'male' | 'female' | '' =
          data.extracted.gender === 'male' || data.extracted.gender === 'female'
            ? data.extracted.gender
            : latest.gender;

        setName(nextName);
        setDob(nextDob);
        setTob(nextTob);
        setPob(nextPob);
        setPanchangamType(nextPanchangam);
        if (nextGender) setGender(nextGender);

        const missingLabels: string[] = [];
        if (!nextName) missingLabels.push(voiceLang === 'en' ? 'Name' : t('பெயர்', 'Name'));
        if (!nextDob) missingLabels.push(voiceLang === 'en' ? 'Date of Birth' : t('பிறந்த தேதி', 'Date of Birth'));
        if (!nextTob) missingLabels.push(voiceLang === 'en' ? 'Time of Birth' : t('பிறந்த நேரம்', 'Time of Birth'));
        if (!nextPob) missingLabels.push(voiceLang === 'en' ? 'Birth Place' : t('பிறந்த இடம்', 'Birth Place'));

        if (missingLabels.length === 0) {
          // ALL 4 DETAILS COMPLETE -> Stop recording now and auto-generate exact Thirukanitham/Vakya Jathagam!
          stopContinuousVoiceSession();
          setVoicePhase('idle');
          const methodLabel =
            nextPanchangam === 'vakya'
              ? t('வாக்கிய பஞ்சாங்கம்', 'Vakya Panchangam')
              : t('திருக்கணிதம்', 'Thirukanitham');
          setVoiceNotice(
            t(
              `அனைத்து விவரங்களும் கிடைத்துவிட்டன (${methodLabel}). ஜாதகம் உருவாக்கப்படுகிறது…`,
              `All details captured (${methodLabel}). Generating your Jathagam…`
            )
          );
          await runCreateJathagam({
            name: nextName,
            gender: nextGender,
            dob: nextDob,
            tob: nextTob,
            pob: nextPob,
            panchangamType: nextPanchangam,
          });
          return true;
        }

        // Still missing one or more required details -> DO NOT stop recording; prompt user for the remaining details!
        setVoiceNotice(
          voiceLang === 'en'
            ? `Keep speaking — still needed: ${missingLabels.join(', ')}`
            : t(
                `தொடர்ந்து பேசுங்கள் — இன்னும் தேவை: ${missingLabels.join(', ')}`,
                `Keep speaking — still needed: ${missingLabels.join(', ')}`
              )
        );

        if (options.keepListeningIfIncomplete) {
          return false;
        }

        // In MediaRecorder fallback mode, automatically resume recording so user can finish remaining details
        if (options.resumeAudioRecorderOnMissing) {
          options.resumeAudioRecorderOnMissing();
          return false;
        }

        setVoicePhase('idle');
        return false;
      } catch (err) {
        if (!options.keepListeningIfIncomplete) {
          setVoicePhase('idle');
          const msg =
            err instanceof Error
              ? err.message
              : t(
                  'குரல் பகுப்பாய்வில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.',
                  'Voice processing failed. Please try again.'
                );
          setVoiceError(msg);
        }
        return false;
      }
    },
    [runCreateJathagam, stopContinuousVoiceSession, t, voiceLang]
  );

  // Start Gemini Audio fallback recorder (for browsers without Web Speech API)
  const startGeminiAudioRecording = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setVoiceError(
        t(
          'இந்த உலாவியில் மைக்ரோஃபோன் பதிவு ஆதரிக்கப்படவில்லை. “விவரம் உள்ளிடு” மூலம் உள்ளிடவும்.',
          'Microphone recording is not supported in this browser. Please use Enter Details.'
        )
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      voiceSessionActiveRef.current = true;

      const preferredMime = pickSupportedRecordingMime();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      setRecordingSeconds(0);
      setVoiceError(null);
      setErrorMsg(null);
      setVoicePhase('listening');

      const cur = latestFormRef.current;
      const needed: string[] = [];
      if (!cur.name) needed.push(voiceLang === 'en' ? 'Name' : 'பெயர்');
      if (!cur.dob) needed.push(voiceLang === 'en' ? 'Date of Birth' : 'பிறந்த தேதி');
      if (!cur.tob) needed.push(voiceLang === 'en' ? 'Time of Birth' : 'பிறந்த நேரம்');
      if (!cur.pob) needed.push(voiceLang === 'en' ? 'Birth Place' : 'பிறந்த இடம்');
      setVoiceNotice(
        voiceLang === 'en'
          ? `Speak ${needed.join(', ')} — then tap Stop to analyze…`
          : `சொல்ல வேண்டியவை: ${needed.join(', ')} — முடிந்ததும் நிறுத்தத் தட்டவும்…`
      );

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const chunks = audioChunksRef.current.slice();
        audioChunksRef.current = [];
        cleanupMediaStream();

        if (!voiceSessionActiveRef.current && chunks.length === 0) {
          setVoicePhase('idle');
          return;
        }

        if (chunks.length === 0) {
          setVoicePhase('idle');
          setVoiceError(
            t(
              'ஒலி பதிவாகவில்லை. மீண்டும் மைக் பட்டனை அழுத்திச் சொல்லவும்.',
              'No audio captured. Please tap the mic button and speak clearly.'
            )
          );
          return;
        }

        const audioBlob = new Blob(chunks, { type: mimeType });
        blobToBase64(audioBlob)
          .then((audioBase64) =>
            processVoiceExtraction(
              { audioBase64, mimeType },
              {
                keepListeningIfIncomplete: false,
                resumeAudioRecorderOnMissing: () => {
                  void startGeminiAudioRecording();
                },
              }
            )
          )
          .catch(() => {
            setVoicePhase('idle');
            setVoiceError(
              t(
                'பதிவான ஒலியைச் செயலாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
                'Failed to process recorded audio. Please try again.'
              )
            );
          });
      };

      recorder.start();
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((sec) => sec + 1);
      }, 1000);
      recordAutoStopRef.current = window.setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          mediaRecorderRef.current.stop();
        }
      }, 60_000);
    } catch (err) {
      cleanupMediaStream();
      voiceSessionActiveRef.current = false;
      setVoicePhase('idle');
      const isDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setVoiceError(
        isDenied
          ? t(
              'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் மைக் அனுமதியை இயக்கவும்.',
              'Microphone permission was denied. Please allow microphone access in your browser.'
            )
          : t(
              'மைக்ரோஃபோனைத் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
              'Could not start the microphone. Please try again.'
            )
      );
    }
  }, [cleanupMediaStream, processVoiceExtraction, t, voiceLang]);

  // Continuous Web Speech API (ta-IN or en-IN):
  // Never stops on pauses until Name, Date of Birth, Time of Birth, and Birth Place are ALL captured!
  const startContinuousWebSpeech = useCallback(
    (selectedLang: 'ta' | 'en', isRestart = false) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setUseAudioFallback(true);
        void startGeminiAudioRecording();
        return;
      }

      if (!isRestart) {
        voiceSessionActiveRef.current = true;
        accumulatedSpeechRef.current = '';
        lastCheckedSpeechRef.current = '';
        setLiveTranscript('');
        setVoiceError(null);
        setErrorMsg(null);
      }

      const scheduleLiveCheck = (fullText: string) => {
        if (liveCheckTimerRef.current !== null) {
          window.clearTimeout(liveCheckTimerRef.current);
        }
        liveCheckTimerRef.current = window.setTimeout(() => {
          liveCheckTimerRef.current = null;
          const clean = fullText.trim();
          if (
            !voiceSessionActiveRef.current ||
            !clean ||
            clean === lastCheckedSpeechRef.current ||
            isCheckingLiveRef.current
          ) {
            return;
          }
          isCheckingLiveRef.current = true;
          lastCheckedSpeechRef.current = clean;
          void processVoiceExtraction(
            { transcript: clean },
            { keepListeningIfIncomplete: true }
          ).finally(() => {
            isCheckingLiveRef.current = false;
          });
        }, 900);
      };

      try {
        const recognition = new Ctor();
        recognitionRef.current = recognition;
        recognition.lang = selectedLang === 'en' ? 'en-IN' : 'ta-IN';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        let sessionSegmentFinal = '';
        let fallbackTriggered = false;

        recognition.onstart = () => {
          setVoicePhase('listening');
          if (!isRestart) {
            setVoiceNotice(
              selectedLang === 'en'
                ? 'Listening continuously… Speak Name, Date of Birth, Time & Birth Place'
                : 'தொடர்ந்து கேட்கிறது… பெயர், பிறந்த தேதி, நேரம், இடம் ஆகிய அனைத்தையும் சொல்லவும்'
            );
          }
        };

        recognition.onresult = (event: SpeechRecognitionEventLike) => {
          let finalizedNow = '';
          let interimNow = '';
          for (let i = 0; i < event.results.length; i++) {
            const item = event.results[i];
            const chunk = item[0]?.transcript || '';
            if (item.isFinal) {
              finalizedNow += ` ${chunk}`;
            } else {
              interimNow += ` ${chunk}`;
            }
          }
          sessionSegmentFinal = finalizedNow.trim();
          const combined = `${accumulatedSpeechRef.current} ${sessionSegmentFinal} ${interimNow}`
            .replace(/\s+/g, ' ')
            .trim();
          setLiveTranscript(combined);

          if (sessionSegmentFinal) {
            const stableText = `${accumulatedSpeechRef.current} ${sessionSegmentFinal}`
              .replace(/\s+/g, ' ')
              .trim();
            scheduleLiveCheck(stableText);
          }
        };

        recognition.onerror = (ev: SpeechRecognitionErrorEventLike) => {
          const code = ev.error || '';
          if (code === 'not-allowed' || code === 'permission-denied') {
            voiceSessionActiveRef.current = false;
            recognitionRef.current = null;
            setVoicePhase('idle');
            setVoiceError(
              t(
                'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி அமைப்புகளில் மைக் அனுமதியை இயக்கவும்.',
                'Microphone permission denied. Please allow microphone access.'
              )
            );
            return;
          }
          if (code === 'aborted') {
            return;
          }
          if (code === 'no-speech') {
            // Keep session active — onend will seamlessly restart listening until all 4 details are captured!
            return;
          }
          if (
            code === 'network' ||
            code === 'service-not-allowed' ||
            code === 'language-not-supported' ||
            code === 'audio-capture'
          ) {
            fallbackTriggered = true;
            voiceSessionActiveRef.current = false;
            recognitionRef.current = null;
            setUseAudioFallback(true);
            void startGeminiAudioRecording();
            return;
          }
        };

        recognition.onend = () => {
          recognitionRef.current = null;
          if (fallbackTriggered) return;

          if (sessionSegmentFinal) {
            accumulatedSpeechRef.current = `${accumulatedSpeechRef.current} ${sessionSegmentFinal}`
              .replace(/\s+/g, ' ')
              .trim();
            setLiveTranscript(accumulatedSpeechRef.current);
          }

          // If user hasn't finished all 4 details and didn't manually stop -> auto-restart seamlessly!
          if (voiceSessionActiveRef.current) {
            const cur = latestFormRef.current;
            const allPresent = Boolean(cur.name && cur.dob && cur.tob && cur.pob);
            if (!allPresent) {
              restartTimerRef.current = window.setTimeout(() => {
                if (voiceSessionActiveRef.current) {
                  startContinuousWebSpeech(selectedLang, true);
                }
              }, 220);
              return;
            }
          }

          // Session stopped manually -> run one final extraction pass on accumulated text if anything new was spoken
          const finalCaptured = accumulatedSpeechRef.current.trim();
          if (finalCaptured && finalCaptured !== lastCheckedSpeechRef.current) {
            lastCheckedSpeechRef.current = finalCaptured;
            void processVoiceExtraction(
              { transcript: finalCaptured },
              { keepListeningIfIncomplete: false }
            );
          } else {
            setVoicePhase('idle');
          }
        };

        recognition.start();
      } catch {
        voiceSessionActiveRef.current = false;
        setUseAudioFallback(true);
        void startGeminiAudioRecording();
      }
    },
    [processVoiceExtraction, startGeminiAudioRecording, t]
  );

  const handleVoiceMicToggle = () => {
    triggerHaptic('medium');
    if (voicePhase === 'extracting' || isGenerating) return;

    if (voicePhase === 'listening') {
      // User manually stopped listening -> stop active recorder/recognition and analyze what was captured
      voiceSessionActiveRef.current = false;
      clearVoiceTimers();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          setVoicePhase('idle');
        }
        return;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
        return;
      }
      setVoicePhase('idle');
      return;
    }

    // Starting a fresh voice session (if previous jathagam was already completed, clear old voice fields cleanly)
    if (name && dob && tob && pob && createdData) {
      setName('');
      setDob('');
      setTob('');
      setPob('');
      setGender('');
      setLiveTranscript('');
      setVoiceNotice(null);
    }

    if (!useAudioFallback && speechSupported) {
      startContinuousWebSpeech(voiceLang, false);
    } else {
      void startGeminiAudioRecording();
    }
  };

  // Speak Tamil text using browser SpeechSynthesis fallback if WAV audio cannot play
  const speakWithBrowserFallback = useCallback(
    (tamilText: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsTtsPlaying(false);
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(tamilText);
        utter.lang = 'ta-IN';
        utter.rate = 0.96;
        const voices = window.speechSynthesis.getVoices();
        const tamilVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ta'));
        if (tamilVoice) utter.voice = tamilVoice;
        utter.onend = () => setIsTtsPlaying(false);
        utter.onerror = () => setIsTtsPlaying(false);
        setIsTtsPlaying(true);
        window.speechSynthesis.speak(utter);
      } catch {
        setIsTtsPlaying(false);
      }
    },
    []
  );

  // "பலன் கேட்க" (Listen to Horoscope Prediction based on chosen Thirukanitham / Vakya Panchangam)
  const handleListenPrediction = async () => {
    if (!createdData) return;
    triggerHaptic('medium');

    if (isTtsPlaying || isTtsLoading) {
      stopTtsPlayback();
      return;
    }

    const playWavUrl = async (url: string, fallbackText: string) => {
      const audioEl = ttsAudioRef.current;
      if (!audioEl) {
        speakWithBrowserFallback(fallbackText);
        return;
      }
      audioEl.src = url;
      audioEl.currentTime = 0;
      try {
        await audioEl.play();
        setIsTtsPlaying(true);
      } catch {
        speakWithBrowserFallback(fallbackText);
      }
    };

    // Instant replay if already generated for this exact chart
    if (ttsCacheRef.current && ttsCacheRef.current.id === createdData.id) {
      setPredictionTa(ttsCacheRef.current.predictionTa);
      if (ttsCacheRef.current.audioUrl) {
        await playWavUrl(ttsCacheRef.current.audioUrl, ttsCacheRef.current.predictionTa);
      } else {
        speakWithBrowserFallback(ttsCacheRef.current.predictionTa);
      }
      return;
    }

    // Unlock <audio> and speechSynthesis synchronously inside tap gesture for mobile Safari/Chrome
    if (ttsAudioRef.current) {
      try {
        const el = ttsAudioRef.current;
        el.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            el.pause();
            el.currentTime = 0;
          }).catch(() => {});
        }
      } catch {
        // Ignore
      }
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // Ignore
      }
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setIsTtsLoading(true);

    try {
      const response = await fetch('/api/jathagam/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          jathagam: {
            name: createdData.name,
            dob: createdData.dob,
            tobDisplay: createdData.tobDisplay,
            pob: createdData.pob,
            panchangamType: createdData.panchangamType || panchangamType,
            panchangamLabelTa: createdData.panchangamLabelTa,
            lagnamTa: createdData.lagnamTa,
            rasiNakshatramTa: createdData.rasiNakshatramTa,
            tamilDateTa: createdData.tamilDateTa,
            pakshamTa: createdData.pakshamTa,
            thithiTa: createdData.thithiTa,
            yogamTa: createdData.yogamTa,
            karanamTa: createdData.karanamTa,
            yogiTa: createdData.yogiTa,
            yogiNakshatramTa: createdData.yogiNakshatramTa,
            avayogiTa: createdData.avayogiTa,
            dasaBalanceTa: createdData.dasaBalanceTa,
            bhavaChangeTa: createdData.bhavaChangeTa,
            matchingNakshatramsTa: createdData.matchingNakshatramsTa,
            rasiChart: createdData.rasiChart,
            navamsamChart: createdData.navamsamChart,
          },
        }),
      });

      const payload = (await response.json()) as {
        predictionTa?: string;
        audioBase64?: string | null;
        audioMimeType?: string | null;
        error?: string;
      };

      if (!response.ok || !payload.predictionTa) {
        throw new Error(
          payload.error ||
            t(
              'தமிழ் ஜாதக பலனை உருவாக்க முடியவில்லை.',
              'Could not generate Tamil horoscope prediction.'
            )
        );
      }

      const finalPrediction = payload.predictionTa;
      setPredictionTa(finalPrediction);

      let audioUrl: string | null = null;
      if (payload.audioBase64) {
        audioUrl = base64ToBlobUrl(payload.audioBase64, payload.audioMimeType || 'audio/wav');
      }

      if (ttsCacheRef.current?.audioUrl) {
        URL.revokeObjectURL(ttsCacheRef.current.audioUrl);
      }
      ttsCacheRef.current = {
        id: createdData.id,
        predictionTa: finalPrediction,
        audioUrl,
      };

      setIsTtsLoading(false);
      if (audioUrl) {
        await playWavUrl(audioUrl, finalPrediction);
      } else {
        speakWithBrowserFallback(finalPrediction);
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setIsTtsLoading(false);
      setIsTtsPlaying(false);
      onToast(
        err instanceof Error
          ? err.message
          : t('தமிழ் ஒலிப் பலனை இயக்க முடியவில்லை', 'Failed to play Tamil prediction audio')
      );
    } finally {
      if (ttsAbortRef.current === controller) {
        ttsAbortRef.current = null;
      }
    }
  };

  const handleDownloadPng = async () => {
    if (!createdData || isDownloadingPng) return;
    triggerHaptic('medium');
    setIsDownloadingPng(true);
    try {
      const { blob, filename } = await generateCreatedJathagamPng(createdData, lang);
      triggerFileDownload(blob, filename);
      onToast(t('ஜாதகம் PNG பதிவிறக்கப்பட்டது', 'Jathagam PNG downloaded'));
    } catch {
      onToast(t('PNG பதிவிறக்க முடியவில்லை', 'Failed to download PNG'));
    } finally {
      setIsDownloadingPng(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!createdData || isDownloadingPdf) return;
    triggerHaptic('medium');
    setIsDownloadingPdf(true);
    try {
      const { blob, filename } = await generateCreatedJathagamPdf(createdData, lang);
      triggerFileDownload(blob, filename);
      onToast(t('ஜாதகம் PDF பதிவிறக்கப்பட்டது', 'Jathagam PDF downloaded'));
    } catch {
      onToast(t('PDF பதிவிறக்க முடியவில்லை', 'Failed to download PDF'));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleReset = () => {
    triggerHaptic('light');
    stopContinuousVoiceSession();
    stopTtsPlayback();
    setCreatedData(null);
    setPredictionTa(null);
    setPreviewPngUrl(null);
    setPreviewMeta(null);
    setErrorMsg(null);
    setVoiceError(null);
    setVoiceNotice(null);
    setLiveTranscript('');
  };

  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';
  const formatClockSec = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const capturedChecklist = [
    { key: 'name', label: voiceLang === 'en' ? 'Name' : t('பெயர்', 'Name'), value: name.trim() },
    { key: 'dob', label: voiceLang === 'en' ? 'Date' : t('தேதி', 'Date'), value: dob.trim() },
    { key: 'tob', label: voiceLang === 'en' ? 'Time' : t('நேரம்', 'Time'), value: tob.trim() },
    { key: 'place', label: voiceLang === 'en' ? 'Place' : t('இடம்', 'Place'), value: pob.trim() },
  ];

  return (
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {/* Persistent audio element for mobile-safe Tamil TTS playback */}
      <audio
        ref={ttsAudioRef}
        playsInline
        preload="none"
        onEnded={() => setIsTtsPlaying(false)}
        onPause={() => setIsTtsPlaying(false)}
        onError={() => {
          setIsTtsPlaying(false);
          setIsTtsLoading(false);
        }}
        className="hidden"
      />

      {/* Birth Details & Voice Jathagam Card (clean borderless rounded surfaces, zero overflow) */}
      <section
        className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3 sm:p-6 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
              <JathagamCreateRealisticIcon className="w-6 h-6 sm:w-7 sm:h-7" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
                {t('ஜாதகம் உருவாக்கு', 'Create Jathagam')}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0 min-w-0 max-w-full">
            {/* Compact Mode Switcher: Enter Details vs Small குரல் ஜாதகம் Button */}
            <div className="grid grid-cols-2 sm:inline-flex items-center w-full sm:w-auto max-w-full rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-1 gap-1 overflow-hidden">
              <button
                type="button"
                disabled={voicePhase !== 'idle' || isGenerating}
                onClick={() => {
                  triggerHaptic('light');
                  setInputMode('manual');
                }}
                className={`min-w-0 max-w-full overflow-hidden px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold leading-tight inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-60 ${
                  inputMode === 'manual'
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-stone-900'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('விவரம் உள்ளிடு', 'Enter Details')}</span>
              </button>
              <button
                type="button"
                disabled={voicePhase !== 'idle' || isGenerating}
                onClick={() => {
                  triggerHaptic('light');
                  setInputMode('voice');
                }}
                className={`min-w-0 max-w-full overflow-hidden px-2 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-xs font-bold leading-tight inline-flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-60 ${
                  inputMode === 'voice'
                    ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                    : 'text-[#DCD4CA] dark:text-stone-700 hover:text-white dark:hover:text-stone-900'
                }`}
              >
                <Mic className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('குரல் ஜாதகம்', 'Voice Jathagam')}</span>
              </button>
            </div>

            {createdData && (
              <button
                type="button"
                onClick={handleReset}
                className="min-h-[34px] max-w-full overflow-hidden px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[#F8F4EE] dark:text-[#14110E] text-[10.5px] sm:text-xs font-semibold leading-tight inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('புதிய ஜாதகம்', 'Create Another')}</span>
              </button>
            )}
          </div>
        </div>

        {/* TAMIL / ENGLISH VOICE HOROSCOPE ASSISTANT ("குரல் ஜாதகம்") PANEL — borderless & modern circular mic */}
        {inputMode === 'voice' && (
          <div className="w-full max-w-full overflow-hidden rounded-2xl p-3 sm:p-5 space-y-4 bg-[#24201C] dark:bg-[#F3F1ED]">
            {/* Top Header Row: Title + Clean Tamil / English Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="min-w-0 flex-1">
                <div className="text-xs sm:text-base font-extrabold text-[#FDE68A] dark:text-[#6B0F1A] leading-tight break-words">
                  {t('குரல் ஜாதகம்', 'Voice Jathagam')}
                </div>
                <p className="text-[10.5px] sm:text-xs text-[#C7B9AC] dark:text-stone-600 leading-snug mt-0.5 break-words">
                  {t(
                    'பெயர், பிறந்த தேதி, நேரம், இடம் ஆகிய நான்கையும் சொல்லும் வரை பதிவு தொடரும்',
                    'Recording stays active until Name, Date, Time & Birth Place are all captured'
                  )}
                </p>
              </div>

              {/* Clean Tamil / English Language Toggle */}
              <div className="inline-flex items-center max-w-full overflow-hidden rounded-xl bg-[#171411] dark:bg-white p-1 gap-1 shrink-0 shadow-xs">
                <button
                  type="button"
                  disabled={voicePhase !== 'idle'}
                  onClick={() => {
                    triggerHaptic('light');
                    setVoiceLang('ta');
                  }}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-[10.5px] sm:text-xs font-bold leading-tight transition-colors cursor-pointer disabled:opacity-60 ${
                    voiceLang === 'ta'
                      ? 'bg-[#F59E0B] text-white shadow-sm'
                      : 'text-[#B8ABA0] dark:text-stone-600 hover:text-white dark:hover:text-stone-900'
                  }`}
                >
                  தமிழ்
                </button>
                <button
                  type="button"
                  disabled={voicePhase !== 'idle'}
                  onClick={() => {
                    triggerHaptic('light');
                    setVoiceLang('en');
                  }}
                  className={`px-2.5 sm:px-3 py-1 rounded-lg text-[10.5px] sm:text-xs font-bold leading-tight transition-colors cursor-pointer disabled:opacity-60 ${
                    voiceLang === 'en'
                      ? 'bg-[#F59E0B] text-white shadow-sm'
                      : 'text-[#B8ABA0] dark:text-stone-600 hover:text-white dark:hover:text-stone-900'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {/* Panchangam System Choice right inside Voice Jathagam */}
            <div className="grid grid-cols-2 gap-2 w-full min-w-0">
              {(
                [
                  {
                    id: 'thirukanitham' as const,
                    title: t('திருக்கணிதம்', 'Thirukanitham'),
                  },
                  {
                    id: 'vakya' as const,
                    title: t('வாக்கிய பஞ்சாங்கம்', 'Vakya Panchangam'),
                  },
                ] as const
              ).map((sys) => {
                const active = panchangamType === sys.id;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => {
                      triggerHaptic('light');
                      setPanchangamType(sys.id);
                    }}
                    className={`w-full min-w-0 max-w-full overflow-hidden min-h-[42px] px-2.5 sm:px-3 py-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                        : 'bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700 hover:brightness-110'
                    }`}
                  >
                    <span className="w-full text-[11px] sm:text-xs md:text-sm font-extrabold leading-snug break-words">
                      {sys.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Modern Circular Microphone Button (centered, sleek professional UX) */}
            <div className="flex flex-col items-center justify-center py-2 space-y-2.5 w-full max-w-full overflow-hidden">
              <div className="relative flex items-center justify-center shrink-0">
                {voicePhase === 'listening' && (
                  <>
                    <span className="absolute w-24 h-24 rounded-full bg-rose-500/20 animate-ping" />
                    <span className="absolute w-28 h-28 rounded-full bg-rose-500/10 animate-pulse" />
                  </>
                )}
                <button
                  type="button"
                  disabled={voicePhase === 'extracting' || isGenerating}
                  onClick={handleVoiceMicToggle}
                  aria-label={
                    voicePhase === 'listening'
                      ? t('பதிவை நிறுத்து', 'Stop Recording')
                      : t('மைக் மூலம் விவரங்களைச் சொல்லவும்', 'Speak Birth Details via Mic')
                  }
                  className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all duration-200 active:scale-95 cursor-pointer disabled:opacity-65 ${
                    voicePhase === 'listening'
                      ? 'bg-gradient-to-b from-rose-500 to-red-700 text-white shadow-rose-600/35'
                      : 'bg-gradient-to-b from-[#F59E0B] via-[#D97706] to-[#B45309] hover:brightness-110 text-white shadow-amber-600/30'
                  }`}
                >
                  {voicePhase === 'extracting' ? (
                    <div className="w-7 h-7 rounded-full border-[3px] border-white/35 border-t-white animate-spin" />
                  ) : voicePhase === 'listening' ? (
                    <Square className="w-7 h-7 fill-current" />
                  ) : (
                    <Mic className="w-8 h-8" />
                  )}
                </button>
              </div>

              <div className="w-full max-w-full px-1 text-center space-y-0.5 overflow-hidden">
                <div className="text-[11px] sm:text-sm font-extrabold text-[#F8F4EE] dark:text-[#14110E] leading-snug break-words">
                  {voicePhase === 'extracting'
                    ? t('விவரங்கள் பகுப்பாய்வு செய்யப்படுகின்றன…', 'Analyzing voice details…')
                    : voicePhase === 'listening'
                    ? useAudioFallback || !speechSupported
                      ? t(
                          `பதிவாகிறது (${formatClockSec(recordingSeconds)}) — நிறுத்தத் தட்டவும்`,
                          `Recording (${formatClockSec(recordingSeconds)}) — Tap to Stop`
                        )
                      : t('கேட்கிறது… தொடர்ந்து பேசுங்கள்', 'Listening… Keep Speaking')
                    : voiceLang === 'en'
                    ? 'Tap Mic & Speak Birth Details'
                    : t('மைக்கைத் தட்டி விவரங்களைச் சொல்லவும்', 'Tap Mic & Speak Birth Details')}
                </div>
                <p className="text-[10px] sm:text-[11px] text-[#B8ABA0] dark:text-stone-600 leading-relaxed max-w-md mx-auto break-words">
                  {voiceLang === 'en'
                    ? 'Ex: “Karthik, 15 May 1995, 7:30 AM, Madurai”'
                    : 'எ.கா: “கார்த்திக், 15 மே 1995, காலை 7:30 மணி, மதுரை”'}
                </p>
              </div>
            </div>

            {/* Live 4-Detail Progress Checklist (Name · Date · Time · Place) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full min-w-0">
              {capturedChecklist.map((item) => {
                const done = Boolean(item.value);
                return (
                  <div
                    key={item.key}
                    className={`min-w-0 max-w-full overflow-hidden rounded-xl px-2.5 py-2 transition-colors ${
                      done
                        ? 'bg-emerald-950/60 dark:bg-emerald-50 text-emerald-200 dark:text-emerald-800'
                        : 'bg-[#171411] dark:bg-white text-[#A89B8E] dark:text-stone-500'
                    }`}
                  >
                    <div className="flex items-center gap-1 min-w-0 text-[10px] sm:text-[11px] font-bold">
                      {done ? (
                        <Check className="w-3 h-3 text-emerald-400 dark:text-emerald-600 shrink-0" />
                      ) : (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500/70 shrink-0" />
                      )}
                      <span className="truncate">{item.label}</span>
                    </div>
                    <div
                      className={`text-[10.5px] sm:text-[11px] font-extrabold truncate mt-0.5 ${
                        done
                          ? 'text-white dark:text-emerald-950'
                          : 'text-stone-500 dark:text-stone-400'
                      }`}
                    >
                      {done ? item.value : '—'}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Voice-specific Error Alert (borderless) */}
            {voiceError && (
              <div className="w-full max-w-full overflow-hidden rounded-xl bg-rose-950/70 dark:bg-rose-50 text-rose-200 dark:text-rose-800 px-3 py-2.5 text-[11px] sm:text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words leading-snug">{voiceError}</span>
              </div>
            )}

            {/* Recognized Transcript & Live Prompt Box (borderless) */}
            {(liveTranscript || voiceNotice) && (
              <div className="w-full max-w-full overflow-hidden rounded-xl bg-[#171411] dark:bg-white px-3 py-2.5 space-y-1">
                {liveTranscript && (
                  <div className="text-[11px] sm:text-sm font-semibold text-[#FEF3C7] dark:text-[#5C2C0C] leading-snug break-words">
                    “{liveTranscript}”
                  </div>
                )}
                {voiceNotice && (
                  <div className="text-[10.5px] sm:text-xs text-[#D6C8BA] dark:text-stone-600 leading-snug break-words">
                    {voiceNotice}
                  </div>
                )}
              </div>
            )}

            {/* Generating indicator when triggered automatically after all 4 details are captured */}
            {isGenerating && (
              <div className="flex flex-wrap items-center justify-between gap-2 w-full max-w-full overflow-hidden rounded-xl bg-[#171411] dark:bg-white px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0 flex-1 text-[11px] sm:text-xs font-bold text-[#FDE68A] dark:text-[#6B0F1A]">
                  <div className="w-4 h-4 rounded-full border-2 border-amber-500/35 border-t-amber-500 animate-spin shrink-0" />
                  <span className="break-words leading-snug">
                    {t(
                      'உங்கள் ராசி & நவாம்ச ஜாதகம் உருவாக்கப்படுகிறது…',
                      'Creating your Rasi & Navamsam Jathagam…'
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] sm:text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  {t('ரத்து செய்', 'Cancel')}
                </button>
              </div>
            )}
          </div>
        )}

        {inputMode === 'manual' && (
          <form onSubmit={(e) => void handleCreateSubmit(e)} className="space-y-3.5 w-full max-w-full">
            <div className="w-full max-w-full overflow-hidden rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-3.5">
              {/* Panchangam Calculation System Selector (Thirukanitham / Vakya Panchangam) */}
              <div className="space-y-1.5 min-w-0">
                <span className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#DCD4CA] dark:text-stone-700">
                  <BookOpen className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700 shrink-0" />
                  <span className="truncate">{t('பஞ்சாங்க முறை', 'Panchangam System')} *</span>
                </span>
                <div className="grid grid-cols-2 gap-2 w-full min-w-0">
                  {(
                    [
                      {
                        id: 'thirukanitham' as const,
                        title: t('திருக்கணிதம்', 'Thirukanitham'),
                      },
                      {
                        id: 'vakya' as const,
                        title: t('வாக்கிய பஞ்சாங்கம்', 'Vakya Panchangam'),
                      },
                    ] as const
                  ).map((sys) => {
                    const active = panchangamType === sys.id;
                    return (
                      <button
                        key={sys.id}
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          triggerHaptic('light');
                          setPanchangamType(sys.id);
                        }}
                        className={`w-full min-w-0 max-w-full overflow-hidden min-h-[42px] px-2.5 sm:px-3 py-2 rounded-xl text-center flex items-center justify-center transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                            : 'bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700 hover:brightness-110'
                        }`}
                      >
                        <span className="w-full text-[11px] sm:text-xs md:text-sm font-extrabold leading-snug break-words">
                          {sys.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full min-w-0">
                {/* Full Name */}
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="cj-name"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#DCD4CA] dark:text-stone-700"
                  >
                    <User className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700 shrink-0" />
                    <span className="truncate">{t('பெயர்', 'Full Name')} *</span>
                  </label>
                  <input
                    id="cj-name"
                    type="text"
                    required
                    disabled={isGenerating}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('பெயரை உள்ளிடவும்', 'Enter name')}
                    className="w-full min-w-0 max-w-full box-border min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 px-3 py-2 text-xs sm:text-sm shadow-sm focus:outline-none"
                  />
                </div>

                {/* Gender (Optional) */}
                <div className="space-y-1 min-w-0">
                  <span className="block text-[11px] sm:text-xs font-bold text-[#DCD4CA] dark:text-stone-700 truncate">
                    {t('பாலினம் (விருப்பம்)', 'Gender (Optional)')}
                  </span>
                  <div className="grid grid-cols-2 gap-2 w-full min-w-0">
                    {[
                      { id: 'male' as const, label: t('ஆண்', 'Male') },
                      { id: 'female' as const, label: t('பெண்', 'Female') },
                    ].map((opt) => {
                      const active = gender === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={isGenerating}
                          onClick={() => {
                            triggerHaptic('light');
                            setGender(active ? '' : opt.id);
                          }}
                          className={`w-full min-w-0 max-w-full overflow-hidden min-h-[42px] px-2 rounded-xl text-xs sm:text-sm font-bold truncate transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                              : 'bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700 hover:brightness-110'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Date of Birth */}
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="cj-dob"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#DCD4CA] dark:text-stone-700"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700 shrink-0" />
                    <span className="truncate">{t('பிறந்த தேதி', 'Date of Birth')} *</span>
                  </label>
                  <input
                    id="cj-dob"
                    type="date"
                    min="1900-01-01"
                    max="2100-12-31"
                    required
                    disabled={isGenerating}
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full min-w-0 max-w-full box-border min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-3 py-2 text-xs sm:text-sm shadow-sm focus:outline-none"
                  />
                </div>

                {/* Time of Birth */}
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="cj-tob"
                    className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#DCD4CA] dark:text-stone-700"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700 shrink-0" />
                    <span className="truncate">{t('பிறந்த நேரம்', 'Time of Birth')} *</span>
                  </label>
                  <input
                    id="cj-tob"
                    type="time"
                    required
                    disabled={isGenerating}
                    value={tob}
                    onChange={(e) => setTob(e.target.value)}
                    className="w-full min-w-0 max-w-full box-border min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-3 py-2 text-xs sm:text-sm shadow-sm focus:outline-none"
                  />
                </div>
              </div>

              {/* Place of Birth */}
              <div className="space-y-1.5 min-w-0">
                <label
                  htmlFor="cj-pob"
                  className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#DCD4CA] dark:text-stone-700"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700 shrink-0" />
                  <span className="truncate">{t('பிறந்த இடம் (ஊர் / நகரம்)', 'Place of Birth (City / Town)')} *</span>
                </label>
                <input
                  id="cj-pob"
                  type="text"
                  required
                  disabled={isGenerating}
                  value={pob}
                  onChange={(e) => setPob(e.target.value)}
                  placeholder={t(
                    'மாவட்டம் அல்லது ஊரைத் தேர்வு செய்க',
                    'Select district or enter city / town'
                  )}
                  className="w-full min-w-0 max-w-full box-border min-h-[42px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 px-3 py-2 text-xs sm:text-sm focus:outline-none"
                />

                {/* District / Country & City / Town Dropdown Selectors */}
                <div className="pt-1.5 min-w-0 max-w-full">
                  <LocationDropdownSelector
                    selectedDistrictId={selectedDistrictId}
                    selectedCityEn={selectedCityEn}
                    disabled={isGenerating}
                    districtSelectId="cj-district-select"
                    citySelectId="cj-city-select"
                    onSelectDistrict={(dist) => {
                      triggerHaptic('light');
                      if (!dist) {
                        setSelectedDistrictId('');
                        setSelectedCityEn('');
                        return;
                      }
                      setSelectedDistrictId(dist.id);
                      setSelectedCityEn('');
                      setPob(isEn ? dist.en : dist.ta);
                    }}
                    onSelectCity={(city, dist) => {
                      triggerHaptic('light');
                      setSelectedCityEn(city.en);
                      const cityLabel = isEn ? city.en : city.ta;
                      const distLabel = isEn ? dist.en : dist.ta;
                      const fullValue =
                        cityLabel.toLowerCase() === distLabel.toLowerCase()
                          ? cityLabel
                          : `${cityLabel}, ${distLabel}`;
                      setPob(fullValue);
                    }}
                  />
                </div>
              </div>
            </div>

            {errorMsg && (
              <div className="w-full max-w-full overflow-hidden rounded-xl bg-rose-950/60 dark:bg-rose-50 text-rose-200 dark:text-rose-800 px-3 py-2.5 text-[11px] sm:text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words leading-snug">{errorMsg}</span>
              </div>
            )}

            {/* Create & Cancel Action Row */}
            <div className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full min-w-0">
              <button
                type="submit"
                disabled={isGenerating}
                className="flex-1 w-full min-w-0 max-w-full overflow-hidden min-h-[48px] px-3 sm:px-5 py-3 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-65 text-white font-extrabold text-xs sm:text-sm leading-snug text-center inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/35 border-t-white animate-spin shrink-0" />
                    <span className="truncate">
                      {t(
                        'ஜாதகம் உருவாக்கப்படுகிறது…',
                        'Creating Jathagam…'
                      )}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 shrink-0" />
                    <span className="truncate">{t('ஜாதகம் உருவாக்கு', 'Create Jathagam')}</span>
                  </>
                )}
              </button>

              {isGenerating && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="sm:w-auto min-w-0 max-w-full overflow-hidden min-h-[48px] px-4 sm:px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('ரத்து செய்', 'Cancel')}</span>
                </button>
              )}
            </div>
          </form>
        )}
      </section>

      {/* GENERATED JATHAGAM SHEET — LISTEN TO PREDICTION (பலன் கேட்க) + PNG & PDF */}
      {createdData && (
        <section
          ref={resultSectionRef}
          className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3 sm:p-6 space-y-4`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 min-w-0">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm sm:text-lg font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] leading-snug break-words">
                {t('ஜாதக விவரம் — பதிவிறக்கம் தயார்', 'Jathagam Chart — Ready to Download')}
              </h3>
              <p className="text-[10.5px] sm:text-xs text-[#B8ABA0] dark:text-stone-600 leading-snug break-words mt-0.5">
                {createdData.name} ·{' '}
                {isEn ? createdData.rasiNakshatramEn : createdData.rasiNakshatramTa}
                {createdData.panchangamType === 'vakya'
                  ? ` · ${t('வாக்கிய பஞ்சாங்கம்', 'Vakya Panchangam')}`
                  : ` · ${t('திருக்கணிதம்', 'Thirukanitham')}`}
                {previewMeta ? ` · ${previewMeta.width} × ${previewMeta.height} px` : ''}
              </p>
            </div>

            {/* Action Buttons: Full-width Listen button on mobile + PNG & PDF side-by-side; 3-in-a-row on tablet/desktop */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => void handleListenPrediction()}
                className={`col-span-2 sm:col-span-1 w-full sm:w-auto min-w-0 max-w-full overflow-hidden min-h-[42px] px-3 sm:px-4 py-2 rounded-xl font-extrabold text-[11px] sm:text-xs leading-tight inline-flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer ${
                  isTtsPlaying
                    ? 'bg-gradient-to-b from-rose-600 to-rose-700 text-white'
                    : 'bg-gradient-to-b from-emerald-600 to-emerald-700 hover:brightness-110 text-white'
                }`}
              >
                {isTtsLoading ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-white/35 border-t-white animate-spin shrink-0" />
                    <span className="truncate">{t('தயாராகிறது…', 'Loading…')}</span>
                  </>
                ) : isTtsPlaying ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span className="truncate">{t('நிறுத்து', 'Stop')}</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="truncate">{t('பலன் கேட்க', 'Listen')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isDownloadingPng || isRenderingPreview}
                onClick={() => void handleDownloadPng()}
                className="w-full sm:w-auto min-w-0 max-w-full overflow-hidden min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-60 text-white text-[11px] sm:text-xs font-extrabold leading-tight inline-flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <FileImage className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">
                  {isDownloadingPng ? t('சேமிப்பு…', 'Saving…') : t('PNG', 'PNG')}
                </span>
              </button>

              <button
                type="button"
                disabled={isDownloadingPdf || isRenderingPreview}
                onClick={() => void handleDownloadPdf()}
                className="w-full sm:w-auto min-w-0 max-w-full overflow-hidden min-h-[42px] px-3 sm:px-4 py-2 rounded-xl bg-gradient-to-b from-[#7F1D1D] to-[#581018] hover:brightness-110 disabled:opacity-60 text-white text-[11px] sm:text-xs font-extrabold leading-tight inline-flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">
                  {isDownloadingPdf ? t('சேமிப்பு…', 'Saving…') : t('PDF', 'PDF')}
                </span>
              </button>
            </div>
          </div>

          {/* Personalized Horoscope Prediction Card (displayed when "பலன் கேட்க" is clicked) */}
          {predictionTa && (
            <div className="w-full max-w-full overflow-hidden rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                <div className="flex items-center gap-1.5 min-w-0 text-[11.5px] sm:text-sm font-extrabold text-emerald-400 dark:text-emerald-800 leading-snug">
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span className="break-words">
                    {createdData.panchangamType === 'vakya'
                      ? t('வாக்கிய பஞ்சாங்க ஜாதக பலன்', 'Vakya Panchangam Prediction')
                      : t('திருக்கணித பஞ்சாங்க ஜாதக பலன்', 'Thirukanitham Prediction')}
                  </span>
                </div>
                {isTtsPlaying && (
                  <span className="text-[10px] sm:text-[11px] font-bold text-emerald-300 dark:text-emerald-700 shrink-0">
                    {t('ஒலிக்கிறது…', 'Speaking…')}
                  </span>
                )}
              </div>
              <p className="text-[11.5px] sm:text-sm leading-relaxed text-[#F2EAE0] dark:text-[#231B15] break-words">
                {predictionTa}
              </p>
            </div>
          )}

          {/* Quick Key Horoscope Highlights Strip (Rasi, Nakshatram, Lagnam, Dasa Balance) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 w-full min-w-0">
            <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-2.5 sm:px-3 py-2.5">
              <div className="text-[10px] font-bold text-[#B8ABA0] dark:text-stone-500 truncate">
                {t('ராசி · நட்சத்திரம்', 'Rasi · Star')}
              </div>
              <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FEF3C7] dark:text-[#6B0F1A] mt-0.5 leading-snug break-words">
                {isEn ? createdData.rasiNakshatramEn : createdData.rasiNakshatramTa}
              </div>
            </div>
            <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-2.5 sm:px-3 py-2.5">
              <div className="text-[10px] font-bold text-[#B8ABA0] dark:text-stone-500 truncate">
                {t('லக்னம்', 'Lagnam')}
              </div>
              <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FEF3C7] dark:text-[#6B0F1A] mt-0.5 leading-snug break-words">
                {isEn ? createdData.lagnamEn : createdData.lagnamTa}
              </div>
            </div>
            <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-2.5 sm:px-3 py-2.5">
              <div className="text-[10px] font-bold text-[#B8ABA0] dark:text-stone-500 truncate">
                {t('பஞ்சாங்க முறை', 'Panchangam')}
              </div>
              <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FEF3C7] dark:text-[#6B0F1A] mt-0.5 leading-snug break-words">
                {createdData.panchangamType === 'vakya'
                  ? t('வாக்கிய பஞ்சாங்கம்', 'Vakya Panchangam')
                  : t('திருக்கணிதம்', 'Thirukanitham')}
              </div>
            </div>
            <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-2.5 sm:px-3 py-2.5">
              <div className="text-[10px] font-bold text-[#B8ABA0] dark:text-stone-500 truncate">
                {t('மகாதிசை இருப்பு', 'Dasa Balance')}
              </div>
              <div className="text-[10.5px] sm:text-xs font-extrabold text-[#FEF3C7] dark:text-[#6B0F1A] mt-0.5 leading-snug break-words">
                {isEn ? createdData.dasaBalanceEn : createdData.dasaBalanceTa}
              </div>
            </div>
          </div>

          {/* Crisp Traditional Sheet Preview (exact match to downloaded PNG & PDF) */}
          <div className="w-full max-w-full rounded-2xl overflow-hidden bg-white min-h-[240px] flex items-center justify-center p-1.5 sm:p-2">
            {isRenderingPreview || !previewPngUrl ? (
              <div className="py-16 flex items-center gap-2.5 text-stone-600 text-xs font-bold px-2 text-center">
                <div className="w-5 h-5 rounded-full border-2 border-amber-500/30 border-t-amber-600 animate-spin shrink-0" />
                <span>{t('ஜாதகப் படம் தயாராகிறது…', 'Rendering chart sheet…')}</span>
              </div>
            ) : (
              <img
                src={previewPngUrl}
                alt={t(
                  'ஜாதக விவரம் — ராசி மற்றும் நவாம்ச கட்டம்',
                  'Jathagam Rasi and Navamsam Chart'
                )}
                className="w-full h-auto block rounded-xl"
              />
            )}
          </div>
        </section>
      )}

      {/* Saved Created Jathagams History */}
      {savedItems.length > 0 && (
        <section
          className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3 sm:p-5 space-y-3`}
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold truncate">
              {t('உருவாக்கப்பட்ட ஜாதகங்கள்', 'Recent Created Jathagams')}
            </h3>
            <span className="text-[11px] text-[#B8ABA0] dark:text-stone-500 shrink-0">
              {savedItems.length} / 6
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 w-full min-w-0">
            {savedItems.map((item) => (
              <div
                key={item.id}
                className={`min-w-0 max-w-full overflow-hidden rounded-xl p-3 flex items-center justify-between gap-2 transition-colors ${
                  createdData?.id === item.id
                    ? 'bg-[#2E261E] dark:bg-amber-50'
                    : 'bg-[#24201C] dark:bg-[#F3F1ED]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCreatedData(item);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer overflow-hidden"
                >
                  <div className="text-xs font-bold text-[#F8F4EE] dark:text-[#14110E] truncate">
                    {item.name}
                  </div>
                  <div className="text-[10.5px] sm:text-[11px] text-[#B8ABA0] dark:text-stone-600 truncate">
                    {isEn ? item.rasiNakshatramEn : item.rasiNakshatramTa} · {item.dob}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSavedItems((prev) => {
                      const next = prev.filter((s) => s.id !== item.id);
                      saveCreatedToStorage(next);
                      return next;
                    });
                    if (createdData?.id === item.id) setCreatedData(null);
                  }}
                  aria-label={t('நீக்கு', 'Delete')}
                  className="w-8 h-8 rounded-lg hover:bg-rose-500/20 text-[#B8ABA0] hover:text-rose-400 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
