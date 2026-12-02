import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { HousePlacement, PanchangamSystem } from './thirukanithaEngine.ts';

export interface VoiceExtractedBirthDetails {
  name: string;
  dob: string; // YYYY-MM-DD or ''
  tob: string; // HH:MM (24h) or ''
  place: string;
  panchangamType: PanchangamSystem;
  gender: 'male' | 'female' | '';
}

export interface VoiceSummaryInput {
  name: string;
  dob?: string;
  tobDisplay?: string;
  pob?: string;
  panchangamType?: PanchangamSystem;
  panchangamLabelTa?: string;
  lagnamTa: string;
  rasiNakshatramTa: string;
  tamilDateTa?: string;
  pakshamTa?: string;
  thithiTa?: string;
  yogamTa?: string;
  karanamTa?: string;
  yogiTa?: string;
  yogiNakshatramTa?: string;
  avayogiTa?: string;
  dasaBalanceTa: string;
  bhavaChangeTa?: string;
  matchingNakshatramsTa?: string;
  rasiChart?: HousePlacement[];
  navamsamChart?: HousePlacement[];
}

const HOUSE_NAME_TA: Record<string, string> = {
  mesham: 'மேஷம்',
  rishabam: 'ரிஷபம்',
  mithunam: 'மிதுனம்',
  kadagam: 'கடகம்',
  simmam: 'சிம்மம்',
  kanni: 'கன்னி',
  thulam: 'துலாம்',
  viruchigam: 'விருச்சிகம்',
  dhanusu: 'தனுசு',
  makaram: 'மகரம்',
  kumbam: 'கும்பம்',
  meenam: 'மீனம்',
};

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/x-webm',
  'video/webm',
  'audio/mp4',
  'video/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
  'audio/flac',
]);

const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB ceiling for voice clips
const MAX_TRANSCRIPT_CHARS = 2400;
const MAX_TTS_CHARS = 1800;

export function sanitizeAudioMimeType(rawMime: string): string | null {
  const base = String(rawMime || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (!base) return 'audio/webm';
  if (!ALLOWED_AUDIO_MIMES.has(base)) return null;
  if (base === 'audio/m4a' || base === 'audio/x-m4a' || base === 'video/mp4') {
    return 'audio/mp4';
  }
  if (base === 'audio/x-webm' || base === 'video/webm') {
    return 'audio/webm';
  }
  if (base === 'audio/x-wav') {
    return 'audio/wav';
  }
  if (base === 'audio/mp3') {
    return 'audio/mpeg';
  }
  return base;
}

export async function transcribeTamilVoiceAudio(
  ai: GoogleGenAI,
  audioBase64: string,
  rawMimeType: string
): Promise<string> {
  const mimeType = sanitizeAudioMimeType(rawMimeType);
  if (!mimeType) {
    const err = new Error('Unsupported audio format. Please record using your microphone.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const cleanedBase64 = String(audioBase64 || '')
    .replace(/^data:(?:audio|video)\/[a-z0-9.+-]+;base64,/i, '')
    .replace(/\s+/g, '');

  if (!cleanedBase64 || !/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
    const err = new Error('Invalid audio payload.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const estimatedBytes = Math.floor((cleanedBase64.length * 3) / 4);
  if (estimatedBytes < 50 || estimatedBytes > MAX_AUDIO_BYTES) {
    const err = new Error('Audio clip must be between 1 second and 60 seconds (under 10 MB).');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const audioPart = {
    inlineData: {
      mimeType,
      data: cleanedBase64,
    },
  };
  const instructionText =
    'Transcribe this Tamil and/or English speech verbatim. Preserve exact person names, birth dates, birth times (including AM/PM or காலை/மதியம்/மாலை/இரவு/அதிகாலை), birth city/town names in Tamil Nadu or abroad, and any mention of திருக்கணிதம் (Thirukanitham) or வாக்கிய பஞ்சாங்கம் (Vakya Panchangam). Output only the transcription text without commentary.';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [audioPart, { text: instructionText }],
      },
    });
    const text = (response.text || '').trim().slice(0, MAX_TRANSCRIPT_CHARS);
    if (text) return text;
  } catch (primaryErr) {
    console.warn(
      '[Voice Transcribe Fallback -> gemini-4-hydrogen]',
      primaryErr instanceof Error ? primaryErr.message : String(primaryErr)
    );
  }

  // Multimodal fallback using gemini-4-hydrogen for containers/codecs or transient transcribe failures
  const fallbackResponse = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [audioPart, { text: instructionText }],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return (fallbackResponse.text || '').trim().slice(0, MAX_TRANSCRIPT_CHARS);
}

// Note: Gemini schema enums must only contain non-empty strings (never "").
const voiceBirthSchema = {
  type: Type.OBJECT,
  properties: {
    name: {
      type: Type.STRING,
      description:
        'Full name of the person mentioned in the speech. Return empty string if not mentioned.',
    },
    dob: {
      type: Type.STRING,
      description:
        'Date of birth strictly normalized to YYYY-MM-DD (Gregorian calendar, year 1900-2100). Convert Tamil/English month names like மே/May, ஜூன்/June, டிசம்பர்/December and spoken digits accurately. Return empty string if not mentioned or incomplete.',
    },
    tob: {
      type: Type.STRING,
      description:
        'Time of birth strictly normalized to 24-hour HH:MM format. Convert Tamil/English time-of-day cues: அதிகாலை/காலை/AM -> 00:00..11:59 (e.g. காலை 7:30 -> 07:30, நள்ளிரவு 12:15 -> 00:15); மதியம்/பிற்பகல்/மாலை/இரவு/PM -> 12:00..23:59 (e.g. மதியம் 1:30 -> 13:30, மாலை 6:15 -> 18:15, இரவு 9 மணி -> 21:00). Return empty string if not mentioned.',
    },
    place: {
      type: Type.STRING,
      description:
        'Birth city, town, or village name (e.g., மதுரை, சென்னை, Coimbatore, Kumbakonam). Return empty string if not mentioned.',
    },
    panchangamType: {
      type: Type.STRING,
      enum: ['thirukanitham', 'vakya', 'unspecified'],
      description:
        'Preferred Panchangam calculation system ONLY if explicitly mentioned by the speaker. Use "vakya" if speaker says வாக்கியம், வாக்கிய பஞ்சாங்கம், vakya, vakyam, or vakkiyam. Use "thirukanitham" if speaker says திருக்கணிதம், thirukanitham, or lahiri. Otherwise return "unspecified".',
    },
    gender: {
      type: Type.STRING,
      enum: ['male', 'female', 'unknown'],
      description:
        'Return "male" or "female" ONLY if explicitly stated (e.g. ஆண், பெண், male, female, மகன், மகள்); otherwise return "unknown".',
    },
  },
  required: ['name', 'dob', 'tob', 'place', 'panchangamType', 'gender'],
};

function normalizeExtractedDetails(
  raw: Partial<Record<keyof VoiceExtractedBirthDetails, string>>,
  originalTranscript: string,
  preferredPanchangamType: PanchangamSystem
): { extracted: VoiceExtractedBirthDetails; panchangamMentioned: boolean } {
  const name = String(raw.name || '').trim().slice(0, 100);
  const place = String(raw.place || '').trim().slice(0, 120);

  let dob = String(raw.dob || '').trim();
  const dobMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dob);
  if (dobMatch) {
    const y = Number(dobMatch[1]);
    const m = Number(dobMatch[2]);
    const d = Number(dobMatch[3]);
    if (y >= 1900 && y <= 2100 && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
      dob = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    } else {
      dob = '';
    }
  } else {
    dob = '';
  }

  let tob = String(raw.tob || '').trim();
  const tobMatch = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(tob);
  if (tobMatch) {
    const hh = Number(tobMatch[1]);
    const mm = Number(tobMatch[2]);
    if (hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59) {
      tob = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    } else {
      tob = '';
    }
  } else {
    tob = '';
  }

  // Deterministic safeguard for Vakya vs Thirukanitham keyword detection:
  // Only override the user's selected Panchangam system when explicitly spoken.
  const lowerTranscript = originalTranscript.toLowerCase();
  const mentionsVakya =
    /வாக்கிய|vakya|vakyam|vakkiya|vakkiyam|vaakya|vaakkiya/i.test(lowerTranscript);
  const mentionsThirukanitham =
    /திருக்கணித|thirukanith|tirukanith|thirugani|lahiri/i.test(lowerTranscript);

  let panchangamType: PanchangamSystem = preferredPanchangamType;
  let panchangamMentioned = false;

  if (mentionsVakya && !mentionsThirukanitham) {
    panchangamType = 'vakya';
    panchangamMentioned = true;
  } else if (mentionsThirukanitham && !mentionsVakya) {
    panchangamType = 'thirukanitham';
    panchangamMentioned = true;
  } else if (raw.panchangamType === 'vakya' || raw.panchangamType === 'thirukanitham') {
    panchangamType = raw.panchangamType;
    panchangamMentioned = true;
  }

  const gender: 'male' | 'female' | '' =
    raw.gender === 'male' || raw.gender === 'female' ? raw.gender : '';

  return {
    extracted: { name, dob, tob, place, panchangamType, gender },
    panchangamMentioned,
  };
}

export async function extractVoiceBirthDetails(
  ai: GoogleGenAI,
  rawTranscript: string,
  preferredPanchangamType: PanchangamSystem = 'thirukanitham'
): Promise<{
  extracted: VoiceExtractedBirthDetails;
  missingFields: Array<'name' | 'dob' | 'tob' | 'place'>;
  panchangamMentioned: boolean;
}> {
  const transcript = String(rawTranscript || '').trim().slice(0, MAX_TRANSCRIPT_CHARS);
  if (!transcript) {
    const err = new Error('No speech text was detected. Please try speaking clearly again.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const prompt = `You are a Tamil Vedic astrology intake assistant.
Extract the user's birth details from the following spoken Tamil or English transcript into strict JSON:
Transcript: """${transcript}"""

Rules:
- Extract name, dob (YYYY-MM-DD), tob (24-hour HH:MM), place (city/town), panchangamType ("thirukanitham", "vakya", or "unspecified"), and gender ("male", "female", or "unknown").
- Handle Tamil and English spoken dates/months/numbers naturally (e.g., "பிறந்த தேதி பதினைந்து மே ஆயிரத்து தொள்ளாயிரத்து தொண்ணூற்று ஐந்து" -> "1995-05-15", "காலை ஏழரை மணி" -> "07:30", "மாலை 6:45" -> "18:45", "இரவு 10 மணி" -> "22:00", "மதியம் 12:30" -> "12:30").
- If a 2-digit year like "95" or "88" is spoken for birth year, interpret 00..26 as 2000..2026 and 27..99 as 1927..1999.
- Set panchangamType to "vakya" ONLY if the speaker mentions வாக்கியம் / வாக்கிய பஞ்சாங்கம் / Vakya / Vakkiyam. Set to "thirukanitham" ONLY if the speaker mentions திருக்கணிதம் / Thirukanitham / Lahiri. Otherwise return "unspecified".
- Never fabricate missing fields; return empty string "" for missing name/dob/tob/place and "unknown" for gender if not explicitly spoken.`;

  let response;
  try {
    response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: voiceBirthSchema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
  } catch (primaryErr) {
    console.warn(
      '[Voice Extract Fallback -> gemini-3.1-flash-lite]',
      primaryErr instanceof Error ? primaryErr.message : String(primaryErr)
    );
    response = await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: voiceBirthSchema,
      },
    });
  }

  const jsonText = (response.text || '{}')
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  let parsed: Partial<Record<keyof VoiceExtractedBirthDetails, string>> = {};
  try {
    parsed = JSON.parse(jsonText) as Partial<Record<keyof VoiceExtractedBirthDetails, string>>;
  } catch {
    parsed = {};
  }

  const { extracted, panchangamMentioned } = normalizeExtractedDetails(
    parsed,
    transcript,
    preferredPanchangamType
  );
  const missingFields: Array<'name' | 'dob' | 'tob' | 'place'> = [];
  if (!extracted.name) missingFields.push('name');
  if (!extracted.dob) missingFields.push('dob');
  if (!extracted.tob) missingFields.push('tob');
  if (!extracted.place) missingFields.push('place');

  return { extracted, missingFields, panchangamMentioned };
}

function summarizeChartPlacementsTa(chart?: HousePlacement[]): string {
  if (!Array.isArray(chart) || chart.length === 0) return '';
  const items: string[] = [];
  for (const h of chart) {
    const houseTa = HOUSE_NAME_TA[h.houseKey] || h.houseKey;
    const labels = [...(h.isLagnam ? ['லக்னம்'] : []), ...(h.planetsTa || [])].filter(Boolean);
    if (labels.length > 0) {
      items.push(`${houseTa}: ${labels.join(', ')}`);
    }
  }
  return items.join(' | ');
}

export function buildTamilHoroscopeSpeechScript(input: VoiceSummaryInput): string {
  const name = String(input.name || '').trim() || 'அன்பரே';
  const methodTa =
    input.panchangamType === 'vakya' ? 'வாக்கிய பஞ்சாங்க' : 'திருக்கணித பஞ்சாங்க';
  const lagnam = String(input.lagnamTa || '').trim();

  const rnParts = String(input.rasiNakshatramTa || '')
    .split('-')
    .map((s) => s.trim())
    .filter(Boolean);
  const rasi = rnParts[0] || '';
  const nakshatram = rnParts[1] || '';
  const padam = rnParts[2] || '';

  const segments: string[] = [];
  segments.push(
    `வணக்கம் ${name}. நீங்கள் தேர்வு செய்த ${methodTa} முறைப்படி கணிக்கப்பட்ட உங்கள் ஜாதக பலன் இதோ.`
  );

  if (rasi && nakshatram) {
    segments.push(
      padam
        ? `உங்கள் ஜென்ம ராசி ${rasi}, ஜென்ம நட்சத்திரம் ${nakshatram} ${padam}ஆம் பாதம்.`
        : `உங்கள் ஜென்ம ராசி ${rasi}, ஜென்ம நட்சத்திரம் ${nakshatram}.`
    );
  }
  if (lagnam) {
    segments.push(
      `${lagnam} லக்னத்தில் பிறந்ததால், உங்களிடம் சுயமுயற்சி, பொறுமை மற்றும் குடும்பப் பொறுப்புணர்வு இயல்பாகவே அதிகம் இருக்கும்.`
    );
  }
  if (input.dasaBalanceTa) {
    segments.push(
      `பிறப்பு நேரத்தில் ${input.dasaBalanceTa} அமைந்துள்ளது. இதன் தாக்கத்தால் படிப்படியாக கல்வி, தொழில் மற்றும் பொருளாதாரத்தில் முன்னேற்றம் காண்பீர்கள்.`
    );
  }
  if (input.yogamTa) {
    segments.push(
      `${input.yogamTa} நித்ய யோகத்தில் பிறந்திருப்பதால் நேர்மையான முயற்சிகளுக்குத் தக்க பலனும் நல்லோர் ஆதரவும் கிடைக்கும்.`
    );
  }
  if (input.yogiTa) {
    const yogiStarClause = input.yogiNakshatramTa
      ? ` மற்றும் யோகி நட்சத்திரமான ${input.yogiNakshatramTa}`
      : '';
    segments.push(
      `உங்களுக்கு நன்மை தரும் யோகி கிரகமான ${input.yogiTa}${yogiStarClause} வலுவாக இருப்பதால், முக்கிய முடிவுகளைத் திட்டமிட்டு எடுக்கும்போது நல்ல வளர்ச்சியும் குடும்ப மகிழ்ச்சியும் உண்டாகும்.`
    );
  }
  segments.push(
    'தினமும் இஷ்ட தெய்வ வழிபாடும் பெரியோர்களின் ஆசியும் பெற்றுச் செயல்பட்டால் வாழ்வில் சகல நலமும் வளமும் உண்டாகும்.'
  );

  return segments.join(' ').slice(0, MAX_TTS_CHARS);
}

/**
 * Generates an authentic, personalized Tamil Vedic Horoscope prediction (ஜாதக பலன்)
 * specifically grounded in the user's selected Thirukanitham or Vakya Panchangam chart.
 */
export async function generateTamilHoroscopePrediction(
  ai: GoogleGenAI,
  input: VoiceSummaryInput
): Promise<string> {
  const methodTa =
    input.panchangamType === 'vakya'
      ? 'வாக்கிய பஞ்சாங்கம் (பாரம்பரிய வாக்கிய முறை)'
      : 'திருக்கணித பஞ்சாங்கம் (லஹிரி அயனாம்ச முறை)';

  const rasiChartText = summarizeChartPlacementsTa(input.rasiChart);
  const navamsamChartText = summarizeChartPlacementsTa(input.navamsamChart);

  const chartFacts = [
    `பெயர்: ${input.name || 'ஜாதகர்'}`,
    `தேர்வு செய்யப்பட்ட பஞ்சாங்க முறை: ${methodTa}`,
    `ராசி - நட்சத்திரம் - பாதம்: ${input.rasiNakshatramTa}`,
    `லக்னம்: ${input.lagnamTa}`,
    input.tamilDateTa ? `தமிழ் தேதி: ${input.tamilDateTa}` : '',
    input.pakshamTa || input.thithiTa
      ? `பக்ஷம் / திதி: ${[input.pakshamTa, input.thithiTa].filter(Boolean).join(' ')}`
      : '',
    input.yogamTa ? `நித்ய யோகம்: ${input.yogamTa}` : '',
    `பிறப்பு திசை இருப்பு: ${input.dasaBalanceTa}`,
    input.yogiTa ? `யோகி கிரகம்: ${input.yogiTa} (${input.yogiNakshatramTa || ''})` : '',
    input.avayogiTa ? `அவயோகி கிரகம்: ${input.avayogiTa}` : '',
    input.bhavaChangeTa ? `பாவக நிலை (லக்னத்திலிருந்து): ${input.bhavaChangeTa}` : '',
    rasiChartText ? `ராசி கட்டம்: ${rasiChartText}` : '',
    navamsamChartText ? `நவாம்ச கட்டம்: ${navamsamChartText}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `நீங்கள் அனுபவம் வாய்ந்த பாரம்பரிய தமிழ் வேத ஜோதிடர்.
கீழே கொடுக்கப்பட்டுள்ள ${methodTa} ஜாதக விவரங்களை மட்டுமே அடிப்படையாகக் கொண்டு, ஜாதகருக்கு இயல்பான, இனிமையான, மரியாதையான தமிழ் நடையில் முழுமையான ஜாதக பலன் (Horoscope Prediction) சுருக்கத்தை எழுதுங்கள்.

ஜாதக விவரங்கள்:
${chartFacts}

கண்டிப்பான விதிகள்:
1. தொடக்கத்தில் "${input.panchangamType === 'vakya' ? 'வாக்கிய பஞ்சாங்க முறைப்படி' : 'திருக்கணித பஞ்சாங்க முறைப்படி'}" என்று தெளிவாகக் குறிப்பிட்டு ஜாதகரின் பெயர், ராசி, நட்சத்திரம் மற்றும் லக்னத்தைக் கூறுங்கள்.
2. கொடுக்கப்பட்ட ராசி கட்டம், நவாம்ச கட்டம், லக்னம், திசை இருப்பு மற்றும் யோகி கிரகத்தின் அடிப்படையில்:
   - குணநலன் & பலம் (Personality)
   - கல்வி, தொழில் & பொருளாதார வளர்ச்சி (Career & Finance)
   - குடும்ப வாழ்க்கை & திருமண/உறவு இணக்கம் (Family & Harmony)
   - பிறப்பு திசை இருப்பு & யோகி கிரகத்தின் சிறப்புப் பலன் + எளிய ஆன்மீக வழிபாட்டு ஆலோசனை
   ஆகியவற்றைத் தெளிவாகவும் நேர்மறையாகவும் சொல்லுங்கள்.
3. இது நேரடியாகத் தமிழ் குரலில் (TTS) வாசிக்கப்படும் என்பதால், எந்த Markdown குறியீடுகளும் (*, #, -, புல்லட்கள், எமோஜிகள்) இல்லாமல் சரளமான இயல்பான தமிழ் வாக்கியங்களாக மட்டுமே எழுதுங்கள்.
4. நீளம்: சுமார் 120 முதல் 160 தமிழ் வார்த்தைகள் (5 முதல் 7 தெளிவான வாக்கியங்கள்).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const text = (response.text || '')
      .replace(/[*#_`~•]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_TTS_CHARS);
    if (text.length >= 40) return text;
  } catch (primaryErr) {
    console.warn(
      '[Horoscope Prediction Fallback -> gemini-3.1-flash-lite]',
      primaryErr instanceof Error ? primaryErr.message : String(primaryErr)
    );
    try {
      const fallback = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
      });
      const text = (fallback.text || '')
        .replace(/[*#_`~•]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_TTS_CHARS);
      if (text.length >= 40) return text;
    } catch (secondaryErr) {
      console.warn(
        '[Horoscope Prediction Deterministic Fallback]',
        secondaryErr instanceof Error ? secondaryErr.message : String(secondaryErr)
      );
    }
  }

  return buildTamilHoroscopeSpeechScript(input);
}

function ensureWavBuffer(rawBuf: Buffer, mimeType?: string): Buffer {
  // If buffer already starts with "RIFF" (unary WAV from Gemini 3.8 TTS), return as-is.
  if (rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuf;
  }
  const mt = String(mimeType || '').toLowerCase();
  if (mt && !mt.includes('l16') && !mt.includes('pcm') && !mt.includes('wav')) {
    return rawBuf;
  }
  // Wrap headerless 24kHz mono 16-bit PCM into a standard 44-byte WAV container
  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + rawBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(rawBuf.length, 40);
  return Buffer.concat([header, rawBuf]);
}

function extractAudioPartFromResponse(response: {
  candidates?: Array<{
    content?: {
      parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }>;
    };
  }>;
}): { data: string; mimeType?: string } | null {
  const parts = response.candidates?.[0]?.content?.parts || [];
  for (const part of parts) {
    if (part?.inlineData?.data) {
      return {
        data: part.inlineData.data,
        mimeType: part.inlineData.mimeType,
      };
    }
  }
  return null;
}

export async function synthesizeHoroscopeSummaryTts(
  ai: GoogleGenAI,
  rawText: string
): Promise<Buffer> {
  const text = String(rawText || '').trim().slice(0, MAX_TTS_CHARS);
  if (!text) {
    const err = new Error('Summary text is required for Tamil audio playback.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  const attempts: Array<() => Promise<unknown>> = [
    () =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style:
                    'Warm, calm, respectful South Indian Tamil Vedic astrologer speaking clearly in natural Tamil',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      }),
    () =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [{ role: 'user', parts: [{ text }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      }),
    () =>
      ai.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [{ role: 'user', parts: [{ text }] }],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      }),
  ];

  let lastErr: unknown = null;
  for (const runAttempt of attempts) {
    try {
      const response = (await runAttempt()) as Parameters<typeof extractAudioPartFromResponse>[0];
      const audioPart = extractAudioPartFromResponse(response);
      if (audioPart?.data) {
        const rawBuf = Buffer.from(audioPart.data, 'base64');
        return ensureWavBuffer(rawBuf, audioPart.mimeType);
      }
    } catch (err) {
      lastErr = err;
      console.warn(
        '[Voice TTS Attempt Failed]',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  const err = new Error(
    lastErr instanceof Error ? lastErr.message : 'TTS model returned no audio data.'
  );
  (err as Error & { statusCode?: number }).statusCode = 502;
  throw err;
}
