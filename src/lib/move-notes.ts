export function moveNoteKey(exerciseId: string | null | undefined, exerciseName: string) {
  const id = exerciseId?.trim() ?? "";
  if (id) return id;
  return `name:${exerciseName.trim().toLowerCase()}`;
}
