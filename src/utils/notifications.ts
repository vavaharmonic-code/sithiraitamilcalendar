import type { PanchangamDay, ScheduledPlan } from '../types/calendar';

export async function requestPushPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  return Notification.requestPermission();
}

export async function dispatchLocalPushNotification(
  title: string,
  body: string,
  tag = 'nithya-panchangam'
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, {
          body,
          icon: '/sithirai-logo.png',
          badge: '/sithirai-logo.png',
          tag,
        });
        return true;
      }
    }
    new Notification(title, {
      body,
      icon: '/sithirai-logo.png',
      tag,
    });
    return true;
  } catch {
    return false;
  }
}

export function downloadPanchangamIcs(
  panchangam: PanchangamDay,
  lang: 'ta' | 'en' = 'ta'
): void {
  const isEn = lang === 'en';
  const dateCompact = panchangam.isoDate.replace(/-/g, '');
  const events: string[] = [];

  panchangam.nallaNeram.forEach((slot, idx) => {
    const start = slot.start24.replace(':', '') + '00';
    const end = slot.end24.replace(':', '') + '00';
    events.push(
      [
        'BEGIN:VEVENT',
        `UID:nalla-${dateCompact}-${idx}@nithyapanchangam.app`,
        `DTSTART:${dateCompact}T${start}`,
        `DTEND:${dateCompact}T${end}`,
        isEn
          ? `SUMMARY:Nalla Neram (${panchangam.tamilMonthEn} ${panchangam.tamilDay})`
          : `SUMMARY:நல்ல நேரம் (${panchangam.tamilMonthTa} ${panchangam.tamilDay})`,
        isEn
          ? `DESCRIPTION:${panchangam.tamilYearEn} · ${panchangam.thithiEn} · ${panchangam.nakshatramEn}`
          : `DESCRIPTION:${panchangam.tamilYearTa} · ${panchangam.thithiTa} · ${panchangam.nakshatramTa}`,
        'END:VEVENT',
      ].join('\r\n')
    );
  });

  const rahuStart = panchangam.rahuKalam.start24.replace(':', '') + '00';
  const rahuEnd = panchangam.rahuKalam.end24.replace(':', '') + '00';
  events.push(
    [
      'BEGIN:VEVENT',
      `UID:rahu-${dateCompact}@nithyapanchangam.app`,
      `DTSTART:${dateCompact}T${rahuStart}`,
      `DTEND:${dateCompact}T${rahuEnd}`,
      isEn ? `SUMMARY:Rahu Kalam` : `SUMMARY:இராகு காலம்`,
      isEn
        ? `DESCRIPTION:Soolam: ${panchangam.soolamEn} · Pariharam: ${panchangam.pariharamEn}`
        : `DESCRIPTION:சூலம்: ${panchangam.soolamTa} · பரிகாரம்: ${panchangam.pariharamTa}`,
      'END:VEVENT',
    ].join('\r\n')
  );

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Sithirai Tamil Calendar//${isEn ? 'EN' : 'TA'}`,
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tamil-panchangam-${panchangam.isoDate}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadScheduledPlanIcs(
  plan: ScheduledPlan,
  panchangam: PanchangamDay,
  lang: 'ta' | 'en' = 'ta'
): void {
  const isEn = lang === 'en';
  const dateCompact = plan.isoDate.replace(/-/g, '');
  const [hh = '07', mm = '00'] = (plan.alarmTime || '07:00').split(':');
  const startMin = Number(hh) * 60 + Number(mm);
  const endMin = Math.min(23 * 60 + 59, startMin + 30);
  const endHh = String(Math.floor(endMin / 60)).padStart(2, '0');
  const endMm = String(endMin % 60).padStart(2, '0');

  const desc = [
    plan.notes,
    isEn
      ? `${panchangam.tamilYearEn} · ${panchangam.tamilMonthEn} ${panchangam.tamilDay}`
      : `${panchangam.tamilYearTa} · ${panchangam.tamilMonthTa} ${panchangam.tamilDay}`,
    isEn
      ? `Nalla Neram: ${panchangam.nallaNeram.map((s) => s.labelEn).join(' / ')}`
      : `நல்ல நேரம்: ${panchangam.nallaNeram.map((s) => s.labelTa).join(' / ')}`,
  ]
    .filter(Boolean)
    .join(' | ');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//Sithirai Tamil Calendar//${isEn ? 'EN' : 'TA'}`,
    'BEGIN:VEVENT',
    `UID:plan-${plan.id}@sithiraitamilcalendar.app`,
    `DTSTART:${dateCompact}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`,
    `DTEND:${dateCompact}T${endHh}${endMm}00`,
    `SUMMARY:${plan.title}`,
    `DESCRIPTION:${desc}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sithirai-plan-${plan.isoDate}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function playAlarmChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.16);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.16 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.16);
      osc.stop(ctx.currentTime + i * 0.16 + 0.48);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

