import Tesseract from 'tesseract.js';
import type { OcrExtractedPin } from './types';
import { areaPinTemplate, landmarks } from './data';

export type OcrProgressCallback = (progress: number, status: string) => void;

export async function runOcrOnImage(
  imageDataUrl: string,
  onProgress?: OcrProgressCallback,
): Promise<{ text: string; confidence: number; lines: Tesseract.Line[] }> {
  const result = await Tesseract.recognize(imageDataUrl, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        onProgress?.(Math.round(m.progress * 100), 'Reading text…');
      } else if (m.status) {
        onProgress?.(0, m.status);
      }
    },
  });

  const conf = result.data.confidence ?? 0;
  return { 
    text: result.data.text ?? '', 
    confidence: conf,
    lines: (result.data as any).lines ?? []
  };
}

/** Fields extracted from OCR (area deployment sheet). */
export interface OcrSpatialResult {
  pins: OcrExtractedPin[];
  confidence: number;
}

/** Parse OCR lines into multiple area-pin fields with spatial coordinates. */
export function parseMultiplePinsFromOcr(
  lines: Tesseract.Line[],
  imageWidth: number,
  imageHeight: number
): OcrExtractedPin[] {
  const pins: OcrExtractedPin[] = [];
  let currentPin: any = null;

  for (const line of lines) {
    const text = line.text.trim();
    if (!text) continue;

    // Detect start of a new Area section
    const areaMatch = text.match(/area\s*[=:]?\s*(\d+)/i) || text.match(/\barea\s+(\d+)\b/i);
    if (areaMatch) {
      if (currentPin) {
        pins.push(finalizePin(currentPin));
      }
      currentPin = {
        area: parseInt(areaMatch[1], 10),
        sectionLines: [text],
        absBbox: { ...line.bbox },
        rawText: text
      };
      continue;
    }

    if (currentPin) {
      currentPin.sectionLines.push(text);
      currentPin.rawText += '\n' + text;
      const b = currentPin.absBbox;
      b.x0 = Math.min(b.x0, line.bbox.x0);
      b.y0 = Math.min(b.y0, line.bbox.y0);
      b.x1 = Math.max(b.x1, line.bbox.x1);
      b.y1 = Math.max(b.y1, line.bbox.y1);
    }
  }

  if (currentPin) {
    pins.push(finalizePin(currentPin));
  }

  // Final pass to calculate relative x, y, w, h
  return pins.map(p => {
    const b = (p as any).absBbox;
    const merged = mergeWithTemplate(p);
    return {
      ...merged,
      x: (b.x0 + b.x1) / 2 / imageWidth,
      y: (b.y0 + b.y1) / 2 / imageHeight,
      w: (b.x1 - b.x0) / imageWidth,
      h: (b.y1 - b.y0) / imageHeight
    };
  });
}

function finalizePin(p: Partial<OcrExtractedPin> & { sectionLines: string[] }): OcrExtractedPin {
  const joined = p.sectionLines!.join('\n');
  
  const pick = (patterns: RegExp[]): string | undefined => {
    for (const re of patterns) {
      const m = joined.match(re);
      if (m?.[1]) return m[1].trim();
    }
    return undefined;
  };

  const pickNum = (patterns: RegExp[]): number | undefined => {
    const s = pick(patterns);
    if (s == null) return undefined;
    const n = parseInt(s.replace(/[^\d]/g, ''), 10);
    return Number.isFinite(n) ? n : undefined;
  };

  const members: string[] = [];
  for (const line of p.sectionLines!) {
    const eq = line.match(/^[=:\-•]\s*(.+)$/i) || line.match(/^member[s]?\s*[=:]\s*(.+)$/i);
    if (eq?.[1]) members.push(eq[1].trim());
  }

  return {
    rawText: joined,
    area: p.area,
    x: p.x,
    y: p.y,
    teamName: pick([/team\s*name\s*[=:]?\s*([A-Z0-9]+)/i, /\bteam\s*[=:]?\s*([A-Z0-9]+)/i]),
    teamLeader: pick([/team\s*leader\s*[=:]?\s*(.+?)(?:\n|$)/i, /leader\s*[=:]?\s*(.+?)(?:\n|$)/i]),
    members: members.length ? members : undefined,
    totalTables: pickNum([/total\s*tables?\s*[=:]?\s*(\d+)/i]),
    tablesL: pickNum([/-L-\s*[=:]?\s*(\d+)/i, /\bL\s*[=:]?\s*(\d+)/i]),
    tablesS: pickNum([/-S-\s*[=:]?\s*(\d+)/i, /\bS\s*[=:]?\s*(\d+)/i]),
  };
}

export function mergeWithTemplate(parsed: OcrExtractedPin): OcrExtractedPin {
  return {
    ...parsed,
    area: parsed.area ?? 1,
    teamName: parsed.teamName ?? areaPinTemplate.teamName,
    teamLeader: parsed.teamLeader ?? areaPinTemplate.teamLeader,
    members: parsed.members?.length ? parsed.members : [...areaPinTemplate.members],
    totalTables: parsed.totalTables ?? areaPinTemplate.totalTables,
    tablesL: parsed.tablesL ?? areaPinTemplate.tablesL,
    tablesS: parsed.tablesS ?? areaPinTemplate.tablesS,
  };
}

export async function fileToOcrImageDataUrl(file: File): Promise<string> {
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const { pdfFirstPageToDataUrl } = await import('./pdf');
    return pdfFirstPageToDataUrl(file);
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function calculateSuggestedBounds(text: string): [number, number, number, number] | null {
  const found = landmarks.filter(l => new RegExp(l.name, 'i').test(text));
  if (found.length === 0) return null;

  if (found.length === 1) {
    const l = found[0];
    return [l.lat - 0.005, l.lng - 0.01, l.lat + 0.005, l.lng + 0.01];
  }

  const lats = found.map(l => l.lat);
  const lngs = found.map(l => l.lng);
  return [
    Math.min(...lats) - 0.002,
    Math.min(...lngs) - 0.004,
    Math.max(...lats) + 0.002,
    Math.max(...lngs) + 0.004
  ];
}
