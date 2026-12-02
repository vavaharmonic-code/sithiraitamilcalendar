import type {
  DailyRasiPrediction,
  LanguageMode,
  PanchangamDay,
  TamilFestival,
  YearlyRasiPrediction,
} from '../types/calendar';

export async function shareTextOrCopy(
  title: string,
  text: string
): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'failed';
      }
      // Fallback to clipboard when Web Share is unavailable or denied
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      return 'failed';
    }
  }

  return 'failed';
}

export function formatPanchangamShareText(
  panchangam: PanchangamDay,
  lang: LanguageMode = 'ta'
): string {
  if (lang === 'en') {
    const lines = [
      'Sithirai Tamil Calendar',
      `${panchangam.gregorianLabelEn} (${panchangam.tamilYearEn} · ${panchangam.tamilMonthEn} ${panchangam.tamilDay} · ${panchangam.weekdayEn})`,
      panchangam.isAuspiciousMuhurtham ? '★ Auspicious Subha Muhurtham Day' : '',
      `Nalla Neram: ${panchangam.nallaNeram.map((s) => s.labelEn).join(' / ')}`,
      `Rahu Kalam: ${panchangam.rahuKalam.labelEn}`,
      `Yamagandam: ${panchangam.yamagandam.labelEn}`,
      `Thithi & Star: ${panchangam.pakshamEn} ${panchangam.thithiEn} · ${panchangam.nakshatramEn}`,
      `Chandrashtamam: ${panchangam.chandrashtamamEn}`,
    ];
    if (panchangam.festivals.length > 0) {
      lines.push(
        `Special Day: ${panchangam.festivals.map((f) => f.titleEn).join(', ')}`
      );
    }
    return lines.filter(Boolean).join('\n');
  }

  const lines = [
    `சித்திரை தமிழ் நாட்காட்டி`,
    `${panchangam.gregorianLabelTa} (${panchangam.tamilYearTa} · ${panchangam.tamilMonthTa} ${panchangam.tamilDay} · ${panchangam.weekdayTa})`,
    panchangam.isAuspiciousMuhurtham ? '★ சுப முகூர்த்த தினம்' : '',
    `நல்ல நேரம்: ${panchangam.nallaNeram.map((s) => s.labelTa).join(' / ')}`,
    `இராகு காலம்: ${panchangam.rahuKalam.labelTa}`,
    `எமகண்டம்: ${panchangam.yamagandam.labelTa}`,
    `திதி & நட்சத்திரம்: ${panchangam.pakshamTa} ${panchangam.thithiTa} · ${panchangam.nakshatramTa}`,
    `சந்திராஷ்டமம்: ${panchangam.chandrashtamamTa}`,
  ];

  if (panchangam.festivals.length > 0) {
    lines.push(
      `விசேஷம்: ${panchangam.festivals.map((f) => f.titleTa).join(', ')}`
    );
  }

  return lines.filter(Boolean).join('\n');
}

export function formatRasiShareText(
  panchangam: PanchangamDay,
  mode: 'daily' | 'yearly',
  daily: DailyRasiPrediction,
  yearly: YearlyRasiPrediction,
  lang: LanguageMode = 'ta'
): string {
  if (lang === 'en') {
    if (mode === 'daily') {
      return [
        `${daily.rasi.symbol} ${daily.rasi.nameEn} — Daily Horoscope (${panchangam.gregorianLabelEn})`,
        daily.overallEn,
        `Career: ${daily.careerEn}`,
        `Lucky Color: ${daily.luckyColorEn} · Lucky Number: ${daily.luckyNumber}`,
        `Remedy: ${daily.remedyEn}`,
      ].join('\n');
    }

    return [
      `${yearly.rasi.symbol} ${yearly.rasi.nameEn} — ${yearly.yearLabelEn} (${yearly.scorePercent}%)`,
      yearly.transitNoteEn,
      yearly.overallEn,
      `Best Months: ${yearly.bestMonthsEn}`,
      `Remedy: ${yearly.remedyEn}`,
    ].join('\n');
  }

  if (mode === 'daily') {
    return [
      `${daily.rasi.symbol} ${daily.rasi.nameTa} — இன்றைய ராசி பலன் (${panchangam.gregorianLabelTa})`,
      daily.overallTa,
      `தொழில்: ${daily.careerTa}`,
      `அதிர்ஷ்ட நிறம்: ${daily.luckyColorTa} · அதிர்ஷ்ட எண்: ${daily.luckyNumber}`,
      `பரிகாரம்: ${daily.remedyTa}`,
    ].join('\n');
  }

  return [
    `${yearly.rasi.symbol} ${yearly.rasi.nameTa} — ${yearly.yearLabelTa} (${yearly.scorePercent}%)`,
    yearly.transitNoteTa,
    yearly.overallTa,
    `சிறந்த மாதங்கள்: ${yearly.bestMonthsTa}`,
    `பரிகாரம்: ${yearly.remedyTa}`,
  ].join('\n');
}

export function formatFestivalShareText(
  fest: TamilFestival,
  festDay: PanchangamDay,
  lang: LanguageMode = 'ta'
): string {
  if (lang === 'en') {
    return [
      `${fest.titleEn}`,
      `${festDay.gregorianLabelEn} (${festDay.tamilMonthEn} ${festDay.tamilDay} · ${festDay.weekdayEn})`,
      fest.descriptionEn,
      `Nalla Neram: ${festDay.nallaNeram.map((s) => s.labelEn).join(' / ')}`,
    ].join('\n');
  }

  return [
    `${fest.titleTa}`,
    `${festDay.gregorianLabelTa} (${festDay.tamilMonthTa} ${festDay.tamilDay} · ${festDay.weekdayTa})`,
    fest.descriptionTa,
    `நல்ல நேரம்: ${festDay.nallaNeram.map((s) => s.labelTa).join(' / ')}`,
  ].join('\n');
}
