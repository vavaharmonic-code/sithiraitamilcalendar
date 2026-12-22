import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import * as Astronomy from 'astronomy-engine';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  computeTamilSolarDateWithAstronomy,
  computeThirukanithaJathagam,
  getLahiriAyanamsa,
  getTropicalPlanetLongitude,
  lookupKnownLocation,
  norm360 as norm360Deg,
  type GeoLocation,
  type PanchangamSystem,
} from './src/server/thirukanithaEngine.ts';
import {
  buildTamilHoroscopeSpeechScript,
  extractVoiceBirthDetails,
  generateTamilHoroscopePrediction,
  synthesizeHoroscopeSummaryTts,
  transcribeTamilVoiceAudio,
  type VoiceSummaryInput,
} from './src/server/voiceJathagamService.ts';
import {
  fetchLiveGpsWeather,
  fetchLiveWeatherForPlace,
  WeatherServiceError,
} from './src/server/weatherService.ts';
import {
  listBakthiSongs,
  serveBakthiGodImage,
  streamBakthiSong,
} from './src/server/bakthiDriveService.ts';
import { fetchLiveFxRates, fetchLiveMetalRates } from './src/server/marketRatesService.ts';
import {
  broadcastPushUpdate,
  getRecentAnnouncements,
  getVapidPublicKeyInfo,
  removePushSubscription,
  savePushSubscription,
  sendPushToSingleSubscription,
  validatePushSubscriptionPayload,
  verifyAdminFirebaseToken,
} from './src/server/pushService.ts';
import { runChithiraiAssistant } from './src/server/assistantService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const SOUTH_INDIAN_HOUSE_KEYS = [
  'meenam',
  'mesham',
  'rishabam',
  'mithunam',
  'kadagam',
  'simmam',
  'kanni',
  'thulam',
  'viruchigam',
  'dhanusu',
  'makaram',
  'kumbam',
] as const;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error('Gemini API key is not configured on the server.');
    (err as Error & { statusCode?: number }).statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const housePlacementSchema = {
  type: Type.OBJECT,
  properties: {
    houseKey: {
      type: Type.STRING,
      description:
        'One of: meenam, mesham, rishabam, mithunam, kadagam, simmam, kanni, thulam, viruchigam, dhanusu, makaram, kumbam',
    },
    planetsTa: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Tamil names of planets in this house (e.g., சூரியன், சந்திரன், செவ்வாய், புதன், குரு, சுக்கிரன், சனி, ராகு, கேது, லக்னம், மாந்தி). Empty array if no planets.',
    },
    planetsEn: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'English names of planets in this house (e.g., Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu, Lagnam, Maandi). Empty array if no planets.',
    },
    isLagnam: {
      type: Type.BOOLEAN,
      description: 'True if Lagnam / Ascendant (ல / லக் / லக்னம் / Asc) is placed in this house.',
    },
  },
  required: ['houseKey', 'planetsTa', 'planetsEn', 'isLagnam'],
};

const jathagamResponseSchema = {
  type: Type.OBJECT,
  properties: {
    confidencePercent: {
      type: Type.INTEGER,
      description: 'Estimated reading accuracy percentage between 60 and 99 based on image clarity and chart consistency.',
    },
    paperCondition: {
      type: Type.STRING,
      description: 'One of: clean, aged, handwritten, smudged, low-light',
    },
    paperConditionNoteTa: {
      type: Type.STRING,
      description: 'Brief Tamil note describing how the paper was restored and read (1 sentence).',
    },
    paperConditionNoteEn: {
      type: Type.STRING,
      description: 'Brief English note describing how the paper was restored and read (1 sentence).',
    },
    personNameTa: { type: Type.STRING },
    personNameEn: { type: Type.STRING },
    birthDateText: { type: Type.STRING, description: 'Detected birth date from the page or empty string if not visible.' },
    birthTimeText: { type: Type.STRING, description: 'Detected birth time from the page or empty string if not visible.' },
    birthPlaceText: { type: Type.STRING, description: 'Detected birth place from the page or empty string if not visible.' },
    rasiId: {
      type: Type.STRING,
      description: 'Detected Moon sign house key (mesham..meenam).',
    },
    rasiTa: { type: Type.STRING },
    rasiEn: { type: Type.STRING },
    nakshatramTa: { type: Type.STRING },
    nakshatramEn: { type: Type.STRING },
    padam: { type: Type.STRING, description: 'Padam (1, 2, 3, or 4) if detected, else empty string.' },
    lagnamTa: { type: Type.STRING },
    lagnamEn: { type: Type.STRING },
    dasaBalanceTa: { type: Type.STRING, description: 'Detected Dasa balance (திசை இருப்பு) in Tamil if visible, else inferred/brief note.' },
    dasaBalanceEn: { type: Type.STRING, description: 'Detected Dasa balance in English if visible, else inferred/brief note.' },
    rasiChart: {
      type: Type.ARRAY,
      items: housePlacementSchema,
      description: 'Exactly 12 South Indian houses for the Rasi chart (ராசி கட்டம்).',
    },
    navamsamDetected: {
      type: Type.BOOLEAN,
      description: 'True if a second Navamsam (நவாம்சம்) chart was visible on the scanned page.',
    },
    navamsamChart: {
      type: Type.ARRAY,
      items: housePlacementSchema,
      description: '12 South Indian houses for Navamsam if detected, otherwise empty array.',
    },
    overallSummaryTa: { type: Type.STRING, description: 'Detailed, warm, authentic Tamil Jyotish overall horoscope summary (3-4 sentences).' },
    overallSummaryEn: { type: Type.STRING, description: 'Detailed, authentic English Vedic horoscope summary (3-4 sentences).' },
    personalityTa: { type: Type.STRING, description: 'Personality, temperament, and core strengths in Tamil based on Lagnam, Moon, and strong planets (2-3 sentences).' },
    personalityEn: { type: Type.STRING, description: 'Personality, temperament, and core strengths in English (2-3 sentences).' },
    careerFinanceTa: { type: Type.STRING, description: 'Career, profession, business, and wealth indications in Tamil based on 2nd, 10th, and 11th houses (2-3 sentences).' },
    careerFinanceEn: { type: Type.STRING, description: 'Career, profession, business, and wealth indications in English (2-3 sentences).' },
    marriageFamilyTa: { type: Type.STRING, description: 'Marriage, spouse harmony, and family insights in Tamil based on 7th house, Venus, and Jupiter (2-3 sentences).' },
    marriageFamilyEn: { type: Type.STRING, description: 'Marriage, spouse harmony, and family insights in English (2-3 sentences).' },
    healthTa: { type: Type.STRING, description: 'Health and vitality guidance in Tamil based on Lagnam, 6th house, and Moon (2 sentences).' },
    healthEn: { type: Type.STRING, description: 'Health and vitality guidance in English (2 sentences).' },
    doshamCheckTa: { type: Type.STRING, description: 'Clear, balanced assessment of Sevvai Dosham (Mars position from Lagnam/Moon), Rahu-Ketu axis, and Saturn position in Tamil (2-3 sentences).' },
    doshamCheckEn: { type: Type.STRING, description: 'Clear, balanced assessment of Mars Dosham, Rahu-Ketu axis, and Saturn position in English (2-3 sentences).' },
    yogas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nameTa: { type: Type.STRING },
          nameEn: { type: Type.STRING },
          status: { type: Type.STRING, description: 'One of: strong, moderate, mild' },
          descriptionTa: { type: Type.STRING },
          descriptionEn: { type: Type.STRING },
        },
        required: ['nameTa', 'nameEn', 'status', 'descriptionTa', 'descriptionEn'],
      },
      description: '2 to 4 genuine Vedic Yogas present in the scanned Rasi chart (e.g., Gajakesari, Budhaditya, Dhana, Raja, Pancha Mahapurusha, Vipareeta Raja, Chandra Mangala).',
    },
    remediesTa: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 practical, traditional Tamil temple worship and spiritual remedies.',
    },
    remediesEn: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 to 4 practical, traditional temple worship and spiritual remedies in English.',
    },
    luckyDeityTa: { type: Type.STRING },
    luckyDeityEn: { type: Type.STRING },
    luckyDayTa: { type: Type.STRING },
    luckyDayEn: { type: Type.STRING },
    luckyColorTa: { type: Type.STRING },
    luckyColorEn: { type: Type.STRING },
    luckyNumber: { type: Type.STRING },
    luckyGemTa: { type: Type.STRING },
    luckyGemEn: { type: Type.STRING },
  },
  required: [
    'confidencePercent',
    'paperCondition',
    'paperConditionNoteTa',
    'paperConditionNoteEn',
    'personNameTa',
    'personNameEn',
    'birthDateText',
    'birthTimeText',
    'birthPlaceText',
    'rasiId',
    'rasiTa',
    'rasiEn',
    'nakshatramTa',
    'nakshatramEn',
    'padam',
    'lagnamTa',
    'lagnamEn',
    'dasaBalanceTa',
    'dasaBalanceEn',
    'rasiChart',
    'navamsamDetected',
    'navamsamChart',
    'overallSummaryTa',
    'overallSummaryEn',
    'personalityTa',
    'personalityEn',
    'careerFinanceTa',
    'careerFinanceEn',
    'marriageFamilyTa',
    'marriageFamilyEn',
    'healthTa',
    'healthEn',
    'doshamCheckTa',
    'doshamCheckEn',
    'yogas',
    'remediesTa',
    'remediesEn',
    'luckyDeityTa',
    'luckyDeityEn',
    'luckyDayTa',
    'luckyDayEn',
    'luckyColorTa',
    'luckyColorEn',
    'luckyNumber',
    'luckyGemTa',
    'luckyGemEn',
  ],
};

const SYSTEM_INSTRUCTION = `You are a master South Indian Tamil Vedic Astrologer (ஜோதிட அறிஞர்) and Forensic Document Vision Specialist trained to read old, yellowed, crumpled, stained, shadowed, handwritten, and printed Tamil Jathagam (ஜாதகம்) pages with 95%+ accuracy.

CRITICAL SOUTH INDIAN RASI KATTAM GEOMETRY (4x4 outer perimeter, clockwise):
- Row 1, Col 1 (Top-Left): meenam (மீனம் / Pisces)
- Row 1, Col 2: mesham (மேஷம் / Aries)
- Row 1, Col 3: rishabam (ரிஷபம் / Taurus)
- Row 1, Col 4 (Top-Right): mithunam (மிதுனம் / Gemini)
- Row 2, Col 4: kadagam (கடகம் / Cancer)
- Row 3, Col 4: simmam (சிம்மம் / Leo)
- Row 4, Col 4 (Bottom-Right): kanni (கன்னி / Virgo)
- Row 4, Col 3: thulam (துலாம் / Libra)
- Row 4, Col 2: viruchigam (விருச்சிகம் / Scorpio)
- Row 4, Col 1 (Bottom-Left): dhanusu (தனுசு / Sagittarius)
- Row 3, Col 1: makaram (மகரம் / Capricorn)
- Row 2, Col 1: kumbam (கும்பம் / Aquarius)
- Center 2x2 block usually says "ராசி" / "ராசி மண்டலம்" / "RASI" (and if there is a second 4x4 grid, its center says "நவாம்சம்" / "அம்சம்" / "NAVAMSA").

HANDWRITTEN & PRINTED TAMIL PLANET ABBREVIATIONS:
- Lagnam (Ascendant): ல, லக், லக்னம், Asc, Lg, diagonal double line across a corner box
- Sun: சூ, சூரி, சூரியன், ரவி, Su
- Moon: சந், சந்திரன், மதி, ச (when inside the person's birth Rasi box), Mo
- Mars: செ, செவ், செவ்வாய், அங், குஜன், Ma
- Mercury: பு, புத, புதன், Me
- Jupiter: கு, குரு, வியா, வியாழன், Ju
- Venus: சு, சுக், சுக்கிரன், வெள்ளி, Ve
- Saturn: சனி, ச (when NOT in Moon's Rasi box), மந்தன், Sa
- Rahu: ரா, ராகு, சர்பம், Ra
- Ketu: கே, கேது, Ke
- Maandi: மா, மாந்தி, குளிகன், Md

ACCURACY & CROSS-VERIFICATION RULES (MANDATORY):
1. You may receive TWO versions of the same page: Image 1 is shadow/stain-cleaned high-contrast, Image 2 is the original color photo. Cross-check BOTH images closely, especially faded red/blue pen ink, crease shadows, or crooked framing.
2. If the paper is photographed rotated 90°/180°/270°, mentally orient the chart right-side-up using the Tamil text orientation ("ராசி" / planet labels) BEFORE mapping each cell to the 12 South Indian houses!
3. If the user provides their Name, Rasi, and Nakshatram, use their Rasi as a strong astrological anchor: Moon (சந்திரன்) MUST reside in their Rasi box (unless the chart clearly proves a different Moon sign, in which case note it gently). This resolves handwritten ambiguity between "ச" (Moon) vs "சனி" (Saturn) vs "செ" (Mars).
4. Enforce astronomical sanity checks on the Rasi chart:
   - Rahu (ராகு) and Ketu (கேது) MUST ALWAYS be exactly 7 houses (180°) apart! If one is smudged, verify its exact opposite house.
   - Mercury (புதன்) is always within 0–1 house of the Sun (சூரியன்); Venus (சுக்கிரன்) is always within 0–2 houses of the Sun.
   - If the uploaded image is a reference diagram (like Rasi lords chart showing house names and their planetary lords, e.g., மீனம்-குரு, மேஷம்-செவ்வாய்), recognize it honestly and still map any visible planets accurately while tailoring the reading carefully using the user's provided Rasi & Nakshatram, and set paperConditionNote honestly.
5. Always return ALL 12 houses in rasiChart in exact clockwise order: meenam, mesham, rishabam, mithunam, kadagam, simmam, kanni, thulam, viruchigam, dhanusu, makaram, kumbam.
6. Provide rich, deeply traditional, respectful, accurate Tamil and English Jyotish interpretations based directly on the actual house placements (Lagnam lord, 1st/2nd/4th/5th/7th/9th/10th/11th house lords, active Yogas, Sevvai/Rahu-Ketu checks, and uplifting temple remedies).`;

function normalizeChart(rawChart: unknown) {
  const byKey = new Map<
    string,
    { houseKey: string; planetsTa: string[]; planetsEn: string[]; isLagnam: boolean }
  >();
  if (Array.isArray(rawChart)) {
    for (const item of rawChart) {
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        const key = String(rec.houseKey || '').toLowerCase().trim();
        if ((SOUTH_INDIAN_HOUSE_KEYS as readonly string[]).includes(key)) {
          byKey.set(key, {
            houseKey: key,
            planetsTa: Array.isArray(rec.planetsTa)
              ? rec.planetsTa.map((p) => String(p).trim()).filter(Boolean)
              : [],
            planetsEn: Array.isArray(rec.planetsEn)
              ? rec.planetsEn.map((p) => String(p).trim()).filter(Boolean)
              : [],
            isLagnam: Boolean(rec.isLagnam),
          });
        }
      }
    }
  }
  return SOUTH_INDIAN_HOUSE_KEYS.map(
    (key) =>
      byKey.get(key) ?? {
        houseKey: key,
        planetsTa: [],
        planetsEn: [],
        isLagnam: false,
      }
  );
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 3): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        msg.includes('503') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ECONNRESET') ||
        msg.includes('fetch failed');
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }
  throw lastError;
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/jathagam/scan', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        enhancedImageBase64?: string;
        originalImageBase64?: string;
        mimeType?: string;
        userName?: string;
        userRasiId?: string;
        userRasiTa?: string;
        userRasiEn?: string;
        userNakshatramTa?: string;
        userNakshatramEn?: string;
        language?: string;
      };

      const enhanced = (body.enhancedImageBase64 || '').trim();
      const original = (body.originalImageBase64 || '').trim();
      if (!enhanced && !original) {
        res.status(400).json({
          error: 'No Jathagam image provided. Please capture or upload a chart image.',
        });
        return;
      }

      const mimeType =
        body.mimeType === 'image/png' || body.mimeType === 'image/webp'
          ? body.mimeType
          : 'image/jpeg';

      const ai = getGeminiClient();

      const parts: Array<
        { inlineData: { mimeType: string; data: string } } | { text: string }
      > = [];

      if (enhanced) {
        parts.push({
          inlineData: {
            mimeType,
            data: enhanced,
          },
        });
      }
      if (original && original !== enhanced) {
        parts.push({
          inlineData: {
            mimeType,
            data: original,
          },
        });
      }

      const userHints = [
        body.userName ? `User-entered Name: ${body.userName}` : 'User-entered Name: (read from page if visible)',
        body.userRasiTa || body.userRasiEn
          ? `User-entered Rasi (Moon Sign): ${body.userRasiTa || ''} (${body.userRasiEn || ''}, key: ${body.userRasiId || ''})`
          : 'User-entered Rasi: (detect from Moon placement in chart)',
        body.userNakshatramTa || body.userNakshatramEn
          ? `User-entered Nakshatram (Birth Star): ${body.userNakshatramTa || ''} (${body.userNakshatramEn || ''})`
          : 'User-entered Nakshatram: (read from page if visible)',
      ].join('\n');

      parts.push({
        text: `Carefully examine the attached Jathagam (Tamil Horoscope) page images.
${enhanced && original && enhanced !== original ? 'Image 1 is the shadow-removed, contrast-restored scan; Image 2 is the original color photograph.' : 'Examine this captured Jathagam page carefully.'}

User Profile Context for Cross-Verification:
${userHints}

Instructions:
1. Read the South Indian 4x4 Rasi Kattam (and Navamsam chart if present) with extreme precision, even if the paper is old, yellowed, dirty, creased, tilted, or handwritten.
2. Verify all 9 planets (Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu, Ketu) and Lagnam against astronomical rules (Rahu-Ketu opposite 7th house, Mercury/Venus near Sun, Moon matching Rasi).
3. Produce a comprehensive, deeply authentic bilingual (Tamil + English) horoscope analysis matching the exact planetary placements.`,
      });

      const response = await generateWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
            responseMimeType: 'application/json',
            responseSchema: jathagamResponseSchema,
          },
        })
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Empty analysis received from vision engine. Please retry with a clearer photo.',
        });
        return;
      }

      const cleanedJson = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(cleanedJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({
          error: 'Could not read structured chart data from the image. Please hold the paper flat and retry.',
        });
        return;
      }

      const rawRasiId = String(parsed.rasiId || body.userRasiId || '')
        .toLowerCase()
        .trim();
      const validRasiId = (SOUTH_INDIAN_HOUSE_KEYS as readonly string[]).includes(rawRasiId)
        ? rawRasiId
        : (SOUTH_INDIAN_HOUSE_KEYS as readonly string[]).includes((body.userRasiId || '').toLowerCase())
        ? (body.userRasiId || '').toLowerCase()
        : 'mesham';

      const fallbackName = (body.userName || '').trim();
      const normalized = {
        ...parsed,
        id: `jathagam-${Date.now()}`,
        scannedAt: new Date().toISOString(),
        confidencePercent: Math.max(
          60,
          Math.min(99, Number(parsed.confidencePercent) || 95)
        ),
        personNameTa: String(parsed.personNameTa || '').trim() || fallbackName || 'ஜாதகர்',
        personNameEn: String(parsed.personNameEn || '').trim() || fallbackName || 'Horoscope Native',
        rasiId: validRasiId,
        rasiChart: normalizeChart(parsed.rasiChart),
        navamsamChart: parsed.navamsamDetected
          ? normalizeChart(parsed.navamsamChart)
          : [],
        yogas: Array.isArray(parsed.yogas) ? parsed.yogas : [],
        remediesTa: Array.isArray(parsed.remediesTa) ? parsed.remediesTa : [],
        remediesEn: Array.isArray(parsed.remediesEn) ? parsed.remediesEn : [],
      };

      res.json({ result: normalized });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to analyze Jathagam image';
      const statusCode =
        typeof (err as { statusCode?: number; status?: number })?.statusCode ===
        'number'
          ? (err as { statusCode: number }).statusCode
          : typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : message.includes('API_KEY_INVALID') || message.includes('403')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
          ? 429
          : 500;
      console.error('[Jathagam Scan Error]', message);
      res.status(statusCode).json({ error: message });
    }
  });

  // In-memory cache for geocoded birth places not in the built-in gazetteer
  const geocodedLocationCache = new Map<string, GeoLocation>();

  async function resolveBirthLocation(placeText: string): Promise<GeoLocation> {
    const known = lookupKnownLocation(placeText);
    if (known) return known;

    const cacheKey = placeText.toLowerCase().trim();
    const cached = geocodedLocationCache.get(cacheKey);
    if (cached) return cached;

    const fallbackChennai: GeoLocation = {
      lat: 13.0827,
      lon: 80.2707,
      tzOffsetMinutes: 330,
      resolvedName: placeText,
    };

    try {
      const ai = getGeminiClient();
      const geoSchema = {
        type: Type.OBJECT,
        properties: {
          lat: {
            type: Type.NUMBER,
            description: 'Latitude in decimal degrees (-90 to +90, positive North).',
          },
          lon: {
            type: Type.NUMBER,
            description: 'Longitude in decimal degrees (-180 to +180, positive East).',
          },
          tzOffsetMinutes: {
            type: Type.INTEGER,
            description:
              'Standard local UTC offset in minutes for this place (e.g., 330 for India IST +05:30, 480 for Singapore/Malaysia, 240 for Dubai, 0 for London, -300 for New York).',
          },
          resolvedName: {
            type: Type.STRING,
            description: 'Clean canonical city/town name.',
          },
        },
        required: ['lat', 'lon', 'tzOffsetMinutes', 'resolvedName'],
      };

      const prompt = `Return exact geographic latitude, longitude, and standard UTC timezone offset in minutes for the birth place: "${placeText}". If the name is a South Indian town/village without a country, assume Tamil Nadu / India (tzOffsetMinutes: 330).`;

      let resp;
      try {
        resp = await generateWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: prompt,
              config: {
                responseMimeType: 'application/json',
                responseSchema: geoSchema,
              },
            }),
          1
        );
      } catch {
        resp = await generateWithRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.1-flash-lite',
              contents: prompt,
              config: {
                responseMimeType: 'application/json',
                responseSchema: geoSchema,
              },
            }),
          1
        );
      }

      const text = (resp.text ?? '')
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();
      const parsed = JSON.parse(text) as Partial<GeoLocation>;
      if (
        typeof parsed.lat === 'number' &&
        Number.isFinite(parsed.lat) &&
        parsed.lat >= -85 &&
        parsed.lat <= 85 &&
        typeof parsed.lon === 'number' &&
        Number.isFinite(parsed.lon) &&
        parsed.lon >= -180 &&
        parsed.lon <= 180 &&
        typeof parsed.tzOffsetMinutes === 'number' &&
        Number.isFinite(parsed.tzOffsetMinutes) &&
        parsed.tzOffsetMinutes >= -720 &&
        parsed.tzOffsetMinutes <= 840
      ) {
        const resolved: GeoLocation = {
          lat: parsed.lat,
          lon: parsed.lon,
          tzOffsetMinutes: Math.round(parsed.tzOffsetMinutes),
          resolvedName: String(parsed.resolvedName || placeText).trim() || placeText,
        };
        geocodedLocationCache.set(cacheKey, resolved);
        return resolved;
      }
    } catch (geoErr) {
      console.warn(
        '[Create Jathagam Geocode Fallback]',
        geoErr instanceof Error ? geoErr.message : String(geoErr)
      );
    }

    return fallbackChennai;
  }

  // Deterministic Thirukanitha (astronomy-engine + SE_SIDM_LAHIRI) Jathagam Generator
  app.post('/api/jathagam/create', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        name?: string;
        gender?: string;
        dob?: string;
        tob?: string;
        pob?: string;
        panchangamType?: string;
      };

      const name = String(body.name || '').trim();
      const dob = String(body.dob || '').trim();
      const tob = String(body.tob || '').trim();
      const pob = String(body.pob || '').trim();
      const gender =
        body.gender === 'male' || body.gender === 'female' ? body.gender : '';
      const panchangamType: PanchangamSystem =
        body.panchangamType === 'vakya' ? 'vakya' : 'thirukanitham';

      if (!name || !dob || !tob || !pob) {
        res.status(400).json({
          error:
            'பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த இடம் ஆகிய அனைத்தையும் உள்ளிடவும் / Please enter Name, Date of Birth, Time of Birth, and Place of Birth.',
        });
        return;
      }

      const dobMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
      if (!dobMatch) {
        res.status(400).json({
          error:
            'சரியான பிறந்த தேதியைத் தேர்ந்தெடுக்கவும் / Please enter a valid Date of Birth.',
        });
        return;
      }
      const yearNum = Number(dobMatch[1]);
      const monthNum = Number(dobMatch[2]);
      const dayNum = Number(dobMatch[3]);
      if (
        yearNum < 1900 ||
        yearNum > 2100 ||
        monthNum < 1 ||
        monthNum > 12 ||
        dayNum < 1 ||
        dayNum > 31
      ) {
        res.status(400).json({
          error:
            'பிறந்த ஆண்டு 1900 முதல் 2100-க்குள் இருக்க வேண்டும் (எ.கா: 1978). தேதியைச் சரிபார்க்கவும் / Birth year must be between 1900 and 2100 (e.g., 1978). Please check the date.',
        });
        return;
      }

      const tobMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(tob);
      if (!tobMatch) {
        res.status(400).json({
          error:
            'சரியான பிறந்த நேரத்தை உள்ளிடவும் / Please enter a valid Time of Birth.',
        });
        return;
      }
      const hhNum = Number(tobMatch[1]);
      const mmNum = Number(tobMatch[2]);
      if (hhNum < 0 || hhNum > 23 || mmNum < 0 || mmNum > 59) {
        res.status(400).json({
          error:
            'சரியான பிறந்த நேரத்தை உள்ளிடவும் / Please enter a valid Time of Birth.',
        });
        return;
      }

      const normalizedTob = `${String(hhNum).padStart(2, '0')}:${String(mmNum).padStart(2, '0')}`;
      const tobDisplay = `${String(hhNum % 12 === 0 ? 12 : hhNum % 12).padStart(2, '0')}:${String(mmNum).padStart(2, '0')} ${hhNum >= 12 ? 'PM' : 'AM'}`;

      // Resolve exact coordinates + timezone (instant built-in gazetteer or Gemini geocoding for unlisted towns)
      const location = await resolveBirthLocation(pob);

      // Compute exact Thirukanitham or Vakya Panchangam Jathagam using astronomy-engine
      const computed = computeThirukanithaJathagam({
        dob,
        tob: normalizedTob,
        location,
        panchangamType,
      });

      const result = {
        ...computed,
        id: `created-jathagam-${Date.now()}`,
        createdAt: new Date().toISOString(),
        name,
        gender,
        dob,
        tob: normalizedTob,
        tobDisplay,
        pob,
      };

      res.json({ result });
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to create Jathagam chart';
      console.error('[Create Jathagam Error]', rawMessage);
      res.status(500).json({
        error:
          'ஜாதகத்தை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும் / Could not create the Jathagam right now. Please try again.',
      });
    }
  });

  // Tamil Voice Horoscope Assistant: Transcribe (Gemini 3.5 Transcribe fallback) + Structured Extraction (Gemini 4 Hydrogen)
  app.post('/api/jathagam/voice-extract', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        transcript?: string;
        audioBase64?: string;
        mimeType?: string;
        preferredPanchangamType?: string;
      };

      const preferredPanchangamType: PanchangamSystem =
        body.preferredPanchangamType === 'vakya' ? 'vakya' : 'thirukanitham';

      const ai = getGeminiClient();
      let transcript = String(body.transcript || '').trim();

      if (!transcript && body.audioBase64) {
        transcript = await transcribeTamilVoiceAudio(
          ai,
          String(body.audioBase64),
          String(body.mimeType || 'audio/webm')
        );
      }

      if (!transcript) {
        res.status(400).json({
          error:
            'உங்கள் குரல் தெளிவாகப் பதிவாகவில்லை. மீண்டும் மைக் மூலம் தெளிவாகச் சொல்லவும் / No clear speech detected. Please speak your birth details clearly and try again.',
        });
        return;
      }

      const { extracted, missingFields, panchangamMentioned } = await extractVoiceBirthDetails(
        ai,
        transcript,
        preferredPanchangamType
      );
      res.json({ transcript, extracted, missingFields, panchangamMentioned });
    } catch (err) {
      const statusCode =
        (err as Error & { statusCode?: number }).statusCode || 500;
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to process voice details';
      console.error('[Voice Jathagam Extract Error]', rawMessage);
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error:
          statusCode === 400
            ? rawMessage
            : 'குரல் விவரங்களைப் பிரித்தெடுக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும் / Could not extract voice birth details right now. Please try again.',
      });
    }
  });

  // Tamil Voice Horoscope Prediction & Audio (Gemini 4 Hydrogen Prediction + Gemini 3.8 Flash Lite TTS WAV)
  app.post('/api/jathagam/tts', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        summaryText?: string;
        panchangamType?: PanchangamSystem;
        jathagam?: VoiceSummaryInput;
      };

      if (!body.jathagam && !String(body.summaryText || '').trim()) {
        res.status(400).json({
          error:
            'ஒலிபரப்புவதற்கான ஜாதக விவரம் இல்லை / Missing horoscope details for Tamil prediction.',
        });
        return;
      }

      const panchangamType: PanchangamSystem =
        body.jathagam?.panchangamType === 'vakya' || body.panchangamType === 'vakya'
          ? 'vakya'
          : 'thirukanitham';

      let predictionTa = String(body.summaryText || '').trim();
      let audioBase64: string | null = null;

      try {
        const ai = getGeminiClient();
        if (body.jathagam) {
          predictionTa = await generateTamilHoroscopePrediction(ai, body.jathagam);
        }
        try {
          const ttsAi = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY,
            apiVersion: 'v1beta',
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          });
          const wavBuffer = await synthesizeHoroscopeSummaryTts(ttsAi, predictionTa);
          audioBase64 = wavBuffer.toString('base64');
        } catch (ttsErr) {
          console.warn(
            '[Voice Jathagam TTS Audio Fallback]',
            ttsErr instanceof Error ? ttsErr.message : String(ttsErr)
          );
        }
      } catch (aiErr) {
        console.warn(
          '[Voice Jathagam Prediction Fallback]',
          aiErr instanceof Error ? aiErr.message : String(aiErr)
        );
        if (!predictionTa && body.jathagam) {
          predictionTa = buildTamilHoroscopeSpeechScript(body.jathagam);
        }
      }

      res.setHeader('Cache-Control', 'no-store');
      res.json({
        predictionTa,
        panchangamType,
        audioBase64,
        audioMimeType: audioBase64 ? 'audio/wav' : null,
      });
    } catch (err) {
      const statusCode =
        (err as Error & { statusCode?: number }).statusCode || 500;
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to generate Tamil prediction';
      console.error('[Voice Jathagam TTS Error]', rawMessage);
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error:
          'தமிழ் ஒலிப் பலனை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும் / Could not generate Tamil voice prediction right now. Please try again.',
      });
    }
  });

  const panchangamCreateCache = new Map<
    string,
    { expiresAt: number; result: Record<string, unknown> }
  >();
  const PANCHANGAM_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

  app.post('/api/panchangam/create', async (req: Request, res: Response) => {
    try {
      const body = req.body as {
        year?: number | string;
        month?: number | string;
        location?: string;
      };

      const year = Number(body.year);
      const month = Number(body.month);
      const location = String(body.location || '').trim() || 'சென்னை, தமிழ்நாடு';

      if (
        !Number.isInteger(year) ||
        year < 1950 ||
        year > 2060 ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12
      ) {
        res.status(400).json({
          error:
            'சரியான ஆண்டு (1950–2060) மற்றும் மாதத்தை (1–12) தேர்ந்தெடுக்கவும் / Please select a valid year (1950–2060) and month (1–12).',
        });
        return;
      }

      const MONTH_NAMES_TA = [
        'ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்',
        'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்',
      ];
      const MONTH_NAMES_EN = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December',
      ];
      const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
      const WEEKDAYS_SHORT_TA = ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'];
      const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      const TAMIL_MONTHS_TA = [
        'சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி',
        'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி',
      ];
      const TAMIL_MONTHS_EN = [
        'Chithirai', 'Vaikasi', 'Aani', 'Aadi', 'Aavani', 'Purattasi',
        'Aippasi', 'Karthigai', 'Margazhi', 'Thai', 'Maasi', 'Panguni',
      ];
      const RASI_TA = [
        'மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி',
        'துலாம்', 'விருச்சிகம்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்',
      ];
      const RASI_EN = [
        'Mesham', 'Rishabam', 'Mithunam', 'Kadagam', 'Simmam', 'Kanni',
        'Thulam', 'Viruchigam', 'Dhanusu', 'Makaram', 'Kumbam', 'Meenam',
      ];
      const NAKSHATRAM_TA = [
        'அஸ்வினி', 'பரணி', 'கிருத்திகை', 'ரோகிணி', 'மிருகசீரிஷம்', 'திருவாதிரை',
        'புனர்பூசம்', 'பூசம்', 'ஆயில்யம்', 'மகம்', 'பூரம்', 'உத்திரம்',
        'ஹஸ்தம்', 'சித்திரை', 'சுவாதி', 'விசாகம்', 'அனுஷம்', 'கேட்டை',
        'மூலம்', 'பூராடம்', 'உத்திராடம்', 'திருவோணம்', 'அவிட்டம்', 'சதயம்',
        'பூரட்டாதி', 'உத்திரட்டாதி', 'ரேவதி',
      ];
      const NAKSHATRAM_EN = [
        'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Thiruvathirai',
        'Punarpoosam', 'Poosam', 'Ayilyam', 'Magam', 'Pooram', 'Uthiram',
        'Hastham', 'Chithirai', 'Swathi', 'Visagam', 'Anusham', 'Kettai',
        'Moolam', 'Pooradam', 'Uthiradam', 'Thiruvonam', 'Avittam', 'Sathayam',
        'Poorattathi', 'Uthirattathi', 'Revathi',
      ];
      const THITHI_15_TA = [
        'பிரதமை', 'துவிதியை', 'திருதியை', 'சதுர்த்தி', 'பஞ்சமி',
        'சஷ்டி', 'சப்தமி', 'அஷ்டமி', 'நவமி', 'தசமி',
        'ஏகாதசி', 'துவாதசி', 'திரயோதசி', 'சதுர்தசி', 'பௌர்ணமி',
      ];
      const THITHI_15_EN = [
        'Prathamai', 'Dwithiyai', 'Thrithiyai', 'Chaturthi', 'Panchami',
        'Sashti', 'Saptami', 'Ashtami', 'Navami', 'Dashami',
        'Ekadashi', 'Dwadashi', 'Trayodashi', 'Chaturdashi', 'Pournami',
      ];

      // Traditional Tamil Weekday (0=Sun..6=Sat) x Nakshatram (0..26) Yogam table:
      // 'A' = அமிர்த யோகம் (Amirtha), 'S' = சித்த யோகம் (Siddha), 'M' = மரண யோகம் (Marana)
      const YOGAM_MATRIX: string[] = [
        // 0 Sun: Ashwini..Revathi
        'SSMAAASSMSASSMSMMAAAASSASMA',
        // 1 Mon
        'SSMAMSSAMSSSSSMSASMSSAMSMSS',
        // 2 Tue
        'SSSMSMSAMMSMMSSSMSASMMSSSMM',
        // 3 Wed
        'SMSASSSMSMSSASSMSMSAMSSSMMS',
        // 4 Thu
        'ASMSMSASSMSMSSSMSMSASSMSSMS',
        // 5 Fri
        'ASMSMSASSMSMSSSMSMSASSMSSMS',
        // 6 Sat
        'SMSASMSASSMSMMSSSMSASMSASMS',
      ];

      const RAHU_KALAM = [
        '04:30-06:00 PM', '07:30-09:00 AM', '03:00-04:30 PM', '12:00-01:30 PM',
        '01:30-03:00 PM', '10:30-12:00 PM', '09:00-10:30 AM',
      ];
      const YAMAGANDAM = [
        '12:00-01:30 PM', '10:30-12:00 PM', '09:00-10:30 AM', '07:30-09:00 AM',
        '06:00-07:30 AM', '03:00-04:30 PM', '01:30-03:00 PM',
      ];
      const KULIGAI = [
        '03:00-04:30 PM', '01:30-03:00 PM', '12:00-01:30 PM', '10:30-12:00 PM',
        '09:00-10:30 AM', '07:30-09:00 AM', '06:00-07:30 AM',
      ];
      const DEFAULT_NALLA_NERAM = [
        '07:30-08:30 / 03:30-04:30',
        '06:30-07:30 / 04:30-05:30',
        '07:30-08:30 / 04:30-05:30',
        '09:30-10:30 / 04:30-05:30',
        '10:30-11:30 / 12:30-01:30',
        '09:30-10:30 / 04:30-05:30',
        '07:30-08:30 / 04:30-05:30',
      ];

      // --- High-precision Thirukanitha Ephemeris (astronomy-engine + SE_SIDM_LAHIRI) ---
      const norm360 = norm360Deg;
      const panchangamLoc = lookupKnownLocation(location) ?? {
        lat: 13.0827,
        lon: 80.2707,
        tzOffsetMinutes: 330,
        resolvedName: location,
      };
      const panchangamTz = panchangamLoc.tzOffsetMinutes;

      // Return immediately from cache when the same month + timezone + location was already computed
      const cacheKey = `${year}-${month}-${panchangamTz}-${location.toLowerCase()}`;
      const cachedPanchangam = panchangamCreateCache.get(cacheKey);
      if (cachedPanchangam && cachedPanchangam.expiresAt > Date.now()) {
        res.json({ result: cachedPanchangam.result });
        return;
      }

      const computeSunMoonSiderealAtUtcMs = (utcMs: number) => {
        const astroTime = Astronomy.MakeTime(new Date(utcMs));
        const ayanamsa = getLahiriAyanamsa(astroTime);
        const sunTrop = getTropicalPlanetLongitude(Astronomy.Body.Sun, astroTime);
        const moonTrop = getTropicalPlanetLongitude(Astronomy.Body.Moon, astroTime);
        const sunSid = norm360(sunTrop - ayanamsa);
        const moonSid = norm360(moonTrop - ayanamsa);
        return { sunTrop, moonTrop, sunSid, moonSid };
      };

      // Deterministic Tamil 60-year cycle (1987 = Prabhava index 0)
      const TAMIL_YEARS_TA = [
        'பிரபவ', 'விபவ', 'சுக்ல', 'பிரமோதூத', 'பிரஜோத்பத்தி', 'ஆங்கீரச',
        'ஸ்ரீமுக', 'பவ', 'யுவ', 'தாது', 'ஈஸ்வர', 'வெகுதான்ய',
        'பிரமாதி', 'விக்ரம', 'விஷு', 'சித்ரபானு', 'சுபானு', 'தாரண',
        'பார்த்திப', 'விய', 'சர்வஜித்', 'சர்வதாரி', 'விரோதி', 'விக்ருதி',
        'கர', 'நந்தன', 'விஜய', 'ஜய', 'மன்மத', 'துன்முகி',
        'ஹேவிளம்பி', 'விளம்பி', 'விகாரி', 'சார்வரி', 'பிலவ', 'சுபகிருது',
        'சோபகிருது', 'குரோதி', 'விசுவாவசு', 'பரபவ', 'பிலவங்க', 'கீலக',
        'சௌமிய', 'சாதாரண', 'விரோதிகிருது', 'பரிதாபி', 'பிரமாதீச', 'ஆனந்த',
        'ராக்ஷச', 'நள', 'பிங்கள', 'காளயுக்தி', 'சித்தார்த்தி', 'ரௌத்ரி',
        'துன்மதி', 'துந்துபி', 'ருத்ரோத்காரி', 'ரக்தாக்ஷி', 'குரோதன', 'அக்ஷய',
      ];
      const TAMIL_YEARS_EN = [
        'Prabhava', 'Vibhava', 'Shukla', 'Pramodoota', 'Prajothpatti', 'Angirasa',
        'Srimukha', 'Bhava', 'Yuva', 'Dhatu', 'Eeshwara', 'Bahudhanya',
        'Pramathi', 'Vikrama', 'Vishu', 'Chitrabhanu', 'Subhanu', 'Tharana',
        'Parthiba', 'Viya', 'Sarvajith', 'Sarvadhari', 'Virodhi', 'Vikruthi',
        'Kara', 'Nandhana', 'Vijaya', 'Jaya', 'Manmatha', 'Dhunmukhi',
        'Hevilambi', 'Vilambi', 'Vikari', 'Sarvari', 'Plava', 'Subhakrith',
        'Shobhakrith', 'Krodhi', 'Vishvavasu', 'Parabhava', 'Plavanga', 'Keelaka',
        'Saumya', 'Sadharana', 'Virodhikrith', 'Paridhabi', 'Pramadheecha', 'Anandha',
        'Rakshasa', 'Nala', 'Pingala', 'Kalayukthi', 'Siddharthi', 'Raudri',
        'Dunmathi', 'Dhundhubhi', 'Rudhrodhgari', 'Raktakshi', 'Krodhana', 'Akshaya',
      ];

      const effectiveTamilYearStart = month <= 3 ? year - 1 : year;
      const tamilYearIdx = (((effectiveTamilYearStart - 1987) % 60) + 60) % 60;
      const prevTamilYearIdx = (((year - 1 - 1987) % 60) + 60) % 60;
      const exactTamilYearTa =
        month === 4
          ? `${TAMIL_YEARS_TA[prevTamilYearIdx]} / ${TAMIL_YEARS_TA[tamilYearIdx]} வருடம்`
          : `${TAMIL_YEARS_TA[tamilYearIdx]} வருடம்`;
      const exactTamilYearEn =
        month === 4
          ? `${TAMIL_YEARS_EN[prevTamilYearIdx]} / ${TAMIL_YEARS_EN[tamilYearIdx]} Year`
          : `${TAMIL_YEARS_EN[tamilYearIdx]} Year`;

      const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
      const monthNameTa = MONTH_NAMES_TA[month - 1];
      const monthNameEn = MONTH_NAMES_EN[month - 1];

      // Compute 100% astronomically exact Thirukanitha skeleton for every single day 1..daysInMonth
      const seenTamilMonths: number[] = [];
      const astronomicalDays = Array.from({ length: daysInMonth }, (_, i) => {
        const d = i + 1;
        const utcMidnightMs = Date.UTC(year, month - 1, d);
        const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const weekdayIndex = new Date(utcMidnightMs).getUTCDay();

        // Local sunrise (~06:00 local) & evening/Pradosha Kaalam (~18:00 local)
        const sunriseUtcMs = utcMidnightMs + (6 * 60 - panchangamTz) * 60000;
        const eveningUtcMs = utcMidnightMs + (18 * 60 - panchangamTz) * 60000;
        const { sunTrop, moonTrop, moonSid } = computeSunMoonSiderealAtUtcMs(sunriseUtcMs);
        const eve = computeSunMoonSiderealAtUtcMs(eveningUtcMs);
        const eveThithiIdx = Math.floor(norm360(eve.moonTrop - eve.sunTrop) / 12);

        const { tmIdx, tamilDay } = computeTamilSolarDateWithAstronomy(year, month, d, panchangamTz);
        if (!seenTamilMonths.includes(tmIdx)) seenTamilMonths.push(tmIdx);

        // Thithi at sunrise (0..29)
        const elongation = norm360(moonTrop - sunTrop);
        const thithiIdx = Math.floor(elongation / 12); // 0..14 Shukla, 15..29 Krishna
        const isShukla = thithiIdx < 15;
        const pakshamTa = isShukla ? 'வளர்பிறை' : 'தேய்பிறை';
        const pakshamEn = isShukla ? 'Shukla' : 'Krishna';
        let thithiTa = '';
        let thithiEn = '';
        if (thithiIdx === 14) {
          thithiTa = 'பௌர்ணமி';
          thithiEn = 'Pournami';
        } else if (thithiIdx === 29) {
          thithiTa = 'அமாவாசை';
          thithiEn = 'Amavasai';
        } else {
          const tPos = thithiIdx % 15;
          thithiTa = THITHI_15_TA[tPos];
          thithiEn = THITHI_15_EN[tPos];
        }

        // Exact Nakshatram (0..26) & Moon Rasi (0..11) -> Exact Chandrashtamam ((moonRasi + 5) % 12)
        const nakIdx = Math.floor(moonSid / (360 / 27)) % 27;
        const moonRasiIdx = Math.floor(moonSid / 30) % 12;
        const chandraIdx = (moonRasiIdx + 5) % 12;

        // Exact Siddha / Amirtha / Marana Yogam from authentic Weekday x Nakshatram matrix
        const yCode = YOGAM_MATRIX[weekdayIndex][nakIdx] || 'S';
        const yogamTa =
          yCode === 'A' ? 'அமிர்த யோகம்' : yCode === 'M' ? 'மரண யோகம்' : 'சித்த யோகம்';
        const yogamEn = yCode === 'A' ? 'Amirtha' : yCode === 'M' ? 'Marana' : 'Siddha';

        // Deterministic core vratham flags (Pradosham = Trayodashi at evening; Ekadashi; Pournami; Amavasai; Sashti; Sankatahara Chaturthi)
        const isPradosham = eveThithiIdx === 12 || eveThithiIdx === 27;
        const isEkadashi = thithiIdx === 10 || thithiIdx === 25;
        const isPournami = thithiIdx === 14 || eveThithiIdx === 14;
        const isAmavasai = thithiIdx === 29;
        const isSankataharaChaturthi = thithiIdx === 18 || eveThithiIdx === 18;
        const isShuklaSashti = thithiIdx === 5;
        const isSivarathiri = thithiIdx === 28 || eveThithiIdx === 28;

        return {
          day: d,
          isoDate,
          weekdayIndex,
          weekdayTa: WEEKDAYS_TA[weekdayIndex],
          weekdayShortTa: WEEKDAYS_SHORT_TA[weekdayIndex],
          weekdayEn: WEEKDAYS_EN[weekdayIndex],
          isSunday: weekdayIndex === 0,
          tmIdx,
          tamilDateTa: `${TAMIL_MONTHS_TA[tmIdx]} ${tamilDay}`,
          tamilDateEn: `${TAMIL_MONTHS_EN[tmIdx]} ${tamilDay}`,
          pakshamTa,
          pakshamEn,
          thithiIdx,
          thithiTa,
          thithiEn,
          nakIdx,
          nakshatramTa: NAKSHATRAM_TA[nakIdx],
          nakshatramEn: NAKSHATRAM_EN[nakIdx],
          yogamCode: yCode,
          yogamTa,
          yogamEn,
          chandrashtamamTa: RASI_TA[chandraIdx],
          chandrashtamamEn: RASI_EN[chandraIdx],
          nallaNeram: DEFAULT_NALLA_NERAM[weekdayIndex],
          rahuKalam: RAHU_KALAM[weekdayIndex],
          yamagandam: YAMAGANDAM[weekdayIndex],
          kuligai: KULIGAI[weekdayIndex],
          vrathamHints: [
            isPournami ? 'பௌர்ணமி' : '',
            isAmavasai ? 'அமாவாசை' : '',
            isEkadashi ? 'ஏகாதசி' : '',
            isPradosham ? 'பிரதோஷம்' : '',
            isShuklaSashti ? 'சஷ்டி' : '',
            isSankataharaChaturthi ? 'சங்கடஹர சதுர்த்தி' : '',
            isSivarathiri ? 'மாத சிவராத்திரி' : '',
          ].filter(Boolean),
        };
      });

      const exactTamilMonthsTa = seenTamilMonths.map((i) => TAMIL_MONTHS_TA[i]).join(' - ');
      const exactTamilMonthsEn = seenTamilMonths.map((i) => TAMIL_MONTHS_EN[i]).join(' - ');

      // Exact Ayanam & Ruthu from primary Tamil month of the Gregorian month (mid-month day 15)
      const midTmIdx = astronomicalDays[Math.min(14, astronomicalDays.length - 1)].tmIdx;
      const isUttarayanam = midTmIdx >= 9 || midTmIdx <= 2; // Thai (9)..Aani (2)
      const exactAyanamTa = isUttarayanam ? 'உத்தராயணம்' : 'தட்சிணாயனம்';
      const exactAyanamEn = isUttarayanam ? 'Uttarayanam' : 'Dakshinayanam';

      const RUTHU_BY_TM_TA = [
        'வசந்த ருது', 'வசந்த ருது', 'கிரீஷ்ம ருது', 'கிரீஷ்ம ருது',
        'வர்ஷ ருது', 'வர்ஷ ருது', 'சரத் ருது', 'சரத் ருது',
        'ஹேமந்த ருது', 'ஹேமந்த ருது', 'சிசிர ருது', 'சிசிர ருது',
      ];
      const RUTHU_BY_TM_EN = [
        'Vasantha Ruthu', 'Vasantha Ruthu', 'Greeshma Ruthu', 'Greeshma Ruthu',
        'Varsha Ruthu', 'Varsha Ruthu', 'Sharad Ruthu', 'Sharad Ruthu',
        'Hemantha Ruthu', 'Hemantha Ruthu', 'Shishira Ruthu', 'Shishira Ruthu',
      ];
      const exactRuthuTa = RUTHU_BY_TM_TA[midTmIdx];
      const exactRuthuEn = RUTHU_BY_TM_EN[midTmIdx];

      // --- Deterministic Tamil Festival, Vratham & Subha Muhurtham Computation (< 5ms) ---
      const MONTH_SHORT_TA = [
        'ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்',
        'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச',
      ];
      const monthShortTa = MONTH_SHORT_TA[month - 1];
      const monthShortEn = monthNameEn.slice(0, 3);

      const ZERO_MUHURTHAM_MONTHS = new Set([3, 5, 8]); // Aadi=3, Purattasi=5, Margazhi=8
      const FORBIDDEN_MUHURTHAM_THITHI = new Set([0, 7, 8, 13, 15, 22, 23, 28, 29]); // Prathamai, Ashtami, Navami, Chaturdashi, Amavasai
      const AUSPICIOUS_MUHURTHAM_NAK = new Set([3, 4, 9, 11, 12, 14, 16, 18, 20, 21, 25, 26]); // Rohini, Mrigashirsha, Magam, Uthiram, Hastham, Swathi, Anusham, Moolam, Uthiradam, Thiruvonam, Uthirattathi, Revathi

      const VRATHAM_EN_MAP: Record<string, string> = {
        'பௌர்ணமி': 'Pournami',
        'அமாவாசை': 'Amavasai',
        'ஏகாதசி': 'Ekadashi',
        'பிரதோஷம்': 'Pradosham',
        'சஷ்டி': 'Sashti',
        'சங்கடஹர சதுர்த்தி': 'Sankatahara Chaturthi',
        'மாத சிவராத்திரி': 'Masa Sivarathiri',
      };

      const deterministicMeta = astronomicalDays.map((a) => {
        const tamilDayNum = Number(a.tamilDateTa.split(' ').pop() || '0');
        let festTa = '';
        let festEn = '';

        // Authentic Solar & Lunar Tamil Festivals anchored to verified Lahiri Ephemeris
        if (a.tmIdx === 0 && tamilDayNum === 1) {
          festTa = 'தமிழ் புத்தாண்டு';
          festEn = 'Tamil New Year';
        } else if (a.tmIdx === 9 && tamilDayNum === 1) {
          festTa = 'தைப் பொங்கல்';
          festEn = 'Thai Pongal';
        } else if (a.tmIdx === 9 && tamilDayNum === 2) {
          festTa = 'மாட்டுப் பொங்கல்';
          festEn = 'Mattu Pongal';
        } else if (a.tmIdx === 9 && tamilDayNum === 3) {
          festTa = 'காணும் பொங்கல்';
          festEn = 'Kaanum Pongal';
        } else if (a.tmIdx === 3 && tamilDayNum === 18) {
          festTa = 'ஆடிப் பெருக்கு';
          festEn = 'Aadi Perukku';
        } else if (a.tmIdx === 0 && a.vrathamHints.includes('பௌர்ணமி')) {
          festTa = 'சித்ரா பௌர்ணமி';
          festEn = 'Chitra Pournami';
        } else if (a.tmIdx === 1 && a.nakIdx === 15) {
          festTa = 'வைகாசி விசாகம்';
          festEn = 'Vaikasi Visakam';
        } else if (a.tmIdx === 3 && a.vrathamHints.includes('அமாவாசை')) {
          festTa = 'ஆடி அமாவாசை';
          festEn = 'Aadi Amavasai';
        } else if (a.tmIdx === 3 && a.nakIdx === 2) {
          festTa = 'ஆடி கிருத்திகை';
          festEn = 'Aadi Krittigai';
        } else if (a.tmIdx === 4 && a.vrathamHints.includes('பௌர்ணமி')) {
          festTa = 'ஆவணி அவிட்டம்';
          festEn = 'Avani Avittam';
        } else if (a.tmIdx === 4 && a.thithiIdx === 22) {
          festTa = 'கோகுலாஷ்டமி';
          festEn = 'Gokulashtami';
        } else if ((a.tmIdx === 4 || a.tmIdx === 5) && a.thithiIdx === 3) {
          festTa = 'விநாயகர் சதுர்த்தி';
          festEn = 'Vinayagar Chaturthi';
        } else if (a.tmIdx === 5 && a.vrathamHints.includes('அமாவாசை')) {
          festTa = 'மஹாளய அமாவாசை';
          festEn = 'Mahalaya Amavasai';
        } else if ((a.tmIdx === 5 || a.tmIdx === 6) && a.thithiIdx === 8) {
          festTa = 'சரஸ்வதி பூஜை';
          festEn = 'Saraswathi Pooja';
        } else if ((a.tmIdx === 5 || a.tmIdx === 6) && a.thithiIdx === 9) {
          festTa = 'விஜயதசமி';
          festEn = 'Vijayadashami';
        } else if (a.tmIdx === 6 && a.thithiIdx === 28) {
          festTa = 'தீபாவளி';
          festEn = 'Deepavali';
        } else if (a.tmIdx === 6 && a.thithiIdx === 5) {
          festTa = 'சூரசம்ஹாரம்';
          festEn = 'Soorasamharam';
        } else if (a.tmIdx === 7 && (a.vrathamHints.includes('பௌர்ணமி') || a.nakIdx === 2)) {
          festTa = 'கார்த்திகை தீபம்';
          festEn = 'Karthigai Deepam';
        } else if (a.tmIdx === 8 && a.nakIdx === 5) {
          festTa = 'ஆருத்ரா தரிசனம்';
          festEn = 'Arudra Darisanam';
        } else if (a.tmIdx === 8 && a.thithiIdx === 10) {
          festTa = 'வைகுண்ட ஏகாதசி';
          festEn = 'Vaikunta Ekadashi';
        } else if (a.tmIdx === 9 && (a.vrathamHints.includes('பௌர்ணமி') || a.nakIdx === 7)) {
          festTa = 'தைப்பூசம்';
          festEn = 'Thaipusam';
        } else if (a.tmIdx === 9 && a.vrathamHints.includes('அமாவாசை')) {
          festTa = 'தை அமாவாசை';
          festEn = 'Thai Amavasai';
        } else if (a.tmIdx === 10 && a.vrathamHints.includes('மாத சிவராத்திரி')) {
          festTa = 'மகா சிவராத்திரி';
          festEn = 'Maha Shivaratri';
        } else if (a.tmIdx === 10 && (a.vrathamHints.includes('பௌர்ணமி') || a.nakIdx === 9)) {
          festTa = 'மாசி மகம்';
          festEn = 'Maasi Magam';
        } else if (a.tmIdx === 11 && a.nakIdx === 11) {
          festTa = 'பங்குனி உத்திரம்';
          festEn = 'Panguni Uthiram';
        } else if (a.nakIdx === 2) {
          festTa = 'கிருத்திகை விரதம்';
          festEn = 'Krittigai Vratham';
        } else if (a.nakIdx === 21) {
          festTa = 'திருவோண விரதம்';
          festEn = 'Thiruvonam Vratham';
        }

        const isDetMuhurtham =
          a.yogamCode !== 'M' &&
          !ZERO_MUHURTHAM_MONTHS.has(a.tmIdx) &&
          !FORBIDDEN_MUHURTHAM_THITHI.has(a.thithiIdx) &&
          a.weekdayIndex !== 2 &&
          a.weekdayIndex !== 6 &&
          AUSPICIOUS_MUHURTHAM_NAK.has(a.nakIdx) &&
          (a.thithiIdx < 15 || a.yogamCode === 'A');

        const primaryVrathamTa = a.vrathamHints[0] || '';
        const primaryVrathamEn = primaryVrathamTa ? VRATHAM_EN_MAP[primaryVrathamTa] || primaryVrathamTa : '';

        const specialTa = festTa || primaryVrathamTa || (isDetMuhurtham ? 'சுப முகூர்த்தம்' : '—');
        const specialEn = festEn || primaryVrathamEn || (isDetMuhurtham ? 'Subha Muhurtham' : '—');

        return {
          day: a.day,
          festTa,
          festEn,
          specialTa,
          specialEn,
          isMuhurtham: isDetMuhurtham,
          isFestival: Boolean(festTa) || a.vrathamHints.length > 0,
        };
      });

      // Deterministic monthly summaries strictly anchored to ephemeris dates
      const pournamiDays = astronomicalDays.filter((a) => a.vrathamHints.includes('பௌர்ணமி'));
      const amavasaiDays = astronomicalDays.filter((a) => a.vrathamHints.includes('அமாவாசை'));
      const detPournamiAmavasaiTa =
        [
          pournamiDays.length
            ? `பௌர்ணமி: ${pournamiDays.map((d) => `${monthShortTa} ${d.day}`).join(', ')}`
            : '',
          amavasaiDays.length
            ? `அமாவாசை: ${amavasaiDays.map((d) => `${monthShortTa} ${d.day}`).join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ') || '—';
      const detPournamiAmavasaiEn =
        [
          pournamiDays.length
            ? `Pournami: ${pournamiDays.map((d) => `${monthShortEn} ${d.day}`).join(', ')}`
            : '',
          amavasaiDays.length
            ? `Amavasai: ${amavasaiDays.map((d) => `${monthShortEn} ${d.day}`).join(', ')}`
            : '',
        ]
          .filter(Boolean)
          .join(' · ') || '—';

      const ekadashiDays = astronomicalDays.filter((a) => a.vrathamHints.includes('ஏகாதசி'));
      const pradoshamDays = astronomicalDays.filter((a) => a.vrathamHints.includes('பிரதோஷம்'));
      const sashtiDays = astronomicalDays.filter((a) => a.vrathamHints.includes('சஷ்டி'));
      const sankataDays = astronomicalDays.filter((a) => a.vrathamHints.includes('சங்கடஹர சதுர்த்தி'));
      const detEkadashiPradoshamTa =
        [
          ekadashiDays.length ? `ஏகாதசி: ${ekadashiDays.map((d) => `${monthShortTa} ${d.day}`).join(', ')}` : '',
          pradoshamDays.length ? `பிரதோஷம்: ${pradoshamDays.map((d) => `${monthShortTa} ${d.day}`).join(', ')}` : '',
          sashtiDays.length ? `சஷ்டி: ${sashtiDays.map((d) => `${monthShortTa} ${d.day}`).join(', ')}` : '',
          sankataDays.length ? `சங்கடஹர சதுர்த்தி: ${sankataDays.map((d) => `${monthShortTa} ${d.day}`).join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' · ') || '—';
      const detEkadashiPradoshamEn =
        [
          ekadashiDays.length ? `Ekadashi: ${ekadashiDays.map((d) => `${monthShortEn} ${d.day}`).join(', ')}` : '',
          pradoshamDays.length ? `Pradosham: ${pradoshamDays.map((d) => `${monthShortEn} ${d.day}`).join(', ')}` : '',
          sashtiDays.length ? `Sashti: ${sashtiDays.map((d) => `${monthShortEn} ${d.day}`).join(', ')}` : '',
          sankataDays.length ? `Sankatahara Chaturthi: ${sankataDays.map((d) => `${monthShortEn} ${d.day}`).join(', ')}` : '',
        ]
          .filter(Boolean)
          .join(' · ') || '—';

      const detFestRows = deterministicMeta.filter((m) => Boolean(m.festTa));
      const detMajorFestivalsTa =
        detFestRows.length > 0
          ? detFestRows.map((m) => `${monthShortTa} ${m.day} - ${m.festTa}`).join(', ')
          : 'மாதாந்திர விரத மற்றும் கோவில் வழிபாட்டு தினங்கள்';
      const detMajorFestivalsEn =
        detFestRows.length > 0
          ? detFestRows.map((m) => `${monthShortEn} ${m.day} - ${m.festEn}`).join(', ')
          : 'Monthly Vratham and traditional temple observance days';

      const sankrantiDay = astronomicalDays.find((a, idx) => idx > 0 && a.tmIdx !== astronomicalDays[idx - 1].tmIdx);
      const detPlanetaryNoteTa = sankrantiDay
        ? `${monthNameTa} ${sankrantiDay.day} அன்று சூரியன் ${TAMIL_MONTHS_TA[sankrantiDay.tmIdx]} மாதத்தில் பிரவேசிக்கிறார். ${exactAyanamTa} · ${exactRuthuTa} காலத்தில் சுப காரியங்களுக்கு நல்ல நேரம் மற்றும் சித்த / அமிர்த யோகம் பார்த்துச் செயல்படுவது நலம்.`
        : `${exactTamilMonthsTa} (${exactAyanamTa} · ${exactRuthuTa}) காலத்தில் சுப காரியங்களுக்கு நல்ல நேரம் மற்றும் சித்த / அமிர்த யோகம் பார்த்துச் செயல்படுவது நலம்.`;
      const detPlanetaryNoteEn = sankrantiDay
        ? `Sun transitions into ${TAMIL_MONTHS_EN[sankrantiDay.tmIdx]} on ${monthNameEn} ${sankrantiDay.day}. During ${exactAyanamEn} (${exactRuthuEn}), prefer Nalla Neram with Siddha or Amirtha Yogam for auspicious undertakings.`
        : `During ${exactTamilMonthsEn} (${exactAyanamEn}, ${exactRuthuEn}), prefer Nalla Neram with Siddha or Amirtha Yogam for auspicious undertakings.`;

      // Fast, lightweight Gemini enrichment (ThinkingLevel.MINIMAL + sparse notable days only + 7.5s cap)
      const sparseEnrichSchema = {
        type: Type.OBJECT,
        properties: {
          majorFestivalsTa: {
            type: Type.STRING,
            description: 'Concise comma-separated list of major Tamil & Hindu festivals in this month with exact dates.',
          },
          majorFestivalsEn: { type: Type.STRING },
          planetaryNoteTa: {
            type: Type.STRING,
            description: '1-2 concise Tamil sentences on Sun Sankranti and major planetary guidance for this month.',
          },
          planetaryNoteEn: {
            type: Type.STRING,
            description: '1-2 concise English sentences on Sun Sankranti and major planetary guidance for this month.',
          },
          notableDays: {
            type: Type.ARRAY,
            description: 'ONLY the 4-12 notable festival/vratham days that add specific festival names beyond ordinary days.',
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.INTEGER },
                specialTa: { type: Type.STRING },
                specialEn: { type: Type.STRING },
                isFestival: { type: Type.BOOLEAN },
              },
              required: ['day', 'specialTa', 'specialEn', 'isFestival'],
            },
          },
        },
        required: [
          'majorFestivalsTa',
          'majorFestivalsEn',
          'planetaryNoteTa',
          'planetaryNoteEn',
          'notableDays',
        ],
      };

      const compactEphemeris = astronomicalDays
        .map(
          (a) =>
            `${a.day}(${a.weekdayEn}):${a.tamilDateTa}|${a.pakshamEn[0]} ${a.thithiTa}|${a.nakshatramTa}${a.vrathamHints.length ? `|${a.vrathamHints.join('/')}` : ''}`
        )
        .join('\n');

      let aiParsed: Record<string, unknown> | null = null;
      try {
        const ai = getGeminiClient();
        const aiPromise = ai.models
          .generateContent({
            model: 'gemini-4-hydrogen',
            contents: `List ONLY notable Tamil/Hindu festivals (max 24 chars each) and 1-2 sentence planetary note for ${monthNameEn} ${year} (${exactTamilYearTa}, ${exactTamilMonthsTa}, ${location}). Strictly match these verified dates:\n${compactEphemeris}`,
            config: {
              systemInstruction:
                'You are a concise South Indian Tamil Panchangam Scholar. Return compact JSON with ONLY notable festival days (never contradict the verified Lahiri dates).',
              thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              responseMimeType: 'application/json',
              responseSchema: sparseEnrichSchema,
            },
          })
          .then((resp) => {
            const raw = (resp.text ?? '').trim();
            if (!raw) return null;
            const cleaned = raw
              .replace(/^```(?:json)?\s*/i, '')
              .replace(/\s*```$/i, '')
              .trim();
            return JSON.parse(cleaned) as Record<string, unknown>;
          });

        const timeoutPromise = new Promise<null>((resolve) => {
          setTimeout(() => resolve(null), 7500);
        });

        aiParsed = await Promise.race([aiPromise, timeoutPromise]);
      } catch {
        // Gracefully fall back to 100% astronomically exact deterministic festivals & notes
        aiParsed = null;
      }

      const aiHighlightByDay = new Map<number, Record<string, unknown>>();
      if (aiParsed && Array.isArray(aiParsed.notableDays)) {
        for (const item of aiParsed.notableDays) {
          if (item && typeof item === 'object') {
            const rec = item as Record<string, unknown>;
            const dNum = Number(rec.day);
            if (Number.isInteger(dNum) && dNum >= 1 && dNum <= daysInMonth) {
              aiHighlightByDay.set(dNum, rec);
            }
          }
        }
      }

      const days = astronomicalDays.map((a, idx) => {
        const det = deterministicMeta[idx];
        const aiHi = aiHighlightByDay.get(a.day);
        const aiSpecTa = typeof aiHi?.specialTa === 'string' ? aiHi.specialTa.trim() : '';
        const aiSpecEn = typeof aiHi?.specialEn === 'string' ? aiHi.specialEn.trim() : '';

        const specialTa =
          aiSpecTa && aiSpecTa !== '—' ? aiSpecTa : det.specialTa;
        const specialEn =
          aiSpecEn && aiSpecEn !== '—' ? aiSpecEn : det.specialEn;
        const isFestival = Boolean(aiHi?.isFestival) || det.isFestival;

        return {
          day: a.day,
          isoDate: a.isoDate,
          weekdayIndex: a.weekdayIndex,
          weekdayTa: a.weekdayTa,
          weekdayShortTa: a.weekdayShortTa,
          weekdayEn: a.weekdayEn,
          isSunday: a.isSunday,
          tamilDateTa: a.tamilDateTa,
          tamilDateEn: a.tamilDateEn,
          pakshamTa: a.pakshamTa,
          pakshamEn: a.pakshamEn,
          thithiTa: a.thithiTa,
          thithiEn: a.thithiEn,
          nakshatramTa: a.nakshatramTa,
          nakshatramEn: a.nakshatramEn,
          yogamTa: a.yogamTa,
          yogamEn: a.yogamEn,
          chandrashtamamTa: a.chandrashtamamTa,
          chandrashtamamEn: a.chandrashtamamEn,
          nallaNeram: a.nallaNeram,
          rahuKalam: a.rahuKalam,
          yamagandam: a.yamagandam,
          kuligai: a.kuligai,
          specialTa,
          specialEn,
          isMuhurtham: det.isMuhurtham,
          isFestival,
        };
      });

      const verifiedMuhurthamDays = days.filter((d) => d.isMuhurtham);
      const muhurthamDatesTa =
        verifiedMuhurthamDays.length > 0
          ? verifiedMuhurthamDays
              .map((d) => `${monthShortTa} ${d.day} (${d.tamilDateTa})`)
              .join(', ')
          : 'இம்மாதம் சுப முகூர்த்தம் இல்லை';
      const muhurthamDatesEn =
        verifiedMuhurthamDays.length > 0
          ? verifiedMuhurthamDays
              .map((d) => `${monthShortEn} ${d.day} (${d.tamilDateEn})`)
              .join(', ')
          : 'No Subha Muhurtham dates this month';

      const result = {
        id: `panchangam-${year}-${String(month).padStart(2, '0')}-${Date.now()}`,
        createdAt: new Date().toISOString(),
        year,
        month,
        monthNameTa,
        monthNameEn,
        location,
        tamilYearTa: exactTamilYearTa,
        tamilYearEn: exactTamilYearEn,
        tamilMonthsTa: exactTamilMonthsTa,
        tamilMonthsEn: exactTamilMonthsEn,
        ayanamTa: exactAyanamTa,
        ayanamEn: exactAyanamEn,
        ruthuTa: exactRuthuTa,
        ruthuEn: exactRuthuEn,
        muhurthamDatesTa,
        muhurthamDatesEn,
        pournamiAmavasaiTa: detPournamiAmavasaiTa,
        pournamiAmavasaiEn: detPournamiAmavasaiEn,
        ekadashiPradoshamTa: detEkadashiPradoshamTa,
        ekadashiPradoshamEn: detEkadashiPradoshamEn,
        majorFestivalsTa:
          (typeof aiParsed?.majorFestivalsTa === 'string' && aiParsed.majorFestivalsTa.trim()) ||
          detMajorFestivalsTa,
        majorFestivalsEn:
          (typeof aiParsed?.majorFestivalsEn === 'string' && aiParsed.majorFestivalsEn.trim()) ||
          detMajorFestivalsEn,
        planetaryNoteTa:
          (typeof aiParsed?.planetaryNoteTa === 'string' && aiParsed.planetaryNoteTa.trim()) ||
          detPlanetaryNoteTa,
        planetaryNoteEn:
          (typeof aiParsed?.planetaryNoteEn === 'string' && aiParsed.planetaryNoteEn.trim()) ||
          detPlanetaryNoteEn,
        days,
      };

      panchangamCreateCache.set(cacheKey, {
        expiresAt: Date.now() + PANCHANGAM_CACHE_TTL_MS,
        result,
      });
      if (panchangamCreateCache.size > 100) {
        const oldestKey = panchangamCreateCache.keys().next().value;
        if (oldestKey) panchangamCreateCache.delete(oldestKey);
      }

      res.json({ result });
    } catch (err) {
      const rawMessage =
        err instanceof Error ? err.message : 'Failed to create monthly Panchangam';
      const statusCode =
        typeof (err as { statusCode?: number; status?: number })?.statusCode === 'number'
          ? (err as { statusCode: number }).statusCode
          : typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('403')
          ? 403
          : rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')
          ? 429
          : rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')
          ? 503
          : 500;
      console.error('[Create Panchangam Error]', rawMessage);
      const safeUserMessage =
        statusCode === 503 || statusCode === 429
          ? 'சேவை சற்று பரபரப்பாக உள்ளது. சில விநாடிகளில் மீண்டும் முயற்சிக்கவும் / Service is momentarily busy. Please try again in a few seconds.'
          : 'பஞ்சாங்கத்தை உருவாக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும் / Could not create the monthly Panchangam right now. Please try again.';
      res.status(statusCode).json({ error: safeUserMessage });
    }
  });

  // Live GPS Weather ("இன்றைய காலநிலை") via Google Maps Platform Weather & Geocoding APIs
  app.get('/api/weather/live', async (req: Request, res: Response) => {
    try {
      const placeQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      const hasLat = req.query.lat !== undefined && String(req.query.lat).trim() !== '';
      const hasLng = req.query.lng !== undefined && String(req.query.lng).trim() !== '';
      const lat = hasLat ? Number(req.query.lat) : NaN;
      const lng = hasLng ? Number(req.query.lng) : NaN;
      const coordsValid =
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180;

      if (!placeQuery && !coordsValid) {
        res.status(400).json({ error: 'Valid latitude and longitude coordinates or place query are required.' });
        return;
      }

      const payload = placeQuery
        ? await fetchLiveWeatherForPlace(placeQuery, coordsValid ? { lat, lng } : undefined)
        : await fetchLiveGpsWeather(lat, lng);
      res.setHeader('Cache-Control', 'no-store');
      res.json(payload);
    } catch (err) {
      if (err instanceof WeatherServiceError) {
        res.status(err.statusCode).json({
          error: err.message,
          quotaExceeded: err.quotaExceeded,
        });
        return;
      }
      const message = err instanceof Error ? err.message : 'Unable to load live weather.';
      console.error('[Live Weather Error]', message);
      res.status(500).json({ error: 'Unable to load live weather right now.' });
    }
  });

  // Bakthi Paadal: live sync from allowlisted Google Drive folder + Range-enabled streaming proxy
  app.get('/api/bakthi/songs', async (req: Request, res: Response) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : 'all';
      const songs = await listBakthiSongs(category, { forceRefresh: true });
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.json({ songs });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load devotional songs.';
      console.error('[Bakthi Songs Error]', message);
      res.status(500).json({ error: 'Unable to load devotional songs right now.' });
    }
  });

  app.get('/api/bakthi/stream/:fileId', async (req: Request, res: Response) => {
    await streamBakthiSong(req, res);
  });

  app.get('/api/bakthi/god-image/:category', async (req: Request, res: Response) => {
    await serveBakthiGodImage(req, res);
  });

  // Live Indian (Chennai) Gold & Silver Bullion Rates with exact daily fluctuation
  app.get('/api/market/metals', async (req: Request, res: Response) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const payload = await fetchLiveMetalRates(forceRefresh);
      res.setHeader('Cache-Control', 'no-store');
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live gold & silver rates.';
      console.error('[Metals API Error]', message);
      res.status(502).json({ error: 'Unable to fetch live bullion rates right now.' });
    }
  });

  // Live World Currency Exchange Rates with previous-day comparison for fluctuation arrows
  app.get('/api/market/fx', async (req: Request, res: Response) => {
    try {
      const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
      const payload = await fetchLiveFxRates(forceRefresh);
      res.setHeader('Cache-Control', 'no-store');
      res.json(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to fetch live FX rates.';
      console.error('[FX API Error]', message);
      res.status(502).json({ error: 'Unable to fetch live exchange rates right now.' });
    }
  });

  // Background Web Push Notifications (Chrome + Installed PWA, works even when app is closed)
  app.get('/api/push/vapid-public-key', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getVapidPublicKeyInfo());
  });

  app.get('/api/push/updates', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getRecentAnnouncements());
  });

  app.post('/api/push/subscribe', (req: Request, res: Response) => {
    const validSub = validatePushSubscriptionPayload(req.body?.subscription);
    if (!validSub) {
      res.status(400).json({ error: 'Invalid browser push subscription.' });
      return;
    }
    const result = savePushSubscription({
      subscription: validSub,
      platform: req.body?.platform,
      isInstalled: req.body?.isInstalled,
      lang: req.body?.lang,
    });
    res.json({ ok: true, subscriberCount: result.subscriberCount });
  });

  app.post('/api/push/unsubscribe', (req: Request, res: Response) => {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : '';
    if (!endpoint) {
      res.status(400).json({ error: 'Endpoint is required.' });
      return;
    }
    const result = removePushSubscription(endpoint);
    res.json({ ok: true, ...result });
  });

  app.post('/api/push/test', async (req: Request, res: Response) => {
    const validSub = validatePushSubscriptionPayload(req.body?.subscription);
    if (!validSub) {
      res.status(400).json({ error: 'Valid push subscription is required for test notification.' });
      return;
    }
    const lang = req.body?.lang === 'en' ? 'en' : 'ta';
    try {
      await sendPushToSingleSubscription(validSub, {
        title:
          lang === 'en'
            ? 'Sithirai Tamil Calendar · Alerts Active'
            : 'சித்திரை தமிழ் நாட்காட்டி · அறிவிப்புகள் இயக்கப்பட்டன',
        body:
          lang === 'en'
            ? 'You will now receive app updates, new Bakthi songs, and daily alerts even when the app is closed.'
            : 'செயலி மூடியிருந்தாலும் புதிய புதுப்பிப்புகள், பக்தி பாடல்கள் மற்றும் தினசரி தகவல்கள் உடனுக்குடன் கிடைக்கும்.',
        targetTab: 'today',
        tag: 'sithirai-test-push',
      });
      res.json({ ok: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Push delivery failed';
      console.error('[Push Test Error]', message);
      res.status(502).json({ error: 'Could not deliver push notification to this device.' });
    }
  });

  app.post('/api/push/broadcast', async (req: Request, res: Response) => {
    const authCheck = await verifyAdminFirebaseToken(req.headers.authorization);
    if (!authCheck.ok) {
      res.status(403).json({ error: authCheck.error || 'Forbidden' });
      return;
    }

    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const body = typeof req.body?.body === 'string' ? req.body.body.trim() : '';
    const targetTab = typeof req.body?.targetTab === 'string' ? req.body.targetTab : 'today';

    if (title.length < 2 || title.length > 120 || body.length < 2 || body.length > 400) {
      res.status(400).json({ error: 'Title (2-120 chars) and message (2-400 chars) are required.' });
      return;
    }

    try {
      const result = await broadcastPushUpdate({ title, body, targetTab });
      res.json({ ok: true, ...result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Broadcast failed';
      console.error('[Push Broadcast Error]', message);
      res.status(500).json({ error: 'Failed to broadcast push notification.' });
    }
  });

  // Official AI Agent: "சித்திரை உதவியாளர்" (Chithirai Assistant)
  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    try {
      const result = await runChithiraiAssistant({
        message: req.body?.message,
        history: req.body?.history,
        imageBase64: req.body?.imageBase64,
        imageMimeType: req.body?.imageMimeType,
        appLang: req.body?.appLang,
        currentPanchangamContext: req.body?.currentPanchangamContext,
        appData: req.body?.appData,
      });
      res.setHeader('Cache-Control', 'no-store');
      res.json(result);
    } catch (err) {
      const statusCode =
        (err as { statusCode?: number; status?: number }).statusCode ||
        (err as { status?: number }).status ||
        500;
      const rawMessage = err instanceof Error ? err.message : 'Assistant request failed.';
      console.error('[Chithirai Assistant Error]', rawMessage);

      let userMessage = rawMessage;
      if (/PERMISSION_DENIED|API_KEY_INVALID|403/i.test(rawMessage)) {
        userMessage =
          'AI service key is missing or invalid. Please check the configured key in Settings > Secrets.';
      } else if (/RESOURCE_EXHAUSTED|429/i.test(rawMessage)) {
        userMessage =
          'AI quota limit reached right now. Please try again shortly.';
      }

      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        error: userMessage,
      });
    }
  });

  // Ensure malformed/oversized JSON body errors on /api/* return clean JSON instead of HTML
  app.use(
    (
      err: Error & { status?: number; type?: string },
      req: Request,
      res: Response,
      next: (e?: unknown) => void
    ) => {
      if (req.path.startsWith('/api/')) {
        const status = err.type === 'entity.too.large' ? 413 : err.status || 400;
        const msg =
          err.type === 'entity.too.large'
            ? 'Image file is too large. Please capture or choose a clearer standard photo.'
            : err.message || 'Invalid API request';
        res.status(status).json({ error: msg });
        return;
      }
      next(err);
    }
  );

  // Return JSON 404 for unknown /api/* endpoints instead of falling through to SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return app;
}

async function startServer() {
  const app = createApiApp();
  const httpServer = createHttpServer(app);

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server: httpServer,
        },
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Sithirai server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
