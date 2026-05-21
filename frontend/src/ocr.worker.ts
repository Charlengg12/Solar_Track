import Tesseract from 'tesseract.js';

self.onmessage = async (e: MessageEvent) => {
  const { imageDataUrl } = e.data;
  try {
    const result = await Tesseract.recognize(imageDataUrl, 'eng', {
      logger: (m) => {
        if (m.status === 'recognizing text' && typeof m.progress === 'number') {
          self.postMessage({
            type: 'progress',
            progress: Math.round(m.progress * 100),
            status: 'Reading text…',
          });
        } else if (m.status) {
          self.postMessage({
            type: 'progress',
            progress: 0,
            status: typeof m.status === 'string' ? m.status : 'Initializing…',
          });
        }
      },
    });

    // Extract bounding box of "area" text to propose initial coordinates
    let bbox = null;
    const pageData = result.data as any;
    if (pageData && pageData.words) {
      const words = pageData.words;
      const areaIndex = words.findIndex((w: any) => /area/i.test(w.text || ''));
      if (areaIndex !== -1) {
        const w1 = words[areaIndex];
        const w2 = words[areaIndex + 1];
        if (w2 && /^\d+$/.test(w2.text || '')) {
          bbox = {
            x0: Math.min(w1.bbox.x0, w2.bbox.x0),
            y0: Math.min(w1.bbox.y0, w2.bbox.y0),
            x1: Math.max(w1.bbox.x1, w2.bbox.x1),
            y1: Math.max(w1.bbox.y1, w2.bbox.y1),
          };
        } else {
          bbox = w1.bbox;
        }
      }
    }

    self.postMessage({
      type: 'success',
      text: result.data.text || '',
      confidence: result.data.confidence || 0,
      bbox,
    });
  } catch (err) {
    self.postMessage({
      type: 'error',
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
