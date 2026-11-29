// End-of-workout sheet: "How hard was it today?" with RPE 1–10 described top
// to bottom, then an optional note per exercise for next time, and one Save.
// The RPE is saved as today's check-in (the same one the Streak page shows
// and counts toward the streak).
const RpeCheckIn = (() => {
  const { KEYS } = Store;
  const { el } = UI;
  const RPES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];

  // Purple from dim to bright as RPE rises, like the Streak calendar.
  function shadeStyle(rpe) {
    const lightness = 22 + rpe * 5;
    const text = rpe >= 9 ? "#150f26" : "#ffffff";
    return `--shade: hsl(256 60% ${lightness}%); --shade-text: ${text}`;
  }

  let selected = null;
  let answerPending = null;

  const subtitle = el("p", { class: "rpe-sheet-sub", id: "rpe-sheet-sub" });
  const rows = RPES.map((rpe) =>
    el(
      "button",
      {
        type: "button",
        class: "rpe-option",
        "aria-pressed": "false",
        "data-rpe": String(rpe),
        style: shadeStyle(rpe),
        onclick: () => select(rpe),
      },
      el("span", { class: "rpe-option-number" }, String(rpe)),
      el(
        "span",
        { class: "rpe-option-words" },
        WorkoutLogic.rpeLabel(rpe),
        el("small", {}, WorkoutLogic.rpeHint(rpe)),
      ),
    ),
  );
  const saveButton = el("button", { type: "button", class: "button", disabled: true }, "Save");
  const skipButton = el("button", { type: "button", class: "button-secondary" }, "Skip");
  // One box per exercise, filled in each time the sheet opens.
  let noteBoxes = [];
  const notesList = el("div", { class: "workout-notes-list" });
  const notesSection = el(
    "section",
    { class: "workout-notes", "aria-labelledby": "workout-notes-title" },
    el("h3", { id: "workout-notes-title" }, "Notes for next time ", el("span", { class: "muted" }, "· optional")),
    notesList,
  );
  const sheet = el(
    "dialog",
    { class: "sheet rpe-sheet", "aria-labelledby": "rpe-sheet-title", "aria-describedby": "rpe-sheet-sub" },
    el("h2", { id: "rpe-sheet-title" }, "How hard was it today?"),
    subtitle,
    el("div", { class: "rpe-options", role: "group", "aria-label": "RPE, 10 is hardest" }, rows),
    notesSection,
    el("div", { class: "sheet-footer button-row" }, saveButton, skipButton),
  );
  document.body.append(sheet);

  // Notes whose text differs from what was saved before: [{ name, text }].
  function changedNotes() {
    return noteBoxes
      .filter(({ box, before }) => box.value.trim() !== before)
      .map(({ name, box }) => ({ name, text: box.value.trim() }));
  }

  // Save works once there's an RPE or a changed note.
  function updateSaveButton() {
    const noteCount = changedNotes().length;
    saveButton.disabled = selected === null && noteCount === 0;
    saveButton.textContent = selected !== null ? `Save RPE ${selected}` : noteCount > 0 ? "Save notes" : "Save";
  }

  function select(rpe) {
    selected = rpe;
    for (const row of rows) {
      row.setAttribute("aria-pressed", String(Number(row.dataset.rpe) === rpe));
    }
    updateSaveButton();
  }

  function answer(result) {
    sheet.close();
    const resolve = answerPending;
    answerPending = null;
    resolve?.(result);
  }

  const skipped = () => ({ rpe: null, notes: [] });
  saveButton.addEventListener("click", () => answer({ rpe: selected, notes: changedNotes() }));
  skipButton.addEventListener("click", () => answer(skipped()));
  // Escape and the dimmed area outside the sheet count as Skip, unless that
  // would throw away a note being typed.
  sheet.addEventListener("cancel", (event) => {
    event.preventDefault();
    if (changedNotes().length === 0) {
      answer(skipped());
    }
  });
  sheet.addEventListener("click", (event) => {
    if (event.target === sheet && changedNotes().length === 0) {
      answer(skipped());
    }
  });

  // Opens the sheet. exercises: [{ name, note }] with each one's saved note.
  // Resolves to { rpe (or null), notes: [{ name, text }] that changed }.
  // An RPE already given today starts selected, so a second workout can keep it.
  function ask(summary, exercises = []) {
    const todayRpe = Store.read(KEYS.checkIns, {})[UI.todayKey()]?.rpe ?? null;
    subtitle.textContent = todayRpe ? `${summary} · Today's RPE so far is ${todayRpe}` : summary;
    selected = null;
    for (const row of rows) {
      row.setAttribute("aria-pressed", "false");
    }
    noteBoxes = exercises.map(({ name, note }) => {
      const box = el("textarea", {
        rows: "2",
        maxlength: String(WorkoutLogic.MAX_NOTE_LENGTH),
        placeholder: "e.g. seat on 4, left shoulder felt off",
        oninput: updateSaveButton,
      });
      box.value = note;
      return { name, box, before: note };
    });
    notesList.replaceChildren(
      ...noteBoxes.map(({ name, box }) => el("label", { class: "workout-note" }, el("span", {}, name), box)),
    );
    notesSection.hidden = noteBoxes.length === 0;
    if (todayRpe) {
      select(todayRpe);
    } else {
      updateSaveButton();
    }
    sheet.showModal();
    sheet.scrollTop = 0;
    (todayRpe ? rows[RPES.indexOf(todayRpe)] : rows[0]).focus();
    return new Promise((resolve) => {
      answerPending = resolve;
    });
  }

  // Saves today's check-in, keeping a note written on the Streak page. Returns true on success.
  function saveToday(rpe) {
    const checkIns = Store.read(KEYS.checkIns, {});
    const today = UI.todayKey();
    const note = checkIns[today] ? checkIns[today].note : "";
    if (!Store.write(KEYS.checkIns, { ...checkIns, [today]: { rpe, note } })) {
      return false;
    }
    // Workouts already saved today take the day's new RPE.
    const workouts = Store.read(KEYS.workouts, []);
    return Store.write(KEYS.workouts, WorkoutLogic.withDayRpe(workouts, today, rpe));
  }

  // A saved workout counts toward the streak even when the RPE was skipped:
  // checks in for today with no RPE if there's no check-in yet.
  // Returns true if it made a new check-in.
  function countToday() {
    const checkIns = Store.read(KEYS.checkIns, {});
    const today = UI.todayKey();
    if (checkIns[today]) {
      return false;
    }
    if (!Store.write(KEYS.checkIns, { ...checkIns, [today]: { rpe: null, note: "" } })) {
      UI.showSaveError();
      return false;
    }
    return true;
  }

  return { ask, saveToday, countToday };
})();
