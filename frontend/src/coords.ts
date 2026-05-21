/**
 * Coordinates utility for normalizing absolute pixels/bounding boxes
 * to uniform relative percentages (0-100) and projecting them back.
 */

export interface BoundingBox {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Scale a raw OCR bounding box center into uniform relative percentages (0 to 100).
 */
export function normalizeBbox(
  bbox: BoundingBox,
  imageWidth: number,
  imageHeight: number
): { x: number; y: number } {
  if (imageWidth <= 0 || imageHeight <= 0) {
    return { x: 50, y: 50 }; // Safe fallback to center
  }
  const centerX = (bbox.x0 + bbox.x1) / 2;
  const centerY = (bbox.y0 + bbox.y1) / 2;
  
  const x = Math.min(100, Math.max(0, (centerX / imageWidth) * 100));
  const y = Math.min(100, Math.max(0, (centerY / imageHeight) * 100));
  
  return {
    x: Math.round(x * 100) / 100, // 2 decimal precision
    y: Math.round(y * 100) / 100
  };
}

/**
 * Scale raw (x, y) coordinates into uniform relative percentages (0 to 100).
 */
export function normalizeCoords(
  x: number,
  y: number,
  width: number,
  height: number
): { x: number; y: number } {
  if (width <= 0 || height <= 0) {
    return { x: 50, y: 50 };
  }
  const xPct = Math.min(100, Math.max(0, (x / width) * 100));
  const yPct = Math.min(100, Math.max(0, (y / height) * 100));
  
  return {
    x: Math.round(xPct * 100) / 100,
    y: Math.round(yPct * 100) / 100
  };
}

/**
 * Project uniform relative percentages (0 to 100) back into absolute dimensions.
 */
export function projectCoords(
  xPct: number,
  yPct: number,
  width: number,
  height: number
): { x: number; y: number } {
  const x = (xPct / 100) * width;
  const y = (yPct / 100) * height;
  return { x, y };
}
