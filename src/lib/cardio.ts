export const CARDIO_ACTIVITIES = [
  "Walking",
  "Incline Treadmill Walk",
  "Running",
  "Cycling",
  "StairMaster",
  "Elliptical",
  "Rowing",
  "Swimming",
  "HIIT",
  "Custom",
] as const;

export type CardioActivity = (typeof CARDIO_ACTIVITIES)[number];
