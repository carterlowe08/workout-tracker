// Notes per exercise ("seat on 4", "left shoulder felt off"). The end-of-workout
// sheet (js/rpeCheckIn.js) offers to add them, and the workout page shows them
// the next time the exercise comes up.
const ExerciseNotes = (() => {
  const { KEYS } = Store;

  function readNotes() {
    return Store.read(KEYS.exerciseNotes, {});
  }

  function textFor(exerciseName) {
    return WorkoutLogic.exerciseNote(readNotes(), exerciseName);
  }

  // Blank text removes the note. Returns true on success.
  function save(exerciseName, text) {
    const saved = Store.write(KEYS.exerciseNotes, WorkoutLogic.withExerciseNote(readNotes(), exerciseName, text));
    if (!saved) {
      UI.showSaveError();
    }
    return saved;
  }

  return { textFor, save };
})();
