export function progressPhotoSrc(photo: { id: string; media_id: string | null; file_name?: string | null }) {
  if (photo.media_id) return `/api/media/${photo.media_id}`;
  if (photo.file_name) return `/api/progress-photos/${photo.id}`;
  return null;
}
