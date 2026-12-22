import path from "node:path";

const PHOTO_FILE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}_(front|side|back)\.jpg$/;
const PHOTO_FOLDERS = new Set(["amy", "katie", "lashara", "leah"]);

export function privateProgressPhotoPath(fileName: string) {
  const parts = fileName.split("/");
  if (parts.length === 1 && PHOTO_FILE.test(parts[0])) {
    return path.join(process.cwd(), "data", "private-progress-photos", "amy", parts[0]);
  }
  if (parts.length === 2 && PHOTO_FOLDERS.has(parts[0]) && PHOTO_FILE.test(parts[1])) {
    return path.join(process.cwd(), "data", "private-progress-photos", parts[0], parts[1]);
  }
  return null;
}
