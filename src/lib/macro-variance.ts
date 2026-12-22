export type MacroVariance = {
  mode: "grams" | "percent";
  value: number;
};

export function normalizeVariance(mode: unknown, value: unknown): MacroVariance {
  const nextMode = mode === "percent" ? "percent" : "grams";
  const nextValue = Number(value);
  return {
    mode: nextMode,
    value: Number.isFinite(nextValue) && nextValue >= 0 ? nextValue : 5,
  };
}

export function varianceWindow(target: number, variance: MacroVariance) {
  return variance.mode === "percent" ? Math.abs(target) * (variance.value / 100) : variance.value;
}

export function macroStatus(logged: number, target: number, variance: MacroVariance, unit: string) {
  const window = varianceWindow(target, variance);
  const delta = logged - target;
  const onTarget = Math.abs(delta) <= window + 1e-6;
  const windowLabel = variance.mode === "percent" ? `±${variance.value}%` : `±${variance.value}${unit}`;
  if (onTarget) {
    return {
      onTarget: true,
      windowLabel,
      detail: Math.abs(delta) < 0.05 ? "On target" : `Within ${windowLabel}`,
    };
  }
  const amount = Math.round(Math.abs(delta));
  return {
    onTarget: false,
    windowLabel,
    detail: delta < 0 ? `${amount}${unit} left` : `${amount}${unit} over`,
  };
}
