import type { ExerciseEquipment, Level, MuscleGroup } from "./types";

export interface ExerciseSeed {
  slug: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: ExerciseEquipment;
  level: Level;
  works: string;
  steps: string[];
  alternatives: string[];
  /** suggested starting load in kg for an intermediate lifter; null = bodyweight / timed */
  baseKg: number | null;
  /** true when the prescription is in seconds instead of reps */
  timed?: boolean;
}

// [slug, name, muscle, equipment, level, works, baseKg, alternatives, steps, timed?]
type Row = [string, string, MuscleGroup, ExerciseEquipment, Level, string, number | null, string[], string[], boolean?];

const rows: Row[] = [
  // ---------- Legs ----------
  ["back-squat", "Barbell Back Squat", "Legs", "Barbell", "Intermediate", "quads, glutes, adductors, core", 70, ["goblet-squat", "leg-press"],
    ["Set the bar on your upper back, feet shoulder width, toes slightly out.", "Brace your core and take a deep breath before each rep.", "Sit down and back until your hips are just below your knees.", "Drive up through the whole foot, keeping your chest tall."]],
  ["front-squat", "Front Squat", "Legs", "Barbell", "Advanced", "quads, glutes, upper back", 55, ["goblet-squat", "back-squat"],
    ["Rest the bar on your front delts with elbows high.", "Keep your torso upright as you sit straight down.", "Reach depth without letting your elbows drop.", "Stand up, leading with your chest."]],
  ["goblet-squat", "Goblet Squat", "Legs", "Dumbbells", "Beginner", "quads, glutes, core", 20, ["bodyweight-squat", "back-squat"],
    ["Hold one dumbbell vertically against your chest.", "Feet a little wider than hips, toes out.", "Squat down between your knees, elbows inside the knees.", "Push the floor away to stand up."]],
  ["bodyweight-squat", "Bodyweight Squat", "Legs", "Bodyweight", "Beginner", "quads, glutes", null, ["goblet-squat", "split-squat"],
    ["Stand with feet shoulder width, arms forward.", "Sit back and down as low as you can control.", "Keep your heels on the floor.", "Stand up and squeeze your glutes at the top."]],
  ["romanian-deadlift", "Romanian Deadlift", "Legs", "Barbell", "Intermediate", "hamstrings, glutes, lower back", 60, ["db-romanian-deadlift", "good-morning"],
    ["Hold the bar at hip height, soft knees.", "Push your hips back, sliding the bar down your thighs.", "Stop when you feel a strong hamstring stretch.", "Drive your hips forward to stand tall."]],
  ["db-romanian-deadlift", "Dumbbell Romanian Deadlift", "Legs", "Dumbbells", "Beginner", "hamstrings, glutes", 18, ["romanian-deadlift", "single-leg-rdl"],
    ["Hold a dumbbell in each hand in front of your thighs.", "Hinge at the hips with a flat back.", "Lower until the dumbbells pass your knees.", "Squeeze your glutes to come back up."]],
  ["deadlift", "Conventional Deadlift", "Legs", "Barbell", "Intermediate", "hamstrings, glutes, back, grip", 90, ["romanian-deadlift", "kb-swing"],
    ["Stand with mid-foot under the bar, grip just outside your legs.", "Pull your shoulders back and take the slack out of the bar.", "Push the floor away, keeping the bar close.", "Lock out with hips and knees together."]],
  ["hip-thrust", "Barbell Hip Thrust", "Legs", "Barbell", "Intermediate", "glutes, hamstrings", 60, ["glute-bridge", "db-hip-thrust"],
    ["Sit with your upper back on a bench, bar over your hips.", "Feet flat, shins vertical at the top.", "Drive your hips up until your body is straight.", "Pause and squeeze, then lower under control."]],
  ["db-hip-thrust", "Dumbbell Hip Thrust", "Legs", "Dumbbells", "Beginner", "glutes", 20, ["glute-bridge", "hip-thrust"],
    ["Upper back on a bench, dumbbell on your hips.", "Feet flat, about hip width.", "Drive up and squeeze your glutes.", "Lower slowly."]],
  ["glute-bridge", "Glute Bridge", "Legs", "Bodyweight", "Beginner", "glutes, hamstrings", null, ["db-hip-thrust", "single-leg-bridge"],
    ["Lie on your back, knees bent, feet flat.", "Brace your core and press through your heels.", "Lift your hips until shoulders, hips and knees line up.", "Lower with control."]],
  ["single-leg-bridge", "Single-leg Glute Bridge", "Legs", "Bodyweight", "Intermediate", "glutes, hamstrings", null, ["glute-bridge"],
    ["Lie on your back with one foot planted, the other leg straight.", "Press through the planted heel.", "Lift your hips level, without twisting.", "Lower slowly and repeat, then switch legs."]],
  ["leg-press", "Leg Press", "Legs", "Machine", "Beginner", "quads, glutes", 120, ["back-squat", "goblet-squat"],
    ["Sit with your back flat, feet mid-platform.", "Release the safeties and lower the sled.", "Stop before your lower back lifts off the pad.", "Press back up without locking your knees hard."]],
  ["leg-curl", "Lying Leg Curl", "Legs", "Machine", "Beginner", "hamstrings", 35, ["nordic-curl", "db-romanian-deadlift"],
    ["Lie face down with the pad just above your heels.", "Curl the pad towards your glutes.", "Squeeze at the top for a second.", "Lower slowly to full stretch."]],
  ["leg-extension", "Leg Extension", "Legs", "Machine", "Beginner", "quads", 40, ["split-squat"],
    ["Sit with the pad on your lower shins.", "Extend your knees until your legs are straight.", "Pause at the top.", "Lower under control."]],
  ["walking-lunge", "Walking Lunge", "Legs", "Dumbbells", "Beginner", "quads, glutes", 14, ["split-squat", "reverse-lunge"],
    ["Hold dumbbells at your sides.", "Step forward and lower your back knee towards the floor.", "Push through the front foot to bring the back leg through.", "Alternate legs as you walk."]],
  ["reverse-lunge", "Reverse Lunge", "Legs", "Bodyweight", "Beginner", "quads, glutes", null, ["walking-lunge", "split-squat"],
    ["Stand tall, then step one foot back.", "Lower until both knees are at about 90 degrees.", "Push through the front heel to return.", "Alternate sides."]],
  ["split-squat", "Bulgarian Split Squat", "Legs", "Dumbbells", "Intermediate", "quads, glutes", 14, ["reverse-lunge", "walking-lunge"],
    ["Rear foot on a bench, front foot a stride ahead.", "Lower straight down until your back knee nearly touches.", "Keep your front knee tracking over your toes.", "Drive up through the front foot."]],
  ["calf-raise", "Standing Calf Raise", "Legs", "Dumbbells", "Beginner", "calves", 16, [],
    ["Stand on a step with your heels hanging off.", "Lower your heels for a full stretch.", "Rise onto your toes as high as you can.", "Pause at the top, then lower slowly."]],
  ["kb-swing", "Kettlebell Swing", "Legs", "Kettlebell", "Intermediate", "glutes, hamstrings, core", 20, ["db-romanian-deadlift", "glute-bridge"],
    ["Hinge and hike the bell back between your legs.", "Snap your hips forward to float the bell to chest height.", "Let it fall and hinge again to absorb it.", "Keep your arms relaxed, the hips do the work."]],
  ["good-morning", "Good Morning", "Legs", "Barbell", "Advanced", "hamstrings, lower back", 35, ["romanian-deadlift"],
    ["Bar on your upper back, soft knees.", "Push your hips back with a flat back.", "Lower until your torso is nearly parallel.", "Drive your hips forward to stand."]],
  ["nordic-curl", "Nordic Hamstring Curl", "Legs", "Bodyweight", "Advanced", "hamstrings", null, ["leg-curl"],
    ["Kneel with your heels anchored.", "Keep your body straight from knees to head.", "Lower forward as slowly as you can.", "Catch yourself and push back up."]],
  ["single-leg-rdl", "Single-leg Romanian Deadlift", "Legs", "Dumbbells", "Intermediate", "hamstrings, glutes, balance", 12, ["db-romanian-deadlift"],
    ["Hold a dumbbell in the opposite hand to your standing leg.", "Hinge forward as the free leg lifts behind you.", "Keep your hips square to the floor.", "Return to standing with control."]],

  // ---------- Chest ----------
  ["bench-press", "Barbell Bench Press", "Chest", "Barbell", "Intermediate", "chest, front delts, triceps", 55, ["db-bench-press", "push-up"],
    ["Lie with eyes under the bar, feet planted.", "Squeeze your shoulder blades together and down.", "Lower the bar to your mid chest with control.", "Press up and slightly back over your shoulders."]],
  ["db-bench-press", "Dumbbell Bench Press", "Chest", "Dumbbells", "Beginner", "chest, triceps", 20, ["bench-press", "push-up"],
    ["Lie on a bench with a dumbbell in each hand.", "Start with the weights over your chest.", "Lower until your elbows are just below the bench.", "Press up and together."]],
  ["incline-db-press", "Incline Dumbbell Press", "Chest", "Dumbbells", "Beginner", "upper chest, front delts", 20, ["incline-bench-press", "db-bench-press"],
    ["Set the bench to about 30 degrees.", "Press the dumbbells up over your upper chest.", "Lower slowly to the sides of your chest.", "Press back up without clashing the weights."]],
  ["incline-bench-press", "Incline Barbell Press", "Chest", "Barbell", "Intermediate", "upper chest, front delts", 45, ["incline-db-press"],
    ["Set the bench to about 30 degrees.", "Unrack with straight arms.", "Lower the bar to your upper chest.", "Press up in a straight line."]],
  ["push-up", "Push-up", "Chest", "Bodyweight", "Beginner", "chest, triceps, core", null, ["incline-push-up", "db-bench-press"],
    ["Hands a little wider than shoulders, body in a straight line.", "Lower your chest towards the floor.", "Keep your elbows at about 45 degrees.", "Push the floor away to the top."]],
  ["incline-push-up", "Incline Push-up", "Chest", "Bodyweight", "Beginner", "chest, triceps", null, ["push-up"],
    ["Hands on a bench or table.", "Walk your feet back until your body is straight.", "Lower your chest to the edge.", "Push back up."]],
  ["cable-fly", "Cable Fly", "Chest", "Cable", "Beginner", "chest", 12, ["db-fly"],
    ["Set the pulleys at shoulder height.", "Step forward with a slight bend in your elbows.", "Bring your hands together in front of your chest.", "Open back up slowly to a full stretch."]],
  ["db-fly", "Dumbbell Fly", "Chest", "Dumbbells", "Beginner", "chest", 10, ["cable-fly"],
    ["Lie on a bench with dumbbells over your chest.", "Open your arms wide with soft elbows.", "Lower until you feel a stretch across your chest.", "Bring them back together in an arc."]],
  ["dip", "Parallel Bar Dip", "Chest", "Bodyweight", "Advanced", "chest, triceps", null, ["push-up", "bench-dip"],
    ["Support yourself on the bars with straight arms.", "Lean slightly forward and lower down.", "Go until your shoulders are just below your elbows.", "Press back to the top."]],

  // ---------- Back ----------
  ["pull-up", "Pull-up", "Back", "Bodyweight", "Advanced", "lats, biceps, upper back", null, ["lat-pulldown", "band-pull-up"],
    ["Hang from the bar with an overhand grip.", "Pull your shoulder blades down first.", "Pull until your chin passes the bar.", "Lower all the way down with control."]],
  ["band-pull-up", "Band-assisted Pull-up", "Back", "Bands", "Beginner", "lats, biceps", null, ["lat-pulldown", "pull-up"],
    ["Loop a band over the bar and place a knee or foot in it.", "Hang with straight arms.", "Pull your chest towards the bar.", "Lower slowly."]],
  ["lat-pulldown", "Lat Pulldown", "Back", "Cable", "Beginner", "lats, biceps", 45, ["pull-up", "band-pull-up"],
    ["Grip the bar a little wider than your shoulders.", "Lean back slightly and pull the bar to your upper chest.", "Squeeze your shoulder blades down.", "Let the bar rise slowly."]],
  ["seated-cable-row", "Seated Cable Row", "Back", "Cable", "Beginner", "mid back, lats, biceps", 45, ["db-row", "chest-supported-row"],
    ["Sit tall with your feet on the plate.", "Pull the handle to your stomach.", "Squeeze your shoulder blades together.", "Reach forward slowly to stretch."]],
  ["barbell-row", "Barbell Row", "Back", "Barbell", "Intermediate", "upper back, lats", 50, ["db-row", "seated-cable-row"],
    ["Hinge forward to about 45 degrees with a flat back.", "Pull the bar to your lower ribs.", "Keep your elbows close to your sides.", "Lower with control."]],
  ["db-row", "One-arm Dumbbell Row", "Back", "Dumbbells", "Beginner", "lats, upper back", 24, ["seated-cable-row", "barbell-row"],
    ["Place one hand and knee on a bench.", "Let the dumbbell hang straight down.", "Row it towards your hip.", "Lower slowly, then switch sides."]],
  ["chest-supported-row", "Chest-supported Row", "Back", "Dumbbells", "Beginner", "upper back, rear delts", 16, ["db-row"],
    ["Lie face down on an incline bench.", "Let the dumbbells hang below you.", "Row them up, squeezing your shoulder blades.", "Lower to a full stretch."]],
  ["face-pull", "Face Pull", "Back", "Cable", "Beginner", "rear delts, upper back", 15, ["band-pull-apart"],
    ["Set a rope at face height.", "Pull the rope towards your forehead, hands apart.", "Finish with your elbows high and wide.", "Return slowly."]],
  ["band-pull-apart", "Band Pull-apart", "Back", "Bands", "Beginner", "rear delts, upper back", null, ["face-pull"],
    ["Hold a band at shoulder height with straight arms.", "Pull the band apart until it touches your chest.", "Squeeze your shoulder blades.", "Return slowly."]],
  ["inverted-row", "Inverted Row", "Back", "Bodyweight", "Beginner", "upper back, biceps", null, ["db-row", "seated-cable-row"],
    ["Lie under a sturdy table or bar.", "Grip the edge and keep your body straight.", "Pull your chest up to the edge.", "Lower slowly."]],
  ["superman", "Superman Hold", "Back", "Bodyweight", "Beginner", "lower back, glutes", null, ["back-extension"],
    ["Lie face down with arms overhead.", "Lift your arms, chest and legs off the floor.", "Hold, keeping your neck neutral.", "Lower and repeat."], true],
  ["back-extension", "Back Extension", "Back", "Bodyweight", "Beginner", "lower back, glutes", null, ["superman"],
    ["Set the pad just below your hips.", "Lower your torso with a flat back.", "Raise up until your body is straight.", "Avoid over-arching at the top."]],

  // ---------- Shoulders ----------
  ["overhead-press", "Overhead Press", "Shoulders", "Barbell", "Intermediate", "front delts, triceps, upper chest, core", 35, ["seated-db-press", "landmine-press"],
    ["Grip the bar just outside shoulder width, elbows slightly in front of the bar.", "Brace your core and squeeze your glutes so your lower back stays neutral.", "Press straight up. Move your head back, then through once the bar passes.", "Lock out overhead, then lower under control to your upper chest."]],
  ["seated-db-press", "Seated Dumbbell Press", "Shoulders", "Dumbbells", "Beginner", "front delts, triceps", 14, ["overhead-press", "landmine-press"],
    ["Sit on an upright bench with dumbbells at shoulder height.", "Press straight up until your arms are straight.", "Do not let your lower back arch.", "Lower back to shoulder height."]],
  ["landmine-press", "Landmine Press", "Shoulders", "Barbell", "Beginner", "front delts, upper chest", 20, ["seated-db-press"],
    ["Hold the end of a landmine bar at your shoulder.", "Stand in a split stance.", "Press up and forward until your arm is straight.", "Lower under control."]],
  ["arnold-press", "Arnold Press", "Shoulders", "Dumbbells", "Intermediate", "front and side delts", 12, ["seated-db-press"],
    ["Start with palms facing you at chin height.", "Rotate your palms out as you press up.", "Finish with palms forward overhead.", "Reverse on the way down."]],
  ["lateral-raise", "Lateral Raise", "Shoulders", "Dumbbells", "Beginner", "side delts", 8, ["cable-lateral-raise"],
    ["Stand with dumbbells at your sides.", "Raise your arms out to shoulder height.", "Lead with your elbows, slight bend in the arms.", "Lower slowly."]],
  ["cable-lateral-raise", "Cable Lateral Raise", "Shoulders", "Cable", "Beginner", "side delts", 5, ["lateral-raise"],
    ["Stand side-on to a low pulley.", "Raise your arm out to shoulder height.", "Pause at the top.", "Lower slowly."]],
  ["pike-push-up", "Pike Push-up", "Shoulders", "Bodyweight", "Intermediate", "shoulders, triceps", null, ["seated-db-press"],
    ["Start in a push-up with hips high.", "Lower your head towards the floor between your hands.", "Keep your elbows tucked.", "Press back up."]],
  ["rear-delt-fly", "Rear Delt Fly", "Shoulders", "Dumbbells", "Beginner", "rear delts", 6, ["face-pull"],
    ["Hinge forward with light dumbbells.", "Raise your arms out to the sides.", "Squeeze your upper back.", "Lower slowly."]],

  // ---------- Arms ----------
  ["db-curl", "Dumbbell Curl", "Arms", "Dumbbells", "Beginner", "biceps", 10, ["hammer-curl", "barbell-curl"],
    ["Stand with dumbbells at your sides, palms forward.", "Curl up without swinging.", "Squeeze at the top.", "Lower all the way down."]],
  ["hammer-curl", "Hammer Curl", "Arms", "Dumbbells", "Beginner", "biceps, forearms", 12, ["db-curl"],
    ["Hold dumbbells with palms facing each other.", "Curl up, keeping elbows still.", "Pause at the top.", "Lower slowly."]],
  ["barbell-curl", "Barbell Curl", "Arms", "Barbell", "Beginner", "biceps", 25, ["db-curl"],
    ["Grip the bar at shoulder width, palms up.", "Curl the bar towards your shoulders.", "Keep your elbows by your sides.", "Lower with control."]],
  ["triceps-pushdown", "Triceps Pushdown", "Arms", "Cable", "Beginner", "triceps", 22, ["overhead-triceps-extension", "bench-dip"],
    ["Hold a rope or bar at a high pulley.", "Keep your elbows pinned to your sides.", "Push down until your arms are straight.", "Let it rise slowly."]],
  ["overhead-triceps-extension", "Overhead Triceps Extension", "Arms", "Dumbbells", "Beginner", "triceps", 14, ["triceps-pushdown"],
    ["Hold one dumbbell overhead with both hands.", "Lower it behind your head.", "Keep your elbows pointing forward.", "Extend back to the top."]],
  ["bench-dip", "Bench Dip", "Arms", "Bodyweight", "Beginner", "triceps", null, ["triceps-pushdown"],
    ["Hands on the edge of a bench, legs out in front.", "Lower your hips by bending your elbows.", "Stop at about 90 degrees.", "Press back up."]],
  ["close-grip-push-up", "Close-grip Push-up", "Arms", "Bodyweight", "Intermediate", "triceps, chest", null, ["bench-dip"],
    ["Hands under your shoulders.", "Lower with elbows brushing your sides.", "Keep your body in a straight line.", "Press back up."]],

  // ---------- Core ----------
  ["plank", "Plank", "Core", "Bodyweight", "Beginner", "abs, deep core", null, ["dead-bug"],
    ["Forearms on the floor, elbows under shoulders.", "Body in a straight line from head to heels.", "Squeeze your glutes and brace your abs.", "Breathe steadily and hold."], true],
  ["side-plank", "Side Plank", "Core", "Bodyweight", "Beginner", "obliques", null, ["plank"],
    ["Lie on your side, elbow under your shoulder.", "Lift your hips into a straight line.", "Stack your feet or stagger them.", "Hold, then switch sides."], true],
  ["dead-bug", "Dead Bug", "Core", "Bodyweight", "Beginner", "deep core", null, ["plank"],
    ["Lie on your back, arms up, knees over hips.", "Press your lower back into the floor.", "Lower the opposite arm and leg slowly.", "Return and switch sides."]],
  ["hanging-knee-raise", "Hanging Knee Raise", "Core", "Bodyweight", "Intermediate", "lower abs, hip flexors", null, ["dead-bug"],
    ["Hang from a bar with straight arms.", "Raise your knees towards your chest.", "Avoid swinging.", "Lower slowly."]],
  ["cable-crunch", "Cable Crunch", "Core", "Cable", "Intermediate", "abs", 30, ["dead-bug"],
    ["Kneel facing a high pulley with a rope behind your head.", "Crunch down, bringing elbows to thighs.", "Keep your hips still.", "Return slowly."]],
  ["russian-twist", "Russian Twist", "Core", "Dumbbells", "Beginner", "obliques", 6, ["side-plank"],
    ["Sit with knees bent, lean back slightly.", "Hold a dumbbell at your chest.", "Rotate side to side.", "Keep your chest tall."]],
  ["mountain-climber", "Mountain Climber", "Core", "Bodyweight", "Beginner", "core, conditioning", null, ["plank"],
    ["Start in a push-up position.", "Drive one knee towards your chest.", "Switch legs quickly.", "Keep your hips low."], true],

  // ---------- Cardio / running ----------
  ["easy-run", "Easy Run", "Cardio", "None", "Beginner", "aerobic base", null, ["brisk-walk"],
    ["Run at a pace where you could hold a conversation.", "Keep your shoulders relaxed and steps short.", "Breathe through your nose if you can.", "Finish feeling like you could do more."], true],
  ["tempo-run", "Tempo Run", "Cardio", "None", "Intermediate", "threshold pace", null, ["easy-run"],
    ["Warm up with 10 minutes easy.", "Run at a comfortably hard pace.", "You should only manage a few words.", "Cool down with 5 minutes easy."], true],
  ["intervals", "Run Intervals", "Cardio", "None", "Intermediate", "speed, VO2 max", null, ["tempo-run"],
    ["Warm up for 10 minutes.", "Run hard for the interval time.", "Walk or jog to recover between reps.", "Cool down for 5 minutes."], true],
  ["long-run", "Long Run", "Cardio", "None", "Intermediate", "endurance", null, ["easy-run"],
    ["Start slower than your easy pace.", "Hold a steady effort throughout.", "Take water if it is hot.", "Finish strong but relaxed."], true],
  ["brisk-walk", "Brisk Walk", "Cardio", "None", "Beginner", "aerobic base, recovery", null, ["easy-run"],
    ["Walk at a pace that raises your breathing.", "Swing your arms naturally.", "Keep a tall posture.", "Keep going for the full time."], true],
  ["jump-rope", "Jump Rope", "Cardio", "None", "Beginner", "conditioning, calves", null, ["mountain-climber"],
    ["Hold the handles at hip height.", "Turn the rope with your wrists.", "Jump just high enough to clear it.", "Land softly on the balls of your feet."], true],
];

export const EXERCISES: ExerciseSeed[] = rows.map(([slug, name, muscleGroup, equipment, level, works, baseKg, alternatives, steps, timed]) => ({
  slug, name, muscleGroup, equipment, level, works, baseKg, alternatives, steps, timed: !!timed,
}));

export const EXERCISE_BY_SLUG: Record<string, ExerciseSeed> = Object.fromEntries(EXERCISES.map((e) => [e.slug, e]));
