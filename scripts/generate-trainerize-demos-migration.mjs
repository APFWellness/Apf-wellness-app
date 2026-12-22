import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const source = JSON.parse(await readFile("data/trainerize-custom-demos.json", "utf8"));
const byName = new Map();

for (const exercise of source.exercises) {
  const name = String(exercise.name ?? "").trim();
  if (!name) continue;
  const key = name.toLowerCase();
  const videoUrl = String(exercise.video_url ?? "").trim();
  const cues = String(exercise.instructions ?? "").trim();
  const current = byName.get(key);
  if (!current) {
    byName.set(key, {
      exerciseId: Number(exercise.exercise_id),
      name,
      videoUrl,
      cues,
    });
    continue;
  }
  if (!current.videoUrl && videoUrl) current.videoUrl = videoUrl;
  if (!current.cues && cues) current.cues = cues;
}

function uuidFor(scope, exerciseId) {
  const hash = createHash("sha1").update(`apf-trainerize:${scope}:${exerciseId}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function sqlString(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

function sqlNullable(value) {
  return value ? sqlString(value) : "null";
}

const rows = [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
const values = rows
  .map((row) => {
    const productionId = uuidFor("production", row.exerciseId);
    const previewId = uuidFor("preview", row.exerciseId);
    return `  (${sqlString(productionId)}, ${sqlString(previewId)}, ${sqlString(row.name)}, ${sqlString(row.name.toLowerCase())}, ${sqlNullable(row.videoUrl)}, ${sqlString(row.cues)})`;
  })
  .join(",\n");

const sql = `-- Import APF Trainerize custom exercises and demo videos.
-- Idempotent: existing names are updated in place, and new rows use deterministic ids.

create table if not exists trainerize_custom_demos (
  production_id uuid primary key,
  preview_id uuid not null,
  name text not null,
  name_key text not null,
  video_url text,
  cues text not null default ''
);

truncate trainerize_custom_demos;

insert into trainerize_custom_demos (production_id, preview_id, name, name_key, video_url, cues) values
${values};

update exercises as exercise
set
  video_url = demo.video_url,
  cues = case
    when coalesce(trim(exercise.cues), '') = '' and demo.cues <> '' then demo.cues
    else exercise.cues
  end
from trainerize_custom_demos as demo
where exercise.scope in ('production', 'preview')
  and lower(trim(exercise.name)) = demo.name_key
  and demo.video_url is not null;

update exercises as exercise
set cues = demo.cues
from trainerize_custom_demos as demo
where exercise.scope in ('production', 'preview')
  and lower(trim(exercise.name)) = demo.name_key
  and coalesce(trim(exercise.cues), '') = ''
  and demo.cues <> '';

insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
select demo.production_id, 'production', demo.name, 'Full body', 'Bodyweight', demo.cues, demo.video_url
from trainerize_custom_demos as demo
where not exists (
  select 1
  from exercises as exercise
  where exercise.scope = 'production'
    and lower(trim(exercise.name)) = demo.name_key
)
on conflict (id) do nothing;

insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url)
select demo.preview_id, 'preview', demo.name, 'Full body', 'Bodyweight', demo.cues, demo.video_url
from trainerize_custom_demos as demo
where exists (select 1 from coaches where scope = 'preview')
  and not exists (
    select 1
    from exercises as exercise
    where exercise.scope = 'preview'
      and lower(trim(exercise.name)) = demo.name_key
  )
on conflict (id) do nothing;

drop table trainerize_custom_demos;
`;

await writeFile("migrations/015_trainerize_custom_demos.sql", sql);
const withVideo = rows.filter((row) => row.videoUrl).length;
console.log(`Wrote ${rows.length} unique exercises (${withVideo} with demo URLs) to migrations/015_trainerize_custom_demos.sql`);
