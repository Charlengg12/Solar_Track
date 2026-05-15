import Tesseract from 'tesseract.js';
import type { OcrExtractedPin } from './types';
import { areaPinTemplate } from './data';

export type OcrProgressCallback = (progress: number, status: string) => void;

export async function runOcrOnImage(
  imageDataUrl: string,
  onProgress?: OcrProgressCallback,
): Promise<{ text: string; confidence: number }> {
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
  return { text: result.data.text ?? '', confidence: conf };
}

/** Parse OCR text into area-pin fields (ALPHA deployment layout). */
export function parsePinFieldsFromOcr(text: string): OcrExtractedPin {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const joined = lines.join('\n');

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
  for (const line of lines) {
    const eq = line.match(/^[=:\-•]\s*(.+)$/i) || line.match(/^member[s]?\s*[=:]\s*(.+)$/i);
    if (eq?.[1]) members.push(eq[1].trim());
  }
  if (members.length === 0) {
    const block = joined.match(/members?[\s\S]*?(?=total\s*tables|-L-|tables|$)/i);
    if (block) {
      const names = block[0].match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)\b/g);
      if (names) {
        for (const n of names) {
          if (!/team|leader|area|table|alpha|beta/i.test(n)) members.push(n);
        }
      }
    }
  }

  return {
    rawText: text,
    area: pickNum([/area\s*[=:]?\s*(\d+)/i, /\barea\s+(\d+)\b/i]),
    teamName: pick([/team\s*name\s*[=:]?\s*([A-Z0-9]+)/i, /\bteam\s*[=:]?\s*([A-Z0-9]+)/i]),
    teamLeader: pick([
      /team\s*leader\s*[=:]?\s*(.+?)(?:\n|$)/i,
      /leader\s*[=:]?\s*(.+?)(?:\n|$)/i,
    ]),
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
