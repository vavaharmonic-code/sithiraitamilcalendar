import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Copy,
  LocateFixed,
  Lock,
  MapPin,
  Maximize2,
  Minimize2,
  Plus,
  RefreshCw,
  RotateCcw,
  Ruler,
  Save,
  Trash2,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { triggerHaptic } from '../utils/haptics';
import { AlaveeduRealisticIcon } from './RealisticIcons';

interface AlaveeduMeasurementViewProps {
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast?: (msg: string) => void;
}

type MeasureMode = 'camera' | 'gps';
type CameraStep = 'capture' | 'calibrate' | 'measure';
type MeasureUnit = 'ft' | 'in' | 'cm' | 'm';
type CalibrationKind = 'reference' | 'distance';
type SegmentKey = 'width' | 'height' | 'depth';

/** Normalized coordinates (0..1) relative to the captured photo's natural dimensions */
interface ImgPoint {
  u: number;
  v: number;
}

interface MeasureSegment {
  p1: ImgPoint;
  p2: ImgPoint;
}

interface DragState {
  target: 'ref' | SegmentKey;
  end: 0 | 1;
}

interface GpsCorner {
  id: string;
  lat: number;
  lng: number;
  accuracy: number;
}

interface SavedMeasurement {
  id: string;
  mode: MeasureMode;
  label: string;
  widthFt: number;
  heightFt?: number;
  depthFt?: number;
  areaSqFt?: number;
  volumeCuFt?: number;
  perimeterFt?: number;
  cents?: number;
  grounds?: number;
  calibrated?: boolean;
  createdAt: string;
}

const STORAGE_KEY = 'sithirai_alaveedu_saved_v1';
const FEET_PER_METER = 3.280839895;
const METERS_PER_FOOT = 0.3048;
const INCHES_PER_FOOT = 12;
const CM_PER_FOOT = 30.48;
const SQFT_PER_SQM = 10.7639104167;
const SQIN_PER_SQFT = 144;
const SQCM_PER_SQFT = 929.0304;
const LITERS_PER_CUFT = 28.316846592;
const EARTH_RADIUS_M = 6371008.8;
const STANDARD_LONG_EDGE_FOV_DEG = 66;

const DISPLAY_UNITS: { id: MeasureUnit; labelTa: string; labelEn: string }[] = [
  { id: 'cm', labelTa: 'செ.மீ (cm)', labelEn: 'cm' },
  { id: 'in', labelTa: 'அங் (in)', labelEn: 'in' },
  { id: 'ft', labelTa: 'அடி (ft)', labelEn: 'ft' },
  { id: 'm', labelTa: 'மீ (m)', labelEn: 'm' },
];

const REFERENCE_PRESETS = [
  { id: 'card', labelTa: 'ATM / ஆதார் அட்டை (8.56 செ.மீ)', labelEn: 'ATM / ID Card (8.56 cm / 3.37 in)', feet: 8.56 / CM_PER_FOOT },
  { id: 'note-500', labelTa: '₹500 நோட்டு நீளம் (15.0 செ.மீ)', labelEn: '₹500 Note Length (15.0 cm)', feet: 15.0 / CM_PER_FOOT },
  { id: 'ruler-15cm', labelTa: '15 செ.மீ அளவுகோல் (6 அங்)', labelEn: '15 cm Ruler (6 in)', feet: 15.0 / CM_PER_FOOT },
  { id: 'a4-long', labelTa: 'A4 தாள் நீளம் (29.7 செ.மீ)', labelEn: 'A4 Paper Long (29.7 cm / 11.7 in)', feet: 29.7 / CM_PER_FOOT },
  { id: 'ruler-1ft', labelTa: '1 அடி அளவுகோல் (30.48 செ.மீ)', labelEn: '1 ft Ruler (12 in / 30.5 cm)', feet: 1.0 },
  { id: 'tile-2ft', labelTa: '2 அடி தரை டைல் (60.96 செ.மீ)', labelEn: '2 ft Floor Tile (24 in / 61 cm)', feet: 2.0 },
  { id: 'custom', labelTa: 'தனிப்பயன் அளவு', labelEn: 'Custom Size', feet: 1.0 },
] as const;

const SEGMENT_META: Record<
  SegmentKey,
  { color: string; code: string; labelTa: string; labelEn: string; defaultSeg: MeasureSegment }
> = {
  width: {
    color: '#F59E0B',
    code: 'W',
    labelTa: 'அகலம் / நீளம்',
    labelEn: 'Width / Length',
    defaultSeg: { p1: { u: 0.24, v: 0.5 }, p2: { u: 0.76, v: 0.5 } },
  },
  height: {
    color: '#10B981',
    code: 'H',
    labelTa: 'உயரம்',
    labelEn: 'Height',
    defaultSeg: { p1: { u: 0.5, v: 0.22 }, p2: { u: 0.5, v: 0.78 } },
  },
  depth: {
    color: '#38BDF8',
    code: 'D',
    labelTa: 'ஆழம்',
    labelEn: 'Depth',
    defaultSeg: { p1: { u: 0.34, v: 0.66 }, p2: { u: 0.66, v: 0.34 } },
  },
};

function clamp01(v: number): number {
  return Math.max(0.01, Math.min(0.99, v));
}

function unitToFeet(val: number, unit: MeasureUnit): number {
  if (!Number.isFinite(val) || val <= 0) return 0;
  switch (unit) {
    case 'ft':
      return val;
    case 'm':
      return val * FEET_PER_METER;
    case 'in':
      return val / INCHES_PER_FOOT;
    case 'cm':
      return val / CM_PER_FOOT;
  }
}

function feetToUnit(feet: number, unit: MeasureUnit): number {
  switch (unit) {
    case 'ft':
      return feet;
    case 'in':
      return feet * INCHES_PER_FOOT;
    case 'cm':
      return feet * CM_PER_FOOT;
    case 'm':
      return feet * METERS_PER_FOOT;
  }
}

function unitShort(unit: MeasureUnit, isEn: boolean): string {
  switch (unit) {
    case 'ft':
      return isEn ? 'ft' : 'அடி';
    case 'in':
      return isEn ? 'in' : 'அங்';
    case 'cm':
      return isEn ? 'cm' : 'செ.மீ';
    case 'm':
      return isEn ? 'm' : 'மீ';
  }
}

function fmtSingleUnit(feet: number, unit: MeasureUnit, isEn: boolean): string {
  const val = feetToUnit(feet, unit);
  const decimals = unit === 'cm' || unit === 'in' ? (val < 10 ? 2 : 1) : 2;
  return `${val.toFixed(decimals)} ${unitShort(unit, isEn)}`;
}

function fmtDim(feet: number, unit: MeasureUnit, isEn: boolean): string {
  const primary = fmtSingleUnit(feet, unit, isEn);
  if (unit === 'cm') {
    return `${primary} (${(feet * INCHES_PER_FOOT).toFixed(1)} ${unitShort('in', isEn)})`;
  }
  if (unit === 'in') {
    return `${primary} (${(feet * CM_PER_FOOT).toFixed(1)} ${unitShort('cm', isEn)})`;
  }
  if (unit === 'm') {
    return feet < 3.28
      ? `${primary} (${(feet * CM_PER_FOOT).toFixed(1)} ${unitShort('cm', isEn)})`
      : `${primary} (${feet.toFixed(2)} ${unitShort('ft', isEn)})`;
  }
  return feet < 2.0
    ? `${primary} (${(feet * INCHES_PER_FOOT).toFixed(1)} ${unitShort('in', isEn)} · ${(feet * CM_PER_FOOT).toFixed(1)} ${unitShort('cm', isEn)})`
    : `${primary} (${(feet * METERS_PER_FOOT).toFixed(2)} ${unitShort('m', isEn)})`;
}

function fmtCanvasTag(feet: number, unit: MeasureUnit, isEn: boolean): string {
  if (unit === 'cm') {
    const cm = feet * CM_PER_FOOT;
    const inches = feet * INCHES_PER_FOOT;
    return isEn
      ? `${cm.toFixed(cm < 10 ? 2 : 1)} cm · ${inches.toFixed(1)} in`
      : `${cm.toFixed(cm < 10 ? 2 : 1)} செ.மீ · ${inches.toFixed(1)} அங்`;
  }
  if (unit === 'in') {
    const inches = feet * INCHES_PER_FOOT;
    const cm = feet * CM_PER_FOOT;
    return isEn
      ? `${inches.toFixed(inches < 10 ? 2 : 1)} in · ${cm.toFixed(1)} cm`
      : `${inches.toFixed(inches < 10 ? 2 : 1)} அங் · ${cm.toFixed(1)} செ.மீ`;
  }
  if (unit === 'm') {
    const m = feet * METERS_PER_FOOT;
    return feet < 3.28
      ? isEn
        ? `${m.toFixed(2)} m · ${(feet * CM_PER_FOOT).toFixed(1)} cm`
        : `${m.toFixed(2)} மீ · ${(feet * CM_PER_FOOT).toFixed(1)} செ.மீ`
      : isEn
      ? `${m.toFixed(2)} m · ${feet.toFixed(2)} ft`
      : `${m.toFixed(2)} மீ · ${feet.toFixed(2)} அடி`;
  }
  const m = feet * METERS_PER_FOOT;
  if (feet < 1.5) {
    return isEn
      ? `${feet.toFixed(2)} ft · ${(feet * INCHES_PER_FOOT).toFixed(1)} in`
      : `${feet.toFixed(2)} அடி · ${(feet * INCHES_PER_FOOT).toFixed(1)} அங்`;
  }
  return isEn
    ? `${feet.toFixed(2)} ft · ${m.toFixed(2)} m`
    : `${feet.toFixed(2)} அடி · ${m.toFixed(2)} மீ`;
}

function fmtArea(areaSqFt: number, unit: MeasureUnit, isEn: boolean): { primary: string; secondary: string } {
  if (unit === 'cm') {
    return {
      primary: `${(areaSqFt * SQCM_PER_SQFT).toFixed(0)} ${isEn ? 'Sq.cm' : 'ச.செ.மீ'}`,
      secondary: `${areaSqFt.toFixed(2)} ${isEn ? 'Sq.Ft' : 'ச.அடி'}`,
    };
  }
  if (unit === 'in') {
    return {
      primary: `${(areaSqFt * SQIN_PER_SQFT).toFixed(1)} ${isEn ? 'Sq.in' : 'ச.அங்'}`,
      secondary: `${areaSqFt.toFixed(2)} ${isEn ? 'Sq.Ft' : 'ச.அடி'}`,
    };
  }
  if (unit === 'm') {
    return {
      primary: `${(areaSqFt / SQFT_PER_SQM).toFixed(2)} ${isEn ? 'Sq.m' : 'ச.மீ'}`,
      secondary: `${areaSqFt.toFixed(2)} ${isEn ? 'Sq.Ft' : 'ச.அடி'}`,
    };
  }
  return {
    primary: `${areaSqFt.toFixed(2)} ${isEn ? 'Sq.Ft' : 'ச.அடி'}`,
    secondary: `${(areaSqFt / SQFT_PER_SQM).toFixed(2)} ${isEn ? 'Sq.m' : 'ச.மீ'}`,
  };
}

function fmtVolume(volumeCuFt: number, unit: MeasureUnit, isEn: boolean): string {
  const liters = volumeCuFt * LITERS_PER_CUFT;
  if (liters < 2) {
    const ml = Math.round(liters * 1000);
    if (unit === 'in') {
      return `${(volumeCuFt * 1728).toFixed(1)} ${isEn ? 'Cu.in' : 'க.அங்'} · ${ml} mL`;
    }
    return `${ml} mL · ${liters.toFixed(2)} L`;
  }
  if (unit === 'in') {
    return `${(volumeCuFt * 1728).toFixed(0)} ${isEn ? 'Cu.in' : 'க.அங்'} · ${liters.toFixed(1)} L`;
  }
  return `${volumeCuFt.toFixed(2)} ${isEn ? 'Cu.Ft' : 'க.அடி'} · ${liters.toFixed(1)} L`;
}

function haversineMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function computePolygonMetrics(corners: GpsCorner[]) {
  if (corners.length === 0) {
    return { edgeMeters: [] as number[], perimeterMeters: 0, areaSqMeters: 0, projectedPoints: [] as { x: number; y: number }[] };
  }
  const refLat = corners.reduce((acc, c) => acc + c.lat, 0) / corners.length;
  const refLng = corners.reduce((acc, c) => acc + c.lng, 0) / corners.length;
  const cosLat = Math.cos((refLat * Math.PI) / 180);

  const projectedPoints = corners.map((c) => ({
    x: (((c.lng - refLng) * Math.PI) / 180) * EARTH_RADIUS_M * cosLat,
    y: (((c.lat - refLat) * Math.PI) / 180) * EARTH_RADIUS_M,
  }));

  const edgeMeters: number[] = [];
  if (corners.length >= 2) {
    for (let i = 0; i < corners.length - 1; i++) {
      edgeMeters.push(haversineMeters(corners[i], corners[i + 1]));
    }
    if (corners.length >= 3) {
      edgeMeters.push(haversineMeters(corners[corners.length - 1], corners[0]));
    }
  }
  const perimeterMeters = edgeMeters.reduce((sum, d) => sum + d, 0);

  let areaSqMeters = 0;
  if (projectedPoints.length >= 3) {
    let sum = 0;
    for (let i = 0; i < projectedPoints.length; i++) {
      const p1 = projectedPoints[i];
      const p2 = projectedPoints[(i + 1) % projectedPoints.length];
      sum += p1.x * p2.y - p2.x * p1.y;
    }
    areaSqMeters = Math.abs(sum) / 2;
  }

  return { edgeMeters, perimeterMeters, areaSqMeters, projectedPoints };
}

function loadSavedMeasurements(): SavedMeasurement[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const AlaveeduMeasurementView: React.FC<AlaveeduMeasurementViewProps> = ({
  deviceView = 'desktop',
  onToast,
}) => {
  const { isEn, t } = useLanguage();
  const cardRadius = deviceView === 'iphone-tablet' ? 'rounded-3xl' : 'rounded-2xl';

  const [mode, setMode] = useState<MeasureMode>('camera');

  // --- CAMERA 3-STEP EXACT MEASUREMENT STATE ---
  const [displayUnit, setDisplayUnit] = useState<MeasureUnit>('cm');
  const [step, setStep] = useState<CameraStep>('capture');
  const [calibrationKind, setCalibrationKind] = useState<CalibrationKind>('reference');
  const [snapStraight, setSnapStraight] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Camera stream & captured still frame
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraLoading, setCameraLoading] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [photoDims, setPhotoDims] = useState<{ w: number; h: number } | null>(null);
  const [photoRev, setPhotoRev] = useState<number>(0);
  const [viewBoxSize, setViewBoxSize] = useState<{ w: number; h: number }>({ w: 480, h: 360 });

  // Reference calibration bar (pre-placed, ready to drag!)
  const [refPresetId, setRefPresetId] = useState<string>('card');
  const [customRefValue, setCustomRefValue] = useState<string>('15');
  const [customRefUnit, setCustomRefUnit] = useState<MeasureUnit>('cm');
  const [refSeg, setRefSeg] = useState<MeasureSegment>({
    p1: { u: 0.32, v: 0.55 },
    p2: { u: 0.68, v: 0.55 },
  });
  const [cameraDistanceFt, setCameraDistanceFt] = useState<number>(2.0);

  // Independent draggable measurement bars (Width always ready; Height & Depth optional one-tap)
  const [segments, setSegments] = useState<Partial<Record<SegmentKey, MeasureSegment>>>({
    width: SEGMENT_META.width.defaultSeg,
  });
  const [activeSegment, setActiveSegment] = useState<SegmentKey>('width');
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [measurementLabel, setMeasurementLabel] = useState<string>('');

  // Quick Manual Calculator (collapsible)
  const [showManualCalc, setShowManualCalc] = useState<boolean>(false);
  const [manualLength, setManualLength] = useState<string>('');
  const [manualHeight, setManualHeight] = useState<string>('');
  const [manualDepth, setManualDepth] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const capturedFrameRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportBoxRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // --- GPS BOUNDARY WALK STATE ---
  const [gpsWatching, setGpsWatching] = useState<boolean>(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [currentFix, setCurrentFix] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [gpsCorners, setGpsCorners] = useState<GpsCorner[]>([]);
  const [gpsLabel, setGpsLabel] = useState<string>('');
  const [showManualLand, setShowManualLand] = useState<boolean>(false);
  const [landUnit, setLandUnit] = useState<'ft' | 'm'>('ft');
  const [landNorth, setLandNorth] = useState<string>('40');
  const [landSouth, setLandSouth] = useState<string>('40');
  const [landEast, setLandEast] = useState<string>('60');
  const [landWest, setLandWest] = useState<string>('60');
  const [gpsBoxSize, setGpsBoxSize] = useState<{ w: number; h: number }>({ w: 440, h: 240 });
  const gpsWatchIdRef = useRef<number | null>(null);
  const gpsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const gpsBoxRef = useRef<HTMLDivElement | null>(null);

  // --- SAVED MEASUREMENTS ---
  const [savedList, setSavedList] = useState<SavedMeasurement[]>(() => loadSavedMeasurements());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedList.slice(0, 25)));
    } catch {
      // ignore storage quota errors
    }
  }, [savedList]);

  // Keep canvas container size synced across resize / orientation / fullscreen
  useEffect(() => {
    const el = viewportBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setViewBoxSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, isFullscreen, step]);

  useEffect(() => {
    const el = gpsBoxRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const sync = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        setGpsBoxSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const stopGps = useCallback(() => {
    if (gpsWatchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(gpsWatchIdRef.current);
      gpsWatchIdRef.current = null;
    }
    setGpsWatching(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
      stopGps();
    };
  }, [stopCamera, stopGps]);

  useEffect(() => {
    if (mode !== 'camera') {
      stopCamera();
      setIsFullscreen(false);
    }
    if (mode !== 'gps') {
      stopGps();
    }
  }, [mode, stopCamera, stopGps]);

  const startCamera = useCallback(async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        t(
          'கேமரா ஆதரவு இல்லை. படம் பதிவேற்றி துல்லியமாக அளவிடலாம்.',
          'Camera unavailable here. Upload a photo to measure accurately.'
        )
      );
      return;
    }

    setCameraLoading(true);
    setCameraError(null);
    setStep('capture');

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { exact: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: 'environment' } },
            audio: false,
          });
        } catch {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }
      }

      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play().catch(() => {});
      }
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      setCameraError(
        name === 'NotAllowedError' || name === 'PermissionDeniedError'
          ? t(
              'கேமரா அனுமதி மறுக்கப்பட்டது. படம் பதிவேற்றி அளவிடலாம்.',
              'Camera permission blocked. You can upload a photo to measure.'
            )
          : t(
              'கேமராவைத் தொடங்க முடியவில்லை. படம் பதிவேற்றி அளவிடலாம்.',
              'Could not start camera. You can upload a photo to measure.'
            )
      );
    } finally {
      setCameraLoading(false);
    }
  }, [t]);

  // Keep live video attached when toggling fullscreen during capture step
  useEffect(() => {
    if (step === 'capture' && cameraActive && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.muted = true;
        void videoRef.current.play().catch(() => {});
      }
    }
  }, [step, cameraActive, isFullscreen]);

  // Capture crisp still photo from live video feed -> move straight to Step 2 (Calibrate)
  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) {
      onToast?.(t('கேமரா தயாராகும் வரை 1 வினாடி காத்திருக்கவும்', 'Wait a moment for camera video'));
      return;
    }
    const snap = document.createElement('canvas');
    snap.width = video.videoWidth;
    snap.height = video.videoHeight;
    const ctx = snap.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, snap.width, snap.height);

    capturedFrameRef.current = snap;
    setPhotoDims({ w: snap.width, h: snap.height });
    setPhotoRev((r) => r + 1);
    setCalibrationKind('reference');
    setRefSeg({ p1: { u: 0.32, v: 0.54 }, p2: { u: 0.68, v: 0.54 } });
    setSegments({ width: SEGMENT_META.width.defaultSeg });
    setActiveSegment('width');
    setStep('calibrate');
    stopCamera();
    triggerHaptic('medium');
  };

  // Upload photo -> draw into high-res offscreen canvas -> Step 2 (Calibrate)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setCameraError(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const maxDim = 2048;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
      const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
      const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
      const snap = document.createElement('canvas');
      snap.width = w;
      snap.height = h;
      const ctx = snap.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, w, h);
        capturedFrameRef.current = snap;
        setPhotoDims({ w, h });
        setPhotoRev((r) => r + 1);
        setCalibrationKind('reference');
        setRefSeg({ p1: { u: 0.32, v: 0.54 }, p2: { u: 0.68, v: 0.54 } });
        setSegments({ width: SEGMENT_META.width.defaultSeg });
        setActiveSegment('width');
        setStep('calibrate');
        triggerHaptic('light');
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
    e.target.value = '';
  };

  const handleRetakePhoto = () => {
    triggerHaptic('light');
    capturedFrameRef.current = null;
    setPhotoDims(null);
    setStep('capture');
    void startCamera();
  };

  // Known reference object real length in feet
  const referenceFeet = useMemo(() => {
    if (refPresetId === 'custom') {
      const parsed = parseFloat(customRefValue);
      return Math.max(0.02, unitToFeet(parsed, customRefUnit) || 1.0);
    }
    return REFERENCE_PRESETS.find((p) => p.id === refPresetId)?.feet ?? 8.56 / CM_PER_FOOT;
  }, [refPresetId, customRefValue, customRefUnit]);

  // Exact object-contain image rectangle inside canvas CSS viewport
  const imgRect = useMemo(() => {
    const cssW = Math.max(1, viewBoxSize.w);
    const cssH = Math.max(1, viewBoxSize.h);
    const iw = photoDims?.w || 1280;
    const ih = photoDims?.h || 720;
    const scale = Math.min(cssW / iw, cssH / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const ox = (cssW - drawW) / 2;
    const oy = (cssH - drawH) / 2;
    return { cssW, cssH, iw, ih, scale, drawW, drawH, ox, oy };
  }, [viewBoxSize, photoDims]);

  // Exact natural image-pixel distance between 2 normalized photo points (invariant to viewport & aspect ratio!)
  const imgPixelDist = useCallback(
    (a: ImgPoint, b: ImgPoint): number => {
      const dx = (b.u - a.u) * imgRect.iw;
      const dy = (b.v - a.v) * imgRect.ih;
      return Math.hypot(dx, dy);
    },
    [imgRect.iw, imgRect.ih]
  );

  // EXACT feet-per-natural-image-pixel
  const feetPerImgPx = useMemo(() => {
    if (calibrationKind === 'reference') {
      const refPx = imgPixelDist(refSeg.p1, refSeg.p2);
      if (refPx > 4) {
        return referenceFeet / refPx;
      }
    }
    const longEdgeImgPx = Math.max(imgRect.iw, imgRect.ih);
    const halfFovRad = ((STANDARD_LONG_EDGE_FOV_DEG / 2) * Math.PI) / 180;
    const realLongEdgeFt = 2 * Math.max(0.5, cameraDistanceFt) * Math.tan(halfFovRad);
    return realLongEdgeFt / longEdgeImgPx;
  }, [calibrationKind, imgPixelDist, refSeg, referenceFeet, imgRect.iw, imgRect.ih, cameraDistanceFt]);

  // Exact computed dimensions for every active bar (Width, Height, Depth)
  const measuredMetrics = useMemo(() => {
    const widthFt = segments.width ? imgPixelDist(segments.width.p1, segments.width.p2) * feetPerImgPx : 0;
    const heightFt = segments.height ? imgPixelDist(segments.height.p1, segments.height.p2) * feetPerImgPx : 0;
    const depthFt = segments.depth ? imgPixelDist(segments.depth.p1, segments.depth.p2) * feetPerImgPx : 0;
    const areaSqFt = widthFt > 0 && heightFt > 0 ? widthFt * heightFt : 0;
    const volumeCuFt = widthFt > 0 && heightFt > 0 && depthFt > 0 ? widthFt * heightFt * depthFt : 0;
    return { widthFt, heightFt, depthFt, areaSqFt, volumeCuFt };
  }, [segments, imgPixelDist, feetPerImgPx]);

  // Manual fallback metrics
  const manualMetrics = useMemo(() => {
    const l = unitToFeet(parseFloat(manualLength), displayUnit);
    const h = unitToFeet(parseFloat(manualHeight), displayUnit);
    const d = unitToFeet(parseFloat(manualDepth), displayUnit);
    const areaSqFt = l > 0 && h > 0 ? l * h : 0;
    const volumeCuFt = l > 0 && h > 0 && d > 0 ? l * h * d : 0;
    return { l, h, d, areaSqFt, volumeCuFt };
  }, [manualLength, manualHeight, manualDepth, displayUnit]);

  // Convert screen pointer to normalized photo point (u, v)
  const pointerToImgPoint = (e: React.PointerEvent<HTMLCanvasElement>): ImgPoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    return {
      u: clamp01((cx - imgRect.ox) / Math.max(1, imgRect.drawW)),
      v: clamp01((cy - imgRect.oy) / Math.max(1, imgRect.drawH)),
    };
  };

  // Screen CSS position of a normalized photo point
  const toScreen = useCallback(
    (pt: ImgPoint) => ({
      x: imgRect.ox + pt.u * imgRect.drawW,
      y: imgRect.oy + pt.v * imgRect.drawH,
    }),
    [imgRect]
  );

  // Snap handle cleanly to horizontal or vertical axis (0°/90°) if within 12° or snap lock active
  const applyStraightSnap = (moved: ImgPoint, partner: ImgPoint): ImgPoint => {
    if (!snapStraight) return moved;
    const dxPx = Math.abs(moved.u - partner.u) * imgRect.iw;
    const dyPx = Math.abs(moved.v - partner.v) * imgRect.ih;
    if (dxPx < 8 && dyPx < 8) return moved;
    const angleDeg = (Math.atan2(dyPx, dxPx) * 180) / Math.PI;
    // Gently snap when near horizontal (<= 14°) or near vertical (>= 76°) so diagonal edges still work naturally!
    if (angleDeg <= 14) return { u: moved.u, v: partner.v };
    if (angleDeg >= 76) return { u: partner.u, v: moved.v };
    return moved;
  };

  // Drag hit-test with generous 36px touch target so handles are effortless to grab on mobile
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (step === 'capture') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const hitRadius = 38;

    const distTo = (pt: ImgPoint) => {
      const s = toScreen(pt);
      return Math.hypot(px - s.x, py - s.y);
    };

    if (step === 'calibrate' && calibrationKind === 'reference') {
      const d0 = distTo(refSeg.p1);
      const d1 = distTo(refSeg.p2);
      const bestEnd: 0 | 1 = d0 <= d1 ? 0 : 1;
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragState({ target: 'ref', end: bestEnd });
      triggerHaptic('light');
      // If user tapped away from handles, immediately snap the nearest handle there for instant placement!
      if (Math.min(d0, d1) > hitRadius) {
        const pt = pointerToImgPoint(e);
        setRefSeg((prev) =>
          bestEnd === 0
            ? { ...prev, p1: applyStraightSnap(pt, prev.p2) }
            : { ...prev, p2: applyStraightSnap(pt, prev.p1) }
        );
      }
      return;
    }

    if (step === 'measure') {
      // Check all visible measure handles; prioritize active segment first on ties
      const order: SegmentKey[] = [
        activeSegment,
        ...(['width', 'height', 'depth'] as SegmentKey[]).filter((k) => k !== activeSegment),
      ];
      let best: { target: SegmentKey; end: 0 | 1; dist: number } | null = null;
      for (const key of order) {
        const seg = segments[key];
        if (!seg) continue;
        const d0 = distTo(seg.p1);
        const d1 = distTo(seg.p2);
        if (!best || d0 < best.dist) best = { target: key, end: 0, dist: d0 };
        if (!best || d1 < best.dist) best = { target: key, end: 1, dist: d1 };
      }

      if (best && best.dist <= hitRadius) {
        e.currentTarget.setPointerCapture(e.pointerId);
        setActiveSegment(best.target);
        setDragState({ target: best.target, end: best.end });
        triggerHaptic('light');
        return;
      }

      // If tapped elsewhere on photo, move the nearest end of the currently active bar smoothly!
      const cur = segments[activeSegment];
      if (cur) {
        const d0 = distTo(cur.p1);
        const d1 = distTo(cur.p2);
        const end: 0 | 1 = d0 <= d1 ? 0 : 1;
        const pt = pointerToImgPoint(e);
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragState({ target: activeSegment, end });
        triggerHaptic('light');
        setSegments((prev) => {
          const s = prev[activeSegment];
          if (!s) return prev;
          return {
            ...prev,
            [activeSegment]:
              end === 0
                ? { ...s, p1: applyStraightSnap(pt, s.p2) }
                : { ...s, p2: applyStraightSnap(pt, s.p1) },
          };
        });
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragState) return;
    const rawPt = pointerToImgPoint(e);
    if (dragState.target === 'ref') {
      setRefSeg((prev) =>
        dragState.end === 0
          ? { ...prev, p1: applyStraightSnap(rawPt, prev.p2) }
          : { ...prev, p2: applyStraightSnap(rawPt, prev.p1) }
      );
      return;
    }

    const key = dragState.target;
    setSegments((prev) => {
      const s = prev[key];
      if (!s) return prev;
      return {
        ...prev,
        [key]:
          dragState.end === 0
            ? { ...s, p1: applyStraightSnap(rawPt, s.p2) }
            : { ...s, p2: applyStraightSnap(rawPt, s.p1) },
      };
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragState) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragState(null);
  };

  const toggleOptionalSegment = (key: 'height' | 'depth') => {
    triggerHaptic('light');
    if (segments[key]) {
      if (activeSegment !== key) {
        setActiveSegment(key);
        return;
      }
      setSegments((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setActiveSegment('width');
      return;
    }
    setSegments((prev) => ({ ...prev, [key]: SEGMENT_META[key].defaultSeg }));
    setActiveSegment(key);
  };

  // --- DRAW INTERACTIVE PHOTO + RULER HANDLES + 3x PRECISION MAGNIFIER LOUPE ---
  useEffect(() => {
    if (mode !== 'camera') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { cssW, cssH, ox, oy, drawW, drawH, iw, ih } = imgRect;

    if (canvas.width !== Math.floor(cssW * dpr) || canvas.height !== Math.floor(cssH * dpr)) {
      canvas.width = Math.floor(cssW * dpr);
      canvas.height = Math.floor(cssH * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // Step 1: Live camera alignment guides (subtle rule-of-thirds + level center bar)
    if (step === 'capture') {
      if (!cameraActive) {
        ctx.fillStyle = '#120E0B';
        ctx.fillRect(0, 0, cssW, cssH);
      }
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1;
      for (const frac of [1 / 3, 2 / 3]) {
        ctx.beginPath();
        ctx.moveTo(cssW * frac, 0);
        ctx.lineTo(cssW * frac, cssH);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, cssH * frac);
        ctx.lineTo(cssW, cssH * frac);
        ctx.stroke();
      }
      // Center framing brackets so user keeps camera parallel to surface
      const cx = cssW / 2;
      const cy = cssH / 2;
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.lineTo(cx + 18, cy);
      ctx.moveTo(cx, cy - 18);
      ctx.lineTo(cx, cy + 18);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Step 2 & 3: Draw frozen high-res photo cleanly with object-contain
    ctx.fillStyle = '#0D0A08';
    ctx.fillRect(0, 0, cssW, cssH);
    const snap = capturedFrameRef.current;
    if (snap) {
      ctx.drawImage(snap, ox, oy, drawW, drawH);
    }

    const drawBadge = (x1: number, y1: number, x2: number, y2: number, text: string, color: string, dim = false) => {
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      ctx.save();
      ctx.globalAlpha = dim ? 0.65 : 1;
      ctx.font = '800 12.5px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(text).width;
      const bw = tw + 18;
      const bh = 26;
      const bx = Math.max(8, Math.min(cssW - bw - 8, mx - bw / 2));
      const by = Math.max(8, Math.min(cssH - bh - 8, my - bh - 12));
      ctx.fillStyle = 'rgba(12, 10, 8, 0.9)';
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#FFFBEB';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
      ctx.restore();
    };

    const drawHandle = (x: number, y: number, label: string, color: string, active: boolean, dim = false) => {
      ctx.save();
      ctx.globalAlpha = dim ? 0.5 : 1;

      // Outer touch halo
      ctx.beginPath();
      ctx.arc(x, y, active ? 24 : 18, 0, Math.PI * 2);
      ctx.fillStyle = `${color}33`;
      ctx.fill();

      // Precision target ring (hollow center with tiny dot so user sees exact corner underneath!)
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = active ? 'rgba(15, 12, 9, 0.45)' : 'rgba(15, 12, 9, 0.68)';
      ctx.fill();
      ctx.lineWidth = active ? 3 : 2.4;
      ctx.strokeStyle = color;
      ctx.stroke();

      // Tiny pinpoint center dot
      ctx.beginPath();
      ctx.arc(x, y, 2.4, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Small corner label pill offset to top-right of handle
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x + 10, y - 22, 20, 16, 5);
      ctx.fill();
      ctx.fillStyle = '#14110E';
      ctx.font = '800 9.5px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x + 20, y - 13.5);
      ctx.restore();
    };

    const drawRulerBar = (
      seg: MeasureSegment,
      color: string,
      labels: [string, string],
      badgeText: string,
      opts: { dashed?: boolean; dim?: boolean; activeEnd?: 0 | 1 | null }
    ) => {
      const s1 = toScreen(seg.p1);
      const s2 = toScreen(seg.p2);

      // Perpendicular end-ticks (like architectural dimension lines!)
      const dx = s2.x - s1.x;
      const dy = s2.y - s1.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = (-dy / len) * 10;
      const ny = (dx / len) * 10;

      ctx.save();
      ctx.globalAlpha = opts.dim ? 0.52 : 1;
      if (opts.dashed) ctx.setLineDash([7, 5]);
      ctx.strokeStyle = color;
      ctx.lineWidth = opts.dim ? 2.2 : 3.2;
      ctx.lineCap = 'round';
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.lineTo(s2.x, s2.y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s1.x - nx, s1.y - ny);
      ctx.lineTo(s1.x + nx, s1.y + ny);
      ctx.moveTo(s2.x - nx, s2.y - ny);
      ctx.lineTo(s2.x + nx, s2.y + ny);
      ctx.stroke();
      ctx.restore();

      drawBadge(s1.x, s1.y, s2.x, s2.y, badgeText, color, opts.dim);
      drawHandle(s1.x, s1.y, labels[0], color, opts.activeEnd === 0, opts.dim);
      drawHandle(s2.x, s2.y, labels[1], color, opts.activeEnd === 1, opts.dim);
    };

    // Draw Reference Bar
    if (calibrationKind === 'reference') {
      const isCalStep = step === 'calibrate';
      drawRulerBar(
        refSeg,
        '#38BDF8',
        ['1', '2'],
        `${isEn ? 'Ref' : 'அளவுகோல்'}: ${fmtSingleUnit(referenceFeet, displayUnit, isEn)}`,
        {
          dashed: !isCalStep,
          dim: !isCalStep,
          activeEnd: dragState?.target === 'ref' ? dragState.end : null,
        }
      );
    }

    // Draw Measure Bars (Step 3)
    if (step === 'measure') {
      const order: SegmentKey[] = ['width', 'height', 'depth'];
      for (const key of order) {
        const seg = segments[key];
        if (!seg) continue;
        const meta = SEGMENT_META[key];
        const ft = imgPixelDist(seg.p1, seg.p2) * feetPerImgPx;
        const isCurrent = activeSegment === key;
        drawRulerBar(
          seg,
          meta.color,
          [`${meta.code}1`, `${meta.code}2`],
          `${meta.code}: ${fmtCanvasTag(ft, displayUnit, isEn)}`,
          {
            dim: !isCurrent && dragState !== null && dragState.target !== key,
            activeEnd: dragState?.target === key ? dragState.end : null,
          }
        );
      }
    }

    // --- 3x PRECISION MAGNIFIER LOUPE WHILE DRAGGING ANY HANDLE ---
    if (dragState && snap) {
      let pt: ImgPoint | null = null;
      let loupeColor = '#F59E0B';
      let liveReading = '';

      if (dragState.target === 'ref') {
        pt = dragState.end === 0 ? refSeg.p1 : refSeg.p2;
        loupeColor = '#38BDF8';
        liveReading = fmtSingleUnit(referenceFeet, displayUnit, isEn);
      } else {
        const seg = segments[dragState.target];
        if (seg) {
          pt = dragState.end === 0 ? seg.p1 : seg.p2;
          loupeColor = SEGMENT_META[dragState.target].color;
          const ft = imgPixelDist(seg.p1, seg.p2) * feetPerImgPx;
          liveReading = fmtCanvasTag(ft, displayUnit, isEn);
        }
      }

      if (pt) {
        const scr = toScreen(pt);
        const radius = 52;
        // Place loupe well above the user's finger (auto-flip left/right/below near edges)
        let lx = scr.x;
        let ly = scr.y - radius - 42;
        if (ly < radius + 12) {
          ly = scr.y + radius + 42;
        }
        lx = Math.max(radius + 10, Math.min(cssW - radius - 10, lx));
        ly = Math.max(radius + 10, Math.min(cssH - radius - 26, ly));

        const srcCenterX = pt.u * iw;
        const srcCenterY = pt.v * ih;
        // 3x optical zoom relative to displayed photo scale
        const zoom = 3.0;
        const sampleHalfPx = radius / (Math.max(0.05, imgRect.scale) * zoom);

        ctx.save();
        // Drop shadow
        ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(lx, ly, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#0E0B09';
        ctx.fill();
        ctx.shadowBlur = 0;

        // Clip circle & draw zoomed photo
        ctx.save();
        ctx.beginPath();
        ctx.arc(lx, ly, radius - 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(
          snap,
          srcCenterX - sampleHalfPx,
          srcCenterY - sampleHalfPx,
          sampleHalfPx * 2,
          sampleHalfPx * 2,
          lx - radius,
          ly - radius,
          radius * 2,
          radius * 2
        );

        // Ultra-crisp crosshair inside loupe
        ctx.strokeStyle = loupeColor;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(lx - 18, ly);
        ctx.lineTo(lx - 4, ly);
        ctx.moveTo(lx + 4, ly);
        ctx.lineTo(lx + 18, ly);
        ctx.moveTo(lx, ly - 18);
        ctx.lineTo(lx, ly - 4);
        ctx.moveTo(lx, ly + 4);
        ctx.lineTo(lx, ly + 18);
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(lx, ly, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Loupe outer ring
        ctx.beginPath();
        ctx.arc(lx, ly, radius, 0, Math.PI * 2);
        ctx.strokeStyle = loupeColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Tiny reading badge under loupe
        if (liveReading) {
          ctx.font = '800 11px system-ui, -apple-system, sans-serif';
          const tw = ctx.measureText(liveReading).width + 14;
          const bx = Math.max(6, Math.min(cssW - tw - 6, lx - tw / 2));
          const by = Math.min(cssH - 22, ly + radius + 4);
          ctx.fillStyle = 'rgba(12, 10, 8, 0.92)';
          ctx.beginPath();
          ctx.roundRect(bx, by, tw, 20, 6);
          ctx.fill();
          ctx.fillStyle = '#FFFBEB';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(liveReading, bx + tw / 2, by + 10.5);
        }
        ctx.restore();
      }
    }
  }, [
    mode,
    step,
    cameraActive,
    photoRev,
    imgRect,
    calibrationKind,
    refSeg,
    referenceFeet,
    segments,
    activeSegment,
    dragState,
    feetPerImgPx,
    displayUnit,
    imgPixelDist,
    toScreen,
    isEn,
  ]);

  const handleSaveCameraMeasurement = (useManual = false) => {
    const w = useManual ? manualMetrics.l : measuredMetrics.widthFt;
    const h = useManual ? manualMetrics.h : measuredMetrics.heightFt;
    const d = useManual ? manualMetrics.d : measuredMetrics.depthFt;

    if (w <= 0) {
      onToast?.(t('முதலில் அளவீட்டை அமைக்கவும்', 'Measure an object first'));
      return;
    }

    const entry: SavedMeasurement = {
      id: `cam-${Date.now()}`,
      mode: 'camera',
      label: measurementLabel.trim() || t('அளவீடு', 'Measurement'),
      widthFt: w,
      heightFt: h > 0 ? h : undefined,
      depthFt: d > 0 ? d : undefined,
      areaSqFt: w > 0 && h > 0 ? w * h : undefined,
      volumeCuFt: w > 0 && h > 0 && d > 0 ? w * h * d : undefined,
      calibrated: useManual ? true : calibrationKind === 'reference',
      createdAt: new Date().toLocaleString(isEn ? 'en-IN' : 'ta-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setSavedList((prev) => [entry, ...prev]);
    setMeasurementLabel('');
    triggerHaptic('medium');
    onToast?.(t('அளவீடு சேமிக்கப்பட்டது', 'Measurement saved'));
  };

  // --- GPS BOUNDARY WALK LOGIC ---
  const startGpsTracking = () => {
    if (!('geolocation' in navigator)) {
      setGpsError(t('GPS ஆதரவு இல்லை. கைமுறை நில அளவீட்டைப் பயன்படுத்தவும்.', 'GPS unavailable. Use Manual Plot below.'));
      setShowManualLand(true);
      return;
    }
    setGpsError(null);
    setGpsWatching(true);
    gpsWatchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        setCurrentFix({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsError(null);
      },
      () => {
        setGpsError(
          t(
            'GPS அனுமதி அல்லது சிக்னல் கிடைக்கவில்லை. கீழே உள்ள கைமுறை நில அளவீட்டைப் பயன்படுத்தவும்.',
            'GPS blocked or unavailable. Use Manual Plot input below.'
          )
        );
        setShowManualLand(true);
        stopGps();
      },
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 15000 }
    );
  };

  const handleMarkGpsCorner = () => {
    if (!currentFix) {
      onToast?.(t('முதலில் GPS சிக்னலுக்காக காத்திருக்கவும்', 'Wait for GPS lock first'));
      return;
    }
    if (gpsCorners.length >= 12) return;
    triggerHaptic('medium');
    setGpsCorners((prev) => [
      ...prev,
      { id: `c-${Date.now()}`, lat: currentFix.lat, lng: currentFix.lng, accuracy: currentFix.accuracy },
    ]);
  };

  const gpsMetrics = useMemo(() => {
    const raw = computePolygonMetrics(gpsCorners);
    const areaSqFt = raw.areaSqMeters * SQFT_PER_SQM;
    const perimeterFt = raw.perimeterMeters * FEET_PER_METER;
    const edgeFeet = raw.edgeMeters.map((m) => m * FEET_PER_METER);
    let lengthFt = 0;
    let widthFt = 0;
    if (edgeFeet.length === 1) lengthFt = edgeFeet[0];
    else if (edgeFeet.length === 4) {
      const pairA = (edgeFeet[0] + edgeFeet[2]) / 2;
      const pairB = (edgeFeet[1] + edgeFeet[3]) / 2;
      lengthFt = Math.max(pairA, pairB);
      widthFt = Math.min(pairA, pairB);
    } else if (edgeFeet.length >= 2) {
      const sorted = [...edgeFeet].sort((a, b) => b - a);
      lengthFt = sorted[0];
      widthFt = sorted[1] ?? 0;
    }
    return {
      ...raw,
      edgeFeet,
      perimeterFt,
      areaSqFt,
      cents: areaSqFt / 435.6,
      grounds: areaSqFt / 2400,
      lengthFt,
      widthFt,
    };
  }, [gpsCorners]);

  const manualLandMetrics = useMemo(() => {
    const factor = landUnit === 'm' ? FEET_PER_METER : 1;
    const n = Math.max(0, (parseFloat(landNorth) || 0) * factor);
    const s = Math.max(0, (parseFloat(landSouth) || 0) * factor);
    const e = Math.max(0, (parseFloat(landEast) || 0) * factor);
    const w = Math.max(0, (parseFloat(landWest) || 0) * factor);
    const areaSqFt = ((n + s) / 2) * ((e + w) / 2);
    return {
      avgWidth: (n + s) / 2,
      avgLength: (e + w) / 2,
      areaSqFt,
      perimeterFt: n + s + e + w,
      cents: areaSqFt / 435.6,
      grounds: areaSqFt / 2400,
    };
  }, [landNorth, landSouth, landEast, landWest, landUnit]);

  // Draw GPS Plot Polygon Canvas
  useEffect(() => {
    if (mode !== 'gps') return;
    const canvas = gpsCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = Math.max(240, gpsBoxSize.w);
    const cssH = Math.max(200, gpsBoxSize.h);
    canvas.width = Math.floor(cssW * dpr);
    canvas.height = Math.floor(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#120E0B';
    ctx.fillRect(0, 0, cssW, cssH);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 28; x < cssW; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }
    for (let y = 28; y < cssH; y += 28) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cssW, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#F59E0B';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(isEn ? 'N ↑' : 'வடக்கு ↑', cssW - 12, 20);

    const pts = gpsMetrics.projectedPoints;
    if (pts.length === 0) {
      ctx.fillStyle = '#B8ABA0';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        isEn ? 'Start GPS and tap "Mark Corner" at each plot corner' : 'GPS தொடங்கி ஒவ்வொரு மூலையிலும் "மூலை குறி" தட்டவும்',
        cssW / 2,
        cssH / 2
      );
      return;
    }

    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const spanX = Math.max(2, maxX - minX);
    const spanY = Math.max(2, maxY - minY);
    const pad = 40;
    const scale = Math.min((cssW - pad * 2) / spanX, (cssH - pad * 2) / spanY);
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    const mapped = pts.map((p) => ({
      cx: cssW / 2 + (p.x - midX) * scale,
      cy: cssH / 2 - (p.y - midY) * scale,
    }));

    if (mapped.length >= 3) {
      ctx.beginPath();
      mapped.forEach((m, i) => (i === 0 ? ctx.moveTo(m.cx, m.cy) : ctx.lineTo(m.cx, m.cy)));
      ctx.closePath();
      ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
      ctx.fill();
    }

    if (mapped.length >= 2) {
      const count = mapped.length >= 3 ? mapped.length : mapped.length - 1;
      for (let i = 0; i < count; i++) {
        const a = mapped[i];
        const b = mapped[(i + 1) % mapped.length];
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(a.cx, a.cy);
        ctx.lineTo(b.cx, b.cy);
        ctx.stroke();

        const ft = gpsMetrics.edgeFeet[i] ?? 0;
        const label = isEn ? `${ft.toFixed(1)} ft` : `${ft.toFixed(1)} அடி`;
        const mx = (a.cx + b.cx) / 2;
        const my = (a.cy + b.cy) / 2;
        ctx.fillStyle = 'rgba(15, 12, 9, 0.88)';
        ctx.beginPath();
        ctx.roundRect(mx - 28, my - 10, 56, 20, 5);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.font = '700 10px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my);
      }
    }

    mapped.forEach((m, idx) => {
      ctx.beginPath();
      ctx.arc(m.cx, m.cy, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFBEB';
      ctx.stroke();
      ctx.fillStyle = '#14110E';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), m.cx, m.cy + 0.5);
    });
  }, [mode, gpsMetrics, gpsBoxSize, isEn]);

  const handleSaveGpsMeasurement = (useManual = false) => {
    const areaSqFt = useManual ? manualLandMetrics.areaSqFt : gpsMetrics.areaSqFt;
    const perimeterFt = useManual ? manualLandMetrics.perimeterFt : gpsMetrics.perimeterFt;
    const widthFt = useManual ? manualLandMetrics.avgWidth : gpsMetrics.widthFt;
    const lengthFt = useManual ? manualLandMetrics.avgLength : gpsMetrics.lengthFt;

    if (areaSqFt <= 0) {
      onToast?.(t('குறைந்தது 3 மூலைகள் அல்லது 4 பக்க அளவுகளை உள்ளிடவும்', 'Mark at least 3 corners or enter plot sides'));
      return;
    }

    const entry: SavedMeasurement = {
      id: `gps-${Date.now()}`,
      mode: 'gps',
      label: gpsLabel.trim() || t('நில அளவீடு', 'Land Plot'),
      widthFt: lengthFt,
      heightFt: widthFt,
      areaSqFt,
      perimeterFt,
      cents: areaSqFt / 435.6,
      grounds: areaSqFt / 2400,
      calibrated: true,
      createdAt: new Date().toLocaleString(isEn ? 'en-IN' : 'ta-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setSavedList((prev) => [entry, ...prev]);
    setGpsLabel('');
    triggerHaptic('medium');
    onToast?.(t('நில அளவீடு சேமிக்கப்பட்டது', 'Land measurement saved'));
  };

  const handleCopySaved = async (item: SavedMeasurement) => {
    const areaFmt = item.areaSqFt ? fmtArea(item.areaSqFt, displayUnit, isEn) : null;
    const summary =
      item.mode === 'gps' && item.areaSqFt
        ? `${item.label}: ${item.areaSqFt.toFixed(1)} Sq.Ft · ${item.cents?.toFixed(2)} Cents · ${item.grounds?.toFixed(2)} Grounds`
        : [
            item.label,
            `W/L: ${fmtDim(item.widthFt, displayUnit, isEn)}`,
            item.heightFt ? `H: ${fmtDim(item.heightFt, displayUnit, isEn)}` : '',
            item.depthFt ? `D: ${fmtDim(item.depthFt, displayUnit, isEn)}` : '',
            areaFmt ? `Area: ${areaFmt.primary}` : '',
            item.volumeCuFt ? `Vol: ${fmtVolume(item.volumeCuFt, displayUnit, isEn)}` : '',
          ]
            .filter(Boolean)
            .join(' | ');
    try {
      await navigator.clipboard.writeText(summary);
      onToast?.(t('நகலெடுக்கப்பட்டது', 'Copied'));
    } catch {
      // ignore clipboard errors
    }
  };

  const stepGuidance =
    step === 'capture'
      ? t(
          '1. பொருளின் அருகே ATM அட்டை / அளவுகோல் வைத்து நேராகப் படம் எடுக்கவும்',
          '1. Place an ATM card or ruler beside the object & capture straight'
        )
      : step === 'calibrate'
      ? calibrationKind === 'reference'
        ? t(
            '2. நீல புள்ளிகளை (1 — 2) அட்டை / அளவுகோலின் இரு முனைகளில் இழுத்து பொருத்தவும்',
            '2. Drag blue handles (1 — 2) onto both edges of your card / ruler'
          )
        : t(
            '2. கேமராவிற்கும் பொருளுக்கும் இடைப்பட்ட தூரத்தை அமைக்கவும்',
            '2. Set approximate distance from camera to surface'
          )
      : t(
          '3. மஞ்சள் புள்ளிகளை (W1 — W2) பொருளின் முனைகளில் இழுத்து துல்லியமாக அளவிடவும்',
          '3. Drag yellow handles (W1 — W2) onto object edges for exact size'
        );

  return (
    <div className="space-y-4">
      <section
        className={`w-full max-w-full ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-lg overflow-hidden`}
      >
        {/* Clean Compact Header */}
        <div className="px-4 pt-4 sm:px-6 sm:pt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
              <AlaveeduRealisticIcon className="w-6 h-6" />
            </span>
            <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug break-words">
              {t('அளவீடு', 'Alaveedu Measure')}
            </h2>
          </div>

          <div
            role="tablist"
            aria-label={t('அளவீட்டு முறை', 'Measurement mode')}
            className="inline-flex p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'camera'}
              onClick={() => {
                triggerHaptic('light');
                setMode('camera');
              }}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'camera'
                  ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                  : 'text-[#DCD4CA] dark:text-stone-700'
              }`}
            >
              <Camera className="w-3.5 h-3.5 shrink-0" />
              <span>{t('கேமரா', 'Camera')}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'gps'}
              onClick={() => {
                triggerHaptic('light');
                setMode('gps');
              }}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'gps'
                  ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white shadow-xs'
                  : 'text-[#DCD4CA] dark:text-stone-700'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{t('GPS நிலம்', 'GPS Land')}</span>
            </button>
          </div>
        </div>

        {/* ============================================================
            MODE 1: 3-STEP EXACT PHOTO MEASUREMENT (CAPTURE -> CALIBRATE -> MEASURE)
           ============================================================ */}
        {mode === 'camera' && (
          <div className="px-4 py-4 sm:px-6 sm:py-5 space-y-3">
            {/* Simple 3-Step Progress Strip + 4-Unit Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] flex-1">
                {(
                  [
                    { id: 'capture' as CameraStep, num: '1', label: t('படம் எடு', 'Capture') },
                    { id: 'calibrate' as CameraStep, num: '2', label: t('அளவுகோல்', 'Calibrate') },
                    { id: 'measure' as CameraStep, num: '3', label: t('அளவிடு', 'Measure') },
                  ] as const
                ).map((s) => {
                  const locked = s.id !== 'capture' && !photoDims;
                  const active = step === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        if (s.id === 'capture') {
                          handleRetakePhoto();
                        } else if (!locked) {
                          triggerHaptic('light');
                          setStep(s.id);
                        }
                      }}
                      className={`min-h-[36px] px-2 rounded-lg text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1 truncate transition-colors cursor-pointer disabled:opacity-40 ${
                        active
                          ? 'bg-[#6B0F1A] text-[#FCD34D] dark:text-white'
                          : 'text-[#B8ABA0] dark:text-stone-600'
                      }`}
                    >
                      <span className="font-mono-tabular">{s.num}.</span>
                      <span className="truncate">{s.label}</span>
                    </button>
                  );
                })}
              </div>

              <div
                role="radiogroup"
                aria-label={t('அளவீட்டு அலகு', 'Measurement unit')}
                className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] shrink-0"
              >
                {DISPLAY_UNITS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    role="radio"
                    aria-checked={displayUnit === u.id}
                    onClick={() => {
                      triggerHaptic('light');
                      setDisplayUnit(u.id);
                    }}
                    className={`min-h-[34px] px-2 rounded-lg text-[11px] font-extrabold whitespace-nowrap transition-colors cursor-pointer ${
                      displayUnit === u.id
                        ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                        : 'text-[#DCD4CA] dark:text-stone-700'
                    }`}
                  >
                    {u.id}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Camera / Frozen Photo Workspace */}
            <div
              className={
                isFullscreen
                  ? 'fixed inset-0 z-50 bg-black flex flex-col'
                  : 'rounded-2xl overflow-hidden bg-[#0E0B09] shadow-lg'
              }
            >
              {/* Slim Top Guidance + Accuracy Indicator */}
              <div className="bg-black/85 px-3 py-2 flex items-center justify-between gap-2 text-white">
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] sm:text-xs font-bold text-[#FCD34D] leading-snug line-clamp-2">
                    {stepGuidance}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {step !== 'capture' && (
                    <span
                      className={`px-2 py-1 rounded-md text-[10px] font-extrabold whitespace-nowrap ${
                        calibrationKind === 'reference'
                          ? 'bg-emerald-600/90 text-white'
                          : 'bg-amber-600/85 text-white'
                      }`}
                    >
                      {calibrationKind === 'reference' ? t('துல்லியம் ✓', 'Exact ✓') : t('தோராயம்', 'Approx')}
                    </span>
                  )}

                  {step !== 'capture' && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSnapStraight((prev) => !prev);
                      }}
                      title={t('நேர்கோடு பூட்டு (0°/90°)', 'Straight snap (0°/90°)')}
                      className={`min-h-[34px] px-2 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        snapStraight ? 'bg-amber-500/25 text-[#FCD34D]' : 'bg-white/10 text-stone-300'
                      }`}
                    >
                      {snapStraight ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      <span className="hidden sm:inline">{t('நேர்கோடு', 'Snap')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsFullscreen((prev) => !prev)}
                    aria-label={isFullscreen ? t('மூடு', 'Exit fullscreen') : t('முழுத்திரை', 'Fullscreen')}
                    className="min-h-[34px] min-w-[34px] rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
                  >
                    {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Video / Photo Canvas Area */}
              <div
                ref={viewportBoxRef}
                className={`relative w-full overflow-hidden select-none touch-none ${
                  isFullscreen ? 'flex-1 min-h-0' : 'aspect-[4/3] sm:aspect-[16/10] max-h-[440px]'
                }`}
              >
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`absolute inset-0 w-full h-full object-contain bg-black ${
                    step === 'capture' && cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                />
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className={`absolute inset-0 w-full h-full ${step === 'capture' ? 'pointer-events-none' : 'cursor-grab active:cursor-grabbing'}`}
                />

                {/* Step 1 Idle Launch Overlay */}
                {step === 'capture' && !cameraActive && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 bg-black/40">
                    <button
                      type="button"
                      disabled={cameraLoading}
                      onClick={() => void startCamera()}
                      className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-xl cursor-pointer disabled:opacity-60"
                    >
                      <Camera className="w-5 h-5 shrink-0" />
                      <span>
                        {cameraLoading ? t('தொடங்குகிறது...', 'Starting...') : t('கேமரா தொடங்கு', 'Open Camera')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>{t('அல்லது படம் பதிவேற்று', 'Or Upload Photo')}</span>
                    </button>
                  </div>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />

              {/* Step-Specific Clean Action Bar Below Viewfinder */}
              <div className="bg-[#1A1512] px-3 py-2.5 flex items-center justify-between gap-2">
                {step === 'capture' && (
                  <>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[42px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>{t('படம்', 'Photo')}</span>
                    </button>

                    <button
                      type="button"
                      disabled={!cameraActive}
                      onClick={handleCapturePhoto}
                      className="min-h-[46px] px-5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 disabled:opacity-40 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <Camera className="w-4 h-4 shrink-0" />
                      <span>{t('படம் எடு & அளவிடு', 'Capture Photo')}</span>
                    </button>

                    <div className="w-[64px] shrink-0" aria-hidden="true" />
                  </>
                )}

                {step === 'calibrate' && (
                  <>
                    <button
                      type="button"
                      onClick={handleRetakePhoto}
                      className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 shrink-0" />
                      <span>{t('மீண்டும் படம்', 'Retake')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium');
                        setStep('measure');
                      }}
                      className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 shadow-md cursor-pointer"
                    >
                      <Check className="w-4 h-4 shrink-0" />
                      <span>{t('பொருத்திவிட்டேன் · அளவிடு →', 'Calibrated · Measure →')}</span>
                    </button>
                  </>
                )}

                {step === 'measure' && (
                  <>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleRetakePhoto}
                        className="min-h-[42px] px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden min-[380px]:inline">{t('புதிய படம்', 'Retake')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setStep('calibrate');
                        }}
                        className="min-h-[42px] px-3 rounded-xl bg-sky-600/25 hover:bg-sky-600/35 text-sky-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Ruler className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('அளவுகோல்', 'Scale')}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsFullscreen(false);
                        handleSaveCameraMeasurement(false);
                      }}
                      className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-4 h-4 shrink-0" />
                      <span>{t('சேமி', 'Save')}</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {cameraError && (
              <div className="rounded-xl bg-amber-950/55 dark:bg-amber-50 px-3.5 py-2.5 text-xs text-amber-200 dark:text-amber-900">
                {cameraError}
              </div>
            )}

            {/* STEP 2 CONTROLS: Choose Card / Ruler Reference (Exact) OR Distance Fallback */}
            {step === 'calibrate' && (
              <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                    {calibrationKind === 'reference'
                      ? t('படத்தில் உள்ள அளவுகோல் பொருள்', 'Reference Object in Photo')
                      : t('கேமரா தூரம் (தோராயம்)', 'Camera Distance (Approx)')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setCalibrationKind((prev) => (prev === 'reference' ? 'distance' : 'reference'));
                    }}
                    className="text-[11px] font-bold text-[#F59E0B] dark:text-amber-700 underline underline-offset-2 cursor-pointer"
                  >
                    {calibrationKind === 'reference'
                      ? t('அளவுகோல் இல்லையா? தூரம் அமை', 'No card? Use Distance')
                      : t('துல்லிய அளவுகோல் பயன்படுத்து', 'Use Exact Card / Ruler')}
                  </button>
                </div>

                {calibrationKind === 'reference' ? (
                  <div className="space-y-2.5">
                    <select
                      value={refPresetId}
                      onChange={(e) => setRefPresetId(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#171411] text-xs sm:text-sm font-bold text-[#F8F4EE] dark:bg-white dark:text-[#14110E] focus:outline-none cursor-pointer"
                    >
                      {REFERENCE_PRESETS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {isEn ? p.labelEn : p.labelTa}
                        </option>
                      ))}
                    </select>

                    {refPresetId === 'custom' && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0.1"
                          step="0.1"
                          value={customRefValue}
                          onChange={(e) => setCustomRefValue(e.target.value)}
                          placeholder={t('அளவு', 'Size')}
                          className="flex-1 min-h-[42px] px-3 rounded-xl bg-[#171411] text-sm font-mono-tabular font-bold text-[#F8F4EE] dark:bg-white dark:text-[#14110E] focus:outline-none"
                        />
                        <select
                          value={customRefUnit}
                          onChange={(e) => setCustomRefUnit(e.target.value as MeasureUnit)}
                          className="min-h-[42px] px-3 rounded-xl bg-[#171411] text-xs font-bold text-[#F8F4EE] dark:bg-white dark:text-[#14110E] focus:outline-none"
                        >
                          <option value="cm">{t('செ.மீ (cm)', 'cm')}</option>
                          <option value="in">{t('அங்குலம் (in)', 'in')}</option>
                          <option value="ft">{t('அடி (ft)', 'ft')}</option>
                          <option value="m">{t('மீட்டர் (m)', 'm')}</option>
                        </select>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-[#B8ABA0] dark:text-stone-600">{t('தூரம்', 'Distance')}</span>
                      <span className="font-extrabold text-[#F59E0B] dark:text-amber-700">
                        {fmtCanvasTag(cameraDistanceFt, displayUnit, isEn)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={20}
                      step={0.25}
                      value={cameraDistanceFt}
                      onChange={(e) => setCameraDistanceFt(parseFloat(e.target.value))}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 3 CONTROLS: Independent Width / Height / Depth Bars + Live Exact Results */}
            {step === 'measure' && (
              <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-3">
                {/* Dimension Bar Toggles */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveSegment('width');
                    }}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer ${
                      activeSegment === 'width'
                        ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                        : 'bg-[#171411] text-[#F59E0B] dark:bg-white dark:text-amber-700'
                    }`}
                  >
                    <span>W: {t('அகலம்', 'Width')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleOptionalSegment('height')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                      segments.height
                        ? activeSegment === 'height'
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-950/60 text-emerald-300 dark:bg-emerald-100 dark:text-emerald-800'
                        : 'bg-[#171411] text-[#DCD4CA] dark:bg-white dark:text-stone-700'
                    }`}
                  >
                    {!segments.height && <Plus className="w-3.5 h-3.5" />}
                    <span>{segments.height ? t('H: உயரம் ✓', 'H: Height ✓') : t('உயரம் (H)', 'Height (H)')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleOptionalSegment('depth')}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                      segments.depth
                        ? activeSegment === 'depth'
                          ? 'bg-sky-600 text-white'
                          : 'bg-sky-950/60 text-sky-300 dark:bg-sky-100 dark:text-sky-800'
                        : 'bg-[#171411] text-[#DCD4CA] dark:bg-white dark:text-stone-700'
                    }`}
                  >
                    {!segments.depth && <Plus className="w-3.5 h-3.5" />}
                    <span>{segments.depth ? t('D: ஆழம் ✓', 'D: Depth ✓') : t('ஆழம் (D)', 'Depth (D)')}</span>
                  </button>
                </div>

                {/* Live Exact Values */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                    <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('அகலம் / நீளம் (W)', 'Width / Length')}</div>
                    <div className="text-xs sm:text-sm font-extrabold font-mono-tabular text-[#F59E0B] dark:text-amber-700 mt-0.5">
                      {fmtDim(measuredMetrics.widthFt, displayUnit, isEn)}
                    </div>
                  </div>

                  {measuredMetrics.heightFt > 0 && (
                    <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                      <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('உயரம் (H)', 'Height')}</div>
                      <div className="text-xs sm:text-sm font-extrabold font-mono-tabular text-emerald-400 dark:text-emerald-700 mt-0.5">
                        {fmtDim(measuredMetrics.heightFt, displayUnit, isEn)}
                      </div>
                    </div>
                  )}

                  {measuredMetrics.depthFt > 0 && (
                    <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                      <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('ஆழம் (D)', 'Depth')}</div>
                      <div className="text-xs sm:text-sm font-extrabold font-mono-tabular text-sky-400 dark:text-sky-700 mt-0.5">
                        {fmtDim(measuredMetrics.depthFt, displayUnit, isEn)}
                      </div>
                    </div>
                  )}

                  {measuredMetrics.areaSqFt > 0 && (
                    <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                      <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('பரப்பளவு', 'Area')}</div>
                      <div className="text-xs sm:text-sm font-extrabold font-mono-tabular text-[#F8F4EE] dark:text-[#14110E] mt-0.5">
                        {fmtArea(measuredMetrics.areaSqFt, displayUnit, isEn).primary}
                      </div>
                      <div className="text-[10px] font-mono-tabular text-[#B8ABA0] dark:text-stone-500">
                        {fmtArea(measuredMetrics.areaSqFt, displayUnit, isEn).secondary}
                      </div>
                    </div>
                  )}

                  {measuredMetrics.volumeCuFt > 0 && (
                    <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                      <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('கன அளவு', 'Volume')}</div>
                      <div className="text-xs sm:text-sm font-extrabold font-mono-tabular text-sky-400 dark:text-sky-700 mt-0.5">
                        {fmtVolume(measuredMetrics.volumeCuFt, displayUnit, isEn)}
                      </div>
                    </div>
                  )}
                </div>

                {/* Label & Save */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={measurementLabel}
                    onChange={(e) => setMeasurementLabel(e.target.value)}
                    placeholder={t('பெயர் (எ.கா: பெட்டி / பாட்டில் / சுவர்)', 'Name (e.g. Box / Bottle / Wall)')}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#171411] text-xs font-semibold text-[#F8F4EE] placeholder:text-stone-500 dark:bg-white dark:text-[#14110E] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveCameraMeasurement(false)}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    {t('சேமி', 'Save')}
                  </button>
                </div>
              </div>
            )}

            {/* Collapsible Quick Manual Unit & Area/Volume Calculator */}
            <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-2.5">
              <button
                type="button"
                onClick={() => setShowManualCalc((prev) => !prev)}
                className="w-full flex items-center justify-between text-xs font-bold text-[#F59E0B] dark:text-amber-700 cursor-pointer"
              >
                <span>{t('கைமுறை அளவு மாற்றி (cm · in · ft · m)', 'Manual Converter (cm · in · ft · m)')}</span>
                <span>{showManualCalc ? '▴' : '▾'}</span>
              </button>

              {showManualCalc && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={manualLength}
                      onChange={(e) => setManualLength(e.target.value)}
                      placeholder={t(`நீளம் (${unitShort(displayUnit, isEn)})`, `Length (${displayUnit})`)}
                      className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#171411] text-xs sm:text-sm font-mono-tabular font-bold text-[#F8F4EE] placeholder:text-stone-500 dark:bg-white dark:text-[#14110E] focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={manualHeight}
                      onChange={(e) => setManualHeight(e.target.value)}
                      placeholder={t(`உயரம் (${unitShort(displayUnit, isEn)})`, `Height (${displayUnit})`)}
                      className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#171411] text-xs sm:text-sm font-mono-tabular font-bold text-[#F8F4EE] placeholder:text-stone-500 dark:bg-white dark:text-[#14110E] focus:outline-none"
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={manualDepth}
                      onChange={(e) => setManualDepth(e.target.value)}
                      placeholder={t(`ஆழம் (${unitShort(displayUnit, isEn)})`, `Depth (${displayUnit})`)}
                      className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#171411] text-xs sm:text-sm font-mono-tabular font-bold text-[#F8F4EE] placeholder:text-stone-500 dark:bg-white dark:text-[#14110E] focus:outline-none"
                    />
                  </div>

                  {manualMetrics.l > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular text-[#DCD4CA] dark:text-stone-700">
                      <div className="flex flex-wrap gap-x-3 gap-y-1">
                        <span>{fmtDim(manualMetrics.l, displayUnit, isEn)}</span>
                        {manualMetrics.areaSqFt > 0 && (
                          <span className="font-bold text-emerald-400 dark:text-emerald-700">
                            {fmtArea(manualMetrics.areaSqFt, displayUnit, isEn).primary}
                          </span>
                        )}
                        {manualMetrics.volumeCuFt > 0 && (
                          <span className="font-bold text-sky-400 dark:text-sky-700">
                            {fmtVolume(manualMetrics.volumeCuFt, displayUnit, isEn)}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSaveCameraMeasurement(true)}
                        className="min-h-[36px] px-3.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white text-xs font-extrabold cursor-pointer"
                      >
                        {t('சேமி', 'Save')}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================
            MODE 2: GPS BOUNDARY WALK MODE
           ============================================================ */}
        {mode === 'gps' && (
          <div className="px-4 py-4 sm:px-6 sm:py-5 space-y-3.5">
            <div className="rounded-2xl overflow-hidden bg-[#120E0B] shadow-md">
              <div className="bg-black/85 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-tabular text-stone-200 truncate">
                  {currentFix
                    ? `${currentFix.lat.toFixed(5)}°, ${currentFix.lng.toFixed(5)}° · ±${Math.round(currentFix.accuracy)}m`
                    : t('GPS சிக்னல் தயார் நிலையில் இல்லை', 'GPS standby')}
                </span>
                <button
                  type="button"
                  onClick={() => (gpsWatching ? stopGps() : startGpsTracking())}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-extrabold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                    gpsWatching
                      ? 'bg-[#6B0F1A] text-white'
                      : 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                  }`}
                >
                  <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                  <span>{gpsWatching ? t('நிறுத்து', 'Stop') : t('GPS தொடங்கு', 'Start GPS')}</span>
                </button>
              </div>

              <div ref={gpsBoxRef} className="w-full h-[220px] sm:h-[250px]">
                <canvas ref={gpsCanvasRef} className="w-full h-full block" />
              </div>

              <div className="bg-[#1A1512] px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={gpsCorners.length === 0}
                    onClick={() => setGpsCorners((prev) => prev.slice(0, -1))}
                    aria-label={t('பின்செல்', 'Undo')}
                    className="min-h-[42px] px-3 rounded-xl bg-white/10 disabled:opacity-35 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Undo2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={gpsCorners.length === 0}
                    onClick={() => setGpsCorners([])}
                    aria-label={t('அழி', 'Clear')}
                    className="min-h-[42px] px-3 rounded-xl bg-white/10 disabled:opacity-35 text-rose-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!currentFix}
                  onClick={handleMarkGpsCorner}
                  className="min-h-[44px] px-4 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] disabled:opacity-40 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>{t(`மூலை குறி (${gpsCorners.length})`, `Mark (${gpsCorners.length})`)}</span>
                </button>

                <button
                  type="button"
                  disabled={gpsCorners.length < 3}
                  onClick={() => handleSaveGpsMeasurement(false)}
                  className="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 disabled:opacity-35 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4 shrink-0" />
                  <span>{t('சேமி', 'Save')}</span>
                </button>
              </div>
            </div>

            {gpsError && (
              <div className="rounded-xl bg-amber-950/55 dark:bg-amber-50 px-3.5 py-2.5 text-xs text-amber-200 dark:text-amber-900">
                {gpsError}
              </div>
            )}

            {gpsCorners.length >= 2 && (
              <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-2.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                    <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('சதுர அடி', 'Sq.Ft')}</div>
                    <div className="text-sm sm:text-base font-extrabold font-mono-tabular text-[#F59E0B] dark:text-amber-700">
                      {gpsMetrics.areaSqFt.toFixed(1)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                    <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('சென்ட்', 'Cents')}</div>
                    <div className="text-sm sm:text-base font-extrabold font-mono-tabular text-emerald-400 dark:text-emerald-700">
                      {gpsMetrics.cents.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                    <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('கிரவுண்ட்', 'Grounds')}</div>
                    <div className="text-sm sm:text-base font-extrabold font-mono-tabular text-sky-400 dark:text-sky-700">
                      {gpsMetrics.grounds.toFixed(2)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#171411] dark:bg-white p-2.5">
                    <div className="text-[10.5px] text-[#B8ABA0] dark:text-stone-500">{t('சுற்றளவு', 'Perimeter')}</div>
                    <div className="text-sm font-extrabold font-mono-tabular text-[#F8F4EE] dark:text-[#14110E]">
                      {gpsMetrics.perimeterFt.toFixed(1)} {t('அடி', 'ft')}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={gpsLabel}
                    onChange={(e) => setGpsLabel(e.target.value)}
                    placeholder={t('நிலத்தின் பெயர்', 'Plot name')}
                    className="flex-1 min-h-[40px] px-3 rounded-xl bg-[#171411] text-xs font-semibold text-[#F8F4EE] placeholder:text-stone-500 dark:bg-white dark:text-[#14110E] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={gpsCorners.length < 3}
                    onClick={() => handleSaveGpsMeasurement(false)}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-600 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {t('சேமி', 'Save')}
                  </button>
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualLand((prev) => !prev)}
                  className="text-xs sm:text-sm font-bold text-[#F59E0B] dark:text-amber-700 cursor-pointer"
                >
                  {showManualLand
                    ? t('கைமுறை நில அளவீடு (4 பக்கங்கள்) ▴', 'Manual Plot Calculator (4 Sides) ▴')
                    : t('கைமுறை நில அளவீடு (4 பக்கங்கள்) ▾', 'Manual Plot Calculator (4 Sides) ▾')}
                </button>
                {showManualLand && (
                  <div className="inline-flex rounded-lg bg-[#171411] dark:bg-white p-0.5">
                    {(['ft', 'm'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setLandUnit(u)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          landUnit === u
                            ? 'bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white'
                            : 'text-[#B8ABA0] dark:text-stone-600'
                        }`}
                      >
                        {u === 'ft' ? t('அடி', 'ft') : t('மீ', 'm')}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {showManualLand && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { label: t('வடக்கு', 'North'), val: landNorth, set: setLandNorth },
                      { label: t('தெற்கு', 'South'), val: landSouth, set: setLandSouth },
                      { label: t('கிழக்கு', 'East'), val: landEast, set: setLandEast },
                      { label: t('மேற்கு', 'West'), val: landWest, set: setLandWest },
                    ].map((side) => (
                      <div key={side.label}>
                        <label className="block text-[10.5px] font-semibold text-[#B8ABA0] dark:text-stone-600 mb-1">
                          {side.label}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.5"
                          value={side.val}
                          onChange={(e) => side.set(e.target.value)}
                          className="w-full min-h-[40px] px-2.5 rounded-xl bg-[#171411] text-sm font-mono-tabular font-bold text-[#F8F4EE] dark:bg-white dark:text-[#14110E] focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-extrabold text-[#F59E0B] dark:text-amber-700">
                        {manualLandMetrics.areaSqFt.toFixed(1)} {t('ச.அடி', 'Sq.Ft')}
                      </span>
                      <span className="font-bold text-emerald-400 dark:text-emerald-700">
                        {manualLandMetrics.cents.toFixed(2)} {t('சென்ட்', 'Cents')}
                      </span>
                      <span className="font-bold text-sky-400 dark:text-sky-700">
                        {manualLandMetrics.grounds.toFixed(2)} {t('கிரவுண்ட்', 'Grounds')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSaveGpsMeasurement(true)}
                      className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] text-white text-xs font-extrabold cursor-pointer"
                    >
                      {t('சேமி', 'Save')}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Saved Measurements */}
      {savedList.length > 0 && (
        <section
          className={`w-full max-w-full ${cardRadius} bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-md p-4 sm:p-5 space-y-2.5`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#F59E0B] dark:text-amber-700">
              {t(`சேமித்த அளவீடுகள் (${savedList.length})`, `Saved (${savedList.length})`)}
            </h3>
            <button
              type="button"
              onClick={() => setSavedList([])}
              className="text-xs font-semibold text-rose-400 dark:text-rose-600 cursor-pointer"
            >
              {t('அழி', 'Clear')}
            </button>
          </div>

          <div className="space-y-2">
            {savedList.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[#F8F4EE] dark:text-[#14110E] truncate">
                    {item.label}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#DCD4CA] dark:text-stone-700 truncate">
                    {item.mode === 'gps' && item.areaSqFt
                      ? `${item.areaSqFt.toFixed(1)} Sq.Ft · ${item.cents?.toFixed(2)} ${t('சென்ட்', 'Cents')} · ${item.grounds?.toFixed(2)} ${t('கிரவுண்ட்', 'Gr')}`
                      : [
                          fmtDim(item.widthFt, displayUnit, isEn),
                          item.areaSqFt ? fmtArea(item.areaSqFt, displayUnit, isEn).primary : '',
                          item.volumeCuFt ? fmtVolume(item.volumeCuFt, displayUnit, isEn) : '',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopySaved(item)}
                    aria-label={t('நகலெடு', 'Copy')}
                    className="w-8 h-8 rounded-lg bg-[#171411] dark:bg-white text-[#DCD4CA] dark:text-stone-700 flex items-center justify-center cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavedList((prev) => prev.filter((x) => x.id !== item.id))}
                    aria-label={t('நீக்கு', 'Delete')}
                    className="w-8 h-8 rounded-lg bg-[#171411] dark:bg-white text-stone-400 hover:text-rose-400 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
