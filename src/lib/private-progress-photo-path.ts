import path from "node:path";

const PHOTO_NAME = /^[0-9]{4}-[0-9]{2}-[0-9]{2}_(front|side|back)\.jpg$/;

export function privateProgressPhotoPath(fileName: string) {
  if (!PHOTO_NAME.test(fileName)) return null;
  return path.join(process.cwd(), "data", "private-progress-photos", "amy", fileName);
}
