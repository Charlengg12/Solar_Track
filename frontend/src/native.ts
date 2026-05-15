import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export async function pickMapImageNative(): Promise<string | null> {
  if (!isNativeApp()) return null;

  try {
    const photo = await Camera.getPhoto({
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Prompt,
      quality: 85,
      allowEditing: false,
    });
    return photo.dataUrl ?? null;
  } catch {
    return null;
  }
}
