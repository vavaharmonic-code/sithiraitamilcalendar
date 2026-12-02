import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Cloud,
  CloudRain,
  Compass,
  Droplets,
  Eye,
  Gauge,
  Loader2,
  LocateFixed,
  MapPin,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
  X,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import type { DistrictCityOption, TamilDistrictEntry } from '../data/tamilNaduDistricts';
import type { LiveWeatherPayload } from '../types/weather';
import { triggerHaptic } from '../utils/haptics';
import { LocationDropdownSelector } from './LocationDropdownSelector';

interface LiveWeatherWidgetProps {
  deviceView?: 'android-phone' | 'iphone-tablet' | 'desktop';
  onToast?: (msg: string) => void;
}

interface SavedLocationState {
  lat: number;
  lng: number;
  mode: 'gps' | 'manual';
  districtId?: string;
  cityEn?: string;
  placeQuery?: string;
}

const LAST_COORDS_KEY = 'sithirai_last_gps_coords_v3';

function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function loadSavedLocation(): SavedLocationState | null {
  try {
    const raw = localStorage.getItem(LAST_COORDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLocationState>;
    if (typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
      return {
        lat: parsed.lat,
        lng: parsed.lng,
        mode: parsed.mode === 'manual' ? 'manual' : 'gps',
        districtId: typeof parsed.districtId === 'string' ? parsed.districtId : undefined,
        cityEn: typeof parsed.cityEn === 'string' ? parsed.cityEn : undefined,
        placeQuery: typeof parsed.placeQuery === 'string' ? parsed.placeQuery : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Rich, crisp, self-contained 3D-shaded Weather SVG icon.
 * Renders identically across mobile, tablet, and desktop with zero external image delay
 * or wireframe fallback mismatch.
 */
function WeatherRealisticIcon({
  conditionType = 'PARTLY_CLOUDY',
  isDaytime = true,
  className = 'w-8 h-8',
}: {
  conditionType?: string;
  isDaytime?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const type = (conditionType || 'PARTLY_CLOUDY').toUpperCase();

  const isThunder = type.includes('THUNDER');
  const isHeavyRain = type.includes('HEAVY_RAIN') || type === 'RAIN' || type.includes('MODERATE');
  const isDrizzle =
    type.includes('SHOWER') || type.includes('LIGHT_RAIN') || type.includes('DRIZZLE');
  const isFog = type.includes('FOG') || type.includes('MIST') || type.includes('HAZE');
  const isCloudy = type === 'CLOUDY' || type === 'MOSTLY_CLOUDY';
  const isClear = type === 'CLEAR' || type === 'MOSTLY_CLEAR' || type === 'SUNNY';
  const isPartlyCloudy = !isThunder && !isHeavyRain && !isDrizzle && !isFog && !isCloudy && !isClear;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-sun`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF6B7" />
          <stop offset="48%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </radialGradient>
        <radialGradient id={`${uid}-moon`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="55%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id={`${uid}-cloud`} x1="24" y1="16" x2="24" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="62%" stopColor="#E5E7EB" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`${uid}-cloud-back`} x1="16" y1="12" x2="16" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3F4F6" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient id={`${uid}-storm`} x1="24" y1="12" x2="24" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="65%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id={`${uid}-drop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`${uid}-bolt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* CLEAR SUNNY DAY */}
      {isClear && isDaytime && (
        <g>
          <circle cx="24" cy="24" r="17" fill="#F59E0B" opacity="0.22" />
          <g stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round">
            <line x1="24" y1="4.5" x2="24" y2="9" />
            <line x1="24" y1="39" x2="24" y2="43.5" />
            <line x1="4.5" y1="24" x2="9" y2="24" />
            <line x1="39" y1="24" x2="43.5" y2="24" />
            <line x1="10.2" y1="10.2" x2="13.4" y2="13.4" />
            <line x1="34.6" y1="34.6" x2="37.8" y2="37.8" />
            <line x1="37.8" y1="10.2" x2="34.6" y2="13.4" />
            <line x1="13.4" y1="34.6" x2="10.2" y2="37.8" />
          </g>
          <circle cx="24" cy="24" r="11" fill={`url(#${uid}-sun)`} />
          <ellipse cx="20.5" cy="20" rx="3.4" ry="2.2" fill="#FFFFFF" opacity="0.45" transform="rotate(-24 20.5 20)" />
        </g>
      )}

      {/* CLEAR NIGHT */}
      {isClear && !isDaytime && (
        <g>
          <circle cx="25" cy="24" r="15" fill="#FDE047" opacity="0.16" />
          <path
            d="M30.5 11.5C23.2 11.9 17.5 17.9 17.5 25.3C17.5 32.9 23.7 39 31.3 39C34.2 39 36.9 38.1 39.1 36.5C32.4 36.4 27 31 27 24.3C27 19.1 29.9 14.6 34.2 12.2C33 11.7 31.8 11.5 30.5 11.5Z"
            fill={`url(#${uid}-moon)`}
          />
          <circle cx="13" cy="14" r="1.7" fill="#FEF08A" />
          <circle cx="10.5" cy="22" r="1.1" fill="#FDE68A" opacity="0.85" />
          <circle cx="37" cy="18" r="1.3" fill="#FEF9C3" />
        </g>
      )}

      {/* PARTLY CLOUDY DAY (Default rich desktop-style icon) */}
      {isPartlyCloudy && isDaytime && (
        <g>
          <circle cx="30" cy="17.5" r="11.5" fill="#F59E0B" opacity="0.2" />
          <g stroke="#FBBF24" strokeWidth="2.1" strokeLinecap="round">
            <line x1="30" y1="4.5" x2="30" y2="7.5" />
            <line x1="40.5" y1="17.5" x2="43.5" y2="17.5" />
            <line x1="37.5" y1="10" x2="39.8" y2="7.7" />
            <line x1="22.5" y1="10" x2="20.2" y2="7.7" />
            <line x1="37.5" y1="25" x2="39.8" y2="27.3" />
          </g>
          <circle cx="30" cy="17.5" r="8.2" fill={`url(#${uid}-sun)`} />
          <ellipse cx="27.5" cy="14.6" rx="2.4" ry="1.5" fill="#FFFFFF" opacity="0.45" transform="rotate(-24 27.5 14.6)" />
          <path
            d="M14.5 38.5H34.5C38.6 38.5 41.8 35.4 41.8 31.4C41.8 27.8 39.2 24.9 35.7 24.4C34.4 19.8 30.2 16.5 25.2 16.5C19.6 16.5 15 20.7 14.4 26.1C10.9 26.6 8.2 29.6 8.2 33.2C8.2 36.1 11 38.5 14.5 38.5Z"
            fill={`url(#${uid}-cloud)`}
          />
          <ellipse cx="23" cy="22.5" rx="6" ry="2.6" fill="#FFFFFF" opacity="0.65" />
        </g>
      )}

      {/* PARTLY CLOUDY NIGHT */}
      {isPartlyCloudy && !isDaytime && (
        <g>
          <circle cx="31.5" cy="16.5" r="10.5" fill="#FDE047" opacity="0.16" />
          <path
            d="M32.4 7.5C27.1 7.8 23 12.2 23 17.5C23 23 27.5 27.5 33 27.5C35.2 27.5 37.2 26.8 38.8 25.6C33.9 25.5 30 21.6 30 16.7C30 12.9 32.1 9.6 35.2 8C34.3 7.6 33.4 7.5 32.4 7.5Z"
            fill={`url(#${uid}-moon)`}
          />
          <circle cx="15" cy="12" r="1.4" fill="#FEF08A" />
          <path
            d="M14.5 39H34.5C38.6 39 41.8 35.9 41.8 31.9C41.8 28.3 39.2 25.4 35.7 24.9C34.4 20.3 30.2 17 25.2 17C19.6 17 15 21.2 14.4 26.6C10.9 27.1 8.2 30.1 8.2 33.7C8.2 36.6 11 39 14.5 39Z"
            fill={`url(#${uid}-cloud)`}
          />
          <ellipse cx="23" cy="23" rx="6" ry="2.5" fill="#FFFFFF" opacity="0.6" />
        </g>
      )}

      {/* CLOUDY / OVERCAST */}
      {isCloudy && (
        <g>
          <path
            d="M18 30H35.5C39.1 30 42 27.2 42 23.7C42 20.5 39.6 17.9 36.5 17.5C35.3 13.5 31.7 10.6 27.4 10.6C22.4 10.6 18.4 14.3 17.9 19C14.8 19.5 12.5 22.1 12.5 25.2C12.5 27.9 14.9 30 18 30Z"
            fill={`url(#${uid}-cloud-back)`}
          />
          <path
            d="M13 38.5H33.5C37.6 38.5 40.8 35.4 40.8 31.4C40.8 27.8 38.2 24.9 34.7 24.4C33.4 19.8 29.2 16.5 24.2 16.5C18.6 16.5 14 20.7 13.4 26.1C9.9 26.6 7.2 29.6 7.2 33.2C7.2 36.1 9.8 38.5 13 38.5Z"
            fill={`url(#${uid}-cloud)`}
          />
          <ellipse cx="22" cy="22.5" rx="6" ry="2.5" fill="#FFFFFF" opacity="0.65" />
        </g>
      )}

      {/* DRIZZLE / RAIN */}
      {(isDrizzle || isHeavyRain) && (
        <g>
          <path
            d="M13.5 31.5H34.5C38.6 31.5 41.8 28.4 41.8 24.4C41.8 20.8 39.2 17.9 35.7 17.4C34.4 12.8 30.2 9.5 25.2 9.5C19.6 9.5 15 13.7 14.4 19.1C10.9 19.6 8.2 22.6 8.2 26.2C8.2 29.1 10.5 31.5 13.5 31.5Z"
            fill={`url(#${uid}-cloud)`}
          />
          <ellipse cx="23" cy="15.5" rx="6" ry="2.5" fill="#FFFFFF" opacity="0.65" />
          <path d="M17.5 34.5C17.5 34.5 15 38.2 15 39.8C15 41.2 16.1 42.3 17.5 42.3C18.9 42.3 20 41.2 20 39.8C20 38.2 17.5 34.5 17.5 34.5Z" fill={`url(#${uid}-drop)`} />
          <path d="M25.5 35.8C25.5 35.8 23 39.5 23 41.1C23 42.5 24.1 43.6 25.5 43.6C26.9 43.6 28 42.5 28 41.1C28 39.5 25.5 35.8 25.5 35.8Z" fill={`url(#${uid}-drop)`} />
          {isHeavyRain && (
            <path d="M33.2 34.5C33.2 34.5 30.7 38.2 30.7 39.8C30.7 41.2 31.8 42.3 33.2 42.3C34.6 42.3 35.7 41.2 35.7 39.8C35.7 38.2 33.2 34.5 33.2 34.5Z" fill={`url(#${uid}-drop)`} />
          )}
        </g>
      )}

      {/* THUNDERSTORM */}
      {isThunder && (
        <g>
          <path
            d="M13.5 30.5H34.5C38.6 30.5 41.8 27.4 41.8 23.4C41.8 19.8 39.2 16.9 35.7 16.4C34.4 11.8 30.2 8.5 25.2 8.5C19.6 8.5 15 12.7 14.4 18.1C10.9 18.6 8.2 21.6 8.2 25.2C8.2 28.1 10.5 30.5 13.5 30.5Z"
            fill={`url(#${uid}-storm)`}
          />
          <polygon
            points="25.5,27 20,36.2 24.6,36.2 22.8,44.2 30.6,33.5 25.8,33.5"
            fill={`url(#${uid}-bolt)`}
          />
          <path d="M15.2 34.2C15.2 34.2 13.4 37 13.4 38.2C13.4 39.2 14.2 40 15.2 40C16.2 40 17 39.2 17 38.2C17 37 15.2 34.2 15.2 34.2Z" fill={`url(#${uid}-drop)`} />
          <path d="M33.8 34.2C33.8 34.2 32 37 32 38.2C32 39.2 32.8 40 33.8 40C34.8 40 35.6 39.2 35.6 38.2C35.6 37 33.8 34.2 33.8 34.2Z" fill={`url(#${uid}-drop)`} />
        </g>
      )}

      {/* FOG / MIST / HAZE */}
      {isFog && (
        <g>
          <path
            d="M13.5 30H34.5C38.4 30 41.5 27 41.5 23.2C41.5 19.8 39 17 35.7 16.5C34.4 12.2 30.4 9 25.6 9C20.2 9 15.8 13 15.2 18.2C11.9 18.7 9.4 21.5 9.4 24.9C9.4 27.7 11.2 30 13.5 30Z"
            fill={`url(#${uid}-cloud)`}
          />
          <rect x="9" y="33.5" width="30" height="2.8" rx="1.4" fill="#CBD5E1" />
          <rect x="13" y="38.5" width="22" height="2.8" rx="1.4" fill="#94A3B8" />
        </g>
      )}
    </svg>
  );
}

export const LiveWeatherWidget: React.FC<LiveWeatherWidgetProps> = ({
  onToast,
}) => {
  const { isEn, t } = useLanguage();

  const [weather, setWeather] = useState<LiveWeatherPayload | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsAccuracyMeters, setGpsAccuracyMeters] = useState<number | null>(null);
  const [gpsPermissionState, setGpsPermissionState] = useState<
    'idle' | 'locating' | 'granted' | 'denied' | 'unsupported'
  >('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCityFallback, setShowCityFallback] = useState(false);
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [selectedCityEn, setSelectedCityEn] = useState<string>('');
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Refs prevent stale mobile GPS callbacks from overwriting a manually selected city
  const selectionModeRef = useRef<'gps' | 'manual'>('gps');
  const manualTargetRef = useRef<{
    lat: number;
    lng: number;
    districtId?: string;
    cityEn?: string;
    placeQuery?: string;
  } | null>(null);
  const lastFetchedCoordsRef = useRef<{
    lat: number;
    lng: number;
    at: number;
    accuracy: number | null;
  } | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const activeFetchRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  const fetchWeatherForTarget = useCallback(
    async (
      lat: number,
      lng: number,
      options?: {
        fromGps?: boolean;
        accuracy?: number | null;
        force?: boolean;
        districtId?: string;
        cityEn?: string;
        placeQuery?: string;
      }
    ) => {
      // Never allow an asynchronous GPS call to overwrite a manually locked city
      if (options?.fromGps && selectionModeRef.current === 'manual') {
        return;
      }

      const prev = lastFetchedCoordsRef.current;
      const now = Date.now();
      const nextAccuracy = typeof options?.accuracy === 'number' ? options.accuracy : null;
      const accuracyImproved =
        options?.fromGps &&
        nextAccuracy !== null &&
        (prev?.accuracy === null ||
          prev?.accuracy === undefined ||
          nextAccuracy < prev.accuracy * 0.75);

      if (
        !options?.force &&
        !options?.placeQuery &&
        !accuracyImproved &&
        prev &&
        distanceKm(prev.lat, prev.lng, lat, lng) < 0.15 &&
        now - prev.at < 3 * 60 * 1000
      ) {
        return;
      }

      if (activeFetchRef.current) {
        activeFetchRef.current.abort();
      }
      const controller = new AbortController();
      activeFetchRef.current = controller;
      const seq = ++requestSeqRef.current;

      setLoading(true);
      setErrorMsg(null);

      try {
        const params = new URLSearchParams();
        if (options?.placeQuery && options.placeQuery.trim()) {
          params.set('q', options.placeQuery.trim());
        }
        if (Number.isFinite(lat) && Number.isFinite(lng)) {
          params.set('lat', lat.toFixed(5));
          params.set('lng', lng.toFixed(5));
        }

        const res = await fetch(`/api/weather/live?${params.toString()}`, {
          signal: controller.signal,
        });

        const data = (await res.json().catch(() => ({}))) as Partial<LiveWeatherPayload> & {
          error?: string;
          quotaExceeded?: boolean;
        };

        // Discard outdated response if a newer selection happened in the meantime
        if (seq !== requestSeqRef.current) return;
        if (options?.fromGps && selectionModeRef.current === 'manual') return;

        if (res.status === 429 || data.quotaExceeded) {
          setQuotaExceeded(true);
          setWeather(null);
          setErrorMsg(null);
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          return;
        }

        if (!res.ok || typeof data.temperatureC !== 'number') {
          throw new Error(data.error || 'Unable to fetch live weather.');
        }

        const payload = data as LiveWeatherPayload;
        setQuotaExceeded(false);
        setWeather(payload);
        lastFetchedCoordsRef.current = {
          lat: payload.latitude,
          lng: payload.longitude,
          at: Date.now(),
          accuracy: nextAccuracy,
        };

        if (options?.fromGps) {
          setGpsActive(true);
          setGpsPermissionState('granted');
          setGpsAccuracyMeters(nextAccuracy !== null ? Math.round(nextAccuracy) : null);
          setSelectedDistrictId('');
          setSelectedCityEn('');
        } else {
          setGpsActive(false);
          setGpsAccuracyMeters(null);
        }

        try {
          const toSave: SavedLocationState = {
            lat: payload.latitude,
            lng: payload.longitude,
            mode: options?.fromGps ? 'gps' : 'manual',
            districtId: options?.districtId,
            cityEn: options?.cityEn,
            placeQuery: options?.placeQuery,
          };
          localStorage.setItem(LAST_COORDS_KEY, JSON.stringify(toSave));
        } catch {
          // ignore storage failure
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        if (seq !== requestSeqRef.current) return;
        setErrorMsg(
          t(
            'நேரடி காலநிலை தகவலைப் பெற முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
            'Could not load live weather right now. Please retry.'
          )
        );
      } finally {
        if (seq === requestSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [t]
  );

  const requestLiveGps = useCallback(
    (forceRefresh = false, showFeedback = false) => {
      // Explicitly switch back to live GPS mode
      selectionModeRef.current = 'gps';
      manualTargetRef.current = null;
      setSelectedDistrictId('');
      setSelectedCityEn('');

      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setGpsPermissionState('unsupported');
        setShowCityFallback(true);
        if (showFeedback && onToast) {
          onToast(
            t(
              'இந்த சாதனத்தில் GPS ஆதரவு இல்லை. ஊரைத் தேர்வு செய்க.',
              'GPS is not supported on this device. Please select a city.'
            )
          );
        }
        return;
      }

      setGpsPermissionState('locating');
      setErrorMsg(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          // Guard: if user switched to a manual city while GPS was resolving, ignore this fix
          if (selectionModeRef.current !== 'gps') return;

          const { latitude, longitude, accuracy } = pos.coords;
          void fetchWeatherForTarget(latitude, longitude, {
            fromGps: true,
            accuracy,
            force: forceRefresh,
          });
          setShowCityFallback(false);

          if (showFeedback && onToast) {
            onToast(
              t('நேரடி GPS இருப்பிடம் இணைக்கப்பட்டது', 'Live GPS location connected')
            );
          }

          stopGpsWatch();
          if (selectionModeRef.current === 'gps') {
            watchIdRef.current = navigator.geolocation.watchPosition(
              (updatedPos) => {
                // Guard: never overwrite a manually selected city on mobile
                if (selectionModeRef.current !== 'gps') {
                  stopGpsWatch();
                  return;
                }
                const {
                  latitude: nextLat,
                  longitude: nextLng,
                  accuracy: nextAcc,
                } = updatedPos.coords;
                void fetchWeatherForTarget(nextLat, nextLng, {
                  fromGps: true,
                  accuracy: nextAcc,
                  force: false,
                });
              },
              () => {
                // Silent background watch error — retain latest fix
              },
              {
                enableHighAccuracy: true,
                maximumAge: 0,
                timeout: 15000,
              }
            );
          }
        },
        (geoErr) => {
          if (selectionModeRef.current !== 'gps') return;

          setGpsActive(false);
          setGpsPermissionState('denied');
          setShowCityFallback(true);

          if (showFeedback && onToast) {
            onToast(
              geoErr.code === geoErr.PERMISSION_DENIED
                ? t(
                    'GPS அனுமதி மறுக்கப்பட்டது. ஊரைத் தேர்வு செய்க.',
                    'GPS permission denied. Please select a district/city.'
                  )
                : t(
                    'GPS இருப்பிடம் கிடைக்கவில்லை. ஊரைத் தேர்வு செய்க.',
                    'Could not get GPS fix. Please select a city.'
                  )
            );
          }

          const saved = loadSavedLocation();
          if (saved) {
            void fetchWeatherForTarget(saved.lat, saved.lng, {
              fromGps: false,
              districtId: saved.districtId,
              cityEn: saved.cityEn,
              placeQuery: saved.placeQuery,
            });
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    },
    [fetchWeatherForTarget, onToast, stopGpsWatch, t]
  );

  const handleSelectManualDistrict = useCallback(
    (district: TamilDistrictEntry | null) => {
      triggerHaptic('light');
      if (!district) {
        setSelectedDistrictId('');
        setSelectedCityEn('');
        return;
      }

      // Lock into manual mode and immediately stop GPS watch so mobile never snaps back
      selectionModeRef.current = 'manual';
      const placeQuery =
        district.regionType === 'district'
          ? `${district.en}, Tamil Nadu, India`
          : district.regionType === 'ut' || district.regionType === 'city'
          ? `${district.en}, India`
          : district.en;
      manualTargetRef.current = {
        lat: district.lat,
        lng: district.lng,
        districtId: district.id,
        cityEn: '',
        placeQuery,
      };
      stopGpsWatch();
      setGpsActive(false);
      setSelectedDistrictId(district.id);
      setSelectedCityEn('');

      void fetchWeatherForTarget(district.lat, district.lng, {
        fromGps: false,
        force: true,
        districtId: district.id,
        cityEn: '',
        placeQuery,
      });
    },
    [fetchWeatherForTarget, stopGpsWatch]
  );

  const handleSelectManualCity = useCallback(
    (city: DistrictCityOption, district: TamilDistrictEntry) => {
      triggerHaptic('light');
      selectionModeRef.current = 'manual';
      const placeQuery =
        district.regionType === 'district'
          ? `${city.en}, ${district.en}, Tamil Nadu, India`
          : district.regionType === 'ut' || district.regionType === 'city'
          ? `${city.en}, ${district.en}, India`
          : `${city.en}, ${district.en}`;

      manualTargetRef.current = {
        lat: district.lat,
        lng: district.lng,
        districtId: district.id,
        cityEn: city.en,
        placeQuery,
      };
      stopGpsWatch();
      setGpsActive(false);
      setSelectedDistrictId(district.id);
      setSelectedCityEn(city.en);

      void fetchWeatherForTarget(district.lat, district.lng, {
        fromGps: false,
        force: true,
        districtId: district.id,
        cityEn: city.en,
        placeQuery,
      });
    },
    [fetchWeatherForTarget, stopGpsWatch]
  );

  const handleRefreshCurrent = useCallback(() => {
    triggerHaptic('light');
    if (selectionModeRef.current === 'manual' && manualTargetRef.current) {
      void fetchWeatherForTarget(manualTargetRef.current.lat, manualTargetRef.current.lng, {
        fromGps: false,
        force: true,
        districtId: manualTargetRef.current.districtId,
        cityEn: manualTargetRef.current.cityEn,
        placeQuery: manualTargetRef.current.placeQuery,
      });
    } else {
      requestLiveGps(true, true);
    }
  }, [fetchWeatherForTarget, requestLiveGps]);

  // Listen for global GMP quota events (surface inside weather popup only when opened)
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Load live weather ONLY when the user opens the weather popup (prevents wasted quota & top banners)
  useEffect(() => {
    if (!modalOpen) {
      stopGpsWatch();
      return;
    }

    const saved = loadSavedLocation();
    const shouldLoadNow = !weather || quotaExceeded;
    if (shouldLoadNow) {
      if (saved && saved.mode === 'manual') {
        selectionModeRef.current = 'manual';
        manualTargetRef.current = {
          lat: saved.lat,
          lng: saved.lng,
          districtId: saved.districtId,
          cityEn: saved.cityEn,
          placeQuery: saved.placeQuery,
        };
        setSelectedDistrictId(saved.districtId ?? '');
        setSelectedCityEn(saved.cityEn ?? '');
        void fetchWeatherForTarget(saved.lat, saved.lng, {
          fromGps: false,
          force: true,
          districtId: saved.districtId,
          cityEn: saved.cityEn,
          placeQuery: saved.placeQuery,
        });
      } else {
        requestLiveGps(true, false);
      }
    }

    const intervalId = window.setInterval(() => {
      if (selectionModeRef.current === 'manual' && manualTargetRef.current) {
        void fetchWeatherForTarget(manualTargetRef.current.lat, manualTargetRef.current.lng, {
          fromGps: false,
          force: true,
          districtId: manualTargetRef.current.districtId,
          cityEn: manualTargetRef.current.cityEn,
          placeQuery: manualTargetRef.current.placeQuery,
        });
        return;
      }
      const last = lastFetchedCoordsRef.current;
      if (last && selectionModeRef.current === 'gps') {
        void fetchWeatherForTarget(last.lat, last.lng, {
          fromGps: true,
          accuracy: last.accuracy,
          force: true,
        });
      }
    }, 5 * 60 * 1000);

    return () => {
      window.clearInterval(intervalId);
      stopGpsWatch();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen]);

  // Abort any in-flight weather request on unmount
  useEffect(() => {
    return () => {
      stopGpsWatch();
      if (activeFetchRef.current) {
        activeFetchRef.current.abort();
      }
    };
  }, [stopGpsWatch]);

  // Escape key & scroll lock for Weather Detail Modal
  useEffect(() => {
    if (!modalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modalOpen]);

  const displayCity = weather
    ? isEn
      ? weather.locationNameEn
      : weather.locationNameTa
    : null;
  const displayCondition = weather
    ? isEn
      ? weather.conditionEn
      : weather.conditionTa
    : null;

  const updatedTimeLabel = weather
    ? new Date(weather.fetchedAtIso).toLocaleTimeString(isEn ? 'en-IN' : 'ta-IN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : '';

  return (
    <>
      {/* Top Band Right-Side: Consistent Rich Weather Icon Across All Devices */}
      <button
        type="button"
        onClick={() => {
          triggerHaptic('light');
          setModalOpen(true);
        }}
        title={
          weather
            ? `${t('இன்றைய காலநிலை', "Today's Weather")} · ${Math.round(weather.temperatureC)}°C ${displayCity ?? ''}`
            : t('இன்றைய காலநிலை', "Today's Weather")
        }
        aria-label={t('இன்றைய காலநிலை — நேரடி GPS வானிலை', "Today's Weather — Live GPS")}
        className="relative shrink-0 w-11 h-11 rounded-xl bg-stone-200/80 hover:bg-stone-200 dark:bg-[#1E1915] dark:hover:bg-[#29221C] flex items-center justify-center transition-all active:scale-95 cursor-pointer focus:outline-none"
      >
        <WeatherRealisticIcon
          conditionType={weather?.conditionType ?? 'PARTLY_CLOUDY'}
          isDaytime={weather?.isDaytime ?? true}
          className={`w-8 h-8 transition-opacity ${loading && !weather ? 'animate-pulse opacity-80' : ''}`}
        />
      </button>

      {/* Live GPS Weather Detail Modal (Portal to document.body) */}
      {modalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-label={t('இன்றைய காலநிலை', "Today's Live Weather")}
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalOpen(false);
            }}
          >
            <div className="w-full max-w-xl max-h-[90vh] flex flex-col rounded-2xl bg-[#171411] text-[#F8F4EE] dark:bg-white dark:text-[#14110E] shadow-2xl overflow-hidden">
              {/* Popup Header — Matched to Other Information Boxes Style */}
              <div className="px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-3.5 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-11 h-11 rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] flex items-center justify-center shrink-0">
                    <WeatherRealisticIcon
                      conditionType={weather?.conditionType ?? 'PARTLY_CLOUDY'}
                      isDaytime={weather?.isDaytime ?? true}
                      className="w-7 h-7"
                    />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-[15px] sm:text-xl font-extrabold tracking-tight leading-snug truncate">
                      {t('இன்றைய காலநிலை', "Today's Live Weather")}
                    </h2>
                    <p className="text-xs text-[#B8ABA0] dark:text-stone-600 truncate flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          gpsActive ? 'bg-emerald-500 animate-pulse' : 'bg-[#F59E0B]'
                        }`}
                      />
                      <span>
                        {gpsActive
                          ? t('நேரடி GPS காலநிலை கண்காணிப்பு', 'Live GPS Weather Tracking Active')
                          : t('இருப்பிட அடிப்படையிலான நேரடி வானிலை', 'Location-Based Live Weather')}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleRefreshCurrent}
                    title={t('புதுப்பி', 'Refresh Weather')}
                    className="w-9 h-9 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[#DCD4CA] dark:text-stone-700 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50 focus:outline-none"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label={t('மூடு', 'Close')}
                    className="w-9 h-9 rounded-xl bg-[#24201C] hover:bg-[#312B26] dark:bg-[#F3F1ED] dark:hover:bg-[#E7E3DC] text-[#DCD4CA] dark:text-stone-700 flex items-center justify-center transition-colors cursor-pointer focus:outline-none"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 overflow-y-auto panchangam-scroll px-4 pb-4 pt-1 sm:px-6 sm:pb-6 space-y-3.5">
                {/* Live GPS Status Bar */}
                <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="min-w-0 flex items-start gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-[#171411] dark:bg-white text-[#F59E0B] dark:text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-extrabold text-[#F8F4EE] dark:text-[#14110E] leading-snug break-words">
                        {weather
                          ? displayCity
                          : gpsPermissionState === 'locating'
                          ? t('உங்கள் GPS இருப்பிடம் கண்டறியப்படுகிறது...', 'Detecting your GPS location...')
                          : t('GPS இருப்பிடம் தேவை', 'GPS Location Needed')}
                      </div>
                      <div className="text-[11px] text-[#B8ABA0] dark:text-stone-600 leading-snug break-words">
                        {weather ? (
                          <>
                            {(isEn ? weather.subLocalityEn : weather.subLocalityTa) ||
                              `${weather.latitude.toFixed(4)}°N, ${weather.longitude.toFixed(4)}°E`}
                            {gpsActive && gpsAccuracyMeters !== null && ` · GPS ±${gpsAccuracyMeters}m`}
                            {updatedTimeLabel && ` · ${updatedTimeLabel}`}
                          </>
                        ) : (
                          t(
                            'துல்லியமான தற்போதைய வானிலையை அறிய GPS அனுமதி அளிக்கவும்',
                            'Allow GPS access to track exact real-time weather at your location'
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        requestLiveGps(true, true);
                      }}
                      disabled={loading}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-b from-[#F59E0B] to-[#D97706] hover:brightness-105 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 focus:outline-none"
                    >
                      <LocateFixed className="w-3.5 h-3.5" />
                      <span>{t('என் GPS', 'My GPS')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setShowCityFallback((prev) => !prev);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#171411] hover:bg-[#312B26] dark:bg-white dark:hover:bg-amber-50 text-[#DCD4CA] dark:text-stone-700 text-xs font-semibold cursor-pointer transition-colors focus:outline-none"
                    >
                      {t('ஊர் மாற்று', 'Change City')}
                    </button>
                  </div>
                </div>

                {/* District / Country & City / Town Dropdown Selector */}
                {showCityFallback && (
                  <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-3.5">
                    <LocationDropdownSelector
                      selectedDistrictId={selectedDistrictId}
                      selectedCityEn={selectedCityEn}
                      disabled={loading}
                      districtSelectId="weather-district-select"
                      citySelectId="weather-city-select"
                      onSelectDistrict={handleSelectManualDistrict}
                      onSelectCity={handleSelectManualCity}
                    />
                  </div>
                )}

                {/* Google Maps Platform Quota Notice — shown ONLY inside weather popup when quota is over */}
                {quotaExceeded && !weather && (
                  <div className="rounded-xl bg-amber-950/50 dark:bg-amber-50 px-4 py-3.5 text-xs sm:text-sm text-amber-100 dark:text-amber-950 leading-relaxed space-y-1.5">
                    <p className="font-bold">
                      {t(
                        'Google Maps Platform காலநிலை சேவை வரம்பு முடிந்துவிட்டது.',
                        'Google Maps Platform quota reached.'
                      )}
                    </p>
                    <p className="text-xs opacity-90">
                      Google Maps Platform quota reached. If you are the app owner, visit{' '}
                      <a
                        href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-semibold text-amber-300 dark:text-amber-900 hover:opacity-80"
                      >
                        maps developer site
                      </a>{' '}
                      for instructions to update your account.
                    </p>
                  </div>
                )}

                {/* Error Notice */}
                {errorMsg && !quotaExceeded && (
                  <div className="rounded-xl bg-rose-950/60 dark:bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-200 dark:text-rose-800">
                    {errorMsg}
                  </div>
                )}

                {/* Loading Placeholder */}
                {loading && !weather && (
                  <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-8 flex flex-col items-center justify-center gap-3 text-center">
                    <Loader2 className="w-7 h-7 animate-spin text-[#F59E0B] dark:text-amber-600" />
                    <p className="text-sm font-bold text-[#DCD4CA] dark:text-stone-700">
                      {t(
                        'நேரடி காலநிலை பெறப்படுகிறது...',
                        'Loading exact live weather...'
                      )}
                    </p>
                  </div>
                )}

                {/* Main Current Weather Hero */}
                {weather && (
                  <>
                    <div className="rounded-2xl bg-[#24201C] dark:bg-[#F3F1ED] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-2xl bg-[#171411] dark:bg-white flex items-center justify-center shrink-0 shadow-sm">
                          <WeatherRealisticIcon
                            conditionType={weather.conditionType}
                            isDaytime={weather.isDaytime}
                            className="w-13 h-13"
                          />
                        </div>
                        <div>
                          <div className="font-mono-tabular text-4xl sm:text-5xl font-extrabold tracking-tight text-[#F8F4EE] dark:text-[#14110E]">
                            {Math.round(weather.temperatureC)}°C
                          </div>
                          <div className="text-sm sm:text-base font-bold text-[#F59E0B] dark:text-amber-700 mt-0.5">
                            {displayCondition}
                          </div>
                        </div>
                      </div>

                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 text-xs font-semibold text-[#DCD4CA] dark:text-stone-700">
                        <div className="inline-flex items-center gap-1.5">
                          <Thermometer className="w-3.5 h-3.5 text-[#F59E0B] dark:text-amber-700" />
                          <span>
                            {t('உணரப்படும் வெப்பம்', 'Feels like')}:{' '}
                            <strong className="font-mono-tabular text-[#F8F4EE] dark:text-[#14110E]">
                              {Math.round(weather.feelsLikeC)}°C
                            </strong>
                          </span>
                        </div>
                        {weather.maxTempC !== null && weather.minTempC !== null && (
                          <div className="font-mono-tabular text-[#B8ABA0] dark:text-stone-600">
                            {t('அதிகம்', 'High')}: {weather.maxTempC}° · {t('குறைவு', 'Low')}:{' '}
                            {weather.minTempC}°
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Detailed Meteorological Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Droplets className="w-3.5 h-3.5 text-sky-400 dark:text-sky-600" />
                          <span>{t('ஈரப்பதம்', 'Humidity')}</span>
                        </div>
                        <div className="font-mono-tabular text-lg font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.humidityPercent}%
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <CloudRain className="w-3.5 h-3.5 text-blue-400 dark:text-blue-600" />
                          <span>{t('மழை வாய்ப்பு', 'Rain Chance')}</span>
                        </div>
                        <div className="font-mono-tabular text-lg font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.rainChancePercent}%
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Wind className="w-3.5 h-3.5 text-teal-400 dark:text-teal-600" />
                          <span>{t('காற்று வேகம்', 'Wind')}</span>
                        </div>
                        <div className="font-mono-tabular text-lg font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.windSpeedKmh} <span className="text-xs font-bold">km/h</span>
                        </div>
                        <div className="text-[10px] text-[#B8ABA0] dark:text-stone-500 truncate">
                          {isEn ? weather.windCardinalEn : weather.windCardinalTa}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Sun className="w-3.5 h-3.5 text-amber-400 dark:text-amber-600" />
                          <span>{t('புற ஊதா (UV)', 'UV Index')}</span>
                        </div>
                        <div className="font-mono-tabular text-lg font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.uvIndex !== null ? weather.uvIndex : '--'}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Cloud className="w-3.5 h-3.5 text-stone-400 dark:text-stone-600" />
                          <span>{t('மேக மூட்டம்', 'Cloud Cover')}</span>
                        </div>
                        <div className="font-mono-tabular text-base font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.cloudCoverPercent}%
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Eye className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                          <span>{t('பார்வை தூரம்', 'Visibility')}</span>
                        </div>
                        <div className="font-mono-tabular text-base font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.visibilityKm !== null ? `${weather.visibilityKm} km` : '--'}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Gauge className="w-3.5 h-3.5 text-purple-400 dark:text-purple-600" />
                          <span>{t('காற்றழுத்தம்', 'Pressure')}</span>
                        </div>
                        <div className="font-mono-tabular text-base font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.pressureHpa !== null ? `${weather.pressureHpa} hPa` : '--'}
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-3 space-y-1">
                        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#B8ABA0] dark:text-stone-600">
                          <Compass className="w-3.5 h-3.5 text-rose-400 dark:text-rose-600" />
                          <span>{t('பனிப்புள்ளி', 'Dew Point')}</span>
                        </div>
                        <div className="font-mono-tabular text-base font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                          {weather.dewPointC !== null ? `${weather.dewPointC}°C` : '--'}
                        </div>
                      </div>
                    </div>

                    {/* Next 12 Hours Live Forecast Strip */}
                    {weather.hourly.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#DCD4CA] dark:text-stone-700">
                          {t('அடுத்த மணி நேர காலநிலை', 'Next Hours Live Forecast')}
                        </h3>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                          {weather.hourly.map((hour, idx) => (
                            <div
                              key={`${hour.timeIso}-${idx}`}
                              className="shrink-0 w-[84px] rounded-xl bg-[#24201C] dark:bg-[#F3F1ED] p-2.5 flex flex-col items-center text-center gap-1.5"
                            >
                              <span className="text-[10px] font-bold text-[#B8ABA0] dark:text-stone-600 whitespace-nowrap">
                                {isEn ? hour.hourLabelEn : hour.hourLabelTa}
                              </span>
                              <WeatherRealisticIcon
                                conditionType={hour.conditionType}
                                isDaytime={hour.isDaytime}
                                className="w-8 h-8"
                              />
                              <span className="font-mono-tabular text-sm font-extrabold text-[#F8F4EE] dark:text-[#14110E]">
                                {hour.temperatureC}°C
                              </span>
                              <span className="text-[10px] font-semibold text-sky-400 dark:text-sky-600 inline-flex items-center gap-0.5">
                                <Droplets className="w-2.5 h-2.5" />
                                {hour.rainChancePercent}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Subtle Google Maps Platform Attribution */}
                <div className="pt-1 text-center text-[10px] text-[#B8ABA0] dark:text-stone-500">
                  {t(
                    'நேரடி காலநிலை & இருப்பிடத் தகவல்: Google Maps Platform',
                    'Live weather & location powered by Google Maps Platform'
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
