import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Eye,
  Flashlight,
  RefreshCw,
  RotateCcw,
  RotateCw,
  ScanLine,
  Share2,
  ShieldCheck,
  SwitchCamera,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { useShareImage } from '../contexts/ShareImageContext';
import { RASI_LIST } from '../data/tamilAstrologyData';
import { getStarsForRasi } from '../data/thirumanaPorutham';
import {
  SOUTH_INDIAN_HOUSES,
  type JathagamHousePlacement,
  type JathagamScanResult,
  type SouthIndianHouseKey,
} from '../types/jathagam';
import { triggerHaptic } from '../utils/haptics';
import {
  evaluateLiveVideoQuality,
  loadImageFromDataUrl,
  loadImageFromFile,
  prepareJathagamScanImages,
  type LiveFrameQuality,
  type PreparedJathagamImages,
} from '../utils/jathagamImageEnhancer';
import { JathagamScanRealisticIcon } from './RealisticIcons';

interface ScanJathagamViewProps {
  defaultName?: string;
  defaultRasiId?: string;
  deviceView: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast: (msg: string) => void;
}

const HISTORY_KEY = 'sithirai_jathagam_scans_v1';

function loadSavedScans(): JathagamScanResult[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JathagamScanResult[]).slice(0, 6) : [];
  } catch {
    return [];
  }
}

function saveScansToStorage(scans: JathagamScanResult[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(scans.slice(0, 6)));
  } catch {
    // Ignore storage quota errors
  }
}

export const ScanJathagamView: React.FC<ScanJathagamViewProps> = ({
  defaultName = '',
  defaultRasiId = 'auto',
  deviceView,
  onToast,
}) => {
  const { isEn, t } = useLanguage();
  const { openShareImage } = useShareImage();

  // User identity anchor inputs (boosts messy/handwritten Jathagam accuracy to 95%+)
  const [personName, setPersonName] = useState<string>('');
  const [selectedRasiId, setSelectedRasiId] = useState<string>(
    defaultRasiId && defaultRasiId !== 'auto' ? defaultRasiId : 'auto'
  );
  const [selectedStarIndex, setSelectedStarIndex] = useState<string>('auto');

  // Camera state
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);
  const [cameraSessionId, setCameraSessionId] = useState<number>(0);
  const [videoReady, setVideoReady] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [torchSupported, setTorchSupported] = useState<boolean>(false);
  const [torchOn, setTorchOn] = useState<boolean>(false);
  const [liveQuality, setLiveQuality] = useState<LiveFrameQuality | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraCaptureInputRef = useRef<HTMLInputElement | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const userCancelledRef = useRef<boolean>(false);

  // Captured / uploaded image restoration state
  const [rawCapturedUrl, setRawCapturedUrl] = useState<string | null>(null);
  const [rotationDeg, setRotationDeg] = useState<0 | 90 | 180 | 270>(0);
  const [prepared, setPrepared] = useState<PreparedJathagamImages | null>(null);
  const [previewMode, setPreviewMode] = useState<'enhanced' | 'original'>('enhanced');
  const [isEnhancing, setIsEnhancing] = useState<boolean>(false);

  // Analysis & result state
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [analysisStep, setAnalysisStep] = useState<number>(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<JathagamScanResult | null>(null);
  const [chartTab, setChartTab] = useState<'rasi' | 'navamsam'>('rasi');
  const [selectedHouseKey, setSelectedHouseKey] = useState<SouthIndianHouseKey | null>(null);
  const [savedScans, setSavedScans] = useState<JathagamScanResult[]>(loadSavedScans);

  const availableStars = useMemo(() => {
    if (selectedRasiId === 'auto') return [];
    return getStarsForRasi(selectedRasiId);
  }, [selectedRasiId]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setVideoReady(false);
    setTorchOn(false);
    setTorchSupported(false);
    setLiveQuality(null);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (analyzeAbortRef.current) {
        userCancelledRef.current = true;
        analyzeAbortRef.current.abort();
        analyzeAbortRef.current = null;
      }
    };
  }, []);

  // Reliably bind active MediaStream AFTER React mounts <video> (fixes black-screen race condition)
  useEffect(() => {
    if (!cameraOpen || !streamRef.current || !videoRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore autoplay rejection; muted+playsInline handles mobile Safari/Chrome
      });
    }
  }, [cameraOpen, cameraSessionId]);

  // Real-time lighting & sharpness feedback while camera is open
  useEffect(() => {
    if (!cameraOpen) return;
    const timer = window.setInterval(() => {
      if (videoRef.current && videoRef.current.readyState >= 2 && videoRef.current.videoWidth > 0) {
        setVideoReady(true);
        const quality = evaluateLiveVideoQuality(videoRef.current);
        if (quality) setLiveQuality(quality);
      }
    }, 380);
    return () => window.clearInterval(timer);
  }, [cameraOpen]);

  // Step ticker while analyzing
  useEffect(() => {
    if (!isAnalyzing) {
      setAnalysisStep(0);
      return;
    }
    const timer = window.setInterval(() => {
      setAnalysisStep((prev) => (prev + 1) % 4);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isAnalyzing]);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      setCameraError(null);
      setAnalysisError(null);
      setVideoReady(false);

      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setCameraError(
          t(
            'இந்த உலாவியில் நேரடி கேமரா ஆதரவு இல்லை. கீழே உள்ள ‘போன் கேமரா / படம் பதிவேற்று’ பொத்தானைப் பயன்படுத்தவும்.',
            'Live in-page camera is unavailable here. Use the “Phone Camera” or “Upload Photo” button below.'
          )
        );
        return;
      }

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
            },
            audio: false,
          });
        } catch {
          // Fallback to basic video constraints for older Android / laptop webcams
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = stream;
        setFacingMode(mode);
        setCameraOpen(true);
        setCameraSessionId((id) => id + 1);

        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
          const caps = videoTrack.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
            focusMode?: string[];
          };
          setTorchSupported(Boolean(caps?.torch));
          // Enable continuous autofocus on mobile rear cameras for crisp Tamil text
          if (Array.isArray(caps?.focusMode) && caps.focusMode.includes('continuous')) {
            void videoTrack
              .applyConstraints({
                advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
              })
              .catch(() => {});
          }
        }
      } catch {
        setCameraError(
          t(
            'கேமரா அனுமதி கிடைக்கவில்லை அல்லது சாதனத்தில் கேமரா இல்லை. கீழே உள்ள போன் கேமரா அல்லது கேலரி மூலம் ஜாதகப் படத்தைப் பதிவேற்றலாம்.',
            'Camera permission was denied or unavailable. You can still take a photo with your phone camera or upload from gallery.'
          )
        );
      }
    },
    [facingMode, t]
  );

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      const next = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      onToast(t('பிளாஷ் ஒளி ஆதரவு இல்லை', 'Flashlight control unavailable'));
    }
  };

  const runRestoration = useCallback(
    async (dataUrl: string, nextRot: 0 | 90 | 180 | 270) => {
      setIsEnhancing(true);
      try {
        const img = await loadImageFromDataUrl(dataUrl);
        const result = await prepareJathagamScanImages(img, nextRot);
        setPrepared(result);
        setPreviewMode('enhanced');
      } catch {
        onToast(
          t(
            'படத்தை சுத்தப்படுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
            'Could not restore the image. Please try another photo.'
          )
        );
      } finally {
        setIsEnhancing(false);
      }
    },
    [onToast, t]
  );

  const handleCaptureFromCamera = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      onToast(
        t(
          'கேமரா தயாராகும் வரை ஒரு விநாடி காத்திருக்கவும்…',
          'Please wait a moment for the camera preview to load…'
        )
      );
      return;
    }
    triggerHaptic('medium');

    const snap = document.createElement('canvas');
    snap.width = video.videoWidth;
    snap.height = video.videoHeight;
    const ctx = snap.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, snap.width, snap.height);
    const dataUrl = snap.toDataURL('image/jpeg', 0.94);

    stopCamera();
    setRawCapturedUrl(dataUrl);
    setRotationDeg(0);
    setScanResult(null);
    setAnalysisError(null);
    await runRestoration(dataUrl, 0);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    triggerHaptic('light');
    stopCamera();
    setScanResult(null);
    setAnalysisError(null);

    setIsEnhancing(true);
    try {
      const img = await loadImageFromFile(file);
      const canvas = document.createElement('canvas');
      const maxRaw = 2000;
      const sc = Math.min(1, maxRaw / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1000) * sc));
      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1000) * sc));
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const rawUrl = canvas.toDataURL('image/jpeg', 0.94);
        setRawCapturedUrl(rawUrl);
        setRotationDeg(0);
        const restored = await prepareJathagamScanImages(canvas, 0);
        setPrepared(restored);
        setPreviewMode('enhanced');
      }
    } catch {
      onToast(
        t(
          'படத்தைப் படிக்க முடியவில்லை. JPG அல்லது PNG படத்தைத் தேர்ந்தெடுக்கவும்.',
          'Unable to read this image. Please select a JPG or PNG photo.'
        )
      );
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleRotate = async (delta: 90 | -90) => {
    if (!rawCapturedUrl) return;
    triggerHaptic('light');
    const nextRot = (((rotationDeg + delta) % 360) + 360) % 360 as 0 | 90 | 180 | 270;
    setRotationDeg(nextRot);
    await runRestoration(rawCapturedUrl, nextRot);
  };

  const handleCancelAnalyze = useCallback(() => {
    triggerHaptic('light');
    userCancelledRef.current = true;
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
      analyzeAbortRef.current = null;
    }
    setIsAnalyzing(false);
    setAnalysisError(null);
    onToast(t('ஸ்கேன் ரத்து செய்யப்பட்டது', 'Scan cancelled'));
  }, [onToast, t]);

  const handleAnalyzeJathagam = async () => {
    if (!prepared) return;
    triggerHaptic('medium');
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
    }
    userCancelledRef.current = false;
    setIsAnalyzing(true);
    setAnalysisError(null);

    const rasiMeta =
      selectedRasiId !== 'auto'
        ? RASI_LIST.find((r) => r.id === selectedRasiId)
        : undefined;
    const starMeta =
      selectedStarIndex !== 'auto'
        ? availableStars.find((s) => String(s.index) === selectedStarIndex)
        : undefined;

    const controller = new AbortController();
    analyzeAbortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 90_000);

    try {
      const response = await fetch('/api/jathagam/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          enhancedImageBase64: prepared.enhancedBase64,
          originalImageBase64: prepared.originalBase64,
          mimeType: prepared.mimeType,
          userName: personName.trim(),
          userRasiId: rasiMeta?.id || '',
          userRasiTa: rasiMeta?.nameTa || '',
          userRasiEn: rasiMeta?.nameEn || '',
          userNakshatramTa: starMeta?.nameTa || '',
          userNakshatramEn: starMeta?.nameEn || '',
          language: isEn ? 'en' : 'ta',
        }),
      });

      const rawText = await response.text();
      let data: { result?: JathagamScanResult; error?: string } = {};
      try {
        data = JSON.parse(rawText) as { result?: JathagamScanResult; error?: string };
      } catch {
        throw new Error(
          t(
            'சேவையகத்திலிருந்து எதிர்பாராத பதில் வந்தது. மீண்டும் முயற்சிக்கவும்.',
            'Unexpected server response while scanning. Please try again.'
          )
        );
      }

      if (!response.ok || !data.result) {
        throw new Error(
          data.error ||
            t(
              'ஜாதகத்தைப் பகுப்பாய்வு செய்ய முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
              'Could not analyze the Jathagam chart. Please try again.'
            )
        );
      }

      if (userCancelledRef.current) return;

      setScanResult(data.result);
      setChartTab('rasi');
      setSelectedHouseKey(null);
      setSavedScans((prev) => {
        const next = [data.result!, ...prev.filter((s) => s.id !== data.result!.id)].slice(0, 6);
        saveScansToStorage(next);
        return next;
      });
      onToast(
        t(
          `ஜாதகம் ${data.result.confidencePercent}% துல்லியத்துடன் பகுப்பாய்வு செய்யப்பட்டது`,
          `Jathagam analyzed with ${data.result.confidencePercent}% confidence`
        )
      );
    } catch (err) {
      if (userCancelledRef.current) {
        return;
      }
      const isTimeout = err instanceof DOMException && err.name === 'AbortError';
      const msg = isTimeout
        ? t(
            'பகுப்பாய்வு நேரம் முடிந்தது. தெளிவான வெளிச்சத்தில் மீண்டும் முயற்சிக்கவும்.',
            'Scan timed out. Please retry with a clear photo.'
          )
        : err instanceof Error
        ? err.message
        : t('இணைப்புப் பிழை ஏற்பட்டது', 'Connection error occurred');
      setAnalysisError(msg);
      onToast(
        t(
          'ஜாதக ஸ்கேன் தோல்வியடைந்தது. கீழே விவரம் காண்க.',
          'Jathagam scan failed. See details below.'
        )
      );
    } finally {
      window.clearTimeout(timeoutId);
      if (analyzeAbortRef.current === controller) {
        analyzeAbortRef.current = null;
      }
      setIsAnalyzing(false);
    }
  };

  const handleShareScannedPng = () => {
    if (!scanResult) return;
    const summaryText = isEn
      ? `Sithirai Tamil Calendar · Scanned Jathagam\n${scanResult.personNameEn} (${scanResult.rasiEn} · ${scanResult.nakshatramEn})\nLagnam: ${scanResult.lagnamEn}\n${scanResult.overallSummaryEn}`
      : `சித்திரை தமிழ் நாட்காட்டி · ஜாதக அறிக்கை\n${scanResult.personNameTa} (${scanResult.rasiTa} · ${scanResult.nakshatramTa})\nலக்னம்: ${scanResult.lagnamTa}\n${scanResult.overallSummaryTa}`;

    openShareImage({
      kind: 'jathagam',
      title: t('ஜாதக அறிக்கை', 'Jathagam Horoscope Report'),
      filenameBase: `jathagam-${scanResult.rasiId || 'chart'}`,
      fallbackText: summaryText,
      scan: scanResult,
    });
  };

  const handleResetScan = () => {
    triggerHaptic('light');
    setRawCapturedUrl(null);
    setPrepared(null);
    setScanResult(null);
    setAnalysisError(null);
    setRotationDeg(0);
    setSelectedHouseKey(null);
  };

  const activeChart: JathagamHousePlacement[] = useMemo(() => {
    if (!scanResult) return [];
    if (chartTab === 'navamsam' && scanResult.navamsamDetected && scanResult.navamsamChart.length === 12) {
      return scanResult.navamsamChart;
    }
    return scanResult.rasiChart;
  }, [scanResult, chartTab]);

  const placementMap = useMemo(() => {
    const map = new Map<SouthIndianHouseKey, JathagamHousePlacement>();
    activeChart.forEach((h) => map.set(h.houseKey, h));
    return map;
  }, [activeChart]);

  const analysisSteps = isEn
    ? [
        'Restoring folded & stained paper contrast…',
        'Detecting South Indian 4×4 Rasi Kattam houses…',
        'Verifying all 9 planets & Lagnam against astronomical rules…',
        'Generating personalized Tamil & English horoscope reading…',
      ]
    : [
        'மங்கலான / கறையுள்ள ஜாதகத் தாள் சுத்தப்படுத்தப்படுகிறது…',
        'தென்னிந்திய 12 ராசி கட்டங்கள் அடையாளம் காணப்படுகின்றன…',
        'நவக்கிரக நிலைகள் & லக்னம் துல்லியமாகச் சரிபார்க்கப்படுகின்றன…',
        'உங்கள் முழு ஜாதகப் பலன்கள் & யோகங்கள் தயாராகின்றன…',
      ];

  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';

  return (
    <div className="space-y-4 w-full max-w-full overflow-x-hidden">
      {/* Header & User Identity Anchor Card */}
      <section
        className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3.5 sm:p-6 space-y-4`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
              <JathagamScanRealisticIcon className="w-6 h-6 sm:w-7 sm:h-7" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
                {t('ஜாதகம் ஸ்கேன்', 'Scan Jathagam')}
              </h2>
              <p className="text-[11px] sm:text-sm text-[#B8ABA0] dark:text-stone-600 leading-snug break-words">
                {t(
                  'பழைய, கையெழுத்து அல்லது மங்கலான ஜாதகப் பக்கத்தை ஸ்கேன் செய்து 95%+ துல்லியமான ராசி கட்டம் & பலன்களைப் பெறுங்கள்',
                  'Scan old, faded, crumpled, or handwritten Jathagam pages for 95%+ accurate Rasi chart & horoscope insights'
                )}
              </p>
            </div>
          </div>

          {scanResult && (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto sm:shrink-0 min-w-0 max-w-full">
              <button
                type="button"
                onClick={handleShareScannedPng}
                className="min-h-[38px] max-w-full overflow-hidden px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{t('PNG பகிர்', 'Share PNG')}</span>
              </button>
              <button
                type="button"
                onClick={handleResetScan}
                className="min-h-[38px] max-w-full overflow-hidden px-3 py-1.5 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[#F8F4EE] dark:text-[#14110E] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('புதிய ஸ்கேன்', 'New Scan')}</span>
              </button>
            </div>
          )}
        </div>

        {/* Name + Rasi + Nakshatram Anchor Inputs */}
        <div className="w-full max-w-full overflow-hidden rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
            <span className="text-[11px] sm:text-xs font-bold text-[#F59E0B] dark:text-[#6B0F1A] inline-flex items-start gap-1.5 min-w-0 break-words leading-snug">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="min-w-0 break-words">
                {t(
                  'பெயர், ராசி & நட்சத்திர விவரம் (95%+ துல்லிய சரிபார்ப்பு)',
                  'Name, Rasi & Nakshatram (95%+ Cross-Verification)'
                )}
              </span>
            </span>
            <span className="text-[10.5px] sm:text-[11px] text-[#B8ABA0] dark:text-stone-500 break-words leading-snug">
              {t('விருப்பம் · மங்கலான கையெழுத்தைத் துல்லியமாக்கும்', 'Optional · Anchors Moon sign on messy papers')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full min-w-0">
            <div className="space-y-1 min-w-0">
              <label
                htmlFor="jathagam-person-name"
                className="block text-[11px] font-semibold text-[#DCD4CA] dark:text-stone-700 truncate"
              >
                {t('பெயர்', 'Full Name')}
              </label>
              <input
                id="jathagam-person-name"
                type="text"
                value={personName}
                onChange={(e) => setPersonName(e.target.value)}
                placeholder={t('பெயரை உள்ளிடவும்', 'Enter name')}
                className="w-full min-w-0 max-w-full box-border min-h-[40px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] placeholder:text-stone-500 dark:placeholder:text-stone-400 px-3 py-2 text-xs sm:text-sm shadow-sm focus:outline-none"
              />
            </div>

            <div className="space-y-1 min-w-0">
              <label
                htmlFor="jathagam-rasi"
                className="block text-[11px] font-semibold text-[#DCD4CA] dark:text-stone-700 truncate"
              >
                {t('ராசி (சந்திர ராசி)', 'Rasi (Moon Sign)')}
              </label>
              <select
                id="jathagam-rasi"
                value={selectedRasiId}
                onChange={(e) => {
                  setSelectedRasiId(e.target.value);
                  setSelectedStarIndex('auto');
                }}
                className="w-full min-w-0 max-w-full box-border min-h-[40px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] px-2.5 py-2 text-xs sm:text-sm font-medium shadow-sm truncate focus:outline-none"
              >
                <option value="auto">
                  {t('ஜாதகத்திலிருந்து தானாகக் கண்டறி', 'Auto-detect from chart')}
                </option>
                {RASI_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.symbol} {isEn ? r.nameEn : r.nameTa}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1 min-w-0">
              <label
                htmlFor="jathagam-star"
                className="block text-[11px] font-semibold text-[#DCD4CA] dark:text-stone-700 truncate"
              >
                {t('நட்சத்திரம்', 'Nakshatram (Star)')}
              </label>
              <select
                id="jathagam-star"
                value={selectedStarIndex}
                disabled={selectedRasiId === 'auto'}
                onChange={(e) => setSelectedStarIndex(e.target.value)}
                className="w-full min-w-0 max-w-full box-border min-h-[40px] rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] disabled:opacity-55 px-2.5 py-2 text-xs sm:text-sm font-medium shadow-sm truncate focus:outline-none"
              >
                <option value="auto">
                  {selectedRasiId === 'auto'
                    ? t('முதலில் ராசி தேர்வு / தானாகக் கண்டறி', 'Select Rasi first / Auto-detect')
                    : t('தானாகக் கண்டறி', 'Auto-detect from chart')}
                </option>
                {availableStars.map((s) => (
                  <option key={s.index} value={String(s.index)}>
                    {isEn ? s.nameEn : s.nameTa}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Camera & Upload Controls */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileSelected(e)}
          className="hidden"
        />
        <input
          ref={cameraCaptureInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFileSelected(e)}
          className="hidden"
        />

        {!cameraOpen && !prepared && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full min-w-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                void startCamera('environment');
              }}
              className="w-full min-w-0 max-w-full overflow-hidden min-h-[52px] px-3 sm:px-4 py-3 rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white font-bold text-xs sm:text-sm leading-snug text-center inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
              <span className="break-words">{t('கேமராவில் ஜாதகம் ஸ்கேன் செய்', 'Scan Jathagam with Camera')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                fileInputRef.current?.click();
              }}
              className="w-full min-w-0 max-w-full overflow-hidden min-h-[52px] px-3 sm:px-4 py-3 rounded-2xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[#F8F4EE] dark:text-[#14110E] font-bold text-xs sm:text-sm leading-snug text-center inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-[#F59E0B] dark:text-amber-700 shrink-0" />
              <span className="break-words">{t('ஜாதகப் படம் பதிவேற்று (கேலரி)', 'Upload Jathagam Photo')}</span>
            </button>
          </div>
        )}

        {cameraError && (
          <div className="rounded-xl bg-rose-950/60 dark:bg-rose-50 text-rose-200 dark:text-rose-800 px-3.5 py-2.5 text-xs space-y-2">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{cameraError}</span>
            </div>
            <div className="flex flex-wrap gap-2 pl-6">
              <button
                type="button"
                onClick={() => cameraCaptureInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{t('போன் கேமரா திற', 'Open Phone Camera')}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-white/15 dark:bg-rose-200/70 text-rose-100 dark:text-rose-900 font-bold text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{t('கேலரி தேர்வு', 'Choose from Gallery')}</span>
              </button>
            </div>
          </div>
        )}

        {/* LIVE CAMERA SCANNER WITH SOUTH INDIAN 4x4 ALIGNMENT FRAME */}
        {cameraOpen && (
          <div className="rounded-2xl overflow-hidden bg-black relative shadow-2xl">
            <div className="relative aspect-[3/4] sm:aspect-[4/3] max-h-[68vh] w-full overflow-hidden bg-black">
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                onLoadedMetadata={() => setVideoReady(true)}
                onPlaying={() => setVideoReady(true)}
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />
              {!videoReady && (
                <div className="absolute inset-0 bg-black/80 flex items-center justify-center text-amber-200 text-xs font-bold gap-2 z-10">
                  <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-amber-400 animate-spin" />
                  <span>{t('கேமரா தொடங்கப்படுகிறது…', 'Starting camera…')}</span>
                </div>
              )}

              {/* Live South Indian 4x4 Rasi Kattam Guide Frame */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center p-5 sm:p-8">
                <div className="relative w-full max-w-[340px] aspect-square border-2 border-[#F59E0B]/85 rounded-xl shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
                  {/* Corner Brackets */}
                  <span className="absolute -top-1 -left-1 w-7 h-7 border-t-4 border-l-4 border-amber-300 rounded-tl-lg" />
                  <span className="absolute -top-1 -right-1 w-7 h-7 border-t-4 border-r-4 border-amber-300 rounded-tr-lg" />
                  <span className="absolute -bottom-1 -left-1 w-7 h-7 border-b-4 border-l-4 border-amber-300 rounded-bl-lg" />
                  <span className="absolute -bottom-1 -right-1 w-7 h-7 border-b-4 border-r-4 border-amber-300 rounded-br-lg" />

                  {/* Faint 4x4 Perimeter Guide Lines matching South Indian Rasi Kattam */}
                  <div className="absolute inset-0 grid grid-cols-4 grid-rows-4">
                    {Array.from({ length: 16 }).map((_, idx) => {
                      const r = Math.floor(idx / 4);
                      const c = idx % 4;
                      const isCenter = (r === 1 || r === 2) && (c === 1 || c === 2);
                      return (
                        <div
                          key={idx}
                          className={
                            isCenter
                              ? 'border-transparent'
                              : 'border border-amber-300/35'
                          }
                        />
                      );
                    })}
                  </div>

                  {/* Center Hint */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="px-2.5 py-1 rounded-lg bg-black/60 text-amber-200 text-[11px] font-bold tracking-wide">
                      {t('ராசி கட்டத்தை உள்ளே வைக்கவும்', 'Align Rasi Chart Here')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top Live Quality Indicator Pill */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 min-w-0">
                <div
                  className={`min-w-0 max-w-[calc(100%-44px)] px-2.5 sm:px-3 py-1.5 rounded-full text-[10px] sm:text-[11px] font-bold backdrop-blur-md inline-flex items-center gap-1.5 shadow-md overflow-hidden ${
                    liveQuality?.status === 'ready'
                      ? 'bg-emerald-600/90 text-white'
                      : liveQuality?.status === 'too-dark'
                      ? 'bg-rose-600/90 text-white'
                      : 'bg-amber-600/90 text-white'
                  }`}
                >
                  <ScanLine className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {liveQuality?.status === 'too-dark'
                      ? t('ஒளி குறைவு · வெளிச்சத்தில் பிடிக்கவும்', 'Low light · Move to brighter light')
                      : liveQuality?.status === 'too-bright'
                      ? t('அதிக பிரதிபலிப்பு · கோணத்தை மாற்றவும்', 'Glare detected · Tilt slightly')
                      : liveQuality?.status === 'blurry'
                      ? t('கையை நிலையாகப் பிடிக்கவும்…', 'Hold steady to sharpen…')
                      : t('தெளிவான காட்சி · படம் எடுக்கத் தயார்', 'Clear focus · Ready to capture')}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={stopCamera}
                  aria-label={t('கேமரா மூடு', 'Close camera')}
                  className="w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Camera Controls Bar */}
            <div className="bg-[#171411] px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {torchSupported && (
                  <button
                    type="button"
                    onClick={() => void handleToggleTorch()}
                    className={`min-h-[40px] px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                      torchOn
                        ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                        : 'bg-[#24201C] text-[#DCD4CA]'
                    }`}
                  >
                    <Flashlight className="w-4 h-4" />
                    <span>{t('ஒளி', 'Flash')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void startCamera(facingMode === 'environment' ? 'user' : 'environment')
                  }
                  className="min-h-[40px] px-3 rounded-xl bg-[#24201C] hover:bg-[#312B26] text-[#DCD4CA] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SwitchCamera className="w-4 h-4" />
                  <span className="hidden sm:inline">{t('கேமரா மாற்று', 'Flip')}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={!videoReady}
                onClick={() => void handleCaptureFromCamera()}
                className="min-h-[46px] px-6 py-2.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-55 text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-lg cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{t('படம் எடு', 'Capture Page')}</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-3 rounded-xl bg-[#24201C] hover:bg-[#312B26] text-[#DCD4CA] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">{t('கேலரி', 'Gallery')}</span>
              </button>
            </div>
          </div>
        )}

        {/* CAPTURED PHOTO + AUTO-CLEAN RESTORATION PREVIEW */}
        {prepared && !cameraOpen && (
          <div className="w-full max-w-full overflow-hidden rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
              <div className="inline-flex max-w-full overflow-hidden rounded-xl bg-[#171411] dark:bg-white p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setPreviewMode('enhanced')}
                  className={`min-w-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                    previewMode === 'enhanced'
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'text-[#DCD4CA] dark:text-stone-700'
                  }`}
                >
                  <span className="truncate">{t('சுத்தப்படுத்திய ஸ்கேன்', 'Auto-Cleaned Scan')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('original')}
                  className={`min-w-0 px-2.5 sm:px-3 py-1.5 rounded-lg text-[10.5px] sm:text-xs font-bold inline-flex items-center gap-1 transition-all cursor-pointer ${
                    previewMode === 'original'
                      ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-sm'
                      : 'text-[#DCD4CA] dark:text-stone-700'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t('அசல் படம்', 'Original')}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                <button
                  type="button"
                  disabled={isEnhancing || isAnalyzing}
                  onClick={() => void handleRotate(-90)}
                  title={t('இடதுபுறம் சுழற்று', 'Rotate Left')}
                  className="w-9 h-9 rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] flex items-center justify-center shadow-sm hover:text-[#F59E0B] shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={isEnhancing || isAnalyzing}
                  onClick={() => void handleRotate(90)}
                  title={t('வலதுபுறம் சுழற்று', 'Rotate Right')}
                  className="w-9 h-9 rounded-xl bg-[#171411] dark:bg-white text-[#F8F4EE] dark:text-[#14110E] flex items-center justify-center shadow-sm hover:text-[#F59E0B] shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => void startCamera('environment')}
                  className="h-9 px-2.5 rounded-xl bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t('மீண்டும் எடு', 'Retake')}</span>
                </button>
                <button
                  type="button"
                  disabled={isAnalyzing}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-2.5 rounded-xl bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700 text-[11px] sm:text-xs font-semibold inline-flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{t('மாற்று', 'Change')}</span>
                </button>
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-black/40 dark:bg-stone-200 max-h-[380px] flex items-center justify-center">
              <img
                src={
                  previewMode === 'enhanced'
                    ? prepared.enhancedDataUrl
                    : prepared.originalDataUrl
                }
                alt={t('ஸ்கேன் செய்யப்பட்ட ஜாதகம்', 'Scanned Jathagam page')}
                className="max-h-[380px] w-auto object-contain"
              />
              {isEnhancing && (
                <div className="absolute inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center text-white text-xs font-bold gap-2 px-3 text-center">
                  <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-amber-400 animate-spin shrink-0" />
                  <span>{t('தாள் சுத்தப்படுத்தப்படுகிறது…', 'Restoring paper clarity…')}</span>
                </div>
              )}
            </div>

            <p className="text-[11px] text-[#B8ABA0] dark:text-stone-600 leading-snug break-words">
              {t(
                'பழைய கறை, நிழல், மடிப்புகளை நீக்கிய சுத்தமான ஸ்கேன் மற்றும் அசல் வண்ணப் படம் இரண்டும் சேர்த்து பகுப்பாய்வு செய்யப்படும்.',
                'Both the stain/shadow-cleaned scan and original color image are cross-checked together for maximum accuracy.'
              )}
            </p>

            {analysisError && (
              <div className="w-full max-w-full overflow-hidden rounded-xl bg-rose-950/60 dark:bg-rose-50 text-rose-200 dark:text-rose-800 px-3 py-2.5 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span className="min-w-0 break-words leading-snug">{analysisError}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch gap-2.5 w-full min-w-0">
              <button
                type="button"
                disabled={isEnhancing || isAnalyzing}
                onClick={() => void handleAnalyzeJathagam()}
                className="flex-1 w-full min-w-0 max-w-full overflow-hidden min-h-[48px] px-3 sm:px-4 py-3 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-65 text-white font-extrabold text-xs sm:text-sm leading-snug text-center inline-flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <div className="w-4 h-4 rounded-full border-2 border-white/35 border-t-white animate-spin shrink-0" />
                    <span className="truncate">{analysisSteps[analysisStep]}</span>
                  </>
                ) : (
                  <>
                    <ScanLine className="w-4 h-4 shrink-0" />
                    <span className="break-words">
                      {scanResult
                        ? t('மீண்டும் ஜாதகத்தை ஆராய்க', 'Re-Analyze Jathagam')
                        : t('ஜாதகத்தை ஆராய்ந்து பலன் காண்க', 'Analyze Jathagam & Show Horoscope')}
                    </span>
                  </>
                )}
              </button>

              {isAnalyzing && (
                <button
                  type="button"
                  onClick={handleCancelAnalyze}
                  className="sm:w-auto min-w-0 max-w-full overflow-hidden min-h-[48px] px-4 sm:px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span className="truncate">{t('ரத்து செய்', 'Cancel')}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* SCANNED HOROSCOPE REPORT & INTERACTIVE SOUTH INDIAN CHART */}
      {scanResult && (
        <div className="space-y-4">
          {/* Identity & Accuracy Banner */}
          <section
            className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3.5 sm:p-6 space-y-4`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-white/10 dark:border-stone-200 min-w-0">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h3 className="text-base sm:text-xl font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] break-words">
                    {isEn ? scanResult.personNameEn : scanResult.personNameTa}
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 dark:bg-emerald-100 dark:text-emerald-800 text-[10.5px] sm:text-[11px] font-bold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {scanResult.confidencePercent}% {t('துல்லியம்', 'Match')}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#DCD4CA] dark:text-stone-700 font-medium break-words">
                  {isEn
                    ? `${scanResult.rasiEn} · ${scanResult.nakshatramEn}${scanResult.padam ? ` (Padam ${scanResult.padam})` : ''} · Lagnam: ${scanResult.lagnamEn}`
                    : `${scanResult.rasiTa} · ${scanResult.nakshatramTa}${scanResult.padam ? ` (பாதம் ${scanResult.padam})` : ''} · லக்னம்: ${scanResult.lagnamTa}`}
                </p>
                {(scanResult.birthDateText || scanResult.birthTimeText || scanResult.birthPlaceText) && (
                  <p className="text-[11px] sm:text-xs text-[#B8ABA0] dark:text-stone-500 break-words">
                    {[scanResult.birthDateText, scanResult.birthTimeText, scanResult.birthPlaceText]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleShareScannedPng}
                className="min-h-[38px] max-w-full overflow-hidden px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-all cursor-pointer shrink-0"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t('ஜாதகம் பகிர் (PNG)', 'Share Report (PNG)')}</span>
              </button>
            </div>

            {/* Paper restoration note + Dasa balance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full min-w-0">
              <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3">
                <div className="text-[11px] font-bold text-[#F59E0B] dark:text-amber-700 mb-0.5">
                  {t('திசை இருப்பு / காலம்', 'Dasa Balance')}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-[#F8F4EE] dark:text-[#14110E] break-words">
                  {(isEn ? scanResult.dasaBalanceEn : scanResult.dasaBalanceTa) || '—'}
                </div>
              </div>
              <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3">
                <div className="text-[11px] font-bold text-emerald-400 dark:text-emerald-700 mb-0.5">
                  {t('ஸ்கேன் தாள் நிலை', 'Scan Paper Quality')}
                </div>
                <div className="text-xs text-[#DCD4CA] dark:text-stone-700 leading-snug break-words">
                  {isEn ? scanResult.paperConditionNoteEn : scanResult.paperConditionNoteTa}
                </div>
              </div>
            </div>

            {/* Interactive Digital South Indian 4x4 Rasi Mandalam */}
            <div className="space-y-3 w-full min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                <h4 className="text-sm sm:text-base font-extrabold break-words">
                  {t('தென்னிந்திய ராசி மண்டலம்', 'South Indian Rasi Mandalam')}
                </h4>
                {scanResult.navamsamDetected && (
                  <div className="inline-flex max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => setChartTab('rasi')}
                      className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                        chartTab === 'rasi'
                          ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                          : 'text-[#DCD4CA] dark:text-stone-700'
                      }`}
                    >
                      {t('ராசி கட்டம்', 'Rasi Chart')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartTab('navamsam')}
                      className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                        chartTab === 'navamsam'
                          ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                          : 'text-[#DCD4CA] dark:text-stone-700'
                      }`}
                    >
                      {t('நவாம்சம்', 'Navamsam')}
                    </button>
                  </div>
                )}
              </div>

              {/* 4x4 South Indian Grid */}
              <div className="mx-auto w-full max-w-[540px] rounded-2xl overflow-hidden border-2 border-[#D97706]/80 dark:border-[#6B0F1A] bg-[#24201C] dark:bg-[#FFFDF8] shadow-md">
                <div className="grid grid-cols-4 grid-rows-4 w-full min-w-0">
                  {/* Render the 12 perimeter houses positioned explicitly by gridRow & gridCol */}
                  {SOUTH_INDIAN_HOUSES.map((house) => {
                    const placed = placementMap.get(house.key);
                    const isLagnam = Boolean(placed?.isLagnam);
                    const isMoonHouse = scanResult.rasiId === house.key && chartTab === 'rasi';
                    const isSelected = selectedHouseKey === house.key;
                    const planets = isEn
                      ? placed?.planetsEn ?? []
                      : placed?.planetsTa ?? [];

                    return (
                      <button
                        key={house.key}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSelectedHouseKey(isSelected ? null : house.key);
                        }}
                        style={{
                          gridRowStart: house.gridRow,
                          gridColumnStart: house.gridCol,
                        }}
                        className={`relative min-w-0 overflow-hidden min-h-[78px] sm:min-h-[104px] p-1 sm:p-2 border border-amber-500/25 dark:border-[#6B0F1A]/30 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#F59E0B]/20 dark:bg-amber-100'
                            : isLagnam
                            ? 'bg-amber-500/12 dark:bg-amber-50/90'
                            : 'bg-[#1D1916] hover:bg-[#2A241F] dark:bg-white dark:hover:bg-[#FAF6EF]'
                        }`}
                      >
                        {/* Traditional diagonal corner lines for Lagnam */}
                        {isLagnam && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 left-0 w-3.5 h-3.5 border-r-2 border-b-2 border-[#F59E0B] rounded-br-sm opacity-90"
                          />
                        )}

                        <div className="flex items-center justify-between gap-0.5 w-full min-w-0">
                          <span className="text-[8.5px] sm:text-[10px] font-bold text-[#B8ABA0] dark:text-stone-500 truncate min-w-0">
                            {isEn ? house.nameEn : house.nameTa}
                          </span>
                          {isMoonHouse && (
                            <span className="text-[9px] font-bold text-emerald-400 dark:text-emerald-700 shrink-0">
                              ☾
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-0.5 sm:gap-1 my-auto py-0.5 w-full min-w-0">
                          {isLagnam && (
                            <span className="px-1 py-0.5 rounded bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white text-[8.5px] sm:text-[10px] font-extrabold leading-none shrink-0">
                              {t('லக்', 'Lag')}
                            </span>
                          )}
                          {planets
                            .filter((p) => !/^(லக்|லக்னம்|lagnam|asc)$/i.test(p.trim()))
                            .map((planet, idx) => (
                              <span
                                key={`${house.key}-${idx}`}
                                className="text-[9px] sm:text-[11px] font-bold text-[#FDE68A] dark:text-[#6B0F1A] leading-tight break-words max-w-full"
                              >
                                {planet}
                              </span>
                            ))}
                        </div>

                        <span className="text-[8px] sm:text-[9.5px] text-stone-500 dark:text-stone-400 truncate w-full block">
                          {isEn ? house.lordEn : house.lordTa}
                        </span>
                      </button>
                    );
                  })}

                  {/* Center 2x2 Mandala Box */}
                  <div
                    style={{
                      gridRow: '2 / span 2',
                      gridColumn: '2 / span 2',
                    }}
                    className="min-w-0 overflow-hidden p-1.5 sm:p-4 flex flex-col items-center justify-center text-center bg-[#171411] dark:bg-[#FFF8F0] border border-amber-500/30 dark:border-[#6B0F1A]/35"
                  >
                    <div className="text-[11px] sm:text-base font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] leading-tight break-words w-full">
                      {chartTab === 'navamsam'
                        ? t('நவாம்சம்', 'Navamsam')
                        : t('ராசி மண்டலம்', 'Rasi Mandalam')}
                    </div>
                    <div className="text-[10px] sm:text-xs font-bold text-[#F8F4EE] dark:text-[#14110E] mt-1 line-clamp-1 w-full">
                      {isEn ? scanResult.personNameEn : scanResult.personNameTa}
                    </div>
                    <div className="text-[9px] sm:text-[11px] text-[#B8ABA0] dark:text-stone-600 mt-0.5 break-words w-full leading-tight">
                      {isEn ? scanResult.rasiEn : scanResult.rasiTa} ·{' '}
                      {isEn ? scanResult.nakshatramEn : scanResult.nakshatramTa}
                    </div>
                    <div className="text-[9px] sm:text-[10px] text-amber-400 dark:text-amber-700 font-semibold mt-1 break-words w-full leading-tight">
                      {t('லக்னம்:', 'Lagnam:')} {isEn ? scanResult.lagnamEn : scanResult.lagnamTa}
                    </div>
                  </div>
                </div>
              </div>

              {/* Selected House Quick Inspector */}
              {selectedHouseKey && (() => {
                const houseMeta = SOUTH_INDIAN_HOUSES.find((h) => h.key === selectedHouseKey);
                const placed = placementMap.get(selectedHouseKey);
                if (!houseMeta) return null;
                const planets = isEn ? placed?.planetsEn ?? [] : placed?.planetsTa ?? [];
                return (
                  <div className="mx-auto max-w-[540px] rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-extrabold text-[#F59E0B] dark:text-[#6B0F1A]">
                        {houseMeta.symbol} {isEn ? houseMeta.nameEn : houseMeta.nameTa}
                      </span>{' '}
                      <span className="text-[#B8ABA0] dark:text-stone-600">
                        ({t('அதிபதி', 'Lord')}: {isEn ? houseMeta.lordEn : houseMeta.lordTa})
                      </span>
                    </div>
                    <div className="font-semibold text-[#F8F4EE] dark:text-[#14110E]">
                      {planets.length > 0
                        ? planets.join(', ')
                        : t('கிரகங்கள் இல்லை', 'No planets seated')}
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>

          {/* Detailed Horoscope Reading Cards */}
          <section
            className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3.5 sm:p-6 space-y-4`}
          >
            <div className="w-full max-w-full overflow-hidden rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-4 space-y-1.5">
              <h4 className="text-sm font-extrabold text-[#F59E0B] dark:text-[#6B0F1A]">
                {t('முழு ஜாதகப் பலன்', 'Overall Horoscope Summary')}
              </h4>
              <p className="text-xs sm:text-sm leading-relaxed text-[#E7DFD5] dark:text-stone-800 break-words">
                {isEn ? scanResult.overallSummaryEn : scanResult.overallSummaryTa}
              </p>
            </div>

            {/* Active Yogas */}
            {scanResult.yogas.length > 0 && (
              <div className="space-y-2.5 min-w-0">
                <h4 className="text-sm font-extrabold">
                  {t('ஜாதகத்தில் உள்ள யோகங்கள்', 'Active Vedic Yogas Detected')}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full min-w-0">
                  {scanResult.yogas.map((yoga, idx) => (
                    <div
                      key={`${yoga.nameEn}-${idx}`}
                      className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5 min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-[#F59E0B] dark:text-[#6B0F1A] break-words min-w-0">
                          ★ {isEn ? yoga.nameEn : yoga.nameTa}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                            yoga.status === 'strong'
                              ? 'bg-emerald-500/20 text-emerald-300 dark:bg-emerald-100 dark:text-emerald-800'
                              : 'bg-amber-500/20 text-amber-300 dark:bg-amber-100 dark:text-amber-800'
                          }`}
                        >
                          {yoga.status === 'strong'
                            ? t('வலிமையானது', 'Strong')
                            : yoga.status === 'moderate'
                            ? t('நடுத்தரம்', 'Moderate')
                            : t('மென்மையானது', 'Mild')}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                        {isEn ? yoga.descriptionEn : yoga.descriptionTa}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4 Life Pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full min-w-0">
              <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-1">
                <h5 className="text-xs font-extrabold text-emerald-400 dark:text-emerald-700 break-words">
                  {t('குணநலன்கள் & பலம்', 'Personality & Strengths')}
                </h5>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                  {isEn ? scanResult.personalityEn : scanResult.personalityTa}
                </p>
              </div>

              <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-1">
                <h5 className="text-xs font-extrabold text-[#F59E0B] dark:text-amber-700 break-words">
                  {t('தொழில் & பொருளாதாரம்', 'Career & Finance')}
                </h5>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                  {isEn ? scanResult.careerFinanceEn : scanResult.careerFinanceTa}
                </p>
              </div>

              <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-1">
                <h5 className="text-xs font-extrabold text-sky-400 dark:text-sky-700 break-words">
                  {t('திருமணம் & குடும்ப வாழ்க்கை', 'Marriage & Family')}
                </h5>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                  {isEn ? scanResult.marriageFamilyEn : scanResult.marriageFamilyTa}
                </p>
              </div>

              <div className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-1">
                <h5 className="text-xs font-extrabold text-rose-400 dark:text-rose-700 break-words">
                  {t('ஆரோக்கியம் & தோஷப் பரிசீலனை', 'Health & Dosham Check')}
                </h5>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#DCD4CA] dark:text-stone-700 break-words">
                  {isEn
                    ? `${scanResult.healthEn} ${scanResult.doshamCheckEn}`
                    : `${scanResult.healthTa} ${scanResult.doshamCheckTa}`}
                </p>
              </div>
            </div>

            {/* Lucky Attributes Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 w-full min-w-0">
              {[
                { label: t('தெய்வம்', 'Deity'), value: isEn ? scanResult.luckyDeityEn : scanResult.luckyDeityTa },
                { label: t('அதிர்ஷ்ட நாள்', 'Lucky Day'), value: isEn ? scanResult.luckyDayEn : scanResult.luckyDayTa },
                { label: t('நிறம்', 'Color'), value: isEn ? scanResult.luckyColorEn : scanResult.luckyColorTa },
                { label: t('எண்', 'Number'), value: scanResult.luckyNumber },
                { label: t('ரத்தினம்', 'Gemstone'), value: isEn ? scanResult.luckyGemEn : scanResult.luckyGemTa },
              ].map((attr) => (
                <div
                  key={attr.label}
                  className="min-w-0 max-w-full overflow-hidden rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-2.5 text-center"
                >
                  <div className="text-[10px] font-bold text-[#B8ABA0] dark:text-stone-500 truncate">
                    {attr.label}
                  </div>
                  <div className="text-[11px] sm:text-xs font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] mt-0.5 break-words leading-snug">
                    {attr.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Traditional Remedies */}
            {scanResult.remediesTa.length > 0 && (
              <div className="w-full max-w-full overflow-hidden rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-4 space-y-2">
                <h4 className="text-xs sm:text-sm font-extrabold text-[#F59E0B] dark:text-[#6B0F1A] break-words">
                  {t('பரிந்துரைக்கப்படும் பரிகாரம் & வழிபாடு', 'Recommended Remedies & Temple Worship')}
                </h4>
                <ul className="space-y-1.5 text-xs sm:text-[13px] text-[#DCD4CA] dark:text-stone-700">
                  {(isEn ? scanResult.remediesEn : scanResult.remediesTa).map((rem, i) => (
                    <li key={i} className="flex items-start gap-2 leading-relaxed min-w-0">
                      <span className="text-[#F59E0B] font-bold shrink-0">•</span>
                      <span className="min-w-0 break-words">{rem}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Recent Scanned Jathagams History */}
      {savedScans.length > 0 && (
        <section
          className={`${cardRadius} w-full max-w-full overflow-hidden bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg p-3.5 sm:p-5 space-y-3`}
        >
          <div className="flex items-center justify-between gap-2 min-w-0">
            <h3 className="text-sm font-extrabold truncate">
              {t('சேமிக்கப்பட்ட ஜாதக ஸ்கேன்கள்', 'Recent Scanned Jathagams')}
            </h3>
            <span className="text-[11px] text-[#B8ABA0] dark:text-stone-500 shrink-0">
              {savedScans.length} / 6
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 w-full min-w-0">
            {savedScans.map((item) => (
              <div
                key={item.id}
                className={`min-w-0 max-w-full overflow-hidden rounded-xl p-3 flex items-center justify-between gap-2 transition-colors ${
                  scanResult?.id === item.id
                    ? 'bg-[#2C251F] dark:bg-amber-50'
                    : 'bg-[#24201C] dark:bg-[#F3F1ED]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setScanResult(item);
                    setChartTab('rasi');
                    setSelectedHouseKey(null);
                  }}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <div className="text-xs font-bold text-[#F8F4EE] dark:text-[#14110E] truncate">
                    {isEn ? item.personNameEn : item.personNameTa}
                  </div>
                  <div className="text-[11px] text-[#B8ABA0] dark:text-stone-600 truncate">
                    {isEn
                      ? `${item.rasiEn} · ${item.nakshatramEn} (${item.confidencePercent}%)`
                      : `${item.rasiTa} · ${item.nakshatramTa} (${item.confidencePercent}%)`}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setSavedScans((prev) => {
                      const next = prev.filter((s) => s.id !== item.id);
                      saveScansToStorage(next);
                      return next;
                    });
                    if (scanResult?.id === item.id) setScanResult(null);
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
