// Welcome tutorial: full-screen slides that explain each tab and let a new
// user practice logging a set, a food and a check-in. It opens by itself the
// first time someone brand new opens Home, and the ? button next to "Today"
// opens it any time. The practice lives only in the variables below and is
// thrown away when the slides close: it never touches saved data.
(() => {
  const { el } = UI;
  const unit = Units.current();
  const STARTING_WEIGHT = unit === "kg" ? "60" : "135";

  // What each tab slide says, and which tile color it wears.
  const TAB_SLIDES = {
    home: {
      tile: "tile-rpe",
      icon: "home",
      kicker: "Home tab",
      title: "Your day at a glance",
      text: "See today's load lifted, calories burned, RPE and streak in one place. Scroll down for muscle balance, records, goals, and a backup of your data.",
    },
    workouts: {
      tile: "tile-load",
      icon: "workouts",
      kicker: "Workouts tab",
      title: "Build and log a workout",
      text: "Start a premade routine, or search 700+ exercises and tap Add. Tap Start and End on each set; ending a set starts your rest timer. Tap Save workout at the end.",
    },
    calories: {
      tile: "tile-calories",
      icon: "calories",
      kicker: "Calories tab",
      title: "What you eat and burn",
      text: "Tap Log on a meal to search foods, restaurants or the Ike dining hall. Set goals gives you daily calories and macros. Log water, weight and cardio here too.",
    },
    streak: {
      tile: "tile-streak",
      icon: "streak",
      kicker: "Streak tab",
      title: "Keep showing up",
      text: "Check in after the gym with how hard it felt, from 1 to 10 (RPE). Finishing a workout checks you in. Hit your days-a-week goal to grow your week streak; rest days don't break it.",
    },
  };

  const SLIDE_LOOK = {
    welcome: { tile: "tutorial-plain", label: "" },
    home: { tile: "tile-rpe", label: "Home" },
    practiceIntro: { tile: "tutorial-plain", label: "Practice run" },
    workouts: { tile: "tile-load", label: "Workouts" },
    tryWorkout: { tile: "tile-load", label: "Workouts · practice" },
    calories: { tile: "tile-calories", label: "Calories" },
    tryFood: { tile: "tile-calories", label: "Calories · practice" },
    streak: { tile: "tile-streak", label: "Streak" },
    tryCheckin: { tile: "tile-streak", label: "Streak · practice" },
    done: { tile: "tutorial-plain", label: "" },
  };

  const ICON_PATHS = {
    home: ["M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"],
    workouts: ["M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12"],
    calories: ["M12 3c1 3 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z"],
    streak: ["M6.5 5h11a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z", "M3.5 10h17M8 3v4M16 3v4"],
    pencil: ["M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z", "m13.5 6.5 4 4"],
    check: ["M5 12.5 10 17l9-10"],
  };

  // A stroke icon drawn in the slide's accent color. SVG needs its own namespace.
  function icon(name, size = 44) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "tutorial-svg");
    for (const d of ICON_PATHS[name]) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      svg.append(path);
    }
    return svg;
  }

  // ----- Practice state: memory only -----

  let index = 0;
  let practice;

  function resetPractice() {
    practice = {
      exerciseAdded: false,
      setPhase: "ready",
      weight: STARTING_WEIGHT,
      reps: "10",
      foodListOpen: false,
      food: null,
      rpe: 0,
      checkedIn: false,
    };
  }
  resetPractice();

  function practiceStatus() {
    return { setDone: practice.setPhase === "done", foodAdded: practice.food !== null, checkedIn: practice.checkedIn };
  }

  // ----- The sheet -----

  const holder = el("div", { class: "recap-holder" });
  const sheet = el("dialog", { class: "recap-sheet tutorial-sheet", "aria-label": "How to use Sisu" }, holder);
  document.body.append(sheet);
  // Closing by any route (Skip, Escape, Start my first workout) throws the practice away.
  sheet.addEventListener("close", () => {
    index = 0;
    resetPractice();
  });

  function hint(text, complete) {
    return el("p", { class: `tutorial-hint${complete ? " complete" : ""}`, "aria-live": "polite" }, text);
  }

  function practiceBadge() {
    return el("span", { class: "tutorial-badge" }, "Practice · deleted when the slides end");
  }

  function tabSlide(key) {
    const slide = TAB_SLIDES[key];
    return [
      el("div", { class: "tutorial-icon" }, icon(slide.icon)),
      el("span", { class: "tutorial-kicker" }, slide.kicker),
      el("h2", { class: "tutorial-title" }, slide.title),
      el("p", { class: "tutorial-text" }, slide.text),
    ];
  }

  function welcomeSlide() {
    return [
      el("span", { class: "tutorial-brand" }, "Sisu"),
      el(
        "div",
        { class: "tutorial-stripes", "aria-hidden": "true" },
        el("span", { class: "tile-load" }),
        el("span", { class: "tile-calories" }),
        el("span", { class: "tile-rpe" }),
        el("span", { class: "tile-streak" }),
      ),
      el("h2", { class: "tutorial-title" }, "Welcome to Sisu"),
      el(
        "p",
        { class: "tutorial-text" },
        "A workout tracker for lifting, eating and showing up. Here is what each tab does, and you'll practice logging a set, a food and a check-in. It takes about two minutes.",
      ),
    ];
  }

  function practiceIntroSlide() {
    return [
      el("div", { class: "tutorial-icon" }, icon("pencil")),
      el("span", { class: "tutorial-kicker" }, "Practice run"),
      el("h2", { class: "tutorial-title" }, "Now you try"),
      el(
        "p",
        { class: "tutorial-text" },
        "Next you'll log one workout set, one food and one check-in, the same way you will in the app.",
      ),
      el(
        "p",
        { class: "tutorial-warning" },
        el("strong", {}, "This is only practice. "),
        "Anything you enter in these slides is deleted when they end, so your real log starts empty.",
      ),
    ];
  }

  // The weight and reps boxes update the hint and Start button as you type,
  // without redrawing the slide (which would close the phone keyboard).
  function tryWorkoutSlide() {
    const phase = practice.setPhase;
    const check = TutorialLogic.checkSet(practice.weight, practice.reps, unit);
    let hintText = "Step 1 of 3: Tap Add on Bench Press.";
    if (practice.exerciseAdded && phase === "ready") {
      hintText = check.ok ? "Step 2 of 3: Change the weight and reps if you like, then tap Start." : check.problem;
    } else if (phase === "running") {
      hintText = "Step 3 of 3: You are lifting. Tap End when the set is finished.";
    } else if (phase === "done") {
      hintText = `Set logged: ${UI.formatNumber(check.weight)} × ${check.reps} = ${UI.formatNumber(check.load)} ${unit} of load. Ending a set also started your rest timer.`;
    }
    const hintLine = hint(hintText, phase === "done");

    const exerciseRow = el(
      "div",
      { class: "tutorial-card tutorial-row" },
      el(
        "span",
        { class: "tutorial-row-text" },
        el("strong", {}, "Bench Press"),
        el("span", {}, "Chest · Barbell"),
      ),
      practice.exerciseAdded
        ? el("span", { class: "tutorial-added" }, "Added")
        : el(
            "button",
            {
              type: "button",
              class: "tutorial-action",
              onclick: () => {
                practice.exerciseAdded = true;
                render();
              },
            },
            "Add",
          ),
    );
    if (!practice.exerciseAdded) {
      return [practiceBadge(), el("h2", { class: "tutorial-title small" }, "Try it: log a set"), hintLine, exerciseRow];
    }

    const startButton = el(
      "button",
      {
        type: "button",
        class: "tutorial-action",
        disabled: !check.ok,
        onclick: () => {
          if (TutorialLogic.checkSet(practice.weight, practice.reps, unit).ok) {
            practice.setPhase = "running";
            render();
          }
        },
      },
      "Start",
    );
    const onType = () => {
      const latest = TutorialLogic.checkSet(practice.weight, practice.reps, unit);
      startButton.disabled = !latest.ok;
      hintLine.textContent = latest.ok
        ? "Step 2 of 3: Change the weight and reps if you like, then tap Start."
        : latest.problem;
    };
    const box = (label, name, value, inputmode) =>
      el(
        "label",
        { class: "tutorial-field" },
        el("span", {}, label),
        el("input", {
          type: "number",
          inputmode,
          min: name === "reps" ? "1" : "0",
          value,
          disabled: phase !== "ready",
          oninput: (event) => {
            practice[name] = event.target.value;
            onType();
          },
        }),
      );
    const setNumber = el(
      "span",
      { class: `tutorial-set-number${phase === "done" ? " done" : ""}`, "aria-label": phase === "done" ? "Set 1, done" : "Set 1" },
      phase === "done" ? icon("check", 20) : "1",
    );
    let setButton = startButton;
    if (phase === "running") {
      setButton = el(
        "button",
        {
          type: "button",
          class: "tutorial-action end",
          onclick: () => {
            practice.setPhase = "done";
            render();
          },
        },
        "End",
      );
    } else if (phase === "done") {
      setButton = null;
    }
    const workoutCard = el(
      "div",
      { class: "tutorial-card" },
      el("span", { class: "tutorial-card-label" }, "Your workout"),
      el(
        "div",
        { class: `tutorial-set ${phase}` },
        setNumber,
        box(unit, "weight", practice.weight, "decimal"),
        box("reps", "reps", practice.reps, "numeric"),
        setButton,
      ),
      phase === "done"
        ? el(
            "div",
            { class: "tutorial-rest" },
            el("span", {}, "Rest 1:30"),
            el("strong", {}, `Load ${UI.formatNumber(check.load)} ${unit}`),
          )
        : null,
    );
    return [practiceBadge(), el("h2", { class: "tutorial-title small" }, "Try it: log a set"), hintLine, exerciseRow, workoutCard];
  }

  function tryFoodSlide() {
    const food = practice.food;
    let hintText = "Step 1 of 2: Tap Log on Breakfast.";
    if (practice.foodListOpen) {
      hintText = "Step 2 of 2: Tap a food to add it to Breakfast.";
    } else if (food) {
      hintText = `Added. Breakfast shows ${food.name}, and Eaten went up by ${food.calories} kcal.`;
    }
    const eaten = food ? String(food.calories) : "0";
    const totals = el(
      "div",
      { class: "tutorial-totals" },
      el("div", { class: "tutorial-card" }, el("span", { class: "tutorial-card-label accent" }, "Eaten"), el("strong", {}, eaten)),
      el("div", { class: "tutorial-card" }, el("span", { class: "tutorial-card-label" }, "Burned"), el("strong", {}, "0")),
    );
    const foodChoices = practice.foodListOpen
      ? el(
          "div",
          { class: "tutorial-food-list" },
          el("span", { class: "tutorial-card-label" }, "In the app you can search any food. Here, pick one:"),
          TutorialLogic.PRACTICE_FOODS.map((choice) =>
            el(
              "button",
              {
                type: "button",
                class: "tutorial-food",
                onclick: () => {
                  practice.food = choice;
                  practice.foodListOpen = false;
                  render();
                },
              },
              el("span", { class: "tutorial-row-text" }, el("strong", {}, choice.name), el("span", {}, choice.portion)),
              el("span", { class: "tutorial-food-calories" }, `${choice.calories} kcal`),
            ),
          ),
        )
      : null;
    const breakfast = el(
      "div",
      { class: "tutorial-card" },
      el(
        "div",
        { class: "tutorial-row" },
        el(
          "span",
          { class: "tutorial-row-text" },
          el("strong", {}, `Breakfast · ${eaten}`),
          el("span", {}, food ? `${food.name} · ${food.portion}` : "Nothing logged yet"),
        ),
        practice.foodListOpen
          ? null
          : el(
              "button",
              {
                type: "button",
                class: "tutorial-action",
                disabled: food !== null,
                onclick: () => {
                  practice.foodListOpen = true;
                  render();
                },
              },
              "Log",
            ),
      ),
      foodChoices,
    );
    return [practiceBadge(), el("h2", { class: "tutorial-title small" }, "Try it: log a food"), hint(hintText, food !== null), totals, breakfast];
  }

  function tryCheckinSlide() {
    const { rpe, checkedIn } = practice;
    let hintText = "Step 1 of 2: How hard was today? Tap a number.";
    if (rpe > 0 && !checkedIn) {
      hintText = "Step 2 of 2: Tap Check in for today.";
    } else if (checkedIn) {
      hintText = `Checked in with RPE ${rpe}. That counts toward your days-a-week goal.`;
    }
    const choices = el(
      "div",
      { class: "tutorial-rpe-grid", role: "group", "aria-label": "RPE from 1 to 10" },
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) =>
        el(
          "button",
          {
            type: "button",
            class: "tutorial-rpe",
            "aria-pressed": value === rpe ? "true" : "false",
            disabled: checkedIn,
            onclick: () => {
              practice.rpe = value;
              render();
            },
          },
          String(value),
        ),
      ),
    );
    const checkInCard = el(
      "div",
      { class: "tutorial-card" },
      el(
        "div",
        { class: "tutorial-row" },
        el("strong", {}, "How hard was today?"),
        el("span", { class: "tutorial-rpe-name" }, rpe > 0 ? `${rpe} · ${WorkoutLogic.rpeLabel(rpe)}` : "– / 10"),
      ),
      choices,
      el("div", { class: "tutorial-rpe-ends" }, el("span", {}, "1 · very easy"), el("span", {}, "10 · max effort")),
      el(
        "button",
        {
          type: "button",
          class: "tutorial-check-in",
          disabled: rpe === 0 || checkedIn,
          onclick: () => {
            practice.checkedIn = true;
            render();
          },
        },
        checkedIn ? "Checked in" : "Check in for today",
      ),
    );
    const week = el(
      "div",
      { class: "tutorial-card" },
      el(
        "div",
        { class: "tutorial-row" },
        el("span", { class: "tutorial-card-label accent" }, "This week"),
        el("strong", {}, checkedIn ? "Checked in today" : "Not checked in yet"),
      ),
      el(
        "div",
        { class: "tutorial-week", "aria-hidden": "true" },
        el("span", { class: checkedIn ? "today checked" : "today" }),
        [1, 2, 3, 4, 5, 6].map(() => el("span", {})),
      ),
    );
    return [practiceBadge(), el("h2", { class: "tutorial-title small" }, "Try it: check in"), hint(hintText, checkedIn), checkInCard, week];
  }

  function doneSlide() {
    const status = practiceStatus();
    const check = TutorialLogic.checkSet(practice.weight, practice.reps, unit);
    const deleted = [
      status.setDone ? `Bench Press, 1 set (${UI.formatNumber(check.load)} ${unit})` : "Practice set",
      status.foodAdded ? `${practice.food.name} (${practice.food.calories} kcal)` : "Practice food",
      status.checkedIn ? `Check-in, RPE ${practice.rpe}` : "Practice check-in",
    ];
    return [
      el("div", { class: "tutorial-icon done" }, icon("check")),
      el("h2", { class: "tutorial-title" }, "You're set"),
      el(
        "div",
        { class: "tutorial-card" },
        el("strong", {}, "Practice entries deleted"),
        el(
          "ul",
          { class: "tutorial-deleted" },
          deleted.map((line) => el("li", {}, icon("check", 18), line)),
        ),
      ),
      el(
        "p",
        { class: "tutorial-text" },
        "Your real log starts empty. What you log from now on stays in this browser, so download a backup from Home now and then. Replay these slides with the ? next to Today.",
      ),
    ];
  }

  const BUILDERS = {
    welcome: welcomeSlide,
    home: () => tabSlide("home"),
    practiceIntro: practiceIntroSlide,
    workouts: () => tabSlide("workouts"),
    tryWorkout: tryWorkoutSlide,
    calories: () => tabSlide("calories"),
    tryFood: tryFoodSlide,
    streak: () => tabSlide("streak"),
    tryCheckin: tryCheckinSlide,
    done: doneSlide,
  };

  function nextLabel(key) {
    if (key === "welcome") return "Show me";
    if (key === "practiceIntro") return "Let's practice";
    return "Next";
  }

  function render() {
    const slides = TutorialLogic.SLIDES;
    const key = slides[index];
    const look = SLIDE_LOOK[key];
    const blocker = TutorialLogic.nextBlocker(key, practiceStatus());
    const isLast = index === slides.length - 1;

    const progress = el(
      "div",
      { class: "recap-progress", "aria-hidden": "true" },
      slides.map((_, position) => el("span", { class: position <= index ? "seen" : "" })),
    );
    const top = el(
      "div",
      { class: "recap-top" },
      el("span", { class: "recap-week" }, look.label || "How to use Sisu"),
      el("button", { type: "button", class: "tutorial-skip", onclick: () => sheet.close() }, "Skip"),
    );
    const nextButton = isLast
      ? el(
          "button",
          {
            type: "button",
            class: "recap-next",
            onclick: () => {
              sheet.close();
              window.location.href = "workouts.html";
            },
          },
          "Start my first workout",
        )
      : el(
          "button",
          {
            type: "button",
            class: `recap-next${blocker ? " locked" : ""}`,
            disabled: Boolean(blocker),
            onclick: () => {
              index += 1;
              render();
              holder.querySelector(".recap-next").focus();
            },
          },
          blocker || nextLabel(key),
        );
    const nav = el(
      "div",
      { class: "recap-nav" },
      el(
        "button",
        {
          type: "button",
          class: "recap-back",
          disabled: index === 0,
          onclick: () => {
            index -= 1;
            render();
          },
        },
        "Back",
      ),
      nextButton,
    );
    holder.replaceChildren(
      el(
        "div",
        { class: `recap-slide tile ${look.tile} tutorial-slide` },
        progress,
        top,
        el("div", { class: `tutorial-body${key.startsWith("try") ? " practice" : ""}` }, BUILDERS[key]()),
        nav,
      ),
    );
  }

  function open() {
    index = 0;
    resetPractice();
    render();
    sheet.showModal();
    holder.querySelector(".recap-next").focus();
  }

  // ----- The ? button, and opening once for someone brand new -----

  const button = document.getElementById("tutorial-open");
  if (button) {
    button.addEventListener("click", open);
  }

  const isSaved = (name) => Store.read(Store.KEYS[name], null) !== null;
  if (TutorialLogic.shouldOpenByItself(isSaved, Store.read(Store.KEYS.tutorialSeen, false))) {
    // Remember first, so a reload doesn't bring it back. If the browser
    // refuses to save, it still opens once now.
    Store.write(Store.KEYS.tutorialSeen, true);
    open();
  }
})();
