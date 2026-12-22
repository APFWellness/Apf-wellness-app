export function groupLabel(tag: string | null | undefined): string {
  if (!tag) return "";
  if (/^(superset|circuit)\s*#/i.test(tag.trim())) {
    const circuit = tag.toLowerCase().includes("circuit");
    const number = tag.match(/(\d+)/)?.[1];
    return `${circuit ? "Circuit" : "Superset"}${number ? ` ${number}` : ""}`;
  }
  return tag;
}

export function groupedRuns<T extends { group_tag?: string | null }>(items: T[]): { tag: string | null; items: T[] }[] {
  const runs: { tag: string | null; items: T[] }[] = [];
  for (const item of items) {
    const tag = item.group_tag?.trim() || null;
    const last = runs.at(-1);
    if (tag && last?.tag === tag) last.items.push(item);
    else runs.push({ tag, items: [item] });
  }
  return runs;
}
