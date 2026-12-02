import type { LanguageMode } from '../types/calendar';
import type { CreatedMonthlyPanchangamData } from '../types/panchangamCreate';

const FONT_FAMILY =
  '"Noto Sans Tamil", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

const MAROON = '#6B0F1A';
const MAROON_DARK = '#4A0810';
const GOLD = '#D97706';
const GOLD_LIGHT = '#FEF3C7';
const GOLD_BORDER = '#D9B68C';
const PAPER_BG = '#FFFFFF';
const ROW_ALT = '#FAF7F2';
const SUNDAY_BG = '#FEF2F2';
const MUHURTHAM_BG = '#FFFBEB';
const INK_DARK = '#2D160B';
const INK_BODY = '#3B2314';
const INK_MUTED = '#735743';
const CRIMSON = '#B91C1C';
const EMERALD = '#047857';
const GRID_LINE = '#DECBB5';

function sanitizeFileSlug(text: string): string {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return cleaned || 'tamil-panchangam';
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const cleaned = (text || '').trim();
  if (!cleaned || cleaned === '—') return ['—'];

  const tokens = cleaned
    .replace(/,(?=\S)/g, ', ')
    .split(/\s+/)
    .filter(Boolean);

  const lines: string[] = [];
  let current = '';

  for (const token of tokens) {
    const candidate = current ? `${current} ${token}` : token;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = token;
    }
  }
  if (current) lines.push(current);

  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1);
    }
    kept[maxLines - 1] = `${last.trimEnd()}…`;
    return kept;
  }
  return lines.length ? lines : ['—'];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function compactSlot(slot: string): string {
  return (slot || '').replace(/\s*(AM|PM)/gi, '').trim();
}

export async function renderCreatedPanchangamCanvas(
  data: CreatedMonthlyPanchangamData,
  lang: LanguageMode
): Promise<{
  canvas: HTMLCanvasElement;
  logicalWidth: number;
  logicalHeight: number;
  pixelWidth: number;
  pixelHeight: number;
}> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue with fallback fonts
    }
  }

  const isEn = lang === 'en';
  const LOGICAL_W = 1120;
  const PAD_X = 34;
  const PAD_Y = 28;
  const INNER_W = LOGICAL_W - PAD_X * 2; // 1052px

  // Scratch canvas for dynamic height calculation
  const scratch = document.createElement('canvas');
  const mCtx = scratch.getContext('2d');
  if (!mCtx) throw new Error('Canvas 2D context unavailable');

  const summaryCards = [
    {
      title: isEn ? 'Subha Muhurtham Dates' : 'சுப முகூர்த்த தினங்கள்',
      value: isEn ? data.muhurthamDatesEn : data.muhurthamDatesTa,
      accent: GOLD,
      bg: '#FFFBEB',
    },
    {
      title: isEn ? 'Pournami & Amavasai' : 'பௌர்ணமி & அமாவாசை',
      value: isEn ? data.pournamiAmavasaiEn : data.pournamiAmavasaiTa,
      accent: MAROON,
      bg: '#FDF8F6',
    },
    {
      title: isEn ? 'Ekadashi, Pradosham & Vratham' : 'ஏகாதசி, பிரதோஷம் & விரதம்',
      value: isEn ? data.ekadashiPradoshamEn : data.ekadashiPradoshamTa,
      accent: EMERALD,
      bg: '#F3FAF7',
    },
    {
      title: isEn ? 'Major Festivals' : 'முக்கிய பண்டிகைகள்',
      value: isEn ? data.majorFestivalsEn : data.majorFestivalsTa,
      accent: '#B45309',
      bg: '#FEF9EE',
    },
  ];

  const cardGap = 10;
  const cardW = (INNER_W - cardGap * 3) / 4;
  mCtx.font = `500 11.5px ${FONT_FAMILY}`;
  const cardWrapped = summaryCards.map((c) => wrapTextLines(mCtx, c.value, cardW - 18, 3));
  const maxCardLines = Math.max(2, ...cardWrapped.map((l) => l.length));
  const summaryH = 28 + maxCardLines * 16 + 10;

  const noteText = isEn ? data.planetaryNoteEn : data.planetaryNoteTa;
  mCtx.font = `500 11.5px ${FONT_FAMILY}`;
  const noteLines = noteText ? wrapTextLines(mCtx, noteText, INNER_W - 28, 3) : [];
  const noteBoxH = noteLines.length > 0 ? 24 + noteLines.length * 16 + 10 : 0;

  const headerH = 92;
  const metaStripH = 34;
  const tableHeaderH = 34;
  const rowH = 34;
  const tableTotalH = tableHeaderH + data.days.length * rowH;
  const legendH = 24;
  const footerH = 24;

  const LOGICAL_H =
    PAD_Y +
    headerH +
    10 +
    metaStripH +
    12 +
    summaryH +
    14 +
    tableTotalH +
    12 +
    legendH +
    (noteBoxH > 0 ? 10 + noteBoxH : 0) +
    10 +
    footerH +
    PAD_Y;

  const SCALE = 2.2; // ~2464 x ~3450 px crisp 300-DPI A4 Portrait quality
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(LOGICAL_W * SCALE);
  canvas.height = Math.round(LOGICAL_H * SCALE);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(SCALE, SCALE);

  // Crisp paper background + double traditional heirloom frame
  ctx.fillStyle = PAPER_BG;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

  ctx.strokeStyle = MAROON;
  ctx.lineWidth = 2;
  ctx.strokeRect(12, 12, LOGICAL_W - 24, LOGICAL_H - 24);

  ctx.strokeStyle = GOLD_BORDER;
  ctx.lineWidth = 1;
  ctx.strokeRect(17, 17, LOGICAL_W - 34, LOGICAL_H - 34);

  let y = PAD_Y;

  // 1. Royal Maroon Header Banner
  const headerGrad = ctx.createLinearGradient(PAD_X, y, PAD_X + INNER_W, y + headerH);
  headerGrad.addColorStop(0, MAROON_DARK);
  headerGrad.addColorStop(0.5, MAROON);
  headerGrad.addColorStop(1, MAROON_DARK);

  drawRoundedRect(ctx, PAD_X, y, INNER_W, headerH, 10);
  ctx.fillStyle = headerGrad;
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Left subtle sun ornament
  ctx.save();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(PAD_X + 44, y + headerH / 2, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FCD34D';
  ctx.beginPath();
  ctx.arc(PAD_X + 44, y + headerH / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Header centered title & subtitle
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 13px ${FONT_FAMILY}`;
  ctx.fillText(
    isEn
      ? 'SITHIRAI TAMIL CALENDAR · THIRUKANITHA ALMANAC'
      : 'சித்திரை தமிழ் நாட்காட்டி · திருக்கணித மாதாந்திர பஞ்சாங்கம்',
    LOGICAL_W / 2,
    y + 13
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 28px ${FONT_FAMILY}`;
  const mainHeading = isEn
    ? `${data.monthNameEn} ${data.year} — Tamil Panchangam`
    : `${data.monthNameTa} ${data.year} — தமிழ் பஞ்சாங்கம்`;
  ctx.fillText(mainHeading, LOGICAL_W / 2, y + 34, INNER_W - 180);

  ctx.fillStyle = '#FDE8E8';
  ctx.font = `600 12.5px ${FONT_FAMILY}`;
  const subHeading = isEn
    ? `${data.tamilYearEn} · ${data.tamilMonthsEn} · ${data.location}`
    : `${data.tamilYearTa} · ${data.tamilMonthsTa} · ${data.location}`;
  ctx.fillText(subHeading, LOGICAL_W / 2, y + 68, INNER_W - 140);

  // Right badge: Year
  drawRoundedRect(ctx, PAD_X + INNER_W - 92, y + 20, 74, 52, 8);
  ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  ctx.font = `700 11px ${FONT_FAMILY}`;
  ctx.fillText(isEn ? 'YEAR' : 'ஆண்டு', PAD_X + INNER_W - 55, y + 27);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 19px ${FONT_FAMILY}`;
  ctx.fillText(String(data.year), PAD_X + INNER_W - 55, y + 43);

  y += headerH + 10;

  // 2. Metadata Bar (Tamil Year · Tamil Months · Ayanam · Ruthu · Location)
  drawRoundedRect(ctx, PAD_X, y, INNER_W, metaStripH, 6);
  ctx.fillStyle = '#FDF8F2';
  ctx.fill();

  const metaItems = [
    `${isEn ? 'Tamil Year' : 'தமிழ் வருடம்'}: ${isEn ? data.tamilYearEn : data.tamilYearTa}`,
    `${isEn ? 'Months' : 'மாதம்'}: ${isEn ? data.tamilMonthsEn : data.tamilMonthsTa}`,
    `${isEn ? 'Ayanam' : 'அயனம்'}: ${isEn ? data.ayanamEn : data.ayanamTa}`,
    `${isEn ? 'Ruthu' : 'ருது'}: ${isEn ? data.ruthuEn : data.ruthuTa}`,
  ].join('   •   ');

  ctx.fillStyle = INK_DARK;
  ctx.font = `600 12.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(metaItems, LOGICAL_W / 2, y + metaStripH / 2, INNER_W - 24);

  y += metaStripH + 12;

  // 3. 4-Card Monthly Highlights Strip (clean borderless light-fill rounded boxes)
  summaryCards.forEach((card, idx) => {
    const cx = PAD_X + idx * (cardW + cardGap);
    drawRoundedRect(ctx, cx, y, cardW, summaryH, 8);
    ctx.fillStyle = card.bg;
    ctx.fill();

    ctx.fillStyle = card.accent;
    ctx.font = `700 11.5px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(card.title, cx + 10, y + 9, cardW - 20);

    ctx.fillStyle = INK_BODY;
    ctx.font = `500 11.5px ${FONT_FAMILY}`;
    const lines = cardWrapped[idx];
    lines.forEach((line, li) => {
      ctx.fillText(line, cx + 10, y + 27 + li * 16, cardW - 20);
    });
  });

  y += summaryH + 14;

  // 4. Full Monthly Daily Panchangam Table (Total width = 1052px)
  const columns = [
    { key: 'date', label: isEn ? 'Date' : 'தேதி', w: 82, align: 'center' as const },
    { key: 'tamilDate', label: isEn ? 'Tamil Date' : 'தமிழ் தேதி', w: 108, align: 'left' as const },
    { key: 'thithi', label: isEn ? 'Paksham · Thithi' : 'பக்ஷம் · திதி', w: 156, align: 'left' as const },
    { key: 'star', label: isEn ? 'Nakshatram' : 'நட்சத்திரம்', w: 120, align: 'left' as const },
    { key: 'yogam', label: isEn ? 'Yogam' : 'யோகம்', w: 92, align: 'left' as const },
    { key: 'nalla', label: isEn ? 'Nalla Neram' : 'நல்ல நேரம்', w: 136, align: 'center' as const },
    { key: 'rahuYama', label: isEn ? 'Rahu / Yama' : 'ராகு / எமகண்டம்', w: 120, align: 'center' as const },
    { key: 'chandra', label: isEn ? 'Chandra.' : 'சந்திராஷ்டமம்', w: 92, align: 'left' as const },
    { key: 'special', label: isEn ? 'Special / Vratham' : 'விசேஷம் / விரதம்', w: 146, align: 'left' as const },
  ];
  // 82+108+156+120+92+136+120+92+146 = 1052px exact

  // Table header background
  ctx.fillStyle = MAROON;
  ctx.fillRect(PAD_X, y, INNER_W, tableHeaderH);

  let colX = PAD_X;
  ctx.fillStyle = '#FEF3C7';
  ctx.font = `700 11.5px ${FONT_FAMILY}`;
  ctx.textBaseline = 'middle';

  for (const col of columns) {
    if (col.align === 'center') {
      ctx.textAlign = 'center';
      ctx.fillText(col.label, colX + col.w / 2, y + tableHeaderH / 2, col.w - 8);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText(col.label, colX + 7, y + tableHeaderH / 2, col.w - 12);
    }
    colX += col.w;
  }

  y += tableHeaderH;

  // Table Rows
  for (let i = 0; i < data.days.length; i++) {
    const row = data.days[i];
    const rowY = y + i * rowH;

    // Row fill
    let bg = i % 2 === 0 ? PAPER_BG : ROW_ALT;
    if (row.isSunday) bg = SUNDAY_BG;
    else if (row.isMuhurtham) bg = MUHURTHAM_BG;
    ctx.fillStyle = bg;
    ctx.fillRect(PAD_X, rowY, INNER_W, rowH);

    // Bottom divider
    ctx.strokeStyle = GRID_LINE;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(PAD_X, rowY + rowH);
    ctx.lineTo(PAD_X + INNER_W, rowY + rowH);
    ctx.stroke();

    let cx = PAD_X;
    const midY = rowY + rowH / 2;

    // Col 1: Date + Weekday
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = row.isSunday ? CRIMSON : INK_DARK;
    ctx.font = `800 13px ${FONT_FAMILY}`;
    const dayStr = String(row.day).padStart(2, '0');
    const wkStr = isEn ? row.weekdayEn : row.weekdayShortTa;
    ctx.fillText(`${dayStr} ${wkStr}`, cx + columns[0].w / 2, midY, columns[0].w - 8);
    cx += columns[0].w;

    // Col 2: Tamil Date
    ctx.textAlign = 'left';
    ctx.fillStyle = row.isSunday ? CRIMSON : INK_BODY;
    ctx.font = `600 11.5px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? row.tamilDateEn : row.tamilDateTa, cx + 7, midY, columns[1].w - 12);
    cx += columns[1].w;

    // Col 3: Paksham · Thithi (2 clean lines if needed)
    const paksham = isEn ? row.pakshamEn : row.pakshamTa;
    const thithi = isEn ? row.thithiEn : row.thithiTa;
    ctx.fillStyle = INK_MUTED;
    ctx.font = `600 9.5px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';
    ctx.fillText(paksham, cx + 7, rowY + 4, columns[2].w - 12);
    ctx.fillStyle = INK_DARK;
    ctx.font = `600 11.5px ${FONT_FAMILY}`;
    ctx.fillText(thithi, cx + 7, rowY + 16, columns[2].w - 12);
    cx += columns[2].w;

    // Col 4: Nakshatram
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK_DARK;
    ctx.font = `600 11.5px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? row.nakshatramEn : row.nakshatramTa, cx + 7, midY, columns[3].w - 12);
    cx += columns[3].w;

    // Col 5: Yogam
    const yogamText = isEn ? row.yogamEn : row.yogamTa;
    const isMarana = /மரண|marana/i.test(yogamText);
    const isAmirtha = /அமிர்த|amirtha/i.test(yogamText);
    ctx.fillStyle = isMarana ? CRIMSON : isAmirtha ? EMERALD : INK_BODY;
    ctx.font = `600 11px ${FONT_FAMILY}`;
    ctx.fillText(yogamText, cx + 7, midY, columns[4].w - 12);
    cx += columns[4].w;

    // Col 6: Nalla Neram (split morning / evening into 2 clean centered lines)
    const nallaParts = row.nallaNeram.split('/').map((s) => s.trim()).filter(Boolean);
    ctx.textAlign = 'center';
    ctx.fillStyle = EMERALD;
    ctx.font = `600 10.5px ${FONT_FAMILY}`;
    if (nallaParts.length >= 2) {
      ctx.textBaseline = 'top';
      ctx.fillText(nallaParts[0], cx + columns[5].w / 2, rowY + 4, columns[5].w - 10);
      ctx.fillText(nallaParts[1], cx + columns[5].w / 2, rowY + 18, columns[5].w - 10);
    } else {
      ctx.textBaseline = 'middle';
      ctx.fillText(row.nallaNeram, cx + columns[5].w / 2, midY, columns[5].w - 10);
    }
    cx += columns[5].w;

    // Col 7: Rahu / Yamagandam (2 compact centered lines)
    ctx.textBaseline = 'top';
    ctx.fillStyle = CRIMSON;
    ctx.font = `600 10px ${FONT_FAMILY}`;
    const rPrefix = isEn ? 'R: ' : 'ரா: ';
    const yPrefix = isEn ? 'Y: ' : 'எ: ';
    ctx.fillText(`${rPrefix}${compactSlot(row.rahuKalam)}`, cx + columns[6].w / 2, rowY + 4, columns[6].w - 8);
    ctx.fillStyle = INK_MUTED;
    ctx.fillText(`${yPrefix}${compactSlot(row.yamagandam)}`, cx + columns[6].w / 2, rowY + 18, columns[6].w - 8);
    cx += columns[6].w;

    // Col 8: Chandrashtamam
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK_BODY;
    ctx.font = `500 11px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? row.chandrashtamamEn : row.chandrashtamamTa,
      cx + 7,
      midY,
      columns[7].w - 12
    );
    cx += columns[7].w;

    // Col 9: Special / Festivals / Muhurtham
    const rawSpecial = (isEn ? row.specialEn : row.specialTa) || '—';
    const specialDisplay =
      row.isMuhurtham && !rawSpecial.includes('★')
        ? `★ ${rawSpecial === '—' ? (isEn ? 'Subha Muhurtham' : 'சுப முகூர்த்தம்') : rawSpecial}`
        : rawSpecial;
    ctx.fillStyle = row.isMuhurtham
      ? '#B45309'
      : row.isFestival || rawSpecial !== '—'
      ? MAROON
      : INK_MUTED;
    ctx.font =
      row.isMuhurtham || row.isFestival || rawSpecial !== '—'
        ? `700 10.8px ${FONT_FAMILY}`
        : `500 11px ${FONT_FAMILY}`;
    ctx.fillText(specialDisplay, cx + 7, midY, columns[8].w - 12);
  }

  // Outer table border + vertical column lines
  const tableTopY = y - tableHeaderH;
  ctx.strokeStyle = GOLD_BORDER;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(PAD_X, tableTopY, INNER_W, tableTotalH);

  let vx = PAD_X;
  ctx.strokeStyle = 'rgba(222, 203, 181, 0.75)';
  ctx.lineWidth = 0.75;
  for (let c = 0; c < columns.length - 1; c++) {
    vx += columns[c].w;
    ctx.beginPath();
    ctx.moveTo(vx, tableTopY + tableHeaderH);
    ctx.lineTo(vx, tableTopY + tableTotalH);
    ctx.stroke();
  }

  y = tableTopY + tableTotalH + 12;

  // 5. Compact Legend Strip
  ctx.fillStyle = INK_MUTED;
  ctx.font = `600 11px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const legendText = isEn
    ? 'Legend:  ★ Subha Muhurtham   •   R: Rahu Kalam   •   Y: Yamagandam   •   Red Row: Sunday   •   Gold Row: Auspicious Muhurtham'
    : 'குறிப்பு:  ★ சுப முகூர்த்தம்   •   ரா: ராகு காலம்   •   எ: எமகண்டம்   •   சிவப்பு: ஞாயிறு   •   பொன் நிறம்: முகூர்த்த தினம்';
  ctx.fillText(legendText, PAD_X + 4, y + legendH / 2, INNER_W - 8);

  y += legendH;

  // 6. Monthly Planetary Transit Note
  if (noteBoxH > 0) {
    y += 10;
    drawRoundedRect(ctx, PAD_X, y, INNER_W, noteBoxH, 8);
    ctx.fillStyle = GOLD_LIGHT;
    ctx.fill();

    ctx.fillStyle = MAROON;
    ctx.font = `700 11.5px ${FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      isEn ? 'Monthly Planetary & Auspicious Note' : 'மாதாந்திர கிரக நிலை & சுபக் குறிப்பு',
      PAD_X + 12,
      y + 7
    );

    ctx.fillStyle = INK_BODY;
    ctx.font = `500 11.5px ${FONT_FAMILY}`;
    noteLines.forEach((line, idx) => {
      ctx.fillText(line, PAD_X + 12, y + 24 + idx * 16, INNER_W - 24);
    });
    y += noteBoxH;
  }

  y += 10;

  // 7. Footer Branding
  ctx.fillStyle = INK_MUTED;
  ctx.font = `600 11.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    isEn
      ? `Prepared for ${data.location} · Traditional Thirukanitha Calculation`
      : `இடம்: ${data.location} · பாரம்பரிய திருக்கணித பஞ்சாங்க முறை`,
    PAD_X + 4,
    y + footerH / 2
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = MAROON;
  ctx.font = `700 12px ${FONT_FAMILY}`;
  ctx.fillText(
    isEn
      ? 'Sithirai Tamil Calendar · Monthly Panchangam'
      : 'சித்திரை தமிழ் நாட்காட்டி · மாதாந்திர பஞ்சாங்கம்',
    LOGICAL_W - PAD_X - 4,
    y + footerH / 2
  );

  return {
    canvas,
    logicalWidth: LOGICAL_W,
    logicalHeight: LOGICAL_H,
    pixelWidth: canvas.width,
    pixelHeight: canvas.height,
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode Panchangam image'));
      },
      mimeType,
      quality
    );
  });
}

export async function generateCreatedPanchangamPng(
  data: CreatedMonthlyPanchangamData,
  lang: LanguageMode
): Promise<{
  blob: Blob;
  dataUrl: string;
  filename: string;
  width: number;
  height: number;
}> {
  const { canvas, pixelWidth, pixelHeight } = await renderCreatedPanchangamCanvas(data, lang);
  const blob = await canvasToBlob(canvas, 'image/png');
  const dataUrl = canvas.toDataURL('image/png');
  const slug = sanitizeFileSlug(`${data.monthNameEn}-${data.year}`);
  const filename = `sithirai-panchangam-${slug}.png`;
  return { blob, dataUrl, filename, width: pixelWidth, height: pixelHeight };
}

/**
 * Generates a standards-compliant PDF 1.4 binary (A4 Portrait: 595.28 x 841.89 pt)
 * wrapping the crisp 300-DPI rendered Tamil Monthly Panchangam sheet so Tamil Unicode
 * prints with 100% accuracy across all desktop and mobile PDF viewers — zero popups.
 */
export async function generateCreatedPanchangamPdf(
  data: CreatedMonthlyPanchangamData,
  lang: LanguageMode
): Promise<{ blob: Blob; filename: string }> {
  const { canvas, pixelWidth, pixelHeight } = await renderCreatedPanchangamCanvas(data, lang);
  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.95);
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());

  // A4 Portrait dimensions in PDF points (1 pt = 1/72 in): 595.28 x 841.89
  const pageW = 595.28;
  const pageH = 841.89;
  const margin = 16;
  const maxDrawW = pageW - margin * 2;
  const maxDrawH = pageH - margin * 2;

  const imgRatio = pixelWidth / pixelHeight;
  let drawW = maxDrawW;
  let drawH = drawW / imgRatio;
  if (drawH > maxDrawH) {
    drawH = maxDrawH;
    drawW = drawH * imgRatio;
  }
  const offsetX = (pageW - drawW) / 2;
  const offsetY = (pageH - drawH) / 2;

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let bytePos = 0;

  const pushBytes = (arr: Uint8Array) => {
    chunks.push(arr);
    bytePos += arr.length;
  };
  const pushText = (str: string) => {
    pushBytes(enc.encode(str));
  };

  // PDF 1.4 header + binary comment
  pushBytes(
    new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a,
      0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a,
    ])
  );

  // 1: Catalog
  offsets.push(bytePos);
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  offsets.push(bytePos);
  pushText('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page (A4 Portrait)
  offsets.push(bytePos);
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode JPEG)
  offsets.push(bytePos);
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushText('\nendstream\nendobj\n');

  // 5: Content Stream
  const contentStream = `q\n${drawW.toFixed(2)} 0 0 ${drawH.toFixed(2)} ${offsetX.toFixed(2)} ${offsetY.toFixed(2)} cm\n/Im0 Do\nQ\n`;
  const contentBytes = enc.encode(contentStream);
  offsets.push(bytePos);
  pushText(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushText('endstream\nendobj\n');

  // Cross-reference table
  const xrefOffset = bytePos;
  pushText(`xref\n0 ${offsets.length}\n`);
  pushText('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushText(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let cursor = 0;
  for (const chunk of chunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }

  const blob = new Blob([merged], { type: 'application/pdf' });
  const slug = sanitizeFileSlug(`${data.monthNameEn}-${data.year}`);
  const filename = `sithirai-panchangam-${slug}.pdf`;
  return { blob, filename };
}

export function triggerPanchangamDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
