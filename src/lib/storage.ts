/// Чтение файла как base64 (для загрузки в БД).
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => { resolve(reader.result as string); };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
export function base64Size(b64: string): number {
  const comma = b64.indexOf(",");
  const data = comma >= 0 ? b64.slice(comma + 1) : b64;
  return Math.floor((data.length * 3) / 4);
}
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
