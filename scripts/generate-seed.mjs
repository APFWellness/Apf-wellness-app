import { writeFile } from "node:fs/promises";

function id(n) {
  return `11111111-1111-4111-8111-${String(n).padStart(12, "0")}`;
}

function q(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "true" : "false";
  return `'${String(value).replace(/'/g, "''")}'`;
}

const lines = [];
function insert(table, cols, rows) {
  for (const row of rows) {
    lines.push(
      `insert into ${table} (${cols.join(", ")}) values (${row.map(q).join(", ")});`,
    );
  }
}

const coaches = [
  {
    id: id(1),
    name: "Amy Brantner",
    email: "amy@apfwellness.com",
    title: "Co-owner · Strength & nutrition coach",
    bio: "Certified fitness trainer, nutrition specialist, and glute specialist. Coaches women through sustainable fat loss, strength, and confidence.",
  },
  {
    id: id(2),
    name: "Katie Hornberger",
    email: "katie@apfwellness.com",
    title: "Co-owner · Strength coach",
    bio: "Certified fitness trainer focused on habit change, clean eating, and helping women show up stronger every day.",
  },
];

const exercises = [
  ["Back Squat", "Quads · Glutes", "Barbell", "Brace your ribs down, sit between your heels, and drive the floor away. Keep the bar stacked over mid-foot."],
  ["Goblet Squat", "Quads · Glutes", "Dumbbell", "Hold the bell close to your chest, elbows inside the knees, and stand tall without letting the heels lift."],
  ["Romanian Deadlift", "Hamstrings · Glutes", "Barbell", "Soft knees, hips travel back, bar stays close to the legs. Stop when the hamstrings load, then squeeze the glutes to stand."],
  ["Conventional Deadlift", "Posterior chain", "Barbell", "Wedge into the bar, push the floor away, and keep the bar against the legs. Lock out with glutes, not a lean-back."],
  ["Hip Thrust", "Glutes", "Barbell", "Chin tucked, ribs down, drive through the heels until the hips are level. Pause and squeeze at the top."],
  ["Walking Lunge", "Quads · Glutes", "Dumbbell", "Take a long step, drop the back knee toward the floor, and keep the front heel planted as you stand."],
  ["Bench Press", "Chest · Triceps", "Barbell", "Shoulder blades pinned, feet planted, lower the bar to the lower chest and press up and slightly back."],
  ["Dumbbell Bench Press", "Chest · Triceps", "Dumbbell", "Wrists stacked over elbows, lower with control, and press the bells up without clanging them together."],
  ["Overhead Press", "Shoulders", "Barbell", "Glutes tight, ribs down, press the bar in a straight line and finish with the biceps by the ears."],
  ["Bent-Over Row", "Back", "Barbell", "Hinge to about 45 degrees, pull the bar to the lower ribs, and pause without shrugging."],
  ["Lat Pulldown", "Back", "Cable", "Sit tall, pull the bar to the upper chest, and lead with the elbows rather than the hands."],
  ["Push-Up", "Chest · Core", "Bodyweight", "Hands under shoulders, body in one line, lower the chest between the hands and press the floor away."],
  ["Glute Bridge", "Glutes", "Bodyweight", "Feet close to the hips, press through the heels, and finish with a full glute squeeze without over-arching."],
  ["Farmer Carry", "Grip · Core", "Dumbbell", "Stand tall, ribs stacked, and walk with quiet feet. Do not lean or let the bells swing."],
  ["Plank", "Core", "Bodyweight", "Elbows under shoulders, glutes on, and breathe while keeping the hips from sagging or piking."],
].map((row, i) => ({
  id: id(100 + i),
  name: row[0],
  muscle_group: row[1],
  equipment: row[2],
  cues: row[3],
  video_url: null,
}));

const ex = Object.fromEntries(exercises.map((e) => [e.name, e.id]));

const programs = [
  {
    id: id(200),
    name: "BBB Full Body (4 Days/Week)",
    description:
      "A studio full-body strength plan with week-by-week progression. Four coached sessions that build lower-body power, upper-body strength, and confident barbell work.",
    days_per_week: 4,
    location: "studio",
  },
  {
    id: id(201),
    name: "BBB Home Full Body (4 Days/Week)",
    description:
      "The same APF full-body rhythm, written for home training with dumbbells and bodyweight. Four sessions a week with clear loads, rest, and finishers.",
    days_per_week: 4,
    location: "home",
  },
  {
    id: id(202),
    name: "BBB 5-Day Strength",
    description:
      "Five focused strength days for clients ready to train squat, press, hinge, pull, and a full-body strength day with progressive loading.",
    days_per_week: 5,
    location: "studio",
  },
];

const clients = [
  {
    id: id(300),
    name: "Sarah Mitchell",
    email: "sarah.mitchell@example.com",
    coach_id: coaches[0].id,
    membership: "coaching",
    program_id: programs[0].id,
    calorie_target: 1750,
    protein_target: 130,
    carb_target: 150,
    fat_target: 55,
    notes: "Building strength after a long break. Prefers morning sessions.",
    start_date: "2026-11-03",
    current_week: 3,
  },
  {
    id: id(301),
    name: "Jennifer Walsh",
    email: "jennifer.walsh@example.com",
    coach_id: coaches[1].id,
    membership: "coaching",
    program_id: programs[2].id,
    calorie_target: 1900,
    protein_target: 140,
    carb_target: 175,
    fat_target: 60,
    notes: "Training for a first powerlifting meet in the spring.",
    start_date: "2026-10-12",
    current_week: 4,
  },
  {
    id: id(302),
    name: "Michelle Torres",
    email: "michelle.torres@example.com",
    coach_id: coaches[0].id,
    membership: "coaching",
    program_id: programs[1].id,
    calorie_target: 1650,
    protein_target: 120,
    carb_target: 140,
    fat_target: 52,
    notes: "Home program while traveling for work two weeks a month.",
    start_date: "2026-11-17",
    current_week: 2,
  },
  {
    id: id(303),
    name: "Rachel Kim",
    email: "rachel.kim@example.com",
    coach_id: coaches[1].id,
    membership: "premade",
    program_id: programs[0].id,
    calorie_target: 1800,
    protein_target: 125,
    carb_target: 160,
    fat_target: 55,
    notes: "Premade program member. Checks in monthly.",
    start_date: "2026-12-01",
    current_week: 2,
  },
  {
    id: id(304),
    name: "Lauren Bennett",
    email: "lauren.bennett@example.com",
    coach_id: coaches[1].id,
    membership: "coaching",
    program_id: programs[0].id,
    calorie_target: 1700,
    protein_target: 125,
    carb_target: 145,
    fat_target: 54,
    notes: "New coaching client. Focus on consistency and protein.",
    start_date: "2026-12-08",
    current_week: 1,
  },
];

const weeks4 = [
  { sets: 3, reps: "10", rpe: "7", rest: 90, load: "Moderate" },
  { sets: 3, reps: "8", rpe: "7.5", rest: 90, load: "Challenging" },
  { sets: 4, reps: "8", rpe: "8", rest: 75, load: "Heavy" },
  { sets: 4, reps: "6", rpe: "8.5", rest: 120, load: "Heavy" },
];

const weeks5Main = [
  { sets: 4, reps: "6", rpe: "7", rest: 150, load: "Moderate" },
  { sets: 4, reps: "5", rpe: "8", rest: 150, load: "Challenging" },
  { sets: 5, reps: "4", rpe: "8.5", rest: 180, load: "Heavy" },
  { sets: 5, reps: "3", rpe: "9", rest: 180, load: "Heavy" },
];

const studioDays = [
  {
    name: "Lower Power",
    focus: "Squat, hinge, and glute strength",
    weekday: 1,
    moves: ["Back Squat", "Romanian Deadlift", "Walking Lunge", "Hip Thrust"],
    finishers: [
      ["Glute Bridge", 3, "15"],
      ["Plank", 3, "40s"],
    ],
  },
  {
    name: "Upper Power",
    focus: "Press and pull strength",
    weekday: 2,
    moves: ["Bench Press", "Bent-Over Row", "Overhead Press", "Lat Pulldown"],
    finishers: [
      ["Push-Up", 3, "10"],
      ["Farmer Carry", 3, "40m"],
    ],
  },
  {
    name: "Lower Hypertrophy",
    focus: "Glute and leg volume",
    weekday: 4,
    moves: ["Goblet Squat", "Hip Thrust", "Romanian Deadlift", "Walking Lunge"],
    finishers: [
      ["Glute Bridge", 3, "20"],
      ["Plank", 3, "45s"],
    ],
  },
  {
    name: "Upper Hypertrophy",
    focus: "Upper-body volume and posture",
    weekday: 5,
    moves: ["Dumbbell Bench Press", "Bent-Over Row", "Overhead Press", "Lat Pulldown"],
    finishers: [
      ["Push-Up", 3, "12"],
      ["Farmer Carry", 3, "40m"],
    ],
  },
];

const homeDays = [
  {
    name: "Lower Strength",
    focus: "Home squat and hinge",
    weekday: 1,
    moves: ["Goblet Squat", "Romanian Deadlift", "Walking Lunge", "Glute Bridge"],
    finishers: [
      ["Glute Bridge", 3, "15"],
      ["Plank", 3, "40s"],
    ],
  },
  {
    name: "Upper Strength",
    focus: "Home press and pull",
    weekday: 2,
    moves: ["Dumbbell Bench Press", "Bent-Over Row", "Overhead Press", "Push-Up"],
    finishers: [
      ["Push-Up", 3, "8"],
      ["Farmer Carry", 3, "30m"],
    ],
  },
  {
    name: "Lower Volume",
    focus: "Single-leg and glute work",
    weekday: 4,
    moves: ["Walking Lunge", "Goblet Squat", "Romanian Deadlift", "Glute Bridge"],
    finishers: [
      ["Glute Bridge", 3, "20"],
      ["Plank", 3, "45s"],
    ],
  },
  {
    name: "Upper Volume",
    focus: "Shoulders, back, and arms",
    weekday: 5,
    moves: ["Overhead Press", "Bent-Over Row", "Dumbbell Bench Press", "Push-Up"],
    finishers: [
      ["Push-Up", 2, "12"],
      ["Farmer Carry", 3, "30m"],
    ],
  },
];

const strengthDays = [
  {
    name: "Squat Strength",
    focus: "Back squat emphasis",
    weekday: 1,
    main: ["Back Squat"],
    accessories: ["Walking Lunge", "Hip Thrust"],
    finishers: [["Plank", 3, "40s"]],
  },
  {
    name: "Bench Strength",
    focus: "Horizontal press",
    weekday: 2,
    main: ["Bench Press"],
    accessories: ["Dumbbell Bench Press", "Bent-Over Row"],
    finishers: [["Push-Up", 3, "10"]],
  },
  {
    name: "Hinge Strength",
    focus: "Deadlift emphasis",
    weekday: 3,
    main: ["Conventional Deadlift"],
    accessories: ["Romanian Deadlift", "Hip Thrust"],
    finishers: [["Farmer Carry", 3, "40m"]],
  },
  {
    name: "Press Strength",
    focus: "Overhead strength",
    weekday: 4,
    main: ["Overhead Press"],
    accessories: ["Lat Pulldown", "Push-Up"],
    finishers: [["Plank", 3, "45s"]],
  },
  {
    name: "Full Body Strength",
    focus: "Compound strength mix",
    weekday: 5,
    main: ["Back Squat", "Bench Press"],
    accessories: ["Bent-Over Row", "Walking Lunge"],
    finishers: [
      ["Glute Bridge", 3, "15"],
      ["Farmer Carry", 2, "40m"],
    ],
  },
];

let workoutSeq = 400;
let weSeq = 1000;
const workouts = [];
const workoutExercises = [];

function addWorkout(programId, week, dayNumber, spec, prescription, accessoryRx) {
  const workoutId = id(workoutSeq++);
  workouts.push({
    id: workoutId,
    program_id: programId,
    week_number: week,
    day_number: dayNumber,
    weekday: spec.weekday,
    name: spec.name,
    focus: spec.focus,
  });
  let order = 1;
  const mains = spec.moves ?? spec.main ?? [];
  for (const name of mains) {
    workoutExercises.push({
      id: id(weSeq++),
      workout_id: workoutId,
      exercise_id: ex[name],
      sort_order: order++,
      is_finisher: false,
      sets: prescription.sets,
      reps: prescription.reps,
      target_load: prescription.load,
      target_rpe: prescription.rpe,
      rest_seconds: prescription.rest,
      notes: "",
    });
  }
  for (const name of spec.accessories ?? []) {
    const rx = accessoryRx ?? { sets: 3, reps: "10", rpe: "7", rest: 60, load: "Moderate" };
    workoutExercises.push({
      id: id(weSeq++),
      workout_id: workoutId,
      exercise_id: ex[name],
      sort_order: order++,
      is_finisher: false,
      sets: rx.sets,
      reps: rx.reps,
      target_load: rx.load,
      target_rpe: rx.rpe,
      rest_seconds: rx.rest,
      notes: "",
    });
  }
  for (const [name, sets, reps] of spec.finishers) {
    workoutExercises.push({
      id: id(weSeq++),
      workout_id: workoutId,
      exercise_id: ex[name],
      sort_order: order++,
      is_finisher: true,
      sets,
      reps,
      target_load: "Bodyweight",
      target_rpe: "",
      rest_seconds: 0,
      notes: "",
    });
  }
  return workoutId;
}

for (let week = 1; week <= 4; week++) {
  studioDays.forEach((day, i) => addWorkout(programs[0].id, week, i + 1, day, weeks4[week - 1]));
  homeDays.forEach((day, i) => addWorkout(programs[1].id, week, i + 1, day, weeks4[week - 1]));
  strengthDays.forEach((day, i) =>
    addWorkout(programs[2].id, week, i + 1, day, weeks5Main[week - 1], {
      sets: 3,
      reps: week < 3 ? "10" : "8",
      rpe: "7.5",
      rest: 60,
      load: "Moderate",
    }),
  );
}

const habits = [];
const habitNames = ["100g+ protein", "8k steps", "Hydration", "Mobility"];
let habitSeq = 5000;
for (const client of clients) {
  habitNames.forEach((name, i) => {
    habits.push({ id: id(habitSeq++), client_id: client.id, name, sort_order: i + 1 });
  });
}

const habitLogs = [];
let habitLogSeq = 6000;
const recentDays = ["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"];
for (const habit of habits) {
  recentDays.forEach((day, i) => {
    const clientIndex = clients.findIndex((c) => c.id === habit.client_id);
    const miss = (clientIndex + i + habit.sort_order) % 5 === 0;
    if (!miss || day === "2026-12-22") {
      if (day === "2026-12-22" && habit.sort_order > 2 && clientIndex > 1) return;
      habitLogs.push({
        id: id(habitLogSeq++),
        habit_id: habit.id,
        client_id: habit.client_id,
        logged_on: day,
        completed: true,
      });
    }
  });
}

const foodsByClient = {
  [clients[0].id]: [
    ["Breakfast", "Greek yogurt bowl", 380, 32, 36, 10],
    ["Lunch", "Chicken rice bowl", 520, 42, 48, 14],
    ["Snacks", "Protein shake", 180, 30, 8, 3],
  ],
  [clients[1].id]: [
    ["Breakfast", "Egg white scramble", 340, 34, 18, 12],
    ["Lunch", "Turkey wrap", 490, 38, 42, 16],
  ],
  [clients[2].id]: [
    ["Breakfast", "Cottage cheese and berries", 290, 28, 24, 6],
    ["Lunch", "Salmon salad", 460, 36, 18, 24],
    ["Dinner", "Turkey chili", 510, 40, 38, 16],
  ],
  [clients[3].id]: [["Breakfast", "Overnight oats", 410, 24, 52, 10]],
  [clients[4].id]: [
    ["Breakfast", "Protein pancakes", 360, 28, 34, 9],
    ["Snacks", "Apple and cheese", 210, 10, 22, 9],
  ],
};

const nutrition = [];
let foodSeq = 7000;
for (const [clientId, meals] of Object.entries(foodsByClient)) {
  for (const day of ["2026-12-20", "2026-12-21", "2026-12-22"]) {
    for (const meal of meals) {
      nutrition.push({
        id: id(foodSeq++),
        client_id: clientId,
        logged_on: day,
        meal_type: meal[0],
        food_name: meal[1],
        calories: meal[2],
        protein: meal[3],
        carbs: meal[4],
        fats: meal[5],
      });
    }
  }
}

const savedFoods = [];
let savedSeq = 8000;
for (const client of clients) {
  [
    ["Greek yogurt bowl", 380, 32, 36, 10],
    ["Chicken rice bowl", 520, 42, 48, 14],
    ["Protein shake", 180, 30, 8, 3],
    ["Salmon salad", 460, 36, 18, 24],
  ].forEach((food) => {
    savedFoods.push({
      id: id(savedSeq++),
      client_id: client.id,
      food_name: food[0],
      calories: food[1],
      protein: food[2],
      carbs: food[3],
      fats: food[4],
    });
  });
}

const stats = [];
let statSeq = 9000;
const statSeries = {
  [clients[0].id]: [
    ["2026-11-10", 168.4, 32.1, 58.2],
    ["2026-11-24", 166.8, 31.2, 58.8],
    ["2026-12-08", 165.1, 30.4, 59.4],
    ["2026-12-22", 163.9, 29.6, 60.1],
  ],
  [clients[1].id]: [
    ["2026-11-10", 154.2, 27.4, 61.0],
    ["2026-11-24", 153.6, 26.8, 61.6],
    ["2026-12-08", 152.9, 26.1, 62.2],
    ["2026-12-22", 152.4, 25.7, 62.8],
  ],
  [clients[2].id]: [
    ["2026-11-17", 172.0, 34.8, 55.4],
    ["2026-12-01", 170.6, 33.9, 55.9],
    ["2026-12-15", 169.2, 33.1, 56.5],
    ["2026-12-22", 168.7, 32.8, 56.8],
  ],
  [clients[3].id]: [
    ["2026-12-01", 149.8, 29.2, 57.1],
    ["2026-12-15", 148.9, 28.6, 57.6],
    ["2026-12-22", 148.4, 28.3, 57.9],
  ],
  [clients[4].id]: [
    ["2026-12-08", 161.5, 31.8, 56.0],
    ["2026-12-15", 160.8, 31.3, 56.4],
    ["2026-12-22", 160.1, 30.9, 56.8],
  ],
};
for (const [clientId, rows] of Object.entries(statSeries)) {
  for (const row of rows) {
    stats.push({
      id: id(statSeq++),
      client_id: clientId,
      logged_on: row[0],
      weight: row[1],
      body_fat_pct: row[2],
      skeletal_muscle_mass: row[3],
      notes: "InBody check-in",
    });
  }
}

const messages = [];
let msgSeq = 10000;
const threads = [
  [clients[0], coaches[0], [
    ["coach", "Sarah, your squat depth looked strong last session. Keep the same stance today."],
    ["client", "Thank you. The rest timer helped me stay honest between sets."],
    ["coach", "Love that. Hit 100g protein before dinner and send me a note after Lower Hypertrophy."],
  ]],
  [clients[1], coaches[1], [
    ["coach", "Jennifer, week 4 is a heavier strength week. Leave one clean rep in the tank on squats."],
    ["client", "Got it. Bench felt smoother after the warm-up sets."],
  ]],
  [clients[2], coaches[0], [
    ["coach", "Michelle, the home plan is ready for this week. Dumbbells are enough for every main lift."],
    ["client", "Perfect. I logged lunch and hit my steps yesterday."],
  ]],
  [clients[3], coaches[1], [
    ["coach", "Rachel, welcome to the premade BBB Full Body plan. Message anytime if a cue is unclear."],
    ["client", "Thanks Katie. Starting Day 2 today."],
  ]],
  [clients[4], coaches[1], [
    ["coach", "Lauren, proud of you for week one. Check the habit boxes even on rest days."],
    ["client", "Will do. Protein is the habit I want to lock in first."],
  ]],
];
for (const [client, coach, thread] of threads) {
  thread.forEach((item, i) => {
    messages.push({
      id: id(msgSeq++),
      client_id: client.id,
      coach_id: coach.id,
      sender_role: item[0],
      sender_name: item[0] === "coach" ? coach.name : client.name,
      body: item[1],
      created_at: `2026-12-${String(18 + i).padStart(2, "0")}T1${i}:15:00Z`,
    });
  });
}

// Previous completed sessions so the workout player can show last-session loads.
const sessions = [];
const setLogs = [];
let sessionSeq = 11000;
let setSeq = 12000;
function previousWorkout(programId, week, day) {
  return workouts.find(
    (w) => w.program_id === programId && w.week_number === week && w.day_number === day,
  );
}
const history = [
  [clients[0], 2, 2, [["Bench Press", 95], ["Bent-Over Row", 75], ["Overhead Press", 55], ["Lat Pulldown", 70]]],
  [clients[1], 3, 2, [["Bench Press", 105], ["Dumbbell Bench Press", 35], ["Bent-Over Row", 85]]],
  [clients[2], 1, 2, [["Dumbbell Bench Press", 25], ["Bent-Over Row", 30], ["Overhead Press", 20], ["Push-Up", 0]]],
  [clients[3], 1, 2, [["Bench Press", 65], ["Bent-Over Row", 55], ["Overhead Press", 40], ["Lat Pulldown", 50]]],
  [clients[4], 1, 1, [["Back Squat", 75], ["Romanian Deadlift", 85], ["Walking Lunge", 20], ["Hip Thrust", 95]]],
];
for (const [client, week, day, loads] of history) {
  const workout = previousWorkout(client.program_id, week, day);
  if (!workout) continue;
  const sessionId = id(sessionSeq++);
  sessions.push({
    id: sessionId,
    client_id: client.id,
    workout_id: workout.id,
    started_at: "2026-12-16T16:00:00Z",
    completed_at: "2026-12-16T17:05:00Z",
    status: "completed",
  });
  const moves = workoutExercises.filter((we) => we.workout_id === workout.id && !we.is_finisher);
  for (const move of moves) {
    const exercise = exercises.find((e) => e.id === move.exercise_id);
    const load = loads.find((row) => row[0] === exercise.name)?.[1] ?? 40;
    for (let set = 1; set <= move.sets; set++) {
      setLogs.push({
        id: id(setSeq++),
        session_id: sessionId,
        workout_exercise_id: move.id,
        set_number: set,
        weight: load,
        reps: Number.parseInt(move.reps, 10) || 8,
        completed: true,
      });
    }
  }
}

lines.push("-- APF Wellness sample data for the production scope.");
insert(
  "coaches",
  ["id", "scope", "name", "email", "title", "bio"],
  coaches.map((c) => [c.id, "production", c.name, c.email, c.title, c.bio]),
);
insert(
  "programs",
  ["id", "scope", "name", "description", "days_per_week", "duration_weeks", "location", "is_premade", "price_monthly_cents", "price_yearly_cents"],
  programs.map((p) => [p.id, "production", p.name, p.description, p.days_per_week, 4, p.location, true, 4900, 29900]),
);
insert(
  "exercises",
  ["id", "scope", "name", "muscle_group", "equipment", "cues", "video_url"],
  exercises.map((e) => [e.id, "production", e.name, e.muscle_group, e.equipment, e.cues, e.video_url]),
);
insert(
  "clients",
  ["id", "scope", "name", "email", "coach_id", "membership", "program_id", "status", "calorie_target", "protein_target", "carb_target", "fat_target", "notes", "start_date", "current_week"],
  clients.map((c) => [c.id, "production", c.name, c.email, c.coach_id, c.membership, c.program_id, "active", c.calorie_target, c.protein_target, c.carb_target, c.fat_target, c.notes, c.start_date, c.current_week]),
);
insert(
  "workouts",
  ["id", "program_id", "week_number", "day_number", "weekday", "name", "focus"],
  workouts.map((w) => [w.id, w.program_id, w.week_number, w.day_number, w.weekday, w.name, w.focus]),
);
insert(
  "workout_exercises",
  ["id", "workout_id", "exercise_id", "sort_order", "is_finisher", "sets", "reps", "target_load", "target_rpe", "rest_seconds", "notes"],
  workoutExercises.map((w) => [w.id, w.workout_id, w.exercise_id, w.sort_order, w.is_finisher, w.sets, w.reps, w.target_load, w.target_rpe, w.rest_seconds, w.notes]),
);
insert(
  "habits",
  ["id", "client_id", "name", "sort_order"],
  habits.map((h) => [h.id, h.client_id, h.name, h.sort_order]),
);
insert(
  "habit_logs",
  ["id", "habit_id", "client_id", "logged_on", "completed"],
  habitLogs.map((h) => [h.id, h.habit_id, h.client_id, h.logged_on, h.completed]),
);
insert(
  "nutrition_logs",
  ["id", "client_id", "logged_on", "meal_type", "food_name", "calories", "protein", "carbs", "fats"],
  nutrition.map((n) => [n.id, n.client_id, n.logged_on, n.meal_type, n.food_name, n.calories, n.protein, n.carbs, n.fats]),
);
insert(
  "saved_foods",
  ["id", "client_id", "food_name", "calories", "protein", "carbs", "fats"],
  savedFoods.map((n) => [n.id, n.client_id, n.food_name, n.calories, n.protein, n.carbs, n.fats]),
);
insert(
  "body_stats",
  ["id", "client_id", "logged_on", "weight", "body_fat_pct", "skeletal_muscle_mass", "notes"],
  stats.map((s) => [s.id, s.client_id, s.logged_on, s.weight, s.body_fat_pct, s.skeletal_muscle_mass, s.notes]),
);
insert(
  "messages",
  ["id", "client_id", "coach_id", "sender_role", "sender_name", "body", "created_at"],
  messages.map((m) => [m.id, m.client_id, m.coach_id, m.sender_role, m.sender_name, m.body, m.created_at]),
);
insert(
  "workout_sessions",
  ["id", "client_id", "workout_id", "started_at", "completed_at", "status"],
  sessions.map((s) => [s.id, s.client_id, s.workout_id, s.started_at, s.completed_at, s.status]),
);
insert(
  "set_logs",
  ["id", "session_id", "workout_exercise_id", "set_number", "weight", "reps", "completed"],
  setLogs.map((s) => [s.id, s.session_id, s.workout_exercise_id, s.set_number, s.weight, s.reps, s.completed]),
);

await writeFile("migrations/002_seed.sql", `${lines.join("\n")}\n`);
console.log(`wrote ${lines.length} seed statements`);
