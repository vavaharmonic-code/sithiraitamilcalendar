// Server-side live Indian (Chennai) Gold & Silver bullion rates + World FX with real daily change

export interface LiveMetalRatesPayload {
  gold24PerGramInr: number;
  gold22PerGramInr: number;
  gold18PerGramInr: number;
  silverPerGramInr: number;
  gold24PrevPerGramInr: number;
  gold22PrevPerGramInr: number;
  gold18PrevPerGramInr: number;
  silverPrevPerGramInr: number;
  gold24Change: number;
  gold24ChangePct: number;
  gold22Change: number;
  gold22ChangePct: number;
  gold18Change: number;
  gold18ChangePct: number;
  silverChange: number;
  silverChangePct: number;
  rateDate: string;
  updatedAt: string;
  source: 'live' | 'spot-derived';
  provider: string;
}

export interface LiveFxRatesPayload {
  rates: Record<string, number>;
  prevRates: Record<string, number>;
  rateDate: string;
  prevRateDate: string;
  updatedAt: string;
  source: 'live';
}

const CACHE_TTL_MS = 5 * 60 * 1000;
const TROY_OUNCE_GRAMS = 31.1034768;
const SUPPORTED_FX_CODES = [
  'USD', 'INR', 'SGD', 'AED', 'MYR', 'GBP', 'EUR', 'SAR', 'QAR', 'KWD', 'OMR', 'BHD',
  'AUD', 'CAD', 'JPY', 'CHF', 'LKR', 'CNY', 'THB', 'NZD', 'HKD', 'ZAR', 'KRW', 'IDR',
];

let metalsCache: { expiresAt: number; data: LiveMetalRatesPayload } | null = null;
let fxCache: { expiresAt: number; data: LiveFxRatesPayload } | null = null;

function parseIndianNumber(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

function calcPct(current: number, prev: number): number {
  if (!Number.isFinite(current) || !Number.isFinite(prev) || prev <= 0) return 0;
  return Number((((current - prev) / prev) * 100).toFixed(2));
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchFromLiveChennai(): Promise<LiveMetalRatesPayload | null> {
  const res = await fetch('https://www.livechennai.com/gold_silverrate.asp', {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml',
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;

  const html = await res.text();
  const rows = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)]
    .map((m) => stripTags(m[1]))
    .filter(Boolean);

  // Gold 24K & 22K daily table rows look like:
  // "26/Nov/2026 12,589 100,712 11,540 92,320"
  const goldRows: { date: string; g24: number; g22: number }[] = [];
  const goldRowRe =
    /^(\d{1,2}\/[A-Za-z]{3}\/\d{4})\s+([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)$/;

  // Silver daily table rows look like:
  // "26/Nov/2026 165.00 165,000.00"
  const silverRows: { date: string; silver1g: number }[] = [];
  const silverRowRe = /^(\d{1,2}\/[A-Za-z]{3}\/\d{4})\s+([\d,]+(?:\.\d+)?)\s+([\d,]+(?:\.\d+)?)$/;

  for (const row of rows) {
    const gm = row.match(goldRowRe);
    if (gm) {
      const g24 = parseIndianNumber(gm[2]);
      const g22 = parseIndianNumber(gm[4]);
      if (g24 > 3000 && g24 < 50000 && g22 > 2500 && g22 < g24) {
        goldRows.push({ date: gm[1], g24: Math.round(g24), g22: Math.round(g22) });
      }
      continue;
    }

    const sm = row.match(silverRowRe);
    if (sm) {
      const s1 = parseIndianNumber(sm[2]);
      const s1kg = parseIndianNumber(sm[3]);
      if (s1 > 30 && s1 < 1000 && s1kg > 30000) {
        silverRows.push({ date: sm[1], silver1g: Number(s1.toFixed(2)) });
      }
    }
  }

  if (goldRows.length === 0) return null;

  const todayGold = goldRows[0];
  const prevGold = goldRows[1] ?? goldRows[0];
  const todaySilver = silverRows[0];
  const prevSilver = silverRows[1] ?? silverRows[0];

  const gold24 = todayGold.g24;
  const gold22 = todayGold.g22;
  const gold18 = Math.round(gold24 * 0.75);

  const gold24Prev = prevGold.g24;
  const gold22Prev = prevGold.g22;
  const gold18Prev = Math.round(gold24Prev * 0.75);

  // If silver wasn't parsed from table, fallback safely
  const silver = todaySilver ? todaySilver.silver1g : 165;
  const silverPrev = prevSilver ? prevSilver.silver1g : silver;

  return {
    gold24PerGramInr: gold24,
    gold22PerGramInr: gold22,
    gold18PerGramInr: gold18,
    silverPerGramInr: silver,
    gold24PrevPerGramInr: gold24Prev,
    gold22PrevPerGramInr: gold22Prev,
    gold18PrevPerGramInr: gold18Prev,
    silverPrevPerGramInr: silverPrev,
    gold24Change: Math.round(gold24 - gold24Prev),
    gold24ChangePct: calcPct(gold24, gold24Prev),
    gold22Change: Math.round(gold22 - gold22Prev),
    gold22ChangePct: calcPct(gold22, gold22Prev),
    gold18Change: Math.round(gold18 - gold18Prev),
    gold18ChangePct: calcPct(gold18, gold18Prev),
    silverChange: Number((silver - silverPrev).toFixed(2)),
    silverChangePct: calcPct(silver, silverPrev),
    rateDate: todayGold.date,
    updatedAt: new Date().toISOString(),
    source: 'live',
    provider: 'Chennai Bullion Live',
  };
}

async function fetchFromSpotFallback(): Promise<LiveMetalRatesPayload> {
  const [gcRes, siRes, fxRes] = await Promise.all([
    fetch('https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1d&range=5d', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(7000),
    }),
    fetch('https://query1.finance.yahoo.com/v8/finance/chart/SI=F?interval=1d&range=5d', {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(7000),
    }),
    fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(7000),
    }),
  ]);

  if (!gcRes.ok || !siRes.ok || !fxRes.ok) {
    throw new Error('Fallback metal spot feeds unavailable');
  }

  const [gcJson, siJson, fxJson] = (await Promise.all([
    gcRes.json(),
    siRes.json(),
    fxRes.json(),
  ])) as [
    {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    },
    {
      chart?: {
        result?: Array<{
          meta?: { regularMarketPrice?: number; chartPreviousClose?: number };
          indicators?: { quote?: Array<{ close?: Array<number | null> }> };
        }>;
      };
    },
    { rates?: Record<string, number> },
  ];

  const gcResult = gcJson.chart?.result?.[0];
  const siResult = siJson.chart?.result?.[0];
  const usdToInr = Number(fxJson.rates?.INR || 92);

  const gcCloses = (gcResult?.indicators?.quote?.[0]?.close ?? []).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  );
  const siCloses = (siResult?.indicators?.quote?.[0]?.close ?? []).filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
  );

  const xauNow = Number(gcResult?.meta?.regularMarketPrice || gcCloses[gcCloses.length - 1]);
  const xauPrev =
    gcCloses.length >= 2
      ? gcCloses[gcCloses.length - 2]
      : Number(gcResult?.meta?.chartPreviousClose || xauNow);

  const xagNow = Number(siResult?.meta?.regularMarketPrice || siCloses[siCloses.length - 1]);
  const xagPrev =
    siCloses.length >= 2
      ? siCloses[siCloses.length - 2]
      : Number(siResult?.meta?.chartPreviousClose || xagNow);

  // India retail Chennai parity factor (customs duty + domestic MCX/retail showroom parity)
  const INDIA_RETAIL_GOLD_PARITY = 1.168;
  const INDIA_RETAIL_SILVER_PARITY = 1.32;

  const gold24 = Math.round((xauNow / TROY_OUNCE_GRAMS) * usdToInr * INDIA_RETAIL_GOLD_PARITY);
  const gold24Prev = Math.round((xauPrev / TROY_OUNCE_GRAMS) * usdToInr * INDIA_RETAIL_GOLD_PARITY);
  const gold22 = Math.round(gold24 * 0.9167);
  const gold22Prev = Math.round(gold24Prev * 0.9167);
  const gold18 = Math.round(gold24 * 0.75);
  const gold18Prev = Math.round(gold24Prev * 0.75);
  const silver = Number(((xagNow / TROY_OUNCE_GRAMS) * usdToInr * INDIA_RETAIL_SILVER_PARITY).toFixed(2));
  const silverPrev = Number(((xagPrev / TROY_OUNCE_GRAMS) * usdToInr * INDIA_RETAIL_SILVER_PARITY).toFixed(2));

  return {
    gold24PerGramInr: gold24,
    gold22PerGramInr: gold22,
    gold18PerGramInr: gold18,
    silverPerGramInr: silver,
    gold24PrevPerGramInr: gold24Prev,
    gold22PrevPerGramInr: gold22Prev,
    gold18PrevPerGramInr: gold18Prev,
    silverPrevPerGramInr: silverPrev,
    gold24Change: Math.round(gold24 - gold24Prev),
    gold24ChangePct: calcPct(gold24, gold24Prev),
    gold22Change: Math.round(gold22 - gold22Prev),
    gold22ChangePct: calcPct(gold22, gold22Prev),
    gold18Change: Math.round(gold18 - gold18Prev),
    gold18ChangePct: calcPct(gold18, gold18Prev),
    silverChange: Number((silver - silverPrev).toFixed(2)),
    silverChangePct: calcPct(silver, silverPrev),
    rateDate: new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    updatedAt: new Date().toISOString(),
    source: 'spot-derived',
    provider: 'COMEX Spot + INR Parity',
  };
}

export async function fetchLiveMetalRates(forceRefresh = false): Promise<LiveMetalRatesPayload> {
  if (!forceRefresh && metalsCache && metalsCache.expiresAt > Date.now()) {
    return metalsCache.data;
  }

  let data: LiveMetalRatesPayload | null = null;
  try {
    data = await fetchFromLiveChennai();
  } catch (err) {
    console.warn('[Metals] LiveChennai fetch failed, falling back to spot:', err instanceof Error ? err.message : err);
  }

  if (!data) {
    data = await fetchFromSpotFallback();
  }

  metalsCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data,
  };
  return data;
}

function extractCurrencySubset(rawMap: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { USD: 1 };
  for (const code of SUPPORTED_FX_CODES) {
    const val = rawMap[code] ?? rawMap[code.toLowerCase()];
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      out[code] = val;
    }
  }
  return out;
}

async function fetchFawazByTag(tag: string): Promise<{ date: string; rates: Record<string, number> } | null> {
  const res = await fetch(
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${tag}/v1/currencies/usd.json`,
    { signal: AbortSignal.timeout(7000) }
  );
  if (!res.ok) return null;
  const json = (await res.json()) as { date?: string; usd?: Record<string, number> };
  if (!json.usd || typeof json.usd.inr !== 'number') return null;
  return {
    date: json.date || tag,
    rates: extractCurrencySubset(json.usd),
  };
}

export async function fetchLiveFxRates(forceRefresh = false): Promise<LiveFxRatesPayload> {
  if (!forceRefresh && fxCache && fxCache.expiresAt > Date.now()) {
    return fxCache.data;
  }

  // Fetch latest live FX from open.er-api + fawaz latest in parallel
  const [erRes, fawazLatest] = await Promise.all([
    fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(7000),
    }).catch(() => null),
    fetchFawazByTag('latest').catch(() => null),
  ]);

  let currentRates: Record<string, number> | null = null;
  let rateDate = new Date().toISOString().slice(0, 10);

  if (erRes && erRes.ok) {
    const erJson = (await erRes.json()) as { rates?: Record<string, number> };
    if (erJson.rates && typeof erJson.rates.INR === 'number') {
      currentRates = extractCurrencySubset(erJson.rates);
    }
  }
  if (!currentRates && fawazLatest) {
    currentRates = fawazLatest.rates;
    rateDate = fawazLatest.date;
  } else if (currentRates && fawazLatest) {
    // Merge any missing codes from fawaz
    currentRates = { ...fawazLatest.rates, ...currentRates };
    rateDate = fawazLatest.date || rateDate;
  }

  if (!currentRates) {
    throw new Error('Unable to load live FX rates');
  }

  // Fetch previous day's rates (stepping back 1 to 3 days until strictly before latest date)
  let prevRates: Record<string, number> = { ...currentRates };
  let prevRateDate = rateDate;

  const baseDateMs = Date.parse(`${rateDate}T12:00:00Z`) || Date.now();
  for (let offsetDays = 1; offsetDays <= 4; offsetDays++) {
    const candidateTag = new Date(baseDateMs - offsetDays * 86400000).toISOString().slice(0, 10);
    if (candidateTag === rateDate) continue;
    try {
      const hist = await fetchFawazByTag(candidateTag);
      if (hist && hist.date !== rateDate && hist.rates.INR) {
        prevRates = { ...currentRates, ...hist.rates };
        prevRateDate = hist.date;
        break;
      }
    } catch {
      // Try earlier day
    }
  }

  const payload: LiveFxRatesPayload = {
    rates: currentRates,
    prevRates,
    rateDate,
    prevRateDate,
    updatedAt: new Date().toISOString(),
    source: 'live',
  };

  fxCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    data: payload,
  };
  return payload;
}
