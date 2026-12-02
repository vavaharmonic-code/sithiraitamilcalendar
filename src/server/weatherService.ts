import type { LiveWeatherPayload, WeatherHourlyItem } from '../types/weather.ts';

// Required Google Maps Platform solution attribution header for AI Studio
const GMP_SOLUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';

const WEATHER_CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes per ~1 km grid cell

interface CacheEntry {
  expiresAt: number;
  payload: LiveWeatherPayload;
}

const weatherCache = new Map<string, CacheEntry>();
const placeCoordCache = new Map<string, { lat: number; lng: number; expiresAt: number }>();
const PLACE_GEO_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours for static city coordinates

const CONDITION_LABELS: Record<string, { ta: string; en: string }> = {
  CLEAR: { ta: 'தெளிவான வானம்', en: 'Clear Sky' },
  MOSTLY_CLEAR: { ta: 'பெரும்பாலும் தெளிவு', en: 'Mostly Clear' },
  PARTLY_CLOUDY: { ta: 'பகுதி மேகமூட்டம்', en: 'Partly Cloudy' },
  MOSTLY_CLOUDY: { ta: 'அதிக மேகமூட்டம்', en: 'Mostly Cloudy' },
  CLOUDY: { ta: 'மேகமூட்டம்', en: 'Cloudy' },
  WINDY: { ta: 'பலத்த காற்று', en: 'Windy' },
  WIND_AND_RAIN: { ta: 'காற்றுடன் மழை', en: 'Wind & Rain' },
  LIGHT_RAIN_SHOWERS: { ta: 'லேசான தூறல்', en: 'Light Rain Showers' },
  CHANCE_OF_SHOWERS: { ta: 'மழைத் தூறல் வாய்ப்பு', en: 'Chance of Showers' },
  SCATTERED_SHOWERS: { ta: 'பரவலான மழை', en: 'Scattered Showers' },
  RAIN_SHOWERS: { ta: 'மழைத் தூறல்', en: 'Rain Showers' },
  HEAVY_RAIN_SHOWERS: { ta: 'கனமழைத் தூறல்', en: 'Heavy Rain Showers' },
  LIGHT_TO_MODERATE_RAIN: { ta: 'லேசானது முதல் மிதமான மழை', en: 'Light to Moderate Rain' },
  MODERATE_TO_HEAVY_RAIN: { ta: 'மிதமானது முதல் கனமழை', en: 'Moderate to Heavy Rain' },
  RAIN: { ta: 'மழை', en: 'Rain' },
  LIGHT_RAIN: { ta: 'லேசான மழை', en: 'Light Rain' },
  HEAVY_RAIN: { ta: 'கனமழை', en: 'Heavy Rain' },
  RAIN_PERIODICALLY_HEAVY: { ta: 'அவ்வப்போது கனமழை', en: 'Periodically Heavy Rain' },
  LIGHT_SNOW_SHOWERS: { ta: 'லேசான பனிப்பொழிவு', en: 'Light Snow Showers' },
  CHANCE_OF_SNOW_SHOWERS: { ta: 'பனிப்பொழிவு வாய்ப்பு', en: 'Chance of Snow' },
  SCATTERED_SNOW_SHOWERS: { ta: 'பரவலான பனிப்பொழிவு', en: 'Scattered Snow' },
  SNOW_SHOWERS: { ta: 'பனிப்பொழிவு', en: 'Snow Showers' },
  HEAVY_SNOW_SHOWERS: { ta: 'கடும் பனிப்பொழிவு', en: 'Heavy Snow Showers' },
  LIGHT_SNOW: { ta: 'லேசான பனி', en: 'Light Snow' },
  SNOW: { ta: 'பனிப்பொழிவு', en: 'Snow' },
  HEAVY_SNOW: { ta: 'கடும் பனி', en: 'Heavy Snow' },
  SNOWSTORM: { ta: 'பனிப்புயல்', en: 'Snowstorm' },
  RAIN_AND_SNOW: { ta: 'மழையும் பனியும்', en: 'Rain & Snow' },
  HAIL: { ta: 'ஆலங்கட்டி மழை', en: 'Hail' },
  HAIL_SHOWERS: { ta: 'ஆலங்கட்டி தூறல்', en: 'Hail Showers' },
  THUNDERSTORM: { ta: 'இடி மின்னலுடன் மழை', en: 'Thunderstorm' },
  THUNDERSHOWER: { ta: 'இடியுடன் மழை', en: 'Thundershower' },
  LIGHT_THUNDERSTORM_RAIN: { ta: 'லேசான இடிமழை', en: 'Light Thunderstorm' },
  SCATTERED_THUNDERSTORMS: { ta: 'பரவலான இடிமழை', en: 'Scattered Thunderstorms' },
  HEAVY_THUNDERSTORM: { ta: 'பலத்த இடிமழை', en: 'Heavy Thunderstorm' },
  FOG: { ta: 'அடர் பனிமூட்டம்', en: 'Fog' },
  MIST: { ta: 'மெல்லிய பனிமூட்டம்', en: 'Mist' },
  HAZE: { ta: 'புகைமூட்டம்', en: 'Haze' },
};

const WIND_CARDINALS: Record<string, { ta: string; en: string }> = {
  NORTH: { ta: 'வடக்கு', en: 'N' },
  NORTH_NORTHEAST: { ta: 'வட-வடகிழக்கு', en: 'NNE' },
  NORTHEAST: { ta: 'வடகிழக்கு', en: 'NE' },
  EAST_NORTHEAST: { ta: 'கிழ-வடகிழக்கு', en: 'ENE' },
  EAST: { ta: 'கிழக்கு', en: 'E' },
  EAST_SOUTHEAST: { ta: 'கிழ-தென்கிழக்கு', en: 'ESE' },
  SOUTHEAST: { ta: 'தென்கிழக்கு', en: 'SE' },
  SOUTH_SOUTHEAST: { ta: 'தென்-தென்கிழக்கு', en: 'SSE' },
  SOUTH: { ta: 'தெற்கு', en: 'S' },
  SOUTH_SOUTHWEST: { ta: 'தென்-தென்மேற்கு', en: 'SSW' },
  SOUTHWEST: { ta: 'தென்மேற்கு', en: 'SW' },
  WEST_SOUTHWEST: { ta: 'மேல்-தென்மேற்கு', en: 'WSW' },
  WEST: { ta: 'மேற்கு', en: 'W' },
  WEST_NORTHWEST: { ta: 'மேல்-வடமேற்கு', en: 'WNW' },
  NORTHWEST: { ta: 'வடமேற்கு', en: 'NW' },
  NORTH_NORTHWEST: { ta: 'வட-வடமேற்கு', en: 'NNW' },
};

function getMapsApiKey(): string | null {
  const candidates = [
    process.env.GOOGLE_MAPS_API_KEY,
    process.env.VITE_GOOGLE_MAPS_API_KEY,
    process.env.MAPS_API_KEY,
  ];
  for (const key of candidates) {
    if (key && key.trim() && !key.startsWith('MY_')) {
      return key.trim();
    }
  }
  return null;
}

function translateCondition(
  type: string | undefined,
  apiDescription: string | undefined,
  isDaytime: boolean
): { ta: string; en: string } {
  const key = (type || '').toUpperCase();
  if (key === 'CLEAR') {
    return isDaytime
      ? { ta: 'வெயில் / தெளிவான வானம்', en: apiDescription || 'Sunny' }
      : { ta: 'தெளிவான இரவு', en: apiDescription || 'Clear Night' };
  }
  const found = CONDITION_LABELS[key];
  if (found) {
    return { ta: found.ta, en: apiDescription || found.en };
  }
  return {
    ta: isDaytime ? 'இன்றைய வானிலை' : 'இரவு வானிலை',
    en: apiDescription || 'Current Weather',
  };
}

function translateWindCardinal(cardinal: string | undefined): { ta: string; en: string } {
  if (!cardinal) return { ta: 'காற்று', en: '--' };
  const found = WIND_CARDINALS[cardinal.toUpperCase()];
  return found ?? { ta: cardinal, en: cardinal };
}

function normalizeIconUri(iconBaseUri: string | undefined): string | null {
  if (!iconBaseUri || typeof iconBaseUri !== 'string') return null;
  if (!iconBaseUri.startsWith('https://')) return null;
  // Google Weather iconBaseUri renders SVG cleanly with .svg suffix
  return iconBaseUri.endsWith('.svg') || iconBaseUri.endsWith('.png')
    ? iconBaseUri
    : `${iconBaseUri}.svg`;
}

function formatHourLabels(hours24: number): { ta: string; en: string } {
  const h = ((hours24 % 24) + 24) % 24;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const enSuffix = h < 12 ? 'AM' : 'PM';
  const taPeriod =
    h < 6 ? 'அதிகாலை' : h < 12 ? 'காலை' : h < 16 ? 'மதியம்' : h < 19 ? 'மாலை' : 'இரவு';
  return {
    ta: `${taPeriod} ${h12}`,
    en: `${h12} ${enSuffix}`,
  };
}

interface GeocodeAddressComponent {
  longText?: string;
  shortText?: string;
  long_name?: string;
  short_name?: string;
  types?: string[];
}

interface GeocodeResultLike {
  formattedAddress?: string;
  formatted_address?: string;
  types?: string[];
  addressComponents?: GeocodeAddressComponent[];
  address_components?: GeocodeAddressComponent[];
}

function isPlusCodeLike(val: string): boolean {
  return /^[A-Z0-9]{4,8}\+[A-Z0-9]{2,4}$/i.test(val.trim());
}

function extractExactPlaceFromResults(
  results: GeocodeResultLike[]
): { primary: string; secondary: string } {
  const allComponents: GeocodeAddressComponent[] = [];
  for (const item of results.slice(0, 5)) {
    const comps = item.addressComponents || item.address_components;
    if (Array.isArray(comps)) {
      allComponents.push(...comps);
    }
  }

  const findByType = (targetTypes: string[]): string => {
    for (const target of targetTypes) {
      const comp = allComponents.find((c) => Array.isArray(c.types) && c.types.includes(target));
      const text = (comp?.longText || comp?.long_name || comp?.shortText || comp?.short_name || '').trim();
      if (text && !isPlusCodeLike(text)) return text;
    }
    return '';
  };

  const exactArea = findByType([
    'sublocality_level_2',
    'sublocality_level_3',
    'neighborhood',
    'sublocality_level_1',
    'sublocality',
  ]);
  const locality = findByType([
    'locality',
    'postal_town',
    'administrative_area_level_3',
  ]);
  const district = findByType(['administrative_area_level_2']);
  const state = findByType(['administrative_area_level_1']);
  const country = findByType(['country']);
  const postalCode = findByType(['postal_code']);

  const normalize = (s: string) => s.trim().toLowerCase();
  const isSame = (a: string, b: string) =>
    Boolean(a && b && (normalize(a) === normalize(b) || normalize(a).includes(normalize(b))));

  let primary = '';
  const secondaryParts: string[] = [];

  if (exactArea && locality && !isSame(exactArea, locality)) {
    primary = `${exactArea}, ${locality}`;
    if (district && !isSame(district, locality) && !isSame(district, exactArea)) {
      secondaryParts.push(district);
    }
    if (state) secondaryParts.push(state);
    if (postalCode) secondaryParts.push(postalCode);
  } else if (locality) {
    primary = locality;
    if (district && !isSame(district, locality)) {
      secondaryParts.push(district);
    }
    if (state && !isSame(state, locality)) {
      secondaryParts.push(state);
    }
    if (!state && country && !isSame(country, locality)) {
      secondaryParts.push(country);
    }
    if (postalCode) secondaryParts.push(postalCode);
  } else if (exactArea) {
    primary = exactArea;
    if (district && !isSame(district, exactArea)) secondaryParts.push(district);
    if (state) secondaryParts.push(state);
    if (postalCode) secondaryParts.push(postalCode);
  } else if (district) {
    primary = district;
    if (state) secondaryParts.push(state);
    else if (country) secondaryParts.push(country);
  } else if (state) {
    primary = state;
    if (country && !isSame(country, state)) secondaryParts.push(country);
  } else if (country) {
    primary = country;
  }

  if (primary) {
    return {
      primary,
      secondary: secondaryParts.join(', '),
    };
  }

  const firstFormatted = results[0]?.formattedAddress || results[0]?.formatted_address || '';
  if (firstFormatted) {
    const parts = firstFormatted
      .split(',')
      .map((s) => s.trim())
      .filter((s) => Boolean(s) && !isPlusCodeLike(s));
    return {
      primary: parts[0] || '',
      secondary: parts.slice(1, 3).join(', '),
    };
  }

  return { primary: '', secondary: '' };
}

async function reverseGeocodeWithGmp(
  lat: number,
  lng: number,
  apiKey: string,
  languageCode: 'ta' | 'en'
): Promise<{ primary: string; secondary: string; quotaExceeded?: boolean }> {
  // Primary: Geocoding API v4 REST endpoint
  // Ref: https://developers.google.com/maps/documentation/geocoding/overview?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  try {
    const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/location');
    v4Url.searchParams.set('location.latitude', String(lat));
    v4Url.searchParams.set('location.longitude', String(lng));
    v4Url.searchParams.set('languageCode', languageCode);

    const res = await fetch(v4Url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'results.formattedAddress,results.addressComponents,results.types',
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
    });

    if (res.status === 429) {
      return { primary: '', secondary: '', quotaExceeded: true };
    }

    if (res.ok) {
      const data = (await res.json()) as {
        results?: GeocodeResultLike[];
      };
      if (Array.isArray(data.results) && data.results.length > 0) {
        const parsed = extractExactPlaceFromResults(data.results);
        if (parsed.primary) return parsed;
      }
    }
  } catch {
    // Fall through to Geocoding REST API
  }

  // Fallback: Geocoding REST API (reverse geocode)
  try {
    const v3Url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    v3Url.searchParams.set('latlng', `${lat},${lng}`);
    v3Url.searchParams.set('language', languageCode);
    v3Url.searchParams.set('key', apiKey);

    const res = await fetch(v3Url.toString(), {
      method: 'GET',
      headers: {
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
    });

    if (res.status === 429) {
      return { primary: '', secondary: '', quotaExceeded: true };
    }

    if (res.ok) {
      const data = (await res.json()) as {
        status?: string;
        results?: GeocodeResultLike[];
      };

      if (data.status === 'OVER_QUERY_LIMIT') {
        return { primary: '', secondary: '', quotaExceeded: true };
      }

      if (Array.isArray(data.results) && data.results.length > 0) {
        const parsed = extractExactPlaceFromResults(data.results);
        if (parsed.primary) return parsed;
      }
    }
  } catch {
    // Return empty; caller will display coordinates cleanly
  }

  return { primary: '', secondary: '' };
}

async function geocodePlaceQueryWithGmp(
  placeQuery: string,
  apiKey: string
): Promise<{ lat: number; lng: number } | null> {
  const normalizedKey = placeQuery.trim().toLowerCase();
  if (!normalizedKey) return null;

  const cached = placeCoordCache.get(normalizedKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { lat: cached.lat, lng: cached.lng };
  }

  // Primary: Geocoding API v4 forward geocode
  try {
    const v4Url = new URL('https://geocode.googleapis.com/v4/geocode/address');
    v4Url.searchParams.set('addressQuery', placeQuery.trim());

    const res = await fetch(v4Url.toString(), {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': 'results.location',
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
    });

    if (res.status === 429) {
      throw new WeatherServiceError('Google Maps Platform quota reached.', 429, true);
    }

    if (res.ok) {
      const data = (await res.json()) as {
        results?: Array<{ location?: { latitude?: number; longitude?: number } }>;
      };
      const loc = data.results?.[0]?.location;
      if (typeof loc?.latitude === 'number' && typeof loc?.longitude === 'number') {
        const coords = { lat: loc.latitude, lng: loc.longitude };
        placeCoordCache.set(normalizedKey, {
          ...coords,
          expiresAt: Date.now() + PLACE_GEO_CACHE_TTL_MS,
        });
        return coords;
      }
    }
  } catch (err) {
    if (err instanceof WeatherServiceError) throw err;
  }

  // Fallback: Geocoding v3 REST API
  try {
    const v3Url = new URL('https://maps.googleapis.com/maps/api/geocode/json');
    v3Url.searchParams.set('address', placeQuery.trim());
    v3Url.searchParams.set('key', apiKey);

    const res = await fetch(v3Url.toString(), {
      method: 'GET',
      headers: {
        'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
      },
    });

    if (res.status === 429) {
      throw new WeatherServiceError('Google Maps Platform quota reached.', 429, true);
    }

    if (res.ok) {
      const data = (await res.json()) as {
        status?: string;
        results?: Array<{ geometry?: { location?: { lat?: number; lng?: number } } }>;
      };
      if (data.status === 'OVER_QUERY_LIMIT') {
        throw new WeatherServiceError('Google Maps Platform quota reached.', 429, true);
      }
      const loc = data.results?.[0]?.geometry?.location;
      if (typeof loc?.lat === 'number' && typeof loc?.lng === 'number') {
        const coords = { lat: loc.lat, lng: loc.lng };
        placeCoordCache.set(normalizedKey, {
          ...coords,
          expiresAt: Date.now() + PLACE_GEO_CACHE_TTL_MS,
        });
        return coords;
      }
    }
  } catch (err) {
    if (err instanceof WeatherServiceError) throw err;
  }

  return null;
}

export class WeatherServiceError extends Error {
  statusCode: number;
  quotaExceeded: boolean;

  constructor(message: string, statusCode = 500, quotaExceeded = false) {
    super(message);
    this.statusCode = statusCode;
    this.quotaExceeded = quotaExceeded;
  }
}

export async function fetchLiveGpsWeather(
  lat: number,
  lng: number
): Promise<LiveWeatherPayload> {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    throw new WeatherServiceError(
      'Google Maps Platform API key is not configured on the server.',
      503,
      false
    );
  }

  const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  const cached = weatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  // 1. Google Maps Platform Weather API: Current Conditions + Next 12 Hours Forecast
  // Ref: https://developers.google.com/maps/documentation/weather?utm_campaign=gmp_mcp_codeassist_v1_aistudio
  const currentUrl = new URL('https://weather.googleapis.com/v1/currentConditions:lookup');
  currentUrl.searchParams.set('key', apiKey);
  currentUrl.searchParams.set('location.latitude', String(lat));
  currentUrl.searchParams.set('location.longitude', String(lng));
  currentUrl.searchParams.set('unitsSystem', 'METRIC');

  const hourlyUrl = new URL('https://weather.googleapis.com/v1/forecast/hours:lookup');
  hourlyUrl.searchParams.set('key', apiKey);
  hourlyUrl.searchParams.set('location.latitude', String(lat));
  hourlyUrl.searchParams.set('location.longitude', String(lng));
  hourlyUrl.searchParams.set('hours', '12');
  hourlyUrl.searchParams.set('pageSize', '12');
  hourlyUrl.searchParams.set('unitsSystem', 'METRIC');

  const commonHeaders = {
    'X-Goog-Maps-Solution-ID': GMP_SOLUTION_ID,
  };

  const [currentRes, hourlyRes, geoTa, geoEn] = await Promise.all([
    fetch(currentUrl.toString(), { method: 'GET', headers: commonHeaders }),
    fetch(hourlyUrl.toString(), { method: 'GET', headers: commonHeaders }).catch(() => null),
    reverseGeocodeWithGmp(lat, lng, apiKey, 'ta'),
    reverseGeocodeWithGmp(lat, lng, apiKey, 'en'),
  ]);

  if (currentRes.status === 429 || geoTa.quotaExceeded || geoEn.quotaExceeded) {
    throw new WeatherServiceError('Google Maps Platform quota reached.', 429, true);
  }

  const currentJson = (await currentRes.json().catch(() => ({}))) as {
    error?: { status?: string; message?: string; code?: number };
    currentTime?: string;
    timeZone?: { id?: string };
    isDaytime?: boolean;
    weatherCondition?: {
      iconBaseUri?: string;
      description?: { text?: string };
      type?: string;
    };
    temperature?: { degrees?: number };
    feelsLikeTemperature?: { degrees?: number };
    dewPoint?: { degrees?: number };
    relativeHumidity?: number;
    uvIndex?: number;
    precipitation?: {
      probability?: { percent?: number };
      qpf?: { quantity?: number };
    };
    thunderstormProbability?: number;
    airPressure?: { meanSeaLevelMillibars?: number };
    wind?: {
      direction?: { degrees?: number; cardinal?: string };
      speed?: { value?: number };
      gust?: { value?: number };
    };
    visibility?: { distance?: number };
    cloudCover?: number;
    currentConditionsHistory?: {
      maxTemperature?: { degrees?: number };
      minTemperature?: { degrees?: number };
    };
  };

  if (!currentRes.ok) {
    const errStatus = currentJson?.error?.status || '';
    if (errStatus === 'RESOURCE_EXHAUSTED' || currentRes.status === 429) {
      throw new WeatherServiceError('Google Maps Platform quota reached.', 429, true);
    }
    throw new WeatherServiceError(
      currentJson?.error?.message || `Weather API request failed (${currentRes.status})`,
      currentRes.status >= 400 && currentRes.status < 600 ? currentRes.status : 502,
      false
    );
  }

  let hourlyItems: WeatherHourlyItem[] = [];
  if (hourlyRes && hourlyRes.ok) {
    const hourlyJson = (await hourlyRes.json().catch(() => ({}))) as {
      forecastHours?: Array<{
        interval?: { startTime?: string };
        displayDateTime?: { hours?: number };
        isDaytime?: boolean;
        weatherCondition?: {
          iconBaseUri?: string;
          description?: { text?: string };
          type?: string;
        };
        temperature?: { degrees?: number };
        precipitation?: { probability?: { percent?: number } };
        wind?: { speed?: { value?: number } };
      }>;
    };

    if (Array.isArray(hourlyJson.forecastHours)) {
      hourlyItems = hourlyJson.forecastHours.slice(0, 12).map((h) => {
        const hourNum = typeof h.displayDateTime?.hours === 'number' ? h.displayDateTime.hours : 0;
        const labels = formatHourLabels(hourNum);
        const dayFlag = h.isDaytime ?? true;
        const cond = translateCondition(
          h.weatherCondition?.type,
          h.weatherCondition?.description?.text,
          dayFlag
        );
        return {
          timeIso: h.interval?.startTime || '',
          hourLabelTa: labels.ta,
          hourLabelEn: labels.en,
          isDaytime: dayFlag,
          conditionType: h.weatherCondition?.type || 'CLEAR',
          conditionTa: cond.ta,
          conditionEn: cond.en,
          iconUri: normalizeIconUri(h.weatherCondition?.iconBaseUri),
          temperatureC:
            typeof h.temperature?.degrees === 'number' ? Math.round(h.temperature.degrees) : 0,
          rainChancePercent:
            typeof h.precipitation?.probability?.percent === 'number'
              ? Math.round(h.precipitation.probability.percent)
              : 0,
          windKmh:
            typeof h.wind?.speed?.value === 'number' ? Math.round(h.wind.speed.value) : 0,
        };
      });
    }
  }

  const isDaytime = currentJson.isDaytime ?? true;
  const condition = translateCondition(
    currentJson.weatherCondition?.type,
    currentJson.weatherCondition?.description?.text,
    isDaytime
  );
  const windCardinal = translateWindCardinal(currentJson.wind?.direction?.cardinal);

  const fallbackCoordLabel = `${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
  const locationNameTa = geoTa.primary || geoEn.primary || fallbackCoordLabel;
  const locationNameEn = geoEn.primary || geoTa.primary || fallbackCoordLabel;
  const subLocalityTa = geoTa.secondary || geoEn.secondary || '';
  const subLocalityEn = geoEn.secondary || geoTa.secondary || '';

  const payload: LiveWeatherPayload = {
    source: 'google-weather',
    fetchedAtIso: new Date().toISOString(),
    observationTimeIso: currentJson.currentTime || new Date().toISOString(),
    timeZoneId: currentJson.timeZone?.id || 'Asia/Kolkata',
    latitude: lat,
    longitude: lng,
    locationNameTa,
    locationNameEn,
    subLocalityTa,
    subLocalityEn,
    isDaytime,
    conditionType: currentJson.weatherCondition?.type || 'CLEAR',
    conditionTa: condition.ta,
    conditionEn: condition.en,
    iconUri: normalizeIconUri(currentJson.weatherCondition?.iconBaseUri),
    temperatureC:
      typeof currentJson.temperature?.degrees === 'number'
        ? Math.round(currentJson.temperature.degrees * 10) / 10
        : 0,
    feelsLikeC:
      typeof currentJson.feelsLikeTemperature?.degrees === 'number'
        ? Math.round(currentJson.feelsLikeTemperature.degrees * 10) / 10
        : typeof currentJson.temperature?.degrees === 'number'
        ? Math.round(currentJson.temperature.degrees * 10) / 10
        : 0,
    minTempC:
      typeof currentJson.currentConditionsHistory?.minTemperature?.degrees === 'number'
        ? Math.round(currentJson.currentConditionsHistory.minTemperature.degrees)
        : null,
    maxTempC:
      typeof currentJson.currentConditionsHistory?.maxTemperature?.degrees === 'number'
        ? Math.round(currentJson.currentConditionsHistory.maxTemperature.degrees)
        : null,
    humidityPercent:
      typeof currentJson.relativeHumidity === 'number'
        ? Math.round(currentJson.relativeHumidity)
        : 0,
    rainChancePercent:
      typeof currentJson.precipitation?.probability?.percent === 'number'
        ? Math.round(currentJson.precipitation.probability.percent)
        : 0,
    precipitationMm:
      typeof currentJson.precipitation?.qpf?.quantity === 'number'
        ? Math.round(currentJson.precipitation.qpf.quantity * 10) / 10
        : 0,
    thunderstormPercent:
      typeof currentJson.thunderstormProbability === 'number'
        ? Math.round(currentJson.thunderstormProbability)
        : 0,
    uvIndex: typeof currentJson.uvIndex === 'number' ? Math.round(currentJson.uvIndex) : null,
    cloudCoverPercent:
      typeof currentJson.cloudCover === 'number' ? Math.round(currentJson.cloudCover) : 0,
    visibilityKm:
      typeof currentJson.visibility?.distance === 'number'
        ? Math.round(currentJson.visibility.distance * 10) / 10
        : null,
    pressureHpa:
      typeof currentJson.airPressure?.meanSeaLevelMillibars === 'number'
        ? Math.round(currentJson.airPressure.meanSeaLevelMillibars)
        : null,
    dewPointC:
      typeof currentJson.dewPoint?.degrees === 'number'
        ? Math.round(currentJson.dewPoint.degrees)
        : null,
    windSpeedKmh:
      typeof currentJson.wind?.speed?.value === 'number'
        ? Math.round(currentJson.wind.speed.value)
        : 0,
    windGustKmh:
      typeof currentJson.wind?.gust?.value === 'number'
        ? Math.round(currentJson.wind.gust.value)
        : null,
    windDirectionDeg:
      typeof currentJson.wind?.direction?.degrees === 'number'
        ? Math.round(currentJson.wind.direction.degrees)
        : null,
    windCardinalTa: windCardinal.ta,
    windCardinalEn: windCardinal.en,
    hourly: hourlyItems,
  };

  weatherCache.set(cacheKey, {
    expiresAt: Date.now() + WEATHER_CACHE_TTL_MS,
    payload,
  });

  // Bound memory cache size
  if (weatherCache.size > 200) {
    const oldestKey = weatherCache.keys().next().value;
    if (oldestKey) weatherCache.delete(oldestKey);
  }

  return payload;
}

export async function fetchLiveWeatherForPlace(
  placeQuery: string,
  fallbackCoords?: { lat: number; lng: number }
): Promise<LiveWeatherPayload> {
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    throw new WeatherServiceError(
      'Google Maps Platform API key is not configured on the server.',
      503,
      false
    );
  }

  const geocoded = await geocodePlaceQueryWithGmp(placeQuery, apiKey);
  if (geocoded) {
    return fetchLiveGpsWeather(geocoded.lat, geocoded.lng);
  }

  if (
    fallbackCoords &&
    Number.isFinite(fallbackCoords.lat) &&
    Number.isFinite(fallbackCoords.lng)
  ) {
    return fetchLiveGpsWeather(fallbackCoords.lat, fallbackCoords.lng);
  }

  throw new WeatherServiceError('Could not resolve coordinates for the selected city.', 404, false);
}
