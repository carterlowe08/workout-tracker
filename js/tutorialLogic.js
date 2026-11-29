// Rules for the welcome tutorial (js/tutorial.js), kept apart from the page so
// they can be tested. The tutorial's practice entries live only in memory:
// nothing here or there saves a workout, food or check-in.
const TutorialLogic = (() => {
  // The slides in order. "try" slides are practice: Next waits until it's done.
  const SLIDES = [
    "welcome",
    "home",
    "practiceIntro",
    "workouts",
    "tryWorkout",
    "calories",
    "tryFood",
    "streak",
    "tryCheckin",
    "done",
  ];

  // Saved things that mean someone already uses Sisu. Settings such as lb/kg,
  // Dark/Light and colors don't count: a newcomer may change those first.
  const DATA_KEYS = [
    "workouts",
    "draft",
    "customExercises",
    "routines",
    "calories",
    "foodLog",
    "savedMeals",
    "nutritionGoals",
    "planAnswers",
    "checkIns",
    "restDays",
    "weightLog",
    "water",
    "goals",
    "exerciseNotes",
  ];

  // Opens by itself only for someone brand new who hasn't seen it yet.
  // isSaved(name) says whether Store has anything under that key name.
  function shouldOpenByItself(isSaved, alreadySeen) {
    if (alreadySeen) {
      return false;
    }
    return !DATA_KEYS.some((name) => isSaved(name));
  }

  // The practice set's boxes, as typed. Same limits as a real set.
  const MAX_WEIGHT = 2000;
  const MAX_REPS = 100;

  function checkSet(weightText, repsText, unit) {
    const weight = Number(weightText);
    const reps = Number(repsText);
    if (String(weightText).trim() === "" || !Number.isFinite(weight) || weight < 0 || weight > MAX_WEIGHT) {
      return { ok: false, problem: `Enter a weight from 0 to ${MAX_WEIGHT.toLocaleString("en-US")} ${unit} (0 for bodyweight).` };
    }
    if (String(repsText).trim() === "" || !Number.isInteger(reps) || reps < 1 || reps > MAX_REPS) {
      return { ok: false, problem: `Enter reps as a whole number from 1 to ${MAX_REPS}.` };
    }
    return { ok: true, weight, reps, load: weight * reps };
  }

  // What still has to happen before Next works on this slide, or "" if nothing.
  // practice: { setDone, foodAdded, checkedIn }
  function nextBlocker(slide, practice) {
    if (slide === "tryWorkout" && !practice.setDone) {
      return "Log the set to continue";
    }
    if (slide === "tryFood" && !practice.foodAdded) {
      return "Add a food to continue";
    }
    if (slide === "tryCheckin" && !practice.checkedIn) {
      return "Check in to continue";
    }
    return "";
  }

  // Foods for the practice, per typical USDA portions.
  const PRACTICE_FOODS = [
    { name: "Banana", portion: "1 medium", calories: 105 },
    { name: "Oatmeal", portion: "1 cup, cooked", calories: 166 },
    { name: "Scrambled eggs", portion: "2 large", calories: 182 },
  ];

  return { SLIDES, DATA_KEYS, MAX_WEIGHT, MAX_REPS, PRACTICE_FOODS, shouldOpenByItself, checkSet, nextBlocker };
})();
