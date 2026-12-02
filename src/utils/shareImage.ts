import type {
  DailyRasiPrediction,
  LanguageMode,
  PanchangamDay,
  YearlyRasiPrediction,
} from '../types/calendar';
import type { ThirumanaPoruthamReport } from '../data/thirumanaPorutham';
import {
  SOUTH_INDIAN_HOUSES,
  type JathagamScanResult,
} from '../types/jathagam';

export type ShareCardPayload =
  | {
      kind: 'porutham';
      title: string;
      filenameBase: string;
      fallbackText: string;
      report: ThirumanaPoruthamReport;
    }
  | {
      kind: 'panchangam';
      title: string;
      filenameBase: string;
      fallbackText: string;
      panchangam: PanchangamDay;
    }
  | {
      kind: 'rasi';
      title: string;
      filenameBase: string;
      fallbackText: string;
      panchangam: PanchangamDay;
      mode: 'daily' | 'yearly';
      daily: DailyRasiPrediction;
      yearly: YearlyRasiPrediction;
    }
  | {
      kind: 'gold';
      title: string;
      filenameBase: string;
      fallbackText: string;
      cityName: string;
      dateLabel: string;
      updatedLabel: string;
      gold24_1g: string;
      gold24_10g: string;
      gold22_1g: string;
      gold22_8g: string;
      gold18_1g: string;
      silver_1g: string;
      silver_1kg: string;
    }
  | {
      kind: 'currency';
      title: string;
      filenameBase: string;
      fallbackText: string;
      fromAmount: string;
      fromCode: string;
      fromName: string;
      toAmount: string;
      toCode: string;
      toName: string;
      unitRateLabel: string;
      updatedLabel: string;
    }
  | {
      kind: 'aanmegam';
      title: string;
      filenameBase: string;
      fallbackText: string;
      dateLabel: string;
      source: string;
      verse: string;
      meaning: string;
    }
  | {
      kind: 'jathagam';
      title: string;
      filenameBase: string;
      fallbackText: string;
      scan: JathagamScanResult;
    };

export interface RenderedPngResult {
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  filename: string;
}

const FONT_FAMILY =
  '"Noto Sans Tamil", "Plus Jakarta Sans", system-ui, -apple-system, sans-serif';

const LOGICAL_WIDTH = 760;
const PAD = 32;
const INNER_W = LOGICAL_WIDTH - PAD * 2;

function sanitizeFilename(base: string): string {
  const cleaned = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${cleaned || 'sithirai-card'}.png`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let current = '';

    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          // Break unusually long word character-by-character
          let chunk = '';
          for (const ch of Array.from(word)) {
            if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
              lines.push(chunk);
              chunk = ch;
            } else {
              chunk += ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number
): number {
  let cursorY = y;
  for (const line of lines) {
    if (line) {
      ctx.fillText(line, x, cursorY);
    }
    cursorY += lineHeight;
  }
  return cursorY;
}

function drawHeader(
  ctx: CanvasRenderingContext2D,
  brandTitle: string,
  subtitle: string,
  badgeText?: string
): number {
  const headerH = 112;
  const grad = ctx.createLinearGradient(0, 0, LOGICAL_WIDTH, headerH);
  grad.addColorStop(0, '#5E0C16');
  grad.addColorStop(1, '#7D1220');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LOGICAL_WIDTH, headerH);

  // Subtle bottom orange-gold accent strip
  const barGrad = ctx.createLinearGradient(0, headerH - 5, LOGICAL_WIDTH, headerH - 5);
  barGrad.addColorStop(0, '#F59E0B');
  barGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, headerH - 5, LOGICAL_WIDTH, 5);

  // Emblem badge
  drawRoundedRect(ctx, PAD, 24, 58, 58, 16);
  const emblemGrad = ctx.createLinearGradient(PAD, 24, PAD, 82);
  emblemGrad.addColorStop(0, '#F59E0B');
  emblemGrad.addColorStop(1, '#D97706');
  ctx.fillStyle = emblemGrad;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 28px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('சி', PAD + 29, 54);

  // Brand title & subtitle
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#FFF8F0';
  ctx.font = `800 23px ${FONT_FAMILY}`;
  ctx.fillText(brandTitle, PAD + 74, 52);

  ctx.fillStyle = '#FDE68A';
  ctx.font = `600 14.5px ${FONT_FAMILY}`;
  ctx.fillText(subtitle, PAD + 74, 77);

  if (badgeText) {
    ctx.font = `700 12.5px ${FONT_FAMILY}`;
    const tw = ctx.measureText(badgeText).width;
    const bw = tw + 24;
    const bx = LOGICAL_WIDTH - PAD - bw;
    drawRoundedRect(ctx, bx, 36, bw, 34, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw / 2, 53);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  return headerH;
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  y: number,
  isEn: boolean
): number {
  ctx.fillStyle = '#E7E0D5';
  ctx.fillRect(PAD, y, INNER_W, 1);

  ctx.fillStyle = '#78716C';
  ctx.font = `600 12.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(
    isEn
      ? 'Sithirai Tamil Calendar · Lossless HD PNG'
      : 'சித்திரை தமிழ் நாட்காட்டி · உயர்தர PNG',
    PAD,
    y + 28
  );

  const dateStamp = new Date().toLocaleDateString(isEn ? 'en-IN' : 'ta-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#A8A29E';
  ctx.fillText(dateStamp, LOGICAL_WIDTH - PAD, y + 28);
  ctx.textAlign = 'left';

  return y + 48;
}

function renderPorutham(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'porutham' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  const { report } = payload;
  let y = 0;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      isEn ? 'Sithirai Tamil Calendar' : 'சித்திரை தமிழ் நாட்காட்டி',
      isEn ? 'Thirumana Porutham · 10 Match Report' : 'திருமணப் பொருத்த அறிக்கை · 10 பொருத்தங்கள்',
      `${report.matchedCount} / 10`
    );
  } else {
    y = 112;
  }

  y += 24;

  // Bride & Groom Couple Box
  const colGap = 16;
  const halfW = (INNER_W - colGap) / 2;
  const personCardH = 100;
  if (!dryRun) {
    // Bride Card
    drawRoundedRect(ctx, PAD, y, halfW, personCardH, 16);
    ctx.fillStyle = '#F5F0E8';
    ctx.fill();

    ctx.fillStyle = '#B45309';
    ctx.font = `700 12.5px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? 'BRIDE DETAILS' : 'மணமகள் விவரம்', PAD + 18, y + 26);

    ctx.fillStyle = '#1C1917';
    ctx.font = `800 18px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? report.brideNameEn : report.brideName,
      PAD + 18,
      y + 54
    );

    ctx.fillStyle = '#57534E';
    ctx.font = `600 13.5px ${FONT_FAMILY}`;
    ctx.fillText(
      `${isEn ? report.brideRasiNameEn : report.brideRasiNameTa} · ${
        isEn ? report.brideStar.nameEn : report.brideStar.nameTa
      }`,
      PAD + 18,
      y + 80
    );

    // Groom Card
    const gx = PAD + halfW + colGap;
    drawRoundedRect(ctx, gx, y, halfW, personCardH, 16);
    ctx.fillStyle = '#F5F0E8';
    ctx.fill();

    ctx.fillStyle = '#B45309';
    ctx.font = `700 12.5px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? 'GROOM DETAILS' : 'மணமகன் விவரம்', gx + 18, y + 26);

    ctx.fillStyle = '#1C1917';
    ctx.font = `800 18px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? report.groomNameEn : report.groomName,
      gx + 18,
      y + 54
    );

    ctx.fillStyle = '#57534E';
    ctx.font = `600 13.5px ${FONT_FAMILY}`;
    ctx.fillText(
      `${isEn ? report.groomRasiNameEn : report.groomRasiNameTa} · ${
        isEn ? report.groomStar.nameEn : report.groomStar.nameTa
      }`,
      gx + 18,
      y + 80
    );
  }
  y += personCardH + 18;

  // Overall Verdict Box
  ctx.font = `500 14px ${FONT_FAMILY}`;
  const summaryText = isEn ? report.summaryEn : report.summaryTa;
  const summaryLines = wrapText(ctx, summaryText, INNER_W - 40);
  const verdictH = 98 + summaryLines.length * 22 + 38;

  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, verdictH, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const verdictColor =
      report.verdictLevel === 'best'
        ? '#047857'
        : report.verdictLevel === 'good'
        ? '#B45309'
        : report.verdictLevel === 'moderate'
        ? '#0369A1'
        : '#BE123C';

    ctx.fillStyle = '#78716C';
    ctx.font = `700 12px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? 'OVERALL VERDICT' : 'மொத்தப் பொருத்த முடிவு',
      PAD + 20,
      y + 28
    );

    ctx.fillStyle = verdictColor;
    ctx.font = `800 22px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? report.verdictEn : report.verdictTa, PAD + 20, y + 58);

    // Orange Gradient Score Badge on right
    const badgeW = 148;
    const badgeH = 54;
    const bx = PAD + INNER_W - badgeW - 18;
    const by = y + 18;
    drawRoundedRect(ctx, bx, by, badgeW, badgeH, 14);
    const scGrad = ctx.createLinearGradient(bx, by, bx, by + badgeH);
    scGrad.addColorStop(0, '#F59E0B');
    scGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = scGrad;
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 22px ${FONT_FAMILY}`;
    ctx.fillText(`${report.matchedCount} / 10`, bx + badgeW / 2, by + 27);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Divider
    ctx.fillStyle = '#EFE9DF';
    ctx.fillRect(PAD + 20, y + 82, INNER_W - 40, 1);

    // Summary lines
    ctx.fillStyle = '#44403C';
    ctx.font = `500 14px ${FONT_FAMILY}`;
    const afterSummary = drawLines(ctx, summaryLines, PAD + 20, y + 106, 22);

    // Rajju & Nadi line
    const rajjuLabel = isEn ? 'Rajju: ' : 'ரஜ்ஜு: ';
    const rajjuVal = report.rajjuMatched
      ? isEn
        ? 'Matched'
        : 'பொருந்தும்'
      : isEn
      ? 'Same Rajju'
      : 'ஏக ரஜ்ஜு';
    const nadiStr = `${isEn ? 'Nadi' : 'நாடி'}: ${
      isEn ? report.brideStar.nadiEn : report.brideStar.nadiTa
    } / ${isEn ? report.groomStar.nadiEn : report.groomStar.nadiTa}`;

    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.fillStyle = report.rajjuMatched ? '#047857' : '#BE123C';
    ctx.fillText(`${rajjuLabel}${rajjuVal}`, PAD + 20, afterSummary + 12);

    ctx.fillStyle = '#57534E';
    ctx.font = `600 13px ${FONT_FAMILY}`;
    ctx.fillText(`  ·  ${nadiStr}`, PAD + 20 + ctx.measureText(`${rajjuLabel}${rajjuVal}`).width, afterSummary + 12);
  }

  y += verdictH + 22;

  // Section heading
  if (!dryRun) {
    ctx.fillStyle = '#1C1917';
    ctx.font = `800 16px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? '10 Porutham Detailed Breakdown' : 'பத்துப் பொருத்த விவரங்கள்',
      PAD,
      y + 16
    );
    ctx.textAlign = 'right';
    ctx.fillStyle = '#78716C';
    ctx.font = `600 13px ${FONT_FAMILY}`;
    ctx.fillText(
      `${isEn ? 'Excellent' : 'உத்தமம்'}: ${report.uttamamCount}`,
      LOGICAL_WIDTH - PAD,
      y + 16
    );
    ctx.textAlign = 'left';
  }
  y += 30;

  // 10 Poruthams 2-column grid
  const rowsCount = Math.ceil(report.criteria.length / 2);
  const cellGap = 12;
  const cellW = (INNER_W - cellGap) / 2;

  for (let r = 0; r < rowsCount; r++) {
    const left = report.criteria[r * 2];
    const right = report.criteria[r * 2 + 1];

    ctx.font = `500 12.5px ${FONT_FAMILY}`;
    const leftLines = left
      ? wrapText(ctx, isEn ? left.detailEn : left.detailTa, cellW - 28)
      : [];
    const rightLines = right
      ? wrapText(ctx, isEn ? right.detailEn : right.detailTa, cellW - 28)
      : [];
    const maxLines = Math.max(leftLines.length, rightLines.length, 1);
    const cellH = 44 + maxLines * 18 + 14;

    if (!dryRun) {
      [left, right].forEach((item, colIdx) => {
        if (!item) return;
        const cx = PAD + colIdx * (cellW + cellGap);
        const lines = colIdx === 0 ? leftLines : rightLines;

        drawRoundedRect(ctx, cx, y, cellW, cellH, 14);
        ctx.fillStyle = '#F7F3EC';
        ctx.fill();

        // Name
        ctx.fillStyle = '#1C1917';
        ctx.font = `800 14px ${FONT_FAMILY}`;
        const nameText = `${isEn ? item.nameEn : item.nameTa}${
          item.isEssential ? ' ★' : ''
        }`;
        ctx.fillText(nameText, cx + 14, y + 26);

        // Status pill
        const statusColor =
          item.status === 'uttamam'
            ? '#047857'
            : item.status === 'mathimam'
            ? '#B45309'
            : '#BE123C';
        const statusBg =
          item.status === 'uttamam'
            ? '#D1FAE5'
            : item.status === 'mathimam'
            ? '#FEF3C7'
            : '#FFE4E6';
        const statusLabel = isEn ? item.statusEn : item.statusTa;
        ctx.font = `700 11.5px ${FONT_FAMILY}`;
        const sw = ctx.measureText(statusLabel).width + 16;
        drawRoundedRect(ctx, cx + cellW - sw - 12, y + 10, sw, 22, 7);
        ctx.fillStyle = statusBg;
        ctx.fill();
        ctx.fillStyle = statusColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(statusLabel, cx + cellW - sw / 2 - 12, y + 21);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';

        // Detail lines
        ctx.fillStyle = '#57534E';
        ctx.font = `500 12.5px ${FONT_FAMILY}`;
        drawLines(ctx, lines, cx + 14, y + 48, 18);
      });
    }

    y += cellH + cellGap;
  }

  y += 10;
  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderPanchangam(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'panchangam' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  const { panchangam } = payload;
  let y = 0;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      isEn ? 'Sithirai Tamil Calendar' : 'சித்திரை தமிழ் நாட்காட்டி',
      isEn ? 'Daily Tamil Panchangam' : 'தினசரி தமிழ் பஞ்சாங்கம்',
      panchangam.isAuspiciousMuhurtham
        ? isEn
          ? '★ Muhurtham'
          : '★ சுப முகூர்த்தம்'
        : undefined
    );
  } else {
    y = 112;
  }

  y += 24;

  // Date Hero Banner
  const heroH = 104;
  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, heroH, 18);
    ctx.fillStyle = '#F5F0E8';
    ctx.fill();

    ctx.fillStyle = '#B45309';
    ctx.font = `800 24px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? panchangam.gregorianLabelEn : panchangam.gregorianLabelTa,
      PAD + 22,
      y + 42
    );

    ctx.fillStyle = '#44403C';
    ctx.font = `700 15.5px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn
        ? `${panchangam.tamilYearEn} · ${panchangam.tamilMonthEn} ${panchangam.tamilDay} · ${panchangam.weekdayEn}`
        : `${panchangam.tamilYearTa} · ${panchangam.tamilMonthTa} ${panchangam.tamilDay} · ${panchangam.weekdayTa}`,
      PAD + 22,
      y + 72
    );

    // Sunrise / Sunset right
    ctx.textAlign = 'right';
    ctx.fillStyle = '#57534E';
    ctx.font = `600 13px ${FONT_FAMILY}`;
    ctx.fillText(
      `☀ ${isEn ? 'Sunrise' : 'சூரிய உதயம்'}: ${panchangam.sunrise}`,
      PAD + INNER_W - 22,
      y + 42
    );
    ctx.fillText(
      `🌇 ${isEn ? 'Sunset' : 'அஸ்தமனம்'}: ${panchangam.sunset}`,
      PAD + INNER_W - 22,
      y + 68
    );
    ctx.textAlign = 'left';
  }
  y += heroH + 18;

  // Color-coded Timings 2x2 Grid
  const timings = [
    {
      label: isEn ? 'Nalla Neram' : 'நல்ல நேரம்',
      value: panchangam.nallaNeram
        .map((s) => (isEn ? s.labelEn : s.labelTa))
        .join('  /  '),
      bg: '#ECFDF5',
      accent: '#047857',
    },
    {
      label: isEn ? 'Gowri Nalla Neram' : 'கௌரி நல்ல நேரம்',
      value: panchangam.gowriNallaNeram
        .map((s) => (isEn ? s.labelEn : s.labelTa))
        .join('  /  '),
      bg: '#FFFBEB',
      accent: '#B45309',
    },
    {
      label: isEn ? 'Rahu Kalam' : 'இராகு காலம்',
      value: isEn ? panchangam.rahuKalam.labelEn : panchangam.rahuKalam.labelTa,
      bg: '#FFF1F2',
      accent: '#BE123C',
    },
    {
      label: isEn ? 'Yamagandam' : 'எமகண்டம்',
      value: isEn
        ? panchangam.yamagandam.labelEn
        : panchangam.yamagandam.labelTa,
      bg: '#F5F3FF',
      accent: '#6D28D9',
    },
  ];

  const gap = 14;
  const tileW = (INNER_W - gap) / 2;
  const tileH = 84;
  for (let i = 0; i < timings.length; i += 2) {
    if (!dryRun) {
      for (let c = 0; c < 2; c++) {
        const item = timings[i + c];
        const tx = PAD + c * (tileW + gap);
        drawRoundedRect(ctx, tx, y, tileW, tileH, 16);
        ctx.fillStyle = item.bg;
        ctx.fill();

        ctx.fillStyle = item.accent;
        ctx.font = `800 13px ${FONT_FAMILY}`;
        ctx.fillText(item.label, tx + 18, y + 32);

        ctx.fillStyle = '#1C1917';
        ctx.font = `700 14.5px ${FONT_FAMILY}`;
        ctx.fillText(item.value, tx + 18, y + 60);
      }
    }
    y += tileH + gap;
  }

  // Details list
  const details: { k: string; v: string }[] = [
    {
      k: isEn ? 'Kuligai' : 'குளிகை',
      v: isEn ? panchangam.kuligai.labelEn : panchangam.kuligai.labelTa,
    },
    {
      k: isEn ? 'Thithi' : 'திதி',
      v: isEn
        ? `${panchangam.pakshamEn} · ${panchangam.thithiEn}`
        : `${panchangam.pakshamTa} · ${panchangam.thithiTa}`,
    },
    {
      k: isEn ? 'Nakshatram' : 'நட்சத்திரம்',
      v: isEn ? panchangam.nakshatramEn : panchangam.nakshatramTa,
    },
    {
      k: isEn ? 'Yogam' : 'யோகம்',
      v: isEn ? panchangam.yogamEn : panchangam.yogamTa,
    },
    {
      k: isEn ? 'Chandrashtamam' : 'சந்திராஷ்டமம்',
      v: isEn ? panchangam.chandrashtamamEn : panchangam.chandrashtamamTa,
    },
    {
      k: isEn ? 'Soolam & Remedy' : 'சூலம் & பரிகாரம்',
      v: isEn
        ? `${panchangam.soolamEn} · ${panchangam.pariharamEn}`
        : `${panchangam.soolamTa} · ${panchangam.pariharamTa}`,
    },
  ];

  if (panchangam.festivals.length > 0) {
    details.push({
      k: isEn ? 'Special / Festival' : 'விசேஷம் / பண்டிகை',
      v: panchangam.festivals
        .map((f) => (isEn ? f.titleEn : f.titleTa))
        .join(', '),
    });
  }

  const rowH = 44;
  const listH = details.length * rowH + 16;
  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, listH, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    details.forEach((row, idx) => {
      const ry = y + 8 + idx * rowH;
      if (idx > 0) {
        ctx.fillStyle = '#F0EAE0';
        ctx.fillRect(PAD + 20, ry, INNER_W - 40, 1);
      }
      ctx.fillStyle = '#78716C';
      ctx.font = `700 13.5px ${FONT_FAMILY}`;
      ctx.fillText(row.k, PAD + 22, ry + 27);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1C1917';
      ctx.font = `700 14px ${FONT_FAMILY}`;
      ctx.fillText(row.v, PAD + INNER_W - 22, ry + 27);
      ctx.textAlign = 'left';
    });
  }
  y += listH + 22;

  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderRasi(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'rasi' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  const { panchangam, mode, daily, yearly } = payload;
  let y = 0;

  const rasiName = isEn ? daily.rasi.nameEn : daily.rasi.nameTa;
  const sub =
    mode === 'daily'
      ? isEn
        ? `Daily Horoscope · ${panchangam.gregorianLabelEn}`
        : `இன்றைய ராசி பலன் · ${panchangam.gregorianLabelTa}`
      : isEn
      ? yearly.yearLabelEn
      : yearly.yearLabelTa;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      `${daily.rasi.symbol}  ${rasiName}`,
      sub,
      mode === 'yearly' ? `${yearly.scorePercent}%` : undefined
    );
  } else {
    y = 112;
  }

  y += 24;

  const blocks: { heading: string; body: string; accent: string; bg: string }[] =
    mode === 'daily'
      ? [
          {
            heading: isEn ? 'Today’s Overview' : 'இன்றைய பொது பலன்',
            body: isEn ? daily.overallEn : daily.overallTa,
            accent: '#B45309',
            bg: '#FFFBEB',
          },
          {
            heading: isEn ? 'Career & Work' : 'தொழில் & வியாபாரம்',
            body: isEn ? daily.careerEn : daily.careerTa,
            accent: '#047857',
            bg: '#ECFDF5',
          },
          {
            heading: isEn ? 'Finance & Family' : 'நிதி & குடும்பம்',
            body: isEn
              ? `${daily.financeEn} ${daily.familyEn}`
              : `${daily.financeTa} ${daily.familyTa}`,
            accent: '#0369A1',
            bg: '#F0F9FF',
          },
          {
            heading: isEn ? 'Lucky Attributes & Remedy' : 'அதிர்ஷ்டம் & பரிகாரம்',
            body: isEn
              ? `Lucky Color: ${daily.luckyColorEn} · Lucky Number: ${daily.luckyNumber}\nRemedy: ${daily.remedyEn}`
              : `அதிர்ஷ்ட நிறம்: ${daily.luckyColorTa} · அதிர்ஷ்ட எண்: ${daily.luckyNumber}\nபரிகாரம்: ${daily.remedyTa}`,
            accent: '#6B0F1A',
            bg: '#F7F3EC',
          },
        ]
      : [
          {
            heading: isEn ? 'Planetary Transit' : 'கிரகப் பெயர்ச்சி',
            body: isEn ? yearly.transitNoteEn : yearly.transitNoteTa,
            accent: '#B45309',
            bg: '#FFFBEB',
          },
          {
            heading: isEn ? 'Yearly Overview' : 'வருடப் பொது பலன்',
            body: isEn ? yearly.overallEn : yearly.overallTa,
            accent: '#047857',
            bg: '#ECFDF5',
          },
          {
            heading: isEn ? 'Best Months' : 'சிறந்த மாதங்கள்',
            body: isEn ? yearly.bestMonthsEn : yearly.bestMonthsTa,
            accent: '#0369A1',
            bg: '#F0F9FF',
          },
          {
            heading: isEn ? 'Remedy' : 'பரிகாரம்',
            body: isEn ? yearly.remedyEn : yearly.remedyTa,
            accent: '#6B0F1A',
            bg: '#F7F3EC',
          },
        ];

  for (const block of blocks) {
    ctx.font = `500 14.5px ${FONT_FAMILY}`;
    const lines = wrapText(ctx, block.body, INNER_W - 44);
    const bh = 44 + lines.length * 23 + 18;

    if (!dryRun) {
      drawRoundedRect(ctx, PAD, y, INNER_W, bh, 16);
      ctx.fillStyle = block.bg;
      ctx.fill();

      ctx.fillStyle = block.accent;
      ctx.font = `800 13.5px ${FONT_FAMILY}`;
      ctx.fillText(block.heading, PAD + 18, y + 30);

      ctx.fillStyle = '#1C1917';
      ctx.font = `500 14.5px ${FONT_FAMILY}`;
      drawLines(ctx, lines, PAD + 18, y + 56, 23);
    }

    y += bh + 14;
  }

  y += 10;
  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderGold(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'gold' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  let y = 0;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      isEn ? 'Today’s Gold & Silver Price' : 'இன்றைய தங்கம் & வெள்ளி விலை',
      `${payload.cityName} · ${payload.dateLabel}`,
      payload.updatedLabel || undefined
    );
  } else {
    y = 112;
  }

  y += 26;

  // Featured 22K 916 Sovereign Card
  const heroH = 116;
  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, heroH, 18);
    const grad = ctx.createLinearGradient(PAD, y, PAD, y + heroH);
    grad.addColorStop(0, '#F59E0B');
    grad.addColorStop(1, '#D97706');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `700 13.5px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn
        ? '22K HALLMARK GOLD (916) · 1 SOVEREIGN (8g)'
        : '22K ஆபரணத் தங்கம் (916) · 1 சவரன் (8 கிராம்)',
      PAD + 24,
      y + 34
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 34px ${FONT_FAMILY}`;
    ctx.fillText(payload.gold22_8g, PAD + 24, y + 82);

    ctx.textAlign = 'right';
    ctx.font = `700 14px ${FONT_FAMILY}`;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillText(isEn ? '1 Gram Rate' : '1 கிராம் விலை', PAD + INNER_W - 24, y + 48);
    ctx.font = `800 22px ${FONT_FAMILY}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(payload.gold22_1g, PAD + INNER_W - 24, y + 80);
    ctx.textAlign = 'left';
  }
  y += heroH + 18;

  // 2x2 Price Tiles
  const items = [
    {
      label: isEn ? '24K Pure Gold (999) · 1g' : '24K சுத்தத் தங்கம் · 1 கிராம்',
      value: payload.gold24_1g,
      sub: `${isEn ? '10g' : '10 கிராம்'}: ${payload.gold24_10g}`,
      bg: '#FFFBEB',
      accent: '#B45309',
    },
    {
      label: isEn ? '18K Gold · 1g' : '18K தங்கம் · 1 கிராம்',
      value: payload.gold18_1g,
      sub: isEn ? 'Hallmark 750 Jewellery' : '750 ஹால்மார்க் ஆபரணம்',
      bg: '#F7F3EC',
      accent: '#92400E',
    },
    {
      label: isEn ? 'Silver · 1 Gram' : 'வெள்ளி · 1 கிராம்',
      value: payload.silver_1g,
      sub: isEn ? '999 Fine Silver' : '999 சுத்த வெள்ளி',
      bg: '#F1F5F9',
      accent: '#334155',
    },
    {
      label: isEn ? 'Silver · 1 Kilogram' : 'வெள்ளி · 1 கிலோ',
      value: payload.silver_1kg,
      sub: payload.cityName,
      bg: '#F1F5F9',
      accent: '#334155',
    },
  ];

  const gap = 14;
  const tileW = (INNER_W - gap) / 2;
  const tileH = 104;
  for (let i = 0; i < items.length; i += 2) {
    if (!dryRun) {
      for (let c = 0; c < 2; c++) {
        const item = items[i + c];
        const tx = PAD + c * (tileW + gap);
        drawRoundedRect(ctx, tx, y, tileW, tileH, 16);
        ctx.fillStyle = item.bg;
        ctx.fill();

        ctx.fillStyle = item.accent;
        ctx.font = `700 13px ${FONT_FAMILY}`;
        ctx.fillText(item.label, tx + 20, y + 30);

        ctx.fillStyle = '#1C1917';
        ctx.font = `800 24px ${FONT_FAMILY}`;
        ctx.fillText(item.value, tx + 20, y + 65);

        ctx.fillStyle = '#78716C';
        ctx.font = `600 12.5px ${FONT_FAMILY}`;
        ctx.fillText(item.sub, tx + 20, y + 88);
      }
    }
    y += tileH + gap;
  }

  y += 10;
  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderCurrency(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'currency' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  let y = 0;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      isEn ? 'World Currency Converter' : 'உலக நாணய மாற்றி',
      isEn ? 'Live Exchange Rate Card' : 'நேரடி நாணய மாற்று விகிதம்',
      payload.updatedLabel || undefined
    );
  } else {
    y = 112;
  }

  y += 28;

  // Conversion Hero Box
  const boxH = 224;
  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, boxH, 20);
    ctx.fillStyle = '#F5F0E8';
    ctx.fill();

    // From
    ctx.fillStyle = '#78716C';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.fillText(
      `${payload.fromCode} · ${payload.fromName}`,
      PAD + 28,
      y + 38
    );

    ctx.fillStyle = '#1C1917';
    ctx.font = `800 32px ${FONT_FAMILY}`;
    ctx.fillText(`${payload.fromAmount} ${payload.fromCode}`, PAD + 28, y + 80);

    // Arrow badge
    drawRoundedRect(ctx, PAD + 28, y + 98, 44, 30, 10);
    const arrowGrad = ctx.createLinearGradient(PAD + 28, y + 98, PAD + 28, y + 128);
    arrowGrad.addColorStop(0, '#F59E0B');
    arrowGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = arrowGrad;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 16px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('=', PAD + 50, y + 113);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // To
    ctx.fillStyle = '#B45309';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.fillText(`${payload.toCode} · ${payload.toName}`, PAD + 28, y + 152);

    ctx.fillStyle = '#6B0F1A';
    ctx.font = `800 36px ${FONT_FAMILY}`;
    ctx.fillText(`${payload.toAmount} ${payload.toCode}`, PAD + 28, y + 198);
  }
  y += boxH + 18;

  // Unit Rate Strip
  const stripH = 56;
  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, stripH, 14);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.fillStyle = '#78716C';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? 'Exchange Rate' : 'மாற்று விகிதம்', PAD + 22, y + 34);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#1C1917';
    ctx.font = `800 15.5px ${FONT_FAMILY}`;
    ctx.fillText(payload.unitRateLabel, PAD + INNER_W - 22, y + 34);
    ctx.textAlign = 'left';
  }

  y += stripH + 24;
  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderAanmegam(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'aanmegam' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  let y = 0;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      isEn ? 'Aanmegam · Spiritual Thought' : 'ஆன்மீகம் · இன்றைய சிந்தனை',
      payload.dateLabel
    );
  } else {
    y = 112;
  }

  y += 28;

  ctx.font = `700 20px ${FONT_FAMILY}`;
  const verseLines = wrapText(ctx, `“${payload.verse}”`, INNER_W - 64);

  ctx.font = `500 15px ${FONT_FAMILY}`;
  const meaningLines = wrapText(ctx, payload.meaning, INNER_W - 64);

  const cardH =
    66 + verseLines.length * 32 + 28 + 26 + meaningLines.length * 24 + 28;

  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, cardH, 20);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();

    ctx.fillStyle = '#B45309';
    ctx.font = `800 14px ${FONT_FAMILY}`;
    ctx.fillText(payload.source, PAD + 32, y + 38);

    ctx.fillStyle = '#6B0F1A';
    ctx.font = `700 20px ${FONT_FAMILY}`;
    const afterVerse = drawLines(ctx, verseLines, PAD + 32, y + 76, 32);

    ctx.fillStyle = '#E7DEC9';
    ctx.fillRect(PAD + 32, afterVerse + 6, INNER_W - 64, 1.5);

    ctx.fillStyle = '#78716C';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? 'Meaning' : 'விளக்கம்', PAD + 32, afterVerse + 34);

    ctx.fillStyle = '#292524';
    ctx.font = `500 15px ${FONT_FAMILY}`;
    drawLines(ctx, meaningLines, PAD + 32, afterVerse + 60, 24);
  }

  y += cardH + 24;
  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderJathagam(
  ctx: CanvasRenderingContext2D,
  payload: Extract<ShareCardPayload, { kind: 'jathagam' }>,
  isEn: boolean,
  dryRun: boolean
): number {
  const { scan } = payload;
  let y = 0;

  if (!dryRun) {
    y = drawHeader(
      ctx,
      isEn ? 'Sithirai · Scanned Jathagam' : 'சித்திரை · ஜாதக அறிக்கை',
      isEn
        ? `${scan.personNameEn} · ${scan.rasiEn} (${scan.nakshatramEn})`
        : `${scan.personNameTa} · ${scan.rasiTa} (${scan.nakshatramTa})`,
      `${scan.confidencePercent}% ${isEn ? 'Match' : 'துல்லியம்'}`
    );
  } else {
    y = 112;
  }

  y += 22;

  // Identity Summary Strip
  const infoH = 88;
  if (!dryRun) {
    drawRoundedRect(ctx, PAD, y, INNER_W, infoH, 16);
    ctx.fillStyle = '#F5F0E8';
    ctx.fill();

    const cols = [
      {
        label: isEn ? 'RASI / STAR' : 'ராசி / நட்சத்திரம்',
        val: isEn
          ? `${scan.rasiEn} · ${scan.nakshatramEn}`
          : `${scan.rasiTa} · ${scan.nakshatramTa}`,
      },
      {
        label: isEn ? 'LAGNAM' : 'லக்னம்',
        val: isEn ? scan.lagnamEn : scan.lagnamTa,
      },
      {
        label: isEn ? 'DASA BALANCE' : 'திசை இருப்பு',
        val: (isEn ? scan.dasaBalanceEn : scan.dasaBalanceTa) || '—',
      },
    ];
    const cw = INNER_W / 3;
    cols.forEach((col, i) => {
      const cx = PAD + i * cw + 16;
      ctx.fillStyle = '#B45309';
      ctx.font = `700 11px ${FONT_FAMILY}`;
      ctx.fillText(col.label, cx, y + 28);
      ctx.fillStyle = '#1C1917';
      ctx.font = `800 13.5px ${FONT_FAMILY}`;
      const clipped =
        col.val.length > 26 ? `${col.val.slice(0, 25)}…` : col.val;
      ctx.fillText(clipped, cx, y + 56);
    });
  }
  y += infoH + 20;

  // South Indian 4x4 Rasi Mandalam Chart
  const chartSize = 464;
  const chartX = Math.round((LOGICAL_WIDTH - chartSize) / 2);
  const cellSize = chartSize / 4;

  if (!dryRun) {
    drawRoundedRect(ctx, chartX, y, chartSize, chartSize, 12);
    ctx.fillStyle = '#FFFDF7';
    ctx.fill();
    ctx.strokeStyle = '#6B0F1A';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const placementMap = new Map(scan.rasiChart.map((h) => [h.houseKey, h]));

    SOUTH_INDIAN_HOUSES.forEach((meta) => {
      const hx = chartX + (meta.gridCol - 1) * cellSize;
      const hy = y + (meta.gridRow - 1) * cellSize;
      const placed = placementMap.get(meta.key);
      const isLag = Boolean(placed?.isLagnam);

      ctx.fillStyle = isLag ? '#FFFBEB' : '#FFFFFF';
      ctx.fillRect(hx + 1, hy + 1, cellSize - 2, cellSize - 2);
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.25;
      ctx.strokeRect(hx, hy, cellSize, cellSize);

      // Diagonal Lagnam corner marker
      if (isLag) {
        ctx.beginPath();
        ctx.moveTo(hx, hy + 20);
        ctx.lineTo(hx + 20, hy);
        ctx.moveTo(hx, hy + 28);
        ctx.lineTo(hx + 28, hy);
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // House label top-right
      ctx.fillStyle = '#A8A29E';
      ctx.font = `700 10.5px ${FONT_FAMILY}`;
      ctx.textAlign = 'right';
      ctx.fillText(isEn ? meta.nameEn : meta.nameTa, hx + cellSize - 7, hy + 16);
      ctx.textAlign = 'left';

      // Planets inside house
      const rawPlanets = isEn
        ? placed?.planetsEn ?? []
        : placed?.planetsTa ?? [];
      const planets = [...rawPlanets];
      if (
        isLag &&
        !planets.some((p) =>
          /லக்|lagnam|asc/i.test(p)
        )
      ) {
        planets.unshift(isEn ? 'Lagnam' : 'லக்னம்');
      }

      ctx.font = `700 12.5px ${FONT_FAMILY}`;
      planets.slice(0, 5).forEach((planet, idx) => {
        const isL = /லக்|lagnam|asc/i.test(planet);
        ctx.fillStyle = isL ? '#B45309' : '#6B0F1A';
        ctx.fillText(planet, hx + 8, hy + 36 + idx * 17);
      });
    });

    // Center 2x2 Box
    const cx = chartX + cellSize;
    const cy = y + cellSize;
    const cSize = cellSize * 2;
    ctx.fillStyle = '#FFF8F0';
    ctx.fillRect(cx + 1, cy + 1, cSize - 2, cSize - 2);
    ctx.strokeStyle = '#6B0F1A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, cSize, cSize);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#6B0F1A';
    ctx.font = `800 19px ${FONT_FAMILY}`;
    ctx.fillText(isEn ? 'RASI CHART' : 'ராசி கட்டம்', cx + cSize / 2, cy + cSize / 2 - 24);

    ctx.fillStyle = '#1C1917';
    ctx.font = `700 14.5px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn ? scan.personNameEn : scan.personNameTa,
      cx + cSize / 2,
      cy + cSize / 2 + 4
    );

    ctx.fillStyle = '#B45309';
    ctx.font = `700 13px ${FONT_FAMILY}`;
    ctx.fillText(
      isEn
        ? `${scan.rasiEn} · ${scan.nakshatramEn}`
        : `${scan.rasiTa} · ${scan.nakshatramTa}`,
      cx + cSize / 2,
      cy + cSize / 2 + 30
    );

    if (scan.birthDateText) {
      ctx.fillStyle = '#78716C';
      ctx.font = `600 11.5px ${FONT_FAMILY}`;
      ctx.fillText(scan.birthDateText, cx + cSize / 2, cy + cSize / 2 + 52);
    }
    ctx.textAlign = 'left';
  }
  y += chartSize + 22;

  // Horoscope Highlights Blocks
  const blocks = [
    {
      heading: isEn ? 'Overall Horoscope Summary' : 'முழு ஜாதகப் பலன்',
      body: isEn ? scan.overallSummaryEn : scan.overallSummaryTa,
      accent: '#B45309',
      bg: '#FFFBEB',
    },
    {
      heading: isEn ? 'Career & Finance' : 'தொழில் & பொருளாதாரம்',
      body: isEn ? scan.careerFinanceEn : scan.careerFinanceTa,
      accent: '#047857',
      bg: '#ECFDF5',
    },
    {
      heading: isEn ? 'Marriage, Family & Dosham Check' : 'திருமணம், குடும்பம் & தோஷ நிலை',
      body: isEn
        ? `${scan.marriageFamilyEn} ${scan.doshamCheckEn}`
        : `${scan.marriageFamilyTa} ${scan.doshamCheckTa}`,
      accent: '#6B0F1A',
      bg: '#F7F3EC',
    },
    {
      heading: isEn ? 'Lucky Attributes & Worship' : 'அதிர்ஷ்டம் & வழிபாடு',
      body: isEn
        ? `Deity: ${scan.luckyDeityEn} · Day: ${scan.luckyDayEn} · Color: ${scan.luckyColorEn} · Number: ${scan.luckyNumber} · Gem: ${scan.luckyGemEn}`
        : `வழிபட வேண்டிய தெய்வம்: ${scan.luckyDeityTa} · நாள்: ${scan.luckyDayTa} · நிறம்: ${scan.luckyColorTa} · எண்: ${scan.luckyNumber} · ரத்தினம்: ${scan.luckyGemTa}`,
      accent: '#0369A1',
      bg: '#F0F9FF',
    },
  ];

  for (const block of blocks) {
    ctx.font = `500 13.5px ${FONT_FAMILY}`;
    const lines = wrapText(ctx, block.body, INNER_W - 44);
    const bh = 40 + lines.length * 21 + 14;
    if (!dryRun) {
      drawRoundedRect(ctx, PAD, y, INNER_W, bh, 15);
      ctx.fillStyle = block.bg;
      ctx.fill();

      ctx.fillStyle = block.accent;
      ctx.font = `800 13px ${FONT_FAMILY}`;
      ctx.fillText(block.heading, PAD + 18, y + 28);

      ctx.fillStyle = '#1C1917';
      ctx.font = `500 13.5px ${FONT_FAMILY}`;
      drawLines(ctx, lines, PAD + 18, y + 52, 21);
    }
    y += bh + 12;
  }

  y += 10;
  return dryRun ? y + 48 : drawFooter(ctx, y, isEn);
}

function renderCardContent(
  ctx: CanvasRenderingContext2D,
  payload: ShareCardPayload,
  isEn: boolean,
  dryRun: boolean
): number {
  switch (payload.kind) {
    case 'porutham':
      return renderPorutham(ctx, payload, isEn, dryRun);
    case 'panchangam':
      return renderPanchangam(ctx, payload, isEn, dryRun);
    case 'rasi':
      return renderRasi(ctx, payload, isEn, dryRun);
    case 'gold':
      return renderGold(ctx, payload, isEn, dryRun);
    case 'currency':
      return renderCurrency(ctx, payload, isEn, dryRun);
    case 'aanmegam':
      return renderAanmegam(ctx, payload, isEn, dryRun);
    case 'jathagam':
      return renderJathagam(ctx, payload, isEn, dryRun);
  }
}

export async function renderShareCardToPng(
  payload: ShareCardPayload,
  lang: LanguageMode
): Promise<RenderedPngResult> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if fonts.ready rejects
    }
  }

  const isEn = lang === 'en';

  // Pass 1: measure exact height cleanly
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = LOGICAL_WIDTH;
  measureCanvas.height = 100;
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) {
    throw new Error('Canvas 2D context unavailable');
  }
  const logicalHeight = Math.ceil(renderCardContent(measureCtx, payload, isEn, true));

  // Crisp HiDPI 3x scale (clamped safely below 4096px Safari canvas limit)
  const scale = Math.max(2, Math.min(3, Math.floor(4000 / Math.max(logicalHeight, LOGICAL_WIDTH))));
  const pixelWidth = Math.round(LOGICAL_WIDTH * scale);
  const pixelHeight = Math.round(logicalHeight * scale);

  const canvas = document.createElement('canvas');
  canvas.width = pixelWidth;
  canvas.height = pixelHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(scale, scale);

  // Warm ivory paper background
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, LOGICAL_WIDTH, logicalHeight);

  // Pass 2: draw full lossless high-DPI graphic
  renderCardContent(ctx, payload, isEn, false);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('PNG export failed'));
      },
      'image/png'
    );
  });

  const dataUrl = URL.createObjectURL(blob);
  return {
    blob,
    dataUrl,
    width: pixelWidth,
    height: pixelHeight,
    filename: sanitizeFilename(payload.filenameBase),
  };
}

export function downloadPngBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function sharePngFileOrDownload(
  blob: Blob,
  filename: string,
  title: string,
  text: string
): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title,
        text,
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fallback to direct lossless download when Web Share fails or is blocked in iframe
    }
  }

  downloadPngBlob(blob, filename);
  return 'downloaded';
}

export async function copyPngBlobToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}
