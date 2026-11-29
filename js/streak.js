// Streak & RPE page: one check-in per day with an RPE rating, a weekly
// streak toward a goal of days a week (with the day streak beside it), and a
// month calendar shaded by RPE.
(() => {
  const { KEYS } = Store;
  const { el } = UI;

  // Check-ins are stored by date: { "2026-10-13": { rpe: 8, note: "..." } }.
  // rpe is null when a workout was saved but its RPE was skipped.
  let checkIns = Store.read(KEYS.checkIns, {});
  // Days marked as rest: they keep the day streak going without adding to it.
  // A check-in on the same day wins.
  let restDays = WorkoutLogic.cleanRestDays(Store.read(KEYS.restDays, []));
  let weekGoal = WorkoutLogic.clampWeekGoal(Store.read(KEYS.weekGoal, WorkoutLogic.DEFAULT_WEEK_GOAL));

  const form = document.getElementById("checkin-form");
  const rpeInput = document.getElementById("rpe");
  const rpeOutput = document.getElementById("rpe-output");
  const noteInput = document.getElementById("checkin-note");
  const checkInButton = document.getElementById("checkin-button");
  const currentStreak = document.getElementById("current-streak");
  const bestStreak = document.getElementById("best-streak");
  const dayStreak = document.getElementById("day-streak");
  const goalDownButton = document.getElementById("goal-down");
  const goalUpButton = document.getElementById("goal-up");
  const calendar = document.getElementById("calendar");
  const monthHeading = document.getElementById("month-heading");
  const nextMonthButton = document.getElementById("month-next");
  const list = document.getElementById("checkin-list");
  const donePanel = document.getElementById("checkin-done");
  const cancelButton = document.getElementById("checkin-cancel");
  const restButton = document.getElementById("rest-button");
  const restPanel = document.getElementById("checkin-rest");

  // The calendar shows one month at a time, starting with this one.
  const [thisYear, thisMonth] = UI.todayKey().split("-").map(Number);
  let shownYear = thisYear;
  let shownMonth = thisMonth;
  // True while changing a check-in already made today.
  let editing = false;

  // A rest day only shows when there's no check-in that day.
  function isRestDay(day) {
    return restDays.includes(day) && !checkIns[day];
  }

  function rpeClass(rpe) {
    if (!rpe) return "rpe-none";
    if (rpe <= 4) return "rpe-low";
    if (rpe <= 7) return "rpe-mid";
    return "rpe-high";
  }

  function updateRpeOutput() {
    const rpe = Number(rpeInput.value);
    rpeOutput.textContent = `${rpe} · ${WorkoutLogic.rpeLabel(rpe)}`;
  }

  // "RPE 8 (Hard)", or a note that the RPE was skipped.
  function describeRpe(rpe) {
    return rpe ? `RPE ${rpe} (${WorkoutLogic.rpeLabel(rpe)})` : "Workout logged, no RPE";
  }

  function renderStreak() {
    const today = UI.todayKey();
    const days = Object.keys(checkIns);
    const weekStreak = WorkoutLogic.currentWeekStreak(days, today, weekGoal);
    currentStreak.textContent = weekStreak;
    bestStreak.textContent = WorkoutLogic.bestWeekStreak(days, today, weekGoal);
    dayStreak.textContent = WorkoutLogic.currentStreak(days, today, restDays);

    const thisWeek = WorkoutLogic.weekDays(today);
    const thisWeekCount = thisWeek.filter((day) => checkIns[day]).length;
    const openDays = thisWeek.filter((day) => day >= today && !checkIns[day]).length;
    document.getElementById("week-progress").textContent =
      `${thisWeekCount} of ${weekGoal} ${weekGoal === 1 ? "day" : "days"}`;
    document.getElementById("week-hint").textContent = WorkoutLogic.weekGoalHint(
      thisWeekCount,
      weekGoal,
      weekStreak,
      openDays,
    );
    document.getElementById("week-dots").replaceChildren(
      ...thisWeek.map((day) => {
        const classes = ["week-dot"];
        if (checkIns[day]) classes.push("checked");
        if (isRestDay(day)) classes.push("rest");
        if (day === today) classes.push("today");
        if (day > today) classes.push("future");
        const [year, month, date] = day.split("-").map(Number);
        const letter = new Date(year, month - 1, date).toLocaleDateString(undefined, { weekday: "narrow" });
        const description = `${UI.formatDate(day)}: ${checkIns[day] ? "checked in" : isRestDay(day) ? "rest day" : "no check-in"}`;
        return el(
          "div",
          { class: "week-dot-day" },
          letter,
          el("span", { class: classes.join(" "), role: "img", "aria-label": description }),
        );
      }),
    );

    document.getElementById("week-goal").textContent = weekGoal;
    document.getElementById("week-goal-unit").textContent = weekGoal === 1 ? "day a week" : "days a week";
    goalDownButton.disabled = weekGoal <= 1;
    goalUpButton.disabled = weekGoal >= 7;
  }

  function changeWeekGoal(step) {
    const goal = WorkoutLogic.clampWeekGoal(weekGoal + step);
    if (goal === weekGoal) return;
    if (!Store.write(KEYS.weekGoal, goal)) {
      UI.showSaveError();
      return;
    }
    weekGoal = goal;
    renderStreak();
  }

  // Before today's check-in the purple row is the form; after it, a summary
  // with Edit. A rest day shows its own summary with Change.
  function renderForm() {
    const today = UI.todayKey();
    const todayCheckIn = checkIns[today];
    const showSummary = Boolean(todayCheckIn) && !editing;
    const resting = isRestDay(today);
    donePanel.hidden = !showSummary;
    restPanel.hidden = !resting;
    form.hidden = showSummary || resting;
    cancelButton.hidden = !todayCheckIn;
    restButton.hidden = Boolean(todayCheckIn);
    if (resting) {
      const streak = WorkoutLogic.currentStreak(Object.keys(checkIns), today, restDays);
      document.getElementById("rest-note").textContent =
        streak > 0 ? `Your ${streak}-day streak keeps going.` : "Rest up. Check in after your next workout.";
    }
    if (todayCheckIn) {
      const { rpe } = todayCheckIn;
      document.getElementById("done-rpe").textContent = rpe || "–";
      document.getElementById("done-title").textContent =
        `Checked in today · ${rpe ? WorkoutLogic.rpeLabel(rpe) : "No RPE yet"}`;
      document.getElementById("done-note").textContent = todayCheckIn.note ? `\u201c${todayCheckIn.note}\u201d` : "";
      rpeInput.value = rpe || 7;
      noteInput.value = todayCheckIn.note;
      checkInButton.textContent = "Update check-in";
    } else {
      checkInButton.textContent = "Check in for today";
    }
    updateRpeOutput();
  }

  function renderCalendar() {
    const today = UI.todayKey();
    const first = new Date(shownYear, shownMonth - 1, 1);
    const daysInMonth = new Date(shownYear, shownMonth, 0).getDate();
    monthHeading.textContent = first.toLocaleDateString(undefined, { month: "long", year: "numeric" });
    nextMonthButton.disabled = shownYear === thisYear && shownMonth === thisMonth;
    // Sunday-first grid, like the weeks the streak counts: blank cells before the 1st.
    const blanks = first.getDay();
    const cells = Array.from({ length: blanks }, () => el("div", { class: "calendar-day blank", "aria-hidden": "true" }));
    for (let date = 1; date <= daysInMonth; date += 1) {
      const day = `${shownYear}-${String(shownMonth).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
      const checkIn = checkIns[day];
      const classes = ["calendar-day"];
      if (checkIn) classes.push(rpeClass(checkIn.rpe));
      if (isRestDay(day)) classes.push("rest");
      if (day === today) classes.push("today");
      if (day > today) classes.push("future");
      const description = `${UI.formatDate(day)}: ${checkIn ? describeRpe(checkIn.rpe) : isRestDay(day) ? "rest day" : "no check-in"}`;
      cells.push(
        el("div", { class: classes.join(" "), title: description, "aria-label": description, role: "img" }, String(date)),
      );
    }
    calendar.replaceChildren(...cells);
  }

  function showMonth(step) {
    shownMonth += step;
    if (shownMonth === 0) {
      shownMonth = 12;
      shownYear -= 1;
    } else if (shownMonth === 13) {
      shownMonth = 1;
      shownYear += 1;
    }
    renderCalendar();
  }

  function renderList() {
    const days = Object.keys(checkIns).sort().reverse();
    if (days.length === 0) {
      list.replaceChildren(el("li", { class: "empty" }, "No check-ins yet. Check in after your next workout."));
      return;
    }
    list.replaceChildren(
      ...days.map((day) => {
        const { rpe, note } = checkIns[day];
        return el(
          "li",
          { class: "row" },
          el(
            "div",
            {},
            el("span", { class: "row-title" }, `${UI.formatDate(day)} · ${describeRpe(rpe)}`),
            note ? el("span", { class: "row-meta" }, note) : null,
          ),
          el(
            "button",
            {
              type: "button",
              class: "link-button",
              "aria-label": `Delete check-in for ${UI.formatDate(day)}`,
              onclick: () => deleteCheckIn(day),
            },
            "Delete",
          ),
        );
      }),
    );
  }

  function renderAll() {
    renderStreak();
    renderForm();
    renderCalendar();
    renderList();
  }

  function saveCheckIns(updated) {
    if (!Store.write(KEYS.checkIns, updated)) {
      UI.showSaveError();
      return false;
    }
    checkIns = updated;
    return true;
  }

  function saveRestDays(updated) {
    if (!Store.write(KEYS.restDays, updated)) {
      UI.showSaveError();
      return false;
    }
    restDays = updated;
    return true;
  }

  function markRestDay() {
    const today = UI.todayKey();
    if (checkIns[today] || !saveRestDays(WorkoutLogic.cleanRestDays([...restDays, today]))) {
      return;
    }
    renderAll();
    Undo.show("Rest day saved", () => {
      if (saveRestDays(restDays.filter((day) => day !== today))) {
        renderAll();
        UI.showToast("Rest day taken back");
      }
    });
  }

  // Change: back to the check-in form, for a day that turned into a workout.
  function clearRestDay() {
    const today = UI.todayKey();
    if (saveRestDays(restDays.filter((day) => day !== today))) {
      Undo.dismiss();
      renderAll();
      rpeInput.focus();
    }
  }

  function checkIn(event) {
    event.preventDefault();
    const today = UI.todayKey();
    const wasCheckedIn = Boolean(checkIns[today]);
    const rpe = Number(rpeInput.value);
    if (!(Number.isInteger(rpe) && rpe >= 1 && rpe <= 10)) {
      UI.showToast("RPE must be a whole number from 1 to 10.", true);
      return;
    }
    if (!saveCheckIns({ ...checkIns, [today]: { rpe, note: noteInput.value.trim() } })) {
      return;
    }
    // The check-in is the day's RPE, so workouts saved today follow it.
    if (!Store.write(KEYS.workouts, WorkoutLogic.withDayRpe(Store.read(KEYS.workouts, []), today, rpe))) {
      UI.showSaveError();
    }
    Undo.dismiss(); // Undoing a delete now could replace this new check-in.
    editing = false;
    renderAll();
    UI.showToast(wasCheckedIn ? "Check-in updated" : "Checked in! Streak updated");
  }

  function deleteCheckIn(day) {
    const deleted = checkIns[day];
    const remaining = Object.fromEntries(Object.entries(checkIns).filter(([key]) => key !== day));
    if (!saveCheckIns(remaining)) {
      return;
    }
    if (day === UI.todayKey()) {
      noteInput.value = "";
      editing = false;
    }
    renderAll();
    Undo.show(`${UI.formatDate(day)} check-in deleted`, () => {
      if (saveCheckIns({ ...checkIns, [day]: deleted })) {
        renderAll();
        UI.showToast("Check-in is back");
      }
    });
  }

  rpeInput.addEventListener("input", updateRpeOutput);
  restButton.addEventListener("click", markRestDay);
  document.getElementById("rest-change").addEventListener("click", clearRestDay);
  form.addEventListener("submit", checkIn);
  document.getElementById("checkin-edit").addEventListener("click", () => {
    editing = true;
    renderForm();
    rpeInput.focus();
  });
  cancelButton.addEventListener("click", () => {
    editing = false;
    renderForm();
  });
  goalDownButton.addEventListener("click", () => changeWeekGoal(-1));
  goalUpButton.addEventListener("click", () => changeWeekGoal(1));
  document.getElementById("month-prev").addEventListener("click", () => showMonth(-1));
  nextMonthButton.addEventListener("click", () => showMonth(1));
  document.getElementById("streak-date").textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  renderAll();
})();
