import { isPdfFile, pdfFirstPageToDataUrl } from './pdf';

export type MapUploadKind = 'image' | 'pdf' | 'svg';

export async function fileToMapBackground(file: File): Promise<{ dataUrl: string; kind: MapUploadKind }> {
  if (isPdfFile(file)) {
    const dataUrl = await pdfFirstPageToDataUrl(file);
    return { dataUrl, kind: 'pdf' };
  }
  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    const dataUrl = await readAsDataUrl(file);
    return { dataUrl, kind: 'svg' };
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Unsupported file type. Use PDF, PNG, JPG, or SVG.');
  }
  const dataUrl = await readAsDataUrl(file);
  return { dataUrl, kind: 'image' };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
