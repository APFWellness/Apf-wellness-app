#!/usr/bin/env python3
"""Build migrations/006_trainerize_programs.sql from the Trainerize export."""

from __future__ import annotations

import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXPORT = ROOT / "data" / "trainerize-programs-export.json"
OUT = ROOT / "migrations" / "006_trainerize_programs.sql"

AMY_COACH = "11111111-1111-4111-8111-000000000001"
KATIE_COACH = "11111111-1111-4111-8111-000000000002"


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


def phase_label(raw: object) -> str:
    text = str(raw or "").strip()
    if text.lower().startswith("phase"):
        return "Phase " + text.split()[-1]
    return f"Phase {text}"


def phase_number(raw: object) -> int:
    digits = "".join(ch for ch in str(raw) if ch.isdigit())
    return int(digits or "1")


def classify(name: str) -> tuple[str, str]:
    lower = name.lower()
    if any(word in lower for word in ("stretch", "mobility", "rotation", "windshield", "swing", "cat to cow", "90-90", "thread the needle", "hip switch", "wall slide", "wall angel", "dislocate")):
        muscle = "Mobility"
    elif any(word in lower for word in ("squat", "lunge", "leg press", "leg extension", "quad", "step", "cossack", "calf")):
        muscle = "Quads · Glutes"
    elif any(word in lower for word in ("deadlift", "rdl", "hinge", "curl", "nordic", "pull through", "hyperextension", "good morning")):
        muscle = "Hamstrings · Glutes"
    elif any(word in lower for word in ("hip thrust", "glute", "bridge", "kickback", "abduct", "kickout", "airplane", "band walk")):
        muscle = "Glutes"
    elif any(word in lower for word in ("press", "push", "fly", "chest", "tricep", "dip")):
        muscle = "Chest · Shoulders"
    elif any(word in lower for word in ("row", "pulldown", "chin", "pull", "lat")):
        muscle = "Back"
    elif any(word in lower for word in ("raise", "shoulder", "external rotation")):
        muscle = "Shoulders"
    elif any(word in lower for word in ("plank", "crunch", "dead bug", "hollow", "situp", "jackknife", "bird dog", "bear")):
        muscle = "Core"
    else:
        muscle = "Full body"

    if "barbell" in lower or "landmine" in lower:
        equipment = "Barbell"
    elif "dumbbell" in lower or lower.startswith("db ") or " db " in lower:
        equipment = "Dumbbell"
    elif "kettlebell" in lower:
        equipment = "Kettlebell"
    elif "cable" in lower:
        equipment = "Cable"
    elif "machine" in lower or "leg press" in lower or "lat machine" in lower:
        equipment = "Machine"
    elif "band" in lower or "superband" in lower:
        equipment = "Band"
    elif "suspension" in lower:
        equipment = "Suspension"
    elif "ball" in lower or "bosu" in lower:
        equipment = "Stability"
    elif "foam" in lower:
        equipment = "Foam roller"
    elif "box" in lower:
        equipment = "Box"
    else:
        equipment = "Bodyweight"
    return muscle, equipment


def cue_for(name: str) -> str:
    return f"Move with control on {name}. Keep the prescribed tempo and stop the set if form breaks."


def scheduled(program: dict) -> list[tuple[dict, int, int]]:
    workouts = list(program["workouts"])
    if "5x" in program["name"].lower():
        keys = ["lower1", "upper1", "lower2", "upper2", "lower3"]
        ordered = []
        for key in keys:
            match = next(w for w in workouts if key in w["name"].lower().replace(" ", ""))
            ordered.append(match)
        weekdays = [1, 2, 3, 4, 5]
    else:
        ordered = workouts
        weekdays = [1, 2, 4, 5]
    return [(workout, weekday, index) for index, (workout, weekday) in enumerate(zip(ordered, weekdays), start=1)]


CLIENTS = [
    {
        "key": "amy",
        "name": "Amy Brantner",
        "email": "amy.brantner@apfwellness.com",
        "coach": AMY_COACH,
        "program": "BBB Gym Full Body",
        "calories": 1850,
        "protein": 140,
        "carbs": 165,
        "fat": 58,
        "notes": "Testing BBB Gym Full Body Phase 11. Training days are Monday, Tuesday, Thursday, and Friday.",
        "nutrition_notes": "Keep protein at 140g. Training days sit near 1,850 kcal; rest days drop about 200 kcal and 40g carbs.",
        "water": 90,
        "start": "2026-11-10",
        "stats": [
            ("2026-12-01", 149.2, 28.6, 57.8),
            ("2026-12-08", 148.6, 28.3, 58.0),
            ("2026-12-15", 148.1, 28.1, 58.2),
        ],
        "weight_base": 45,
    },
    {
        "key": "katie",
        "name": "Katie Hornberger",
        "email": "katie.hornberger@apfwellness.com",
        "coach": KATIE_COACH,
        "program": "BBB Gym Program 5x plan",
        "calories": 1920,
        "protein": 145,
        "carbs": 175,
        "fat": 60,
        "notes": "Testing BBB Gym Program 5x plan Phase 19. Trains Monday through Friday.",
        "nutrition_notes": "Five training days. Hold protein at 145g and keep the weekend as rest-day targets.",
        "water": 96,
        "start": "2026-10-20",
        "stats": [
            ("2026-12-01", 141.8, 26.9, 56.4),
            ("2026-12-08", 141.4, 26.7, 56.6),
            ("2026-12-15", 140.9, 26.4, 56.9),
        ],
        "weight_base": 40,
    },
    {
        "key": "gregg",
        "name": "Gregg Brantner",
        "email": "gregg.brantner@apfwellness.com",
        "coach": AMY_COACH,
        "program": "BBB Gym Full Body",
        "calories": 2450,
        "protein": 180,
        "carbs": 240,
        "fat": 78,
        "notes": "Testing BBB Gym Full Body Phase 11 alongside Amy. Four studio sessions each week.",
        "nutrition_notes": "Training days target 2,450 kcal and 180g protein. Rest days stay higher-protein with fewer carbs.",
        "water": 110,
        "start": "2026-11-10",
        "stats": [
            ("2026-12-01", 198.4, 22.1, 86.2),
            ("2026-12-08", 197.6, 21.8, 86.6),
            ("2026-12-15", 197.1, 21.6, 86.9),
        ],
        "weight_base": 95,
    },
    {
        "key": "leah",
        "name": "Leah Hofacker",
        "email": "leah.hofacker@apfwellness.com",
        "coach": AMY_COACH,
        "program": "BBB Home 5x Plan",
        "calories": 1760,
        "protein": 130,
        "carbs": 155,
        "fat": 55,
        "notes": "Testing BBB Home 5x Plan Phase 19. Monday through Friday at home, with optional Saturday walking.",
        "nutrition_notes": "Home training days are Monday through Friday. Saturday walking is optional and still uses the rest-day target.",
        "water": 84,
        "start": "2026-11-24",
        "stats": [
            ("2026-12-01", 156.4, 31.2, 54.1),
            ("2026-12-08", 155.8, 30.9, 54.4),
            ("2026-12-15", 155.2, 30.6, 54.7),
        ],
        "weight_base": 25,
    },
    {
        "key": "lashara",
        "name": "LaShara",
        "email": "lashara@apfwellness.com",
        "coach": KATIE_COACH,
        "program": "BBB Home 4x Fullbody Program",
        "calories": 1710,
        "protein": 128,
        "carbs": 150,
        "fat": 54,
        "notes": "Testing BBB Home 4x Fullbody Program Phase 12. Trains Monday, Tuesday, Thursday, and Friday.",
        "nutrition_notes": "Four home sessions. Aim for 128g protein and a slightly lower rest-day calorie target.",
        "water": 80,
        "start": "2026-12-01",
        "stats": [
            ("2026-12-01", 162.0, 33.4, 52.8),
            ("2026-12-08", 161.3, 33.1, 53.0),
            ("2026-12-15", 160.8, 32.8, 53.3),
        ],
        "weight_base": 22,
    },
]

MEALS = {
    "amy": [
        ("Breakfast", "Greek yogurt berry bowl", 380, 32, 36, 10, "11111111-1111-4111-8111-000000013038"),
        ("Lunch", "APF chicken rice bowl", 520, 42, 48, 14, "11111111-1111-4111-8111-000000013037"),
        ("Dinner", "Salmon salad plate", 460, 36, 18, 24, "11111111-1111-4111-8111-000000013042"),
        ("Snacks", "Whey protein powder", 120, 24, 3, 1.5, "11111111-1111-4111-8111-000000013012"),
    ],
    "katie": [
        ("Breakfast", "Overnight oats", 410, 24, 52, 10, "11111111-1111-4111-8111-000000013044"),
        ("Lunch", "Turkey wrap", 490, 38, 42, 16, "11111111-1111-4111-8111-000000013045"),
        ("Dinner", "Turkey chili", 280, 28, 22, 8, "11111111-1111-4111-8111-000000013040"),
        ("Snacks", "Cottage cheese and berries", 290, 28, 24, 6, "11111111-1111-4111-8111-000000013043"),
    ],
    "gregg": [
        ("Breakfast", "Protein pancakes", 360, 28, 34, 9, "11111111-1111-4111-8111-000000013039"),
        ("Lunch", "APF chicken rice bowl", 520, 42, 48, 14, "11111111-1111-4111-8111-000000013037"),
        ("Dinner", "Lean ground beef 90%", 352, 40, 0, 20, "11111111-1111-4111-8111-000000013004"),
        ("Snacks", "Ready-to-drink protein shake", 160, 30, 5, 2.5, "11111111-1111-4111-8111-000000013013"),
    ],
    "leah": [
        ("Breakfast", "Egg white veggie scramble", 240, 28, 12, 8, "11111111-1111-4111-8111-000000013041"),
        ("Lunch", "Turkey chili", 280, 28, 22, 8, "11111111-1111-4111-8111-000000013040"),
        ("Dinner", "Salmon, cooked", 309, 33, 0, 18, "11111111-1111-4111-8111-000000013005"),
        ("Snacks", "Nonfat Greek yogurt", 100, 17, 6, 0.7, "11111111-1111-4111-8111-000000013010"),
    ],
    "lashara": [
        ("Breakfast", "Cottage cheese and berries", 290, 28, 24, 6, "11111111-1111-4111-8111-000000013043"),
        ("Lunch", "APF chicken rice bowl", 520, 42, 48, 14, "11111111-1111-4111-8111-000000013037"),
        ("Dinner", "Chicken breast, cooked", 248, 46.5, 0, 5.4, "11111111-1111-4111-8111-000000013001"),
        ("Snacks", "Apple", 95, 0.5, 25, 0.3, "11111111-1111-4111-8111-000000013024"),
    ],
}


def main() -> None:
    data = json.loads(EXPORT.read_text())
    programs = data["programs"]
    lines: list[str] = [
        "-- Replace placeholder sample programs and clients with APF's current Trainerize phases.",
        "-- Source: data/trainerize-programs-export.json",
        "",
        "alter table programs add column if not exists optional_saturday text not null default '';",
        "alter table programs add column if not exists current_phase_id uuid;",
        "",
        "create table if not exists program_phases (",
        "  id uuid primary key default gen_random_uuid(),",
        "  program_id uuid not null references programs(id) on delete cascade,",
        "  name text not null,",
        "  phase_number integer not null,",
        "  duration_weeks integer not null,",
        "  sort_order integer not null,",
        "  note text not null default ''",
        ");",
        "",
        "alter table workouts add column if not exists phase_id uuid references program_phases(id) on delete cascade;",
        "alter table workouts add column if not exists est_duration_min integer;",
        "alter table workouts add column if not exists instruction text not null default '';",
        "alter table workout_exercises add column if not exists group_tag text;",
        "",
        "create index if not exists program_phases_program_idx on program_phases (program_id, sort_order);",
        "create index if not exists workouts_phase_idx on workouts (phase_id, week_number, day_number);",
        "",
        "update viewer_prefs set active_client_id = null;",
        "delete from checkout_orders;",
        "delete from clients;",
        "delete from programs;",
        "delete from exercises;",
        "delete from coaches where scope = 'preview';",
        "delete from food_library where scope = 'preview';",
        "delete from media where scope = 'preview';",
        "",
    ]

    exercise_ids: dict[str, str] = {}
    for program in programs:
        for workout in program["workouts"]:
            for exercise in workout["exercises"]:
                exercise_ids.setdefault(exercise["name"], uid(f"exercise:{exercise['name']}"))

    for name, exercise_id in sorted(exercise_ids.items()):
        muscle, equipment = classify(name)
        lines.append(
            "insert into exercises (id, scope, name, muscle_group, equipment, cues, video_url) values ("
            f"{q(exercise_id)}, 'production', {q(name)}, {q(muscle)}, {q(equipment)}, {q(cue_for(name))}, null);"
        )
    lines.append("")

    program_ids: dict[str, str] = {}
    phase_ids: dict[str, str] = {}
    # workout key: program name, week, day_number -> id
    workout_ids: dict[tuple[str, int, int], str] = {}
    # first moves of previous-week workouts for set logs
    workout_moves: dict[tuple[str, int, int], list[tuple[str, int]]] = {}

    for program in programs:
        program_id = uid(f"program:{program['name']}")
        phase_id = uid(f"phase:{program['name']}:{program['phase_name']}")
        program_ids[program["name"]] = program_id
        phase_ids[program["name"]] = phase_id
        days = 5 if "5x" in program["name"].lower() else 4
        location = "home" if "home" in program["name"].lower() else "studio"
        saturday = "Optional walking" if program["name"] == "BBB Home 5x Plan" else ""
        duration = 4
        label = phase_label(program["phase_name"])
        number = phase_number(program["phase_name"])
        lines.append(
            "insert into programs (id, scope, name, description, days_per_week, duration_weeks, location, is_premade, price_monthly_cents, price_yearly_cents, optional_saturday, current_phase_id) values ("
            f"{q(program_id)}, 'production', {q(program['name'])}, {q(program.get('description') or '')}, {days}, {duration}, {q(location)}, true, 4900, 29900, {q(saturday)}, {q(phase_id)});"
        )
        lines.append(
            "insert into program_phases (id, program_id, name, phase_number, duration_weeks, sort_order, note) values ("
            f"{q(phase_id)}, {q(program_id)}, {q(label)}, {number}, {duration}, 1, {q(program.get('note') or '')});"
        )

        for week in range(1, duration + 1):
            for workout, weekday, day_number in scheduled(program):
                workout_id = uid(f"workout:{program['name']}:{week}:{day_number}")
                workout_ids[(program["name"], week, day_number)] = workout_id
                duration_min = workout.get("est_duration_min")
                focus = f"About {duration_min} min" if duration_min else ""
                lines.append(
                    "insert into workouts (id, program_id, phase_id, week_number, day_number, weekday, name, focus, est_duration_min, instruction) values ("
                    f"{q(workout_id)}, {q(program_id)}, {q(phase_id)}, {week}, {day_number}, {weekday}, {q(workout['name'])}, {q(focus)}, {q(duration_min)}, {q(workout.get('instruction') or '')});"
                )
                moves: list[tuple[str, int]] = []
                for exercise in workout["exercises"]:
                    move_id = uid(f"move:{program['name']}:{week}:{day_number}:{exercise['order']}")
                    group = exercise.get("group")
                    lines.append(
                        "insert into workout_exercises (id, workout_id, exercise_id, sort_order, is_finisher, sets, reps, target_load, target_rpe, rest_seconds, notes, group_tag) values ("
                        f"{q(move_id)}, {q(workout_id)}, {q(exercise_ids[exercise['name']])}, {int(exercise['order'])}, false, {int(exercise['sets'])}, {q(str(exercise['reps_or_time']))}, '', '', {int(exercise['rest_seconds'])}, '', {q(group)});"
                    )
                    moves.append((move_id, int(exercise["sets"])))
                workout_moves[(program["name"], week, day_number)] = moves
        lines.append("")

    for client in CLIENTS:
        client_id = uid(f"client:{client['key']}")
        program_id = program_ids[client["program"]]
        lines.append(
            "insert into clients (id, scope, name, email, coach_id, membership, program_id, status, calorie_target, protein_target, carb_target, fat_target, notes, start_date, current_week, water_target_oz, nutrition_notes) values ("
            f"{q(client_id)}, 'production', {q(client['name'])}, {q(client['email'])}, {q(client['coach'])}, 'coaching', {q(program_id)}, 'active', {client['calories']}, {client['protein']}, {client['carbs']}, {client['fat']}, {q(client['notes'])}, {q(client['start'])}, 2, {client['water']}, {q(client['nutrition_notes'])});"
        )
        training = {1, 2, 3, 4, 5} if "5x" in client["program"].lower() else {1, 2, 4, 5}
        for weekday in range(1, 8):
            is_training = weekday in training
            lines.append(
                "insert into client_day_targets (id, client_id, weekday, day_type, calorie_target, protein_target, carb_target, fat_target) values ("
                f"{q(uid(f'target:{client['key']}:{weekday}'))}, {q(client_id)}, {weekday}, {q('Training Day' if is_training else 'Rest Day')}, "
                f"{client['calories'] if is_training else client['calories'] - 200}, {client['protein']}, "
                f"{client['carbs'] if is_training else client['carbs'] - 40}, {client['fat']});"
            )
        habits = [
            f"{client['protein']}g protein",
            "8k steps",
            "Hit water target",
            "10 min mobility",
        ]
        for index, habit in enumerate(habits, start=1):
            habit_id = uid(f"habit:{client['key']}:{index}")
            lines.append(
                f"insert into habits (id, client_id, name, sort_order) values ({q(habit_id)}, {q(client_id)}, {q(habit)}, {index});"
            )
            for day, done in (("2026-12-20", True), ("2026-12-21", True), ("2026-12-22", index <= 2)):
                if done:
                    lines.append(
                        "insert into habit_logs (id, habit_id, client_id, logged_on, completed) values ("
                        f"{q(uid(f'habitlog:{client['key']}:{index}:{day}'))}, {q(habit_id)}, {q(client_id)}, {q(day)}, true);"
                    )
        for logged_on, weight, body_fat, muscle in client["stats"]:
            lines.append(
                "insert into body_stats (id, client_id, logged_on, weight, body_fat_pct, skeletal_muscle_mass, notes) values ("
                f"{q(uid(f'stat:{client['key']}:{logged_on}'))}, {q(client_id)}, {q(logged_on)}, {weight}, {body_fat}, {muscle}, 'InBody check-in');"
            )
        for day in ("2026-12-20", "2026-12-21", "2026-12-22"):
            for meal_index, (meal, food, calories, protein, carbs, fats, food_id) in enumerate(MEALS[client["key"]]):
                # Tuesday breakfast and lunch are logged; dinner stays open so the diary still has room to add food.
                if day == "2026-12-22" and meal in {"Dinner", "Snacks"}:
                    continue
                lines.append(
                    "insert into nutrition_logs (id, client_id, logged_on, meal_type, food_name, calories, protein, carbs, fats, serving_qty, serving_unit, servings, food_id) values ("
                    f"{q(uid(f'food:{client['key']}:{day}:{meal_index}'))}, {q(client_id)}, {q(day)}, {q(meal)}, {q(food)}, {calories}, {protein}, {carbs}, {fats}, 1, 'serving', 1, {q(food_id)});"
                )
            lines.append(
                "insert into water_logs (id, client_id, logged_on, ounces) values ("
                f"{q(uid(f'water:{client['key']}:{day}'))}, {q(client_id)}, {q(day)}, {48 if day != '2026-12-22' else 32});"
            )

        # Previous Tuesday session, plus this week's Monday session, so previous stats and roster compliance are real.
        sessions = [
            ("prev", 1, 2, "2026-12-15T18:10:00-08:00", "2026-12-15T19:05:00-08:00"),
            ("mon", 2, 1, "2026-12-21T07:15:00-08:00", "2026-12-21T08:10:00-08:00"),
        ]
        for tag, week, day_number, started, completed in sessions:
            workout_id = workout_ids[(client["program"], week, day_number)]
            session_id = uid(f"session:{client['key']}:{tag}")
            lines.append(
                "insert into workout_sessions (id, client_id, workout_id, started_at, completed_at, status) values ("
                f"{q(session_id)}, {q(client_id)}, {q(workout_id)}, {q(started)}, {q(completed)}, 'completed');"
            )
            for move_index, (move_id, sets) in enumerate(workout_moves[(client["program"], week, day_number)][:3]):
                for set_number in range(1, sets + 1):
                    weight = client["weight_base"] + move_index * 10 + (set_number - 1) * 5
                    reps = 10 - (set_number - 1)
                    lines.append(
                        "insert into set_logs (id, session_id, workout_exercise_id, set_number, weight, reps, completed) values ("
                        f"{q(uid(f'set:{client['key']}:{tag}:{move_index}:{set_number}'))}, {q(session_id)}, {q(move_id)}, {set_number}, {weight}, {max(reps, 6)}, true);"
                    )

        coach_name = "Amy Brantner" if client["coach"] == AMY_COACH else "Katie Hornberger"
        lines.append(
            "insert into messages (id, client_id, coach_id, sender_role, sender_name, body, created_at, read_at) values ("
            f"{q(uid(f'msg:{client['key']}:coach'))}, {q(client_id)}, {q(client['coach'])}, 'coach', {q(coach_name)}, "
            f"{q('Your current phase is loaded. Log today\'s session and keep protein on track.')}, '2026-12-21T16:00:00-08:00', '2026-12-21T16:20:00-08:00');"
        )
        lines.append(
            "insert into messages (id, client_id, coach_id, sender_role, sender_name, body, created_at) values ("
            f"{q(uid(f'msg:{client['key']}:client'))}, {q(client_id)}, {q(client['coach'])}, 'client', {q(client['name'])}, "
            f"{q('Monday session is done. I will log today after training.')}, '2026-12-22T08:40:00-08:00');"
        )
        lines.append("")

    amy_id = uid("client:amy")
    lines.append(f"update viewer_prefs set active_client_id = {q(amy_id)};")
    lines.append("")

    OUT.write_text("\n".join(lines) + "\n")
    print(f"wrote {OUT} ({OUT.stat().st_size} bytes)")
    print(f"exercises {len(exercise_ids)}")
    print(f"programs {len(program_ids)}")


if __name__ == "__main__":
    main()
