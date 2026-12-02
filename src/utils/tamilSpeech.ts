import type {
  DailyRasiPrediction,
  LanguageMode,
  PanchangamDay,
  YearlyRasiPrediction,
} from '../types/calendar';

export function isTamilSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopTamilSpeech(): void {
  if (!isTamilSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore cancellation errors
  }
}

function selectBestVoice(lang: LanguageMode): SpeechSynthesisVoice | null {
  if (!isTamilSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  if (lang === 'en') {
    return (
      voices.find((v) => v.lang.toLowerCase() === 'en-in') ??
      voices.find((v) => v.lang.toLowerCase() === 'en-us') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('en')) ??
      null
    );
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'ta-in') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('ta')) ??
    voices.find((v) => v.lang.toLowerCase().includes('in')) ??
    null
  );
}

export function speakTamilText(
  text: string,
  callbacks?: { onStart?: () => void; onEnd?: () => void; onError?: () => void },
  lang: LanguageMode = 'ta'
): boolean {
  if (!isTamilSpeechSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = selectBestVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = lang === 'en' ? 'en-IN' : 'ta-IN';
    }
    utterance.rate = lang === 'en' ? 0.98 : 0.94;
    utterance.pitch = 1.0;

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}

export function buildPanchangamVoiceBriefing(
  panchangam: PanchangamDay,
  lang: LanguageMode = 'ta'
): string {
  if (lang === 'en') {
    const nallaMorning = panchangam.nallaNeram[0]?.labelEn ?? '';
    const nallaEvening = panchangam.nallaNeram[1]?.labelEn ?? '';
    const rahu = panchangam.rahuKalam.labelEn;

    const parts = [
      'Welcome to Sithirai Tamil Calendar daily Panchangam.',
      `Today is ${panchangam.gregorianLabelEn}, ${panchangam.tamilYearEn}, ${panchangam.tamilMonthEn} day ${panchangam.tamilDay}, ${panchangam.weekdayEn}.`,
      panchangam.isAuspiciousMuhurtham ? 'Today is an auspicious Subha Muhurtham day.' : '',
      `Thithi is ${panchangam.pakshamEn} ${panchangam.thithiEn}. Nakshatram is ${panchangam.nakshatramEn}.`,
      `Nalla Neram is ${nallaMorning} and ${nallaEvening}.`,
      `Rahu Kalam is ${rahu}.`,
      `Soolam direction is ${panchangam.soolamEn}, remedy is ${panchangam.pariharamEn}.`,
      `Chandrashtamam is for ${panchangam.chandrashtamamEn}.`,
    ];

    if (panchangam.festivals.length > 0) {
      parts.push(`Today's observance: ${panchangam.festivals.map((f) => f.titleEn).join(', ')}.`);
    }

    return parts.filter(Boolean).join(' ');
  }

  const nallaMorning = panchangam.nallaNeram[0]?.labelTa.replace(/\/ (AM|PM)/g, '') ?? '';
  const nallaEvening = panchangam.nallaNeram[1]?.labelTa.replace(/\/ (AM|PM)/g, '') ?? '';
  const rahu = panchangam.rahuKalam.labelTa.replace(/\/ (AM|PM)/g, '');

  const parts = [
    `வணக்கம். சித்திரை தமிழ் நாட்காட்டி இன்றைய பஞ்சாங்கம்.`,
    `இன்று ${panchangam.gregorianLabelTa}, ${panchangam.tamilYearTa} வருடம், ${panchangam.tamilMonthTa} மாதம் ${panchangam.tamilDay} ஆம் தேதி, ${panchangam.weekdayTa}.`,
    panchangam.isAuspiciousMuhurtham ? `இன்று சுப முகூர்த்த தினம்.` : '',
    `இன்றைய திதி ${panchangam.pakshamTa} ${panchangam.thithiTa}. நட்சத்திரம் ${panchangam.nakshatramTa}.`,
    `நல்ல நேரம் காலை ${nallaMorning}, மாலை ${nallaEvening}.`,
    `இராகு காலம் ${rahu}.`,
    `சூலம் ${panchangam.soolamTa} திசை, பரிகாரம் ${panchangam.pariharamTa}.`,
    `சந்திராஷ்டமம் ${panchangam.chandrashtamamTa}.`,
  ];

  if (panchangam.festivals.length > 0) {
    parts.push(`இன்றைய விசேஷம்: ${panchangam.festivals.map((f) => f.titleTa).join(', ')}.`);
  }

  return parts.filter(Boolean).join(' ');
}

export function buildRasiVoiceBriefing(
  panchangam: PanchangamDay,
  mode: 'daily' | 'yearly',
  daily: DailyRasiPrediction,
  yearly: YearlyRasiPrediction,
  lang: LanguageMode = 'ta'
): string {
  if (lang === 'en') {
    if (mode === 'daily') {
      return [
        `${daily.rasi.nameEn} daily horoscope for ${panchangam.gregorianLabelEn}.`,
        daily.isChandrashtamam ? 'Chandrashtamam alert today. Stay calm and avoid major risks.' : '',
        daily.overallEn,
        `Career: ${daily.careerEn}`,
        `Lucky color ${daily.luckyColorEn}. Lucky number ${daily.luckyNumber}.`,
        `Remedy: ${daily.remedyEn}`,
      ]
        .filter(Boolean)
        .join(' ');
    }

    return [
      `${yearly.rasi.nameEn} annual horoscope for ${yearly.yearLabelEn}.`,
      yearly.transitNoteEn,
      yearly.overallEn,
      `Best months are ${yearly.bestMonthsEn}.`,
      `Remedy: ${yearly.remedyEn}`,
    ].join(' ');
  }

  if (mode === 'daily') {
    return [
      `${daily.rasi.nameTa} ராசி, ${panchangam.gregorianLabelTa} தினசரி பலன்.`,
      daily.isChandrashtamam ? `இன்று சந்திராஷ்டம தினம். நிதானம் அவசியம்.` : '',
      daily.overallTa,
      `தொழில்: ${daily.careerTa}`,
      `அதிர்ஷ்ட நிறம் ${daily.luckyColorTa}. அதிர்ஷ்ட எண் ${daily.luckyNumber}.`,
      `பரிகாரம்: ${daily.remedyTa}`,
    ]
      .filter(Boolean)
      .join(' ');
  }

  return [
    `${yearly.rasi.nameTa} ராசி, ${yearly.yearLabelTa} வருடாந்திர பலன்.`,
    yearly.transitNoteTa,
    yearly.overallTa,
    `சிறந்த மாதங்கள் ${yearly.bestMonthsTa}.`,
    `பரிகாரம்: ${yearly.remedyTa}`,
  ].join(' ');
}
