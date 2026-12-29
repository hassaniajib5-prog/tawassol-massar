import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function triggerWebDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportTextFile(
  filename: string,
  content: string,
  mimeType: string,
  shareTitle: string
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    triggerWebDownload(new Blob([content], { type: mimeType }), filename);
    return;
  }

  const writeRes = await Filesystem.writeFile({
    path: filename,
    data: content,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
  });

  await Share.share({
    title: shareTitle,
    url: writeRes.uri,
    dialogTitle: shareTitle,
  });
}

export async function exportBinaryFile(
  filename: string,
  bytes: Uint8Array,
  mimeType: string,
  shareTitle: string
): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    triggerWebDownload(new Blob([copy.buffer], { type: mimeType }), filename);
    return;
  }

  const base64 = uint8ToBase64(bytes);
  const writeRes = await Filesystem.writeFile({
    path: filename,
    data: base64,
    directory: Directory.Cache,
  });

  await Share.share({
    title: shareTitle,
    url: writeRes.uri,
    dialogTitle: shareTitle,
  });
}
