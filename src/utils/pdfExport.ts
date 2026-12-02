import type { DailyRasiPrediction, PanchangamDay } from '../types/calendar';

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [text];
}

function buildPdfFromJpeg(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Blob {
  const encoder = new TextEncoder();
  const pageWidth = 595.28; // A4 width in pt
  const pageHeight = 841.89; // A4 height in pt

  const contentStream = `q\n${pageWidth.toFixed(2)} 0 0 ${pageHeight.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;

  const pushStr = (s: string) => {
    const b = encoder.encode(s);
    chunks.push(b);
    bytePos += b.length;
  };

  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    bytePos += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  // 1: Catalog
  offsets.push(bytePos);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(bytePos);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  offsets.push(bytePos);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject
  offsets.push(bytePos);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream
  offsets.push(bytePos);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('\nendstream\nendobj\n');

  // Cross-reference table
  const xrefOffset = bytePos;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const totalSize = chunks.reduce((acc, c) => acc + c.length, 0);
  const combined = new Uint8Array(totalSize);
  let cursor = 0;
  for (const c of chunks) {
    combined.set(c, cursor);
    cursor += c.length;
  }

  return new Blob([combined], { type: 'application/pdf' });
}

export async function downloadPanchangamPdf(
  panchangam: PanchangamDay,
  userPrediction?: DailyRasiPrediction,
  lang: 'ta' | 'en' = 'ta'
): Promise<void> {
  const isEn = lang === 'en';
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with available system font
    }
  }

  const width = 1240;
  const height = 1754;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const fontFamily = isEn
    ? '"Plus Jakarta Sans", "Noto Sans Tamil", sans-serif'
    : '"Noto Sans Tamil", "Plus Jakarta Sans", sans-serif';

  // Cream A4 paper surface
  ctx.fillStyle = '#FCFBF8';
  ctx.fillRect(0, 0, width, height);

  // Outer traditional border frame
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  ctx.strokeStyle = '#E7DFD3';
  ctx.lineWidth = 2;
  ctx.strokeRect(54, 54, width - 108, height - 108);

  // Header Banner
  ctx.fillStyle = '#171411';
  ctx.fillRect(72, 72, width - 144, 195);

  ctx.fillStyle = '#F59E0B';
  ctx.font = `700 42px ${fontFamily}`;
  ctx.fillText(
    isEn ? 'Sithirai Tamil Calendar · Daily Panchangam' : 'சித்திரை தமிழ் நாட்காட்டி · இன்றைய தினம்',
    110,
    145
  );

  ctx.fillStyle = '#F8F4EE';
  ctx.font = `600 28px ${fontFamily}`;
  ctx.fillText(
    isEn
      ? `${panchangam.gregorianLabelEn}  |  ${panchangam.tamilYearEn} · ${panchangam.tamilMonthEn} ${panchangam.tamilDay} · ${panchangam.weekdayEn}`
      : `${panchangam.gregorianLabelTa}  |  ${panchangam.tamilYearTa} · ${panchangam.tamilMonthTa} ${panchangam.tamilDay} · ${panchangam.weekdayTa}`,
    110,
    198
  );

  ctx.fillStyle = '#DCD4CA';
  ctx.font = `500 22px ${fontFamily}`;
  ctx.fillText(
    isEn
      ? `Sunrise: ${panchangam.sunrise}    ·    Sunset: ${panchangam.sunset}`
      : `சூரிய உதயம்: ${panchangam.sunrise}    ·    சூரிய அஸ்தமனம்: ${panchangam.sunset}`,
    110,
    240
  );

  // Panchangam Table
  const rows: { keyLabel: string; values: string[]; highlight?: boolean }[] = isEn
    ? [
        { keyLabel: 'Nalla Neram', values: panchangam.nallaNeram.map((s) => s.labelEn), highlight: true },
        { keyLabel: 'Gowri Nalla Neram', values: panchangam.gowriNallaNeram.map((s) => s.labelEn), highlight: true },
        { keyLabel: 'Rahu Kalam', values: [panchangam.rahuKalam.labelEn] },
        { keyLabel: 'Yamagandam', values: [panchangam.yamagandam.labelEn] },
        { keyLabel: 'Kuligai', values: [panchangam.kuligai.labelEn] },
        { keyLabel: 'Soolam', values: [panchangam.soolamEn] },
        { keyLabel: 'Pariharam', values: [panchangam.pariharamEn] },
        { keyLabel: 'Chandrashtamam', values: [panchangam.chandrashtamamEn] },
        { keyLabel: 'Day Type (Naal)', values: [panchangam.naalEn] },
        { keyLabel: 'Lagnam', values: [panchangam.lagnamEn] },
        { keyLabel: 'Thithi', values: [`${panchangam.pakshamEn} ${panchangam.thithiEn}`] },
        { keyLabel: 'Nakshatram', values: [panchangam.nakshatramEn] },
        { keyLabel: 'Yogam & Karanam', values: [`${panchangam.yogamEn} · ${panchangam.karanamEn}`] },
      ]
    : [
        { keyLabel: 'நல்ல நேரம்', values: panchangam.nallaNeram.map((s) => s.labelTa), highlight: true },
        {
          keyLabel: 'கௌரி நல்ல நேரம்',
          values: panchangam.gowriNallaNeram.map((s) => s.labelTa),
          highlight: true,
        },
        { keyLabel: 'இராகு காலம்', values: [panchangam.rahuKalam.labelTa] },
        { keyLabel: 'எமகண்டம்', values: [panchangam.yamagandam.labelTa] },
        { keyLabel: 'குளிகை', values: [panchangam.kuligai.labelTa] },
        { keyLabel: 'சூலம்', values: [panchangam.soolamTa] },
        { keyLabel: 'பரிகாரம்', values: [panchangam.pariharamTa] },
        { keyLabel: 'சந்திராஷ்டமம்', values: [panchangam.chandrashtamamTa] },
        { keyLabel: 'நாள்', values: [panchangam.naalTa] },
        { keyLabel: 'லக்னம்', values: [panchangam.lagnamTa] },
        { keyLabel: 'திதி', values: [`${panchangam.pakshamTa} ${panchangam.thithiTa}`] },
        { keyLabel: 'நட்சத்திரம்', values: [panchangam.nakshatramTa] },
        { keyLabel: 'யோகம் & கரணம்', values: [`${panchangam.yogamTa} · ${panchangam.karanamTa}`] },
      ];

  let y = 315;
  const labelX = 96;
  const valueX = 460;
  const maxValueWidth = width - valueX - 96;

  for (const row of rows) {
    ctx.font = `600 24px ${fontFamily}`;
    const wrappedLines: string[] = [];
    for (const val of row.values) {
      wrappedLines.push(...wrapTextLines(ctx, val, maxValueWidth));
    }

    const rowHeight = Math.max(58, wrappedLines.length * 34 + 26);

    if (row.highlight) {
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(72, y - 34, width - 144, rowHeight - 6);
    }

    ctx.fillStyle = row.highlight ? '#B45309' : '#14110E';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(row.keyLabel, labelX, y);

    ctx.fillStyle = '#292524';
    ctx.font = `500 23px ${fontFamily}`;
    wrappedLines.forEach((line, idx) => {
      ctx.fillText(line, valueX, y + idx * 34);
    });

    y += rowHeight;

    ctx.strokeStyle = '#E5E0D8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(72, y - 28);
    ctx.lineTo(width - 72, y - 28);
    ctx.stroke();
  }

  // Personalized Rasi Box if provided
  if (userPrediction && y < 1450) {
    y += 14;
    ctx.fillStyle = '#F3EFE8';
    ctx.fillRect(72, y - 20, width - 144, 175);

    ctx.fillStyle = '#B45309';
    ctx.font = `700 25px ${fontFamily}`;
    ctx.fillText(
      isEn
        ? `Daily Horoscope · ${userPrediction.rasi.nameEn}`
        : `தினசரி ராசி பலன் · ${userPrediction.rasi.nameTa}`,
      96,
      y + 18
    );

    ctx.fillStyle = '#1C1917';
    ctx.font = `500 21px ${fontFamily}`;
    const predLines = wrapTextLines(
      ctx,
      isEn ? userPrediction.overallEn : userPrediction.overallTa,
      width - 192
    ).slice(0, 2);
    predLines.forEach((line, idx) => {
      ctx.fillText(line, 96, y + 58 + idx * 32);
    });

    ctx.fillStyle = '#57534E';
    ctx.font = `600 20px ${fontFamily}`;
    ctx.fillText(
      isEn
        ? `Lucky Color: ${userPrediction.luckyColorEn}   ·   Lucky Number: ${userPrediction.luckyNumber}   ·   Direction: ${userPrediction.luckyDirectionEn}`
        : `அதிர்ஷ்ட நிறம்: ${userPrediction.luckyColorTa}   ·   அதிர்ஷ்ட எண்: ${userPrediction.luckyNumber}   ·   திசை: ${userPrediction.luckyDirectionTa}`,
      96,
      y + 130
    );
    y += 195;
  }

  // Festivals Section if space permits
  if (panchangam.festivals.length > 0 && y < 1610) {
    ctx.fillStyle = '#B45309';
    ctx.font = `700 24px ${fontFamily}`;
    ctx.fillText(
      isEn
        ? `Today's Special: ${panchangam.festivals[0].titleEn}`
        : `இன்றைய விசேஷம்: ${panchangam.festivals[0].titleTa}`,
      96,
      y + 20
    );
  }

  // Footer
  ctx.fillStyle = '#78716C';
  ctx.font = `500 19px ${fontFamily}`;
  ctx.fillText(
    isEn
      ? `Sithirai Tamil Calendar · Tamil Panchangam & Horoscope · ${panchangam.isoDate}`
      : `சித்திரை தமிழ் நாட்காட்டி · தமிழ் பஞ்சாங்கம் மற்றும் ஜோதிடம் · ${panchangam.isoDate}`,
    96,
    height - 82
  );

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1];
  const binaryString = atob(base64);
  const jpegBytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    jpegBytes[i] = binaryString.charCodeAt(i);
  }

  const pdfBlob = buildPdfFromJpeg(jpegBytes, width, height);
  const url = URL.createObjectURL(pdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `sithirai-panchangam-${panchangam.isoDate}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
