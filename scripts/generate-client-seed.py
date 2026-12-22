#!/usr/bin/env python3
"""Build migrations/007_client_programs.sql from the Trainerize client export."""

from __future__ import annotations

import json
import re
import uuid
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CLIENTS_EXPORT = ROOT / "data" / "trainerize-clients-export.json"
MASTER_EXPORT = ROOT / "data" / "trainerize-programs-export.json"
OUT = ROOT / "migrations" / "007_client_programs.sql"
TODAY = date(2026, 12, 22)

AMY = "11111111-1111-4111-8111-000000000001"
KATIE = "11111111-1111-4111-8111-000000000002"


def uid(key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"apf-wellness:{key}"))


def q(value: object) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def grams(text: str) -> int:
    match = re.search(r"\((\d+)g\)", text)
    if not match:
        raise ValueError(text)
    return int(match.group(1))


def rest_seconds(label: str | None) -> int:
    if not label:
        return 0
    minutes = re.search(r"(\d+)\s*min", label)
    if minutes:
        return int(minutes.group(1)) * 60
    seconds = re.search(r"(\d+)\s*sec", label)
    if seconds:
        return int(seconds.group(1))
    return 0


def set_count(exercise: dict) -> int:
    raw = exercise.get("sets")
    if isinstance(raw, int):
        return raw
    if isinstance(raw, str):
        match = re.match(r"(\d+)", raw.strip())
        if match and "sec" not in raw:
            return int(match.group(1))
        if raw.strip() == "1 set" or raw.startswith("1 set"):
            return 1
    group = exercise.get("group") or ""
    match = re.search(r"(\d+)\s*(sets|rounds)", group)
    if match:
        return int(match.group(1))
    target = str(exercise.get("target") or "")
    match = re.match(r"(\d+)\s*sets?", target)
    if match:
        return int(match.group(1))
    return 1


def parse_day(text: str) -> date:
    # "10 Dec 2026"
    day, month, year = text.split()
    months = {
        "Jan": 1, "Feb": 2, "Mar": 3, "Apr": 4, "May": 5, "Jun": 6,
        "Jul": 7, "Aug": 8, "Sep": 9, "Oct": 10, "Nov": 11, "Dec": 12,
    }
    return date(int(year), months[month], int(day))


def current_week(start: date, weeks: int) -> int:
    delta = (TODAY - start).days
    week = delta // 7 + 1
    return min(max(week, 1), weeks)


def classify(name: str) -> tuple[str, str]:
    lower = name.lower()
    if any(word in lower for word in ("stretch", "mobility", "rotation", "circle", "angel", "slide", "cars")):
        muscle = "Mobility"
    elif any(word in lower for word in ("squat", "lunge", "leg press", "leg extension", "quad", "step", "calf")):
        muscle = "Quads · Glutes"
    elif any(word in lower for word in ("deadlift", "hinge", "curl", "nordic", "pull through")):
        muscle = "Hamstrings · Glutes"
    elif any(word in lower for word in ("hip thrust", "glute", "bridge", "kickback", "abduct", "abduction")):
        muscle = "Glutes"
    elif any(word in lower for word in ("press", "push", "fly", "chest", "tricep", "dip")):
        muscle = "Chest · Shoulders"
    elif any(word in lower for word in ("row", "pulldown", "chin", "pull", "lat", "face pull")):
        muscle = "Back"
    elif any(word in lower for word in ("raise", "shoulder", "delt")):
        muscle = "Shoulders"
    elif any(word in lower for word in ("plank", "crunch", "deadbug", "dead bug", "pallof", "brace", "situp")):
        muscle = "Core"
    else:
        muscle = "Full body"

    if "barbell" in lower:
        equipment = "Barbell"
    elif "dumbbell" in lower or lower.startswith("db "):
        equipment = "Dumbbell"
    elif "cable" in lower:
        equipment = "Cable"
    elif "machine" in lower or "hammer strength" in lower:
        equipment = "Machine"
    elif "band" in lower:
        equipment = "Band"
    else:
        equipment = "Bodyweight"
    return muscle, equipment


# Weekly schedule taken from the export's current week, plus the Sunday assignment
# the studio listed for LaShara. Calendar notes stay notes when the export item is
# not one of the client's saved workouts.
# Calendar text can include a check-in that is not itself a saved workout.
CALENDAR_WORKOUT = {
    "Lower 3 Glute Shape + Accountability Check": "Lower 3 Glute Shape",
}

SCHEDULES = {
    "Amy Brantner": {
        1: "BBB5x Upper1P19",
        2: "BBB5x Lower1P19",
        4: "BBB5x Lower2P19",
        5: "BBB5x Upper2P19",
        6: "BBB5x Lower3P19",
    },
    "Katie Hornberger": {
        1: "Lower 1; GHL",
        4: "Accountability Check (check-in)",
    },
    "Gregg Brantner": {
        1: "Upper 1",
        2: "Lower 2",
        3: "Running (cardio)",
        4: "Upper 2",
        5: "Lower 1",
        6: "Upper 3",
    },
    "Leah Hofacker": {
        1: "Walking (logged)",
        4: "Accountability Check + Check-in Form",
    },
    "La Shara Davis (LaShara)": {
        7: "Lower 1; GHL",
        1: "Total upper",
        2: "Lower 2 GQ",
        4: "Lower 3 Glute Shape + Accountability Check",
    },
}

CLIENT_META = {
    "Amy Brantner": {
        "key": "amy",
        "display": "Amy Brantner",
        "email": "amybapf@gmail.com",
        "coach": AMY,
    },
    "Katie Hornberger": {
        "key": "katie",
        "display": "Katie Hornberger",
        "email": "katie@apfwellness.com",
        "coach": KATIE,
    },
    "Gregg Brantner": {
        "key": "gregg",
        "display": "Gregg Brantner",
        "email": "",
        "coach": None,
    },
    "Leah Hofacker": {
        "key": "leah",
        "display": "Leah Hofacker",
        "email": "leah@liftedlifewithleah.com",
        "coach": KATIE,
    },
    "La Shara Davis (LaShara)": {
        "key": "lashara",
        "display": "LaShara Davis",
        "email": "",
        "coach": None,
    },
}


def main() -> None:
    clients_export = json.loads(CLIENTS_EXPORT.read_text())
    master = json.loads(MASTER_EXPORT.read_text())
    master_names = {
        exercise["name"]
        for program in master["programs"]
        for workout in program["workouts"]
        for exercise in workout["exercises"]
    }
    client_names = {
        exercise["name"]
        for client in clients_export["clients"]
        for workout in client["workouts"]
        for exercise in workout["exercises"]
    }

    lines = [
        "-- Load each client's real Trainerize program, phase, schedule, and nutrition baseline.",
        "-- Source: data/trainerize-clients-export.json",
        "-- Master programs from migration 006 stay in the library.",
        "",
        "alter table coaches alter column email drop not null;",
        "alter table clients alter column coach_id drop not null;",
        "alter table clients add column if not exists steps_goal integer;",
        "alter table clients add column if not exists body_fat_goal text not null default '';",
        "alter table clients add column if not exists trainerize_id integer;",
        "alter table programs add column if not exists program_kind text not null default 'master';",
        "alter table program_phases add column if not exists starts_on date;",
        "alter table program_phases add column if not exists ends_on date;",
        "alter table workout_exercises add column if not exists sets_label text not null default '';",
        "alter table workout_exercises add column if not exists rest_label text not null default '';",
        "",
        "create table if not exists program_calendar (",
        "  id uuid primary key default gen_random_uuid(),",
        "  program_id uuid not null references programs(id) on delete cascade,",
        "  weekday integer not null,",
        "  label text not null,",
        "  workout_name text,",
        "  unique (program_id, weekday)",
        ");",
        "",
        "create table if not exists trainer_accounts (",
        "  id uuid primary key default gen_random_uuid(),",
        "  scope text not null,",
        "  name text not null,",
        "  email text not null,",
        "  role text not null,",
        "  password_hash text,",
        "  unique (scope, email)",
        ");",
        "",
        "create table if not exists trainer_sessions (",
        "  id uuid primary key default gen_random_uuid(),",
        "  trainer_id uuid not null references trainer_accounts(id) on delete cascade,",
        "  token_hash text not null unique,",
        "  expires_at timestamptz not null,",
        "  created_at timestamptz not null default now()",
        ");",
        "",
        "update programs set program_kind = 'master' where scope = 'production';",
        "",
        "insert into coaches (id, scope, name, email, title, bio) values",
        f"  ({q(uid('coach:lashara'))}, 'production', 'LaShara Davis', 'lasharadaviscpt@gmail.com', 'Trainer', 'APF Wellness trainer.'),",
        f"  ({q(uid('coach:leah'))}, 'production', 'Leah Hofacker', 'leah.hofacker@gmail.com', 'Trainer', 'APF Wellness trainer.')",
        "on conflict (id) do nothing;",
        "",
        "insert into trainer_accounts (id, scope, name, email, role, password_hash) values",
        f"  ({q(uid('trainer:amy'))}, 'production', 'Amy Brantner', 'fitbodybyamy@gmail.com', 'Admin', null),",
        f"  ({q(uid('trainer:katie'))}, 'production', 'Katie Hornberger', 'katie@apfwellness.com', 'Admin', null),",
        f"  ({q(uid('trainer:lashara'))}, 'production', 'LaShara Davis', 'lasharadaviscpt@gmail.com', 'Trainer', null),",
        f"  ({q(uid('trainer:leah'))}, 'production', 'Leah Hofacker', 'leah.hofacker@gmail.com', 'Trainer', null);",
        "",
    ]

    for name in sorted(client_names - master_names):
        muscle, equipment = classify(name)
        lines.append(
            "insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url) values ("
            f"{q(uid(f'exercise:{name}'))}, 'production', {q(name)}, {q(muscle)}, {q(equipment)}, '', null);"
        )
    lines.append("")

    # Drop the previous test-client assignments and fabricated logs, then attach real custom programs.
    lines += [
        "update viewer_prefs set active_client_id = null;",
        "delete from clients;",
        "delete from programs where program_kind = 'client';",
        "",
    ]

    exercise_ids = {name: uid(f"exercise:{name}") for name in master_names | client_names}

    for client in clients_export["clients"]:
        meta = CLIENT_META[client["name"]]
        program = client["program"]
        start_text, end_text = [part.strip() for part in program["phase_dates"].split("-")]
        starts = parse_day(start_text)
        ends = parse_day(end_text)
        weeks = int(program["weeks"])
        week_now = current_week(starts, weeks)
        nutrition = client["nutrition"]
        calories = int(nutrition["calories"])
        protein = grams(nutrition["protein"])
        carbs = grams(nutrition["carbs"])
        fat = grams(nutrition["fat"])
        water = 100 if nutrition.get("water_goal") == "100 oz" else 0
        steps = nutrition.get("steps_goal")
        body_fat = ""
        for goal in nutrition.get("other_goals") or []:
            if "Body Fat" in goal:
                body_fat = goal
        notes = "\n".join(client.get("trainer_notes") or [])
        program_id = uid(f"client-program:{meta['key']}")
        phase_id = uid(f"client-phase:{meta['key']}")
        client_id = uid(f"client:{meta['key']}")
        schedule = SCHEDULES[client["name"]]
        workouts_by_name = {workout["name"]: workout for workout in client["workouts"]}

        lines.append(
            "insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, current_phase_id, program_kind) values ("
            f"{q(program_id)}, 'production', {q(program['name'])}, {q(program.get('dates') or '')}, "
            f"{sum(1 for label in schedule.values() if CALENDAR_WORKOUT.get(label, label) in workouts_by_name)}, {weeks}, 'studio', false, 0, 0, {q(phase_id)}, 'client');"
        )
        lines.append(
            "insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note, starts_on, ends_on) values ("
            f"{q(phase_id)}, {q(program_id)}, {q(program['phase'])}, 1, {weeks}, 1, {q(program['phase_dates'])}, {q(starts.isoformat())}, {q(ends.isoformat())});"
        )

        day_number_for = {}
        next_day = 1
        for weekday in range(1, 8):
            label = schedule.get(weekday)
            if not label:
                continue
            workout = workouts_by_name.get(CALENDAR_WORKOUT.get(label, label))
            lines.append(
                "insert into program_calendar (id, program_id, weekday, label, workout_name) values ("
                f"{q(uid(f'cal:{meta['key']}:{weekday}'))}, {q(program_id)}, {weekday}, {q(label)}, {q(workout['name'] if workout else None)});"
            )
            if workout:
                day_number_for[workout["name"]] = next_day
                next_day += 1

        # Workouts that exist on the plan but are not on this week's calendar stay in the program, unscheduled.
        for workout in client["workouts"]:
            if workout["name"] not in day_number_for:
                day_number_for[workout["name"]] = next_day
                next_day += 1

        weekday_for = {
            CALENDAR_WORKOUT.get(name, name): weekday
            for weekday, name in schedule.items()
            if CALENDAR_WORKOUT.get(name, name) in workouts_by_name
        }

        for week in range(1, weeks + 1):
            for workout in client["workouts"]:
                workout_id = uid(f"client-workout:{meta['key']}:{week}:{workout['name']}")
                weekday = weekday_for.get(workout["name"], 0)
                estimated = workout.get("estimated") or ""
                lines.append(
                    "insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction) values ("
                    f"{q(workout_id)}, {q(program_id)}, {q(phase_id)}, {week}, {day_number_for[workout['name']]}, {weekday}, {q(workout['name'])}, {q(estimated)}, null, {q(workout.get('instruction') or '')});"
                )
                for exercise in workout["exercises"]:
                    sets = set_count(exercise)
                    sets_label = "" if exercise.get("sets") is None else str(exercise.get("sets"))
                    rest_label = exercise.get("rest") or ""
                    lines.append(
                        "insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag, sets_label, rest_label) values ("
                        f"{q(uid(f'client-move:{meta['key']}:{week}:{workout['name']}:{exercise['order']}'))}, {q(workout_id)}, {q(exercise_ids[exercise['name']])}, "
                        f"{int(exercise['order'])}, false, {sets}, {q(exercise.get('target') or '')}, '', '', {rest_seconds(exercise.get('rest'))}, '', "
                        f"{q(exercise.get('group'))}, {q(sets_label)}, {q(rest_label)});"
                    )

        coach_sql = q(meta["coach"]) if meta["coach"] else "null"
        lines.append(
            "insert into clients (id, scope, name, email, coach_id, membership, program_id, status, calorie_target, protein_target, carb_target, fat_target, notes, start_date, current_week, water_target_oz, nutrition_notes, steps_goal, body_fat_goal, trainerize_id) values ("
            f"{q(client_id)}, 'production', {q(meta['display'])}, {q(meta['email'])}, {coach_sql}, 'coaching', {q(program_id)}, 'active', "
            f"{calories}, {protein}, {carbs}, {fat}, {q(notes)}, {q(starts.isoformat())}, {week_now}, {water}, '', "
            f"{q(steps)}, {q(body_fat)}, {int(client['client_id'])});"
        )
        scheduled_days = {
            weekday
            for weekday, label in schedule.items()
            if CALENDAR_WORKOUT.get(label, label) in workouts_by_name
        }
        for weekday in range(1, 8):
            day_type = "Training Day" if weekday in scheduled_days else "Rest Day"
            lines.append(
                "insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target) values ("
                f"{q(uid(f'client-target:{meta['key']}:{weekday}'))}, {q(client_id)}, {weekday}, {q(day_type)}, {calories}, {protein}, {carbs}, {fat});"
            )
        lines.append("")

    amy_id = uid("client:amy")
    lines.append(f"update viewer_prefs set active_client_id = {q(amy_id)};")
    lines.append("")
    OUT.write_text("\n".join(lines) + "\n")
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")
    print("new exercises", len(client_names - master_names))
    print("library", len(master_names | client_names))


if __name__ == "__main__":
    main()
