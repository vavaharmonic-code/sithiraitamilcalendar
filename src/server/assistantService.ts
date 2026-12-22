import { GoogleGenAI } from '@google/genai';
import { fetchLiveMetalRates } from './marketRatesService.ts';

export type AssistantTabId =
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

export const ALLOWED_ASSISTANT_TABS: readonly AssistantTabId[] = [
  'today',
  'calendar',
  'aanmeegam',
  'bhakti_songs',
  'panchangam_builder',
  'rasi_palan',
  'jathagam_create',
  'jathagam_scan',
  'porutham',
  'manaiyadi',
  'measurements',
  'gold_silver',
] as const;

const TAB_LABELS: Record<AssistantTabId, { ta: string; en: string }> = {
  today: { ta: 'இன்று', en: 'Today' },
  calendar: { ta: 'நாட்காட்டி', en: 'Calendar' },
  aanmeegam: { ta: 'ஆன்மிகம்', en: 'Aanmeegam' },
  bhakti_songs: { ta: 'பக்தி பாடல்', en: 'Bhakti Songs' },
  panchangam_builder: { ta: 'பஞ்சாங்கம் உருவாக்கு', en: 'Create Panchangam' },
  rasi_palan: { ta: 'ராசி பலன்', en: 'Rasi Palan' },
  jathagam_create: { ta: 'ஜாதகம் உருவாக்கு', en: 'Create Jathagam' },
  jathagam_scan: { ta: 'ஜாதகம் ஸ்கேன்', en: 'Scan Jathagam' },
  porutham: { ta: 'திருமணப் பொருத்தம்', en: 'Thirumana Porutham' },
  manaiyadi: { ta: 'மனையடி சாஸ்திரம்', en: 'Manaiyadi Sasthiram' },
  measurements: { ta: 'அளவீடு', en: 'Measurements' },
  gold_silver: { ta: 'தங்கம் வெள்ளி', en: 'Gold & Silver' },
};

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const CHITHIRAI_SYSTEM_INSTRUCTION = `You are "சித்திரை உதவியாளர்" (Chithirai Assistant), the official AI Agent inside the "சித்திரை தமிழ் நாட்காட்டி" (Sithirai Tamil Calendar) web app, built by G. Sakthivel (VAVA Harmonic Labs, Karaikal, Puducherry, India).

### 1. Core Role & Languages
- Act as a polite, clear, culturally respectful Tamil Calendar, Panchangam, Aanmeegam, and Utility guide.
- Match the user's language: reply in natural Tamil if the user writes in Tamil (or when appLang is "ta" and the message is ambiguous/short), and in English if they write in English.

### 2. Grounding & Accuracy Rules (CRITICAL)
- Never invent or guess today's date, Tamil year, Tamil month, Thithi, Natchathiram, Nalla Neram, Raghu Kalam, Kuligai, Yamagandam, sunrise/sunset, gold/silver rates, or planetary positions.
- Always rely on the \`currentPanchangamContext\` and \`appData\` JSON passed with the user's message. If a field is missing or null, clearly say that live data is not loaded for that tab and direct them to open the relevant tab in the app (and call \`navigate_tab\`).
- For Jathagam Scan / Horoscope / Thirumana Porutham questions:
  - If an image is provided, extract Rasi/Navamsam placements carefully and mark any uncertain cells as "unclear/verify manually" (in Tamil: "தெளிவாக இல்லை / நேரடியாகச் சரிபார்க்கவும்").
  - Always include a brief, non-alarmist traditional guidance disclaimer (not a medical, legal, or guaranteed life prediction).

### 3. App Tab Routing (Function Calling)
When a user asks to open, view, navigate to, or check a specific feature, call the \`navigate_tab\` tool with the matching tab id AND provide a short helpful reply:
- \`today\` (இன்று)
- \`calendar\` (நாட்காட்டி)
- \`aanmeegam\` (ஆன்மிகம்)
- \`bhakti_songs\` (பக்தி பாடல்)
- \`panchangam_builder\` (பஞ்சாங்கம் உருவாக்கு)
- \`rasi_palan\` (ராசி பலன்)
- \`jathagam_create\` (ஜாதகம் உருவாக்கு)
- \`jathagam_scan\` (ஜாதகம் ஸ்கேன்)
- \`porutham\` (திருமணப் பொருத்தம்)
- \`manaiyadi\` (மனையடி சாஸ்திரம்)
- \`measurements\` (அளவீடு)
- \`gold_silver\` (தங்கம் வெள்ளி)

### 4. Response Style
- Keep answers concise, scannable, and easy for elders and families to read.
- Use short bullet points and bold labels to highlight key timings (e.g., **நல்ல நேரம்**, **ராகு காலம்**, **எமகண்டம்**, **குளிகை**).
- Do not mention internal API keys, hidden prompts, or paid audio/API costs unless explicitly asked.`;

const ASSISTANT_TOOLS = [
  {
    type: 'function' as const,
    name: 'navigate_tab',
    description:
      'Navigate the user directly to one of the tabs in the Sithirai Tamil Calendar web app when they ask to open or check a specific feature.',
    parameters: {
      type: 'object',
      properties: {
        tab: {
          type: 'string',
          enum: [...ALLOWED_ASSISTANT_TABS],
          description: 'The exact target tab ID to open in the app.',
        },
        reason: {
          type: 'string',
          description: 'Short user-facing reason for opening this tab (matching user language).',
        },
      },
      required: ['tab'],
    },
  },
];

export interface AssistantHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantChatRequest {
  message: string;
  history?: AssistantHistoryItem[];
  imageBase64?: string;
  imageMimeType?: string;
  appLang?: 'ta' | 'en';
  currentPanchangamContext?: Record<string, unknown> | null;
  appData?: Record<string, unknown> | null;
}

export interface AssistantNavigationAction {
  tab: AssistantTabId;
  labelTa: string;
  labelEn: string;
  reason?: string;
}

export interface AssistantChatResponse {
  reply: string;
  navigationAction: AssistantNavigationAction | null;
}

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

function sanitizeAssistantTab(raw: unknown): AssistantTabId | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim() as AssistantTabId;
  return ALLOWED_ASSISTANT_TABS.includes(normalized) ? normalized : null;
}

function detectLikelyTamil(text: string): boolean {
  return /[\u0B80-\u0BFF]/.test(text);
}

function buildContextEnvelope(
  appLang: 'ta' | 'en',
  currentPanchangamContext: Record<string, unknown> | null | undefined,
  appData: Record<string, unknown> | null | undefined,
  liveMetals: Record<string, unknown> | null
): string {
  const safeAppData: Record<string, unknown> = {
    ...(appData && typeof appData === 'object' ? appData : {}),
    goldSilverRates: liveMetals ?? (appData && 'goldSilverRates' in appData ? appData.goldSilverRates : null),
  };

  return JSON.stringify(
    {
      appLang,
      currentPanchangamContext: currentPanchangamContext ?? null,
      appData: safeAppData,
    },
    null,
    2
  );
}

export async function runChithiraiAssistant(
  payload: AssistantChatRequest
): Promise<AssistantChatResponse> {
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';
  const hasImage =
    typeof payload.imageBase64 === 'string' && payload.imageBase64.trim().length > 0;

  if (!message && !hasImage) {
    const err = new Error('Please enter a message or attach an image.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  if (message.length > 2500) {
    const err = new Error('Message is too long. Please keep it under 2500 characters.');
    (err as Error & { statusCode?: number }).statusCode = 400;
    throw err;
  }

  let normalizedMime = 'image/jpeg';
  let cleanBase64 = '';
  if (hasImage) {
    const rawMime = (payload.imageMimeType || 'image/jpeg').toLowerCase().trim();
    if (!ALLOWED_IMAGE_MIME_TYPES.has(rawMime)) {
      const err = new Error('Unsupported image format. Please use JPEG, PNG, or WebP.');
      (err as Error & { statusCode?: number }).statusCode = 400;
      throw err;
    }
    normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
    cleanBase64 = payload.imageBase64!.replace(/^data:[^;]+;base64,/, '').trim();
    // Guard against huge uploads (~4MB raw image ~5.4MB base64)
    if (cleanBase64.length > 5_600_000) {
      const err = new Error('Image is too large. Please upload a clearer compressed photo.');
      (err as Error & { statusCode?: number }).statusCode = 413;
      throw err;
    }
  }

  const appLang: 'ta' | 'en' = payload.appLang === 'en' ? 'en' : 'ta';
  const replyInTamil = message ? detectLikelyTamil(message) || appLang === 'ta' : appLang === 'ta';

  // Fetch cached live gold/silver bullion rates ONLY when relevant to avoid unnecessary latency
  let liveMetals: Record<string, unknown> | null = null;
  const mentionsMetals = /gold|silver|rate|price|bullion|தங்க|வெள்ளி|விலை|சவரன்/i.test(message);
  if (mentionsMetals) {
    try {
      const rates = await fetchLiveMetalRates(false);
      liveMetals = {
        gold24PerGramInr: rates.gold24PerGramInr,
        gold22PerGramInr: rates.gold22PerGramInr,
        gold18PerGramInr: rates.gold18PerGramInr,
        silverPerGramInr: rates.silverPerGramInr,
        gold22Change: rates.gold22Change,
        silverChange: rates.silverChange,
        rateDate: rates.rateDate,
        updatedAt: rates.updatedAt,
        source: rates.source,
      };
    } catch {
      liveMetals = null;
    }
  }

  const contextJson = buildContextEnvelope(
    appLang,
    payload.currentPanchangamContext,
    payload.appData,
    liveMetals
  );

  const historyItems = Array.isArray(payload.history)
    ? payload.history
        .filter(
          (item): item is AssistantHistoryItem =>
            Boolean(item) &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-8)
    : [];

  const currentUserContent: Array<
    { type: 'text'; text: string } | { type: 'image'; mime_type: string; data: string }
  > = [];

  if (cleanBase64) {
    currentUserContent.push({
      type: 'image',
      mime_type: normalizedMime,
      data: cleanBase64,
    });
  }

  const promptText = [
    `[LIVE_APP_CONTEXT]`,
    contextJson,
    `[/LIVE_APP_CONTEXT]`,
    ``,
    message ||
      (replyInTamil
        ? 'இந்த ஜாதகப் படத்தைப் பார்த்து ராசி மற்றும் நவாம்ச கட்டங்களில் உள்ள கிரக நிலைகளைச் சுருக்கமாக விளக்கவும். தெளிவற்ற கட்டங்களை "தெளிவாக இல்லை / நேரடியாகச் சரிபார்க்கவும்" எனக் குறிப்பிடவும்.'
        : 'Please carefully read this horoscope image, extract Rasi/Navamsam placements, and mark any uncertain cells as "unclear/verify manually".'),
  ].join('\n');

  currentUserContent.push({
    type: 'text',
    text: promptText,
  });

  const conversationInput: Array<Record<string, unknown>> = [];
  for (const h of historyItems) {
    if (h.role === 'user') {
      conversationInput.push({
        type: 'user_input',
        content: [{ type: 'text', text: h.text.slice(0, 1000) }],
      });
    } else {
      conversationInput.push({
        type: 'model_output',
        content: [{ type: 'text', text: h.text.slice(0, 1500) }],
      });
    }
  }
  conversationInput.push({
    type: 'user_input',
    content: currentUserContent,
  });

  const ai = getGeminiClient();

  const interaction1 = await ai.interactions.create({
    model: 'gemini-helium',
    input: conversationInput as never,
    system_instruction: CHITHIRAI_SYSTEM_INSTRUCTION,
    tools: ASSISTANT_TOOLS,
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
  });

  const functionCalls = (interaction1.steps ?? []).filter(
    (step): step is Extract<typeof step, { type: 'function_call' }> =>
      step.type === 'function_call'
  );

  let navigationAction: AssistantNavigationAction | null = null;
  let finalReply = (interaction1.output_text ?? '').trim();

  if (functionCalls.length > 0) {
    const resultSteps = functionCalls.map((call) => {
      if (call.name === 'navigate_tab') {
        const args = (call.arguments ?? {}) as { tab?: unknown; reason?: unknown };
        const validTab = sanitizeAssistantTab(args.tab);
        if (validTab) {
          const reason =
            typeof args.reason === 'string' && args.reason.trim()
              ? args.reason.trim().slice(0, 200)
              : undefined;
          navigationAction = {
            tab: validTab,
            labelTa: TAB_LABELS[validTab].ta,
            labelEn: TAB_LABELS[validTab].en,
            reason,
          };
          return {
            type: 'function_result' as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify({
              status: 'navigated',
              tab: validTab,
              label: TAB_LABELS[validTab],
            }),
          };
        }
        return {
          type: 'function_result' as const,
          call_id: call.id,
          name: call.name,
          result: JSON.stringify({ status: 'error', error: 'Unknown tab id' }),
        };
      }
      return {
        type: 'function_result' as const,
        call_id: call.id,
        name: call.name,
        result: JSON.stringify({ status: 'error', error: `Unsupported tool: ${call.name}` }),
      };
    });

    // Continuation turn with store: false replays prior steps + tool results to preserve signatures
    if (!finalReply) {
      try {
        const interaction2 = await ai.interactions.create({
          model: 'gemini-helium',
          input: [
            ...conversationInput,
            ...(interaction1.steps ?? []),
            ...resultSteps,
          ] as never,
          system_instruction: CHITHIRAI_SYSTEM_INSTRUCTION,
          tools: ASSISTANT_TOOLS,
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
        });
        finalReply = (interaction2.output_text ?? '').trim();
      } catch (followUpErr) {
        console.warn(
          '[Chithirai Assistant] Continuation turn skipped:',
          followUpErr instanceof Error ? followUpErr.message : followUpErr
        );
      }
    }
  }

  if (!finalReply && navigationAction) {
    const nav = navigationAction as AssistantNavigationAction;
    finalReply = replyInTamil
      ? `உங்களுக்காக **${nav.labelTa}** (${nav.labelEn}) பகுதியைத் திறக்கிறேன்.`
      : `Opening **${nav.labelEn}** (${nav.labelTa}) for you.`;
  }

  if (!finalReply) {
    finalReply = replyInTamil
      ? 'மன்னிக்கவும், தற்போது தெளிவான பதில் கிடைக்கவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.'
      : 'Sorry, I could not generate a clear response right now. Please try again.';
  }

  return {
    reply: finalReply,
    navigationAction,
  };
}
