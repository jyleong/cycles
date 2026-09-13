import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import { buildPdfModel, type PdfDayRow } from './pdfModel';

const MARGIN = 40;
const TITLE_SIZE = 16;
const BODY_SIZE = 9;
const TABLE_SIZE = 8;
const LINE_GAP = 3;

function winAnsi(text: string): string {
  return text
    .replace(/[—–]/g, '-')
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/[^\u0009\u000a\u000d\u0020-\u007e\u00a0-\u00ff]/g, '?');
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const safe = winAnsi(text);
  const words = safe.split(/\s+/).filter((w) => w.length > 0);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

function fit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  const safe = winAnsi(text);
  if (font.widthOfTextAtSize(safe, size) <= maxWidth) return safe;
  const ellipsis = '...';
  let lo = 0;
  let hi = safe.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const candidate = `${safe.slice(0, mid)}${ellipsis}`;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return lo === 0 ? ellipsis : `${safe.slice(0, lo)}${ellipsis}`;
}

type Col = { key: keyof PdfDayRow; label: string; width: number };

function columns(includeIntercourse: boolean, tableWidth: number): Col[] {
  const cols: Col[] = includeIntercourse
    ? [
        { key: 'date', label: 'Date', width: 72 },
        { key: 'flow', label: 'Flow', width: 62 },
        { key: 'mucus', label: 'Mucus', width: 70 },
        { key: 'intercourse', label: 'Intercourse', width: 78 },
        { key: 'symptoms', label: 'Symptoms', width: 110 },
        { key: 'note', label: 'Note', width: 0 },
      ]
    : [
        { key: 'date', label: 'Date', width: 72 },
        { key: 'flow', label: 'Flow', width: 70 },
        { key: 'mucus', label: 'Mucus', width: 80 },
        { key: 'symptoms', label: 'Symptoms', width: 130 },
        { key: 'note', label: 'Note', width: 0 },
      ];
  const used = cols.reduce((sum, col) => sum + col.width, 0);
  const last = cols[cols.length - 1];
  if (last) last.width = Math.max(60, tableWidth - used);
  return cols;
}

export async function buildPdf(
  model: ReturnType<typeof buildPdfModel>,
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const includeIntercourse = model.rows.some((row) => row.intercourse !== '');
  let page = doc.addPage();
  const { width, height: startHeight } = page.getSize();
  let height = startHeight;
  const tableWidth = width - MARGIN * 2;
  const cols = columns(includeIntercourse, tableWidth);
  let y = height - MARGIN;

  function newPage(): PDFPage {
    page = doc.addPage();
    height = page.getSize().height;
    y = height - MARGIN;
    return page;
  }

  function ensure(space: number) {
    if (y - space < MARGIN) newPage();
  }

  function drawLines(
    lines: string[],
    size: number,
    used: PDFFont,
    gap = LINE_GAP,
  ) {
    const lineHeight = size + gap;
    for (const line of lines) {
      ensure(lineHeight);
      page.drawText(winAnsi(line), {
        x: MARGIN,
        y: y - size,
        size,
        font: used,
      });
      y -= lineHeight;
    }
  }

  drawLines([model.title], TITLE_SIZE, bold, 6);
  drawLines([`Exported ${model.exportedAt}`], BODY_SIZE, font);
  y -= 4;
  drawLines(wrap(model.disclaimer, font, BODY_SIZE, tableWidth), BODY_SIZE, font);
  y -= 6;
  drawLines([model.averagesLine], BODY_SIZE, font);
  drawLines([model.cycleLengthsLine], BODY_SIZE, font);
  drawLines([model.fertileLine], BODY_SIZE, font);
  y -= 8;

  const rowHeight = TABLE_SIZE + 5;

  function drawHeader() {
    ensure(rowHeight);
    let x = MARGIN;
    for (const col of cols) {
      page.drawText(col.label, {
        x,
        y: y - TABLE_SIZE,
        size: TABLE_SIZE,
        font: bold,
      });
      x += col.width;
    }
    y -= rowHeight;
  }

  function drawRow(row: PdfDayRow) {
    ensure(rowHeight);
    let x = MARGIN;
    for (const col of cols) {
      page.drawText(fit(row[col.key], font, TABLE_SIZE, col.width - 4), {
        x,
        y: y - TABLE_SIZE,
        size: TABLE_SIZE,
        font,
      });
      x += col.width;
    }
    y -= rowHeight;
  }

  drawHeader();
  for (const row of model.rows) {
    if (y - rowHeight < MARGIN) {
      newPage();
      drawHeader();
    }
    drawRow(row);
  }

  return doc.save();
}
