export const CARDIO_ACTIVITIES = [
  "Walking",
  "Treadmill",
  "Incline Treadmill Walk",
  "Running",
  "Cycling",
  "Elliptical",
  "StairMaster",
  "Rowing",
  "Swimming",
  "Hiking",
  "HIIT",
  "Custom",
] as const;

export type CardioActivity = (typeof CARDIO_ACTIVITIES)[number];
