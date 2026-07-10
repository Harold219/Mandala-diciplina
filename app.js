(() => {
  "use strict";

  const STORAGE_KEY = "mandala:v1";
  const MONTH_NAMES = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

  // Curated palette so each habit keeps its own identity across list, mandala and grid.
  // Kept away from the coral tone, which is reserved for "missed" days.
  const PALETTE = [
    "#3E9B81", // jade light
    "#C9A15A", // brass
    "#5B8FC7", // steel blue
    "#A57BD1", // plum
    "#9AAE4E", // olive
    "#4FB3AC", // teal
    "#CE8F52", // sand/ochre
    "#B4749A", // mauve
  ];

  function colorForIndex(i) {
    return PALETTE[i % PALETTE.length];
  }

  let today = new Date();
  let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  let currentView = localStorage.getItem("mandala:view") || "radial";
  let lastToggled = null; // { habitId, day } — used to trigger a micro pop only on the cell just tapped

  // ---------- Motivational phrases ----------

  const MOTIVATIONAL_PHRASES = [
    "La disciplina es el puente entre metas y logros.",
    "No esperes motivación, construye hábito.",
    "Cada día que cumples, te construyes a ti mismo.",
    "La constancia vence a lo imposible.",
    "Pequeños pasos, grandes resultados.",
    "Hoy es un buen día para ser mejor que ayer.",
    "El éxito es la suma de pequeños esfuerzos repetidos día tras día.",
    "No importa lo lento que vayas, siempre y cuando no te detengas.",
    "La disciplina es elegir entre lo que quieres ahora y lo que más quieres.",
    "Cada hábito cumplido es un ladrillo de tu futuro.",
    "El hábito no es algo que se hace, es algo que se construye.",
    "Quien domina a sí mismo es más fuerte que quien domina a otros.",
    "La regularidad es más importante que la intensidad.",
    "No necesitas ser perfecto, solo constante.",
    "Cada marca en el mandala es una victoria sobre la pereza.",
    "Disciplina es hacer lo que debes, cuando debes, quieras o no.",
    "La repetición convierte la acción en hábito y el hábito en identidad.",
    "Hoy cumples, mañana agradeces.",
    "Tu futuro yo te está mirando. No lo decepciones.",
    "El camino más corto entre lo que eres y lo que quieres es la disciplina.",
    "No se trata de motivación, se trata de compromiso.",
    "Cada día sin cumplir es un día que no recuperas.",
    "Los hábitos son las autopistas del cambio personal.",
    "La disciplina duele menos que el arrepentimiento.",
    "Sé disciplinado cuando no tienes ganas, eso es lo que te diferencia.",
  ];

  let motvTimer = null;
  let lastPhraseIdx = -1;

  function showRandomPhrase() {
    let idx;
    do { idx = Math.floor(Math.random() * MOTIVATIONAL_PHRASES.length); }
    while (idx === lastPhraseIdx && MOTIVATIONAL_PHRASES.length > 1);
    lastPhraseIdx = idx;
    showToast(MOTIVATIONAL_PHRASES[idx]);
  }

  function startMotvTimer() {
    stopMotvTimer();
    motvTimer = setInterval(showRandomPhrase, 5 * 60 * 1000);
  }

  function stopMotvTimer() {
    if (motvTimer) { clearInterval(motvTimer); motvTimer = null; }
  }

  // ---------- State ----------

  function defaultState() {
    return { habits: [], months: {} };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      if (!parsed.habits) parsed.habits = [];
      if (!parsed.months) parsed.months = {};
      // backfill colors for habits saved before per-habit color existed
      parsed.habits.forEach((h, i) => {
        if (!h.color) h.color = colorForIndex(i);
      });
      return parsed;
    } catch (e) {
      console.error("Estado corrupto, reiniciando", e);
      return defaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadState();

  function monthKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function ensureMonth(key) {
    if (!state.months[key]) {
      state.months[key] = { entries: {}, observations: "", goals: "" };
    }
    return state.months[key];
  }

  function daysInMonth(d) {
    return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  }

  function entryKey(habitId, day) {
    return `${habitId}:${day}`;
  }

  function getEntry(mData, habitId, day) {
    return mData.entries[entryKey(habitId, day)] || 0;
  }

  function isFutureDay(day) {
    const cellDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return cellDate.getTime() > todayStart.getTime();
  }

  function cycleEntry(habitId, day) {
    if (isFutureDay(day)) {
      showToast("Todavía no llega ese día");
      return;
    }
    const key = monthKey(viewDate);
    const mData = ensureMonth(key);
    const ek = entryKey(habitId, day);
    const cur = mData.entries[ek] || 0;
    const next = (cur + 1) % 3;
    if (next === 0) delete mData.entries[ek];
    else mData.entries[ek] = next;
    lastToggled = { habitId, day };
    saveState();
    renderAll();
  }

  function isToday(day) {
    return (
      viewDate.getFullYear() === today.getFullYear() &&
      viewDate.getMonth() === today.getMonth() &&
      day === today.getDate()
    );
  }

  // ---------- Habits ----------

  function addHabit(name) {
    const trimmed = name.trim();
    if (!trimmed) return;
    state.habits.push({
      id: "h" + Date.now() + Math.random().toString(36).slice(2, 6),
      name: trimmed,
      color: colorForIndex(state.habits.length),
    });
    saveState();
    renderAll();
    showToast("Hábito añadido");
  }

  function removeHabit(id) {
    state.habits = state.habits.filter((h) => h.id !== id);
    Object.values(state.months).forEach((m) => {
      Object.keys(m.entries).forEach((k) => {
        if (k.startsWith(id + ":")) delete m.entries[k];
      });
    });
    saveState();
    renderAll();
  }

  function renameHabit(id, name) {
    const h = state.habits.find((h) => h.id === id);
    if (h && name.trim()) {
      h.name = name.trim();
      saveState();
    }
  }

  function computeStreak(habitId) {
    // consecutive "done" days ending at today (or end of viewed month if not current month)
    let count = 0;
    const key = monthKey(viewDate);
    const mData = state.months[key];
    if (!mData) return 0;
    const isCurrentMonth = key === monthKey(today);
    const lastDay = isCurrentMonth ? today.getDate() : daysInMonth(viewDate);
    for (let d = lastDay; d >= 1; d--) {
      if (getEntry(mData, habitId, d) === 1) count++;
      else break;
    }
    return count;
  }

  function completionRate(habitId) {
    const key = monthKey(viewDate);
    const mData = state.months[key];
    const total = daysInMonth(viewDate);
    if (!mData) return 0;
    let done = 0;
    for (let d = 1; d <= total; d++) {
      if (getEntry(mData, habitId, d) === 1) done++;
    }
    return Math.round((done / total) * 100);
  }

  // ---------- Micro animations ----------

  function pulseFade(el) {
    if (!el) return;
    el.classList.remove("soft-refresh");
    // force reflow so the animation can restart even if the class was already present
    void el.offsetWidth;
    el.classList.add("soft-refresh");
  }

  // ---------- Rendering: header ----------

  function renderHeader() {
    document.getElementById("monthLabel").textContent =
      `${MONTH_NAMES[viewDate.getMonth()]} ${viewDate.getFullYear()}`;
  }

  // ---------- Rendering: mandala (SVG) ----------

  function polar(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  }

  function annularSectorPath(cx, cy, rIn, rOut, startAngle, endAngle) {
    const [x1, y1] = polar(cx, cy, rOut, startAngle);
    const [x2, y2] = polar(cx, cy, rOut, endAngle);
    const [x3, y3] = polar(cx, cy, rIn, endAngle);
    const [x4, y4] = polar(cx, cy, rIn, startAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOut} ${rOut} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rIn} ${rIn} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
  }

  function renderMandala() {
    const svg = document.getElementById("mandala");
    svg.innerHTML = "";

    if (state.habits.length === 0) {
      const wrap = document.querySelector(".mandala-wrap");
      svg.style.display = "none";
      if (!document.querySelector(".mandala-empty")) {
        const p = document.createElement("p");
        p.className = "mandala-empty";
        p.textContent = "Añade tu primer hábito para empezar a construir el mandala de este mes.";
        wrap.appendChild(p);
      }
      return;
    } else {
      svg.style.display = "";
      const existingEmpty = document.querySelector(".mandala-empty");
      if (existingEmpty) existingEmpty.remove();
    }

    const cx = 400, cy = 400;
    const N = daysInMonth(viewDate);
    const rInStart = 92;
    const ringThickness = 46;
    const ringGap = 5;
    const gapDeg = Math.max(0.6, Math.min(2.2, 60 / N));
    const anglePer = 360 / N;
    const key = monthKey(viewDate);
    const mData = ensureMonth(key);

    const ns = "http://www.w3.org/2000/svg";

    // rings, from inside out
    state.habits.forEach((habit, i) => {
      const rIn = rInStart + i * (ringThickness + ringGap);
      const rOut = rIn + ringThickness;

      for (let day = 1; day <= N; day++) {
        const start = (day - 1) * anglePer + gapDeg / 2;
        const end = day * anglePer - gapDeg / 2;
        const st = getEntry(mData, habit.id, day);
        const future = isFutureDay(day);
        const justToggled = lastToggled && lastToggled.habitId === habit.id && lastToggled.day === day;
        const path = document.createElementNS(ns, "path");
        path.setAttribute("d", annularSectorPath(cx, cy, rIn, rOut, start, end));
        path.setAttribute(
          "class",
          `cell state-${st}${future ? " is-future" : ""}${justToggled ? " just-toggled" : ""}`
        );
        if (st === 1) path.style.fill = habit.color;
        if (isToday(day)) path.style.stroke = "var(--brass)";
        path.dataset.habit = habit.id;
        path.dataset.day = String(day);
        if (!future) path.addEventListener("click", () => cycleEntry(habit.id, day));
        const title = document.createElementNS(ns, "title");
        title.textContent = future ? `${habit.name} — día ${day} (aún no llega)` : `${habit.name} — día ${day}`;
        path.appendChild(title);
        svg.appendChild(path);
      }
    });

    // outer day labels
    const outerR = rInStart + state.habits.length * (ringThickness + ringGap) + 20;
    const labelStep = N > 20 ? 2 : 1;
    for (let day = 1; day <= N; day += labelStep) {
      const angle = (day - 0.5) * anglePer;
      const [x, y] = polar(cx, cy, outerR, angle);
      const text = document.createElementNS(ns, "text");
      text.setAttribute("x", x.toFixed(2));
      text.setAttribute("y", y.toFixed(2));
      text.setAttribute("text-anchor", "middle");
      text.setAttribute("dominant-baseline", "middle");
      text.setAttribute("class", "mandala-daylabel" + (isToday(day) ? " is-today" : ""));
      text.textContent = String(day);
      svg.appendChild(text);
    }

    // center label
    const monthText = document.createElementNS(ns, "text");
    monthText.setAttribute("x", cx);
    monthText.setAttribute("y", cy - 8);
    monthText.setAttribute("class", "mandala-center-month");
    monthText.textContent = MONTH_NAMES[viewDate.getMonth()];
    svg.appendChild(monthText);

    const yearText = document.createElementNS(ns, "text");
    yearText.setAttribute("x", cx);
    yearText.setAttribute("y", cy + 18);
    yearText.setAttribute("class", "mandala-center-year");
    yearText.textContent = String(viewDate.getFullYear());
    svg.appendChild(yearText);

    const viewBoxR = outerR + 40;
    svg.setAttribute("viewBox", `${cx - viewBoxR} ${cy - viewBoxR} ${viewBoxR * 2} ${viewBoxR * 2}`);
    pulseFade(svg);
  }

  // ---------- Rendering: legend ----------

  function renderLegend() {
    const legend = document.getElementById("legend");
    legend.innerHTML = "";
    state.habits.forEach((habit) => {
      const row = document.createElement("div");
      row.className = "legend-item";

      const dot = document.createElement("span");
      dot.className = "legend-dot";
      dot.style.background = habit.color;

      const nameInput = document.createElement("input");
      nameInput.className = "legend-name";
      nameInput.value = habit.name;
      nameInput.maxLength = 40;
      nameInput.addEventListener("change", () => renameHabit(habit.id, nameInput.value));

      const streak = document.createElement("span");
      streak.className = "legend-streak";
      const s = computeStreak(habit.id);
      const pct = completionRate(habit.id);
      streak.innerHTML = `<b>${s}d</b> racha · ${pct}%`;

      const del = document.createElement("button");
      del.className = "legend-del";
      del.setAttribute("aria-label", `Eliminar ${habit.name}`);
      del.textContent = "×";
      del.addEventListener("click", () => {
        if (!confirm(`¿Eliminar "${habit.name}" y todo su historial?`)) return;
        row.classList.add("is-removing");
        setTimeout(() => removeHabit(habit.id), 200);
      });

      row.append(dot, nameInput, streak, del);
      legend.appendChild(row);
    });
  }

  // ---------- Rendering: grid / ledger ----------

  function renderGrid() {
    const table = document.getElementById("ledgerTable");
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");
    thead.innerHTML = "";
    tbody.innerHTML = "";

    const N = daysInMonth(viewDate);
    const key = monthKey(viewDate);
    const mData = ensureMonth(key);

    const headRow = document.createElement("tr");
    const corner = document.createElement("th");
    corner.className = "habit-col";
    corner.textContent = "Hábito";
    headRow.appendChild(corner);
    for (let d = 1; d <= N; d++) {
      const th = document.createElement("th");
      th.textContent = String(d);
      if (isToday(d)) th.classList.add("is-today");
      headRow.appendChild(th);
    }
    thead.appendChild(headRow);

    if (state.habits.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.className = "habit-col";
      td.textContent = "Sin hábitos aún";
      td.colSpan = N + 1;
      td.style.color = "var(--paper-dim)";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    state.habits.forEach((habit) => {
      const tr = document.createElement("tr");
      const nameTd = document.createElement("td");
      nameTd.className = "habit-col";

      const dot = document.createElement("span");
      dot.className = "habit-col-dot";
      dot.style.background = habit.color;
      nameTd.appendChild(dot);
      nameTd.appendChild(document.createTextNode(habit.name));
      tr.appendChild(nameTd);

      for (let d = 1; d <= N; d++) {
        const td = document.createElement("td");
        const future = isFutureDay(d);
        td.className = "cell-td" + (future ? " is-future" : "");
        const st = getEntry(mData, habit.id, d);
        const justToggled = lastToggled && lastToggled.habitId === habit.id && lastToggled.day === d;
        const sw = document.createElement("span");
        sw.className = `swatch state-${st}${justToggled ? " just-toggled" : ""}`;
        if (st === 1) sw.style.background = habit.color;
        td.appendChild(sw);
        if (!future) td.addEventListener("click", () => cycleEntry(habit.id, d));
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    });
    pulseFade(document.querySelector(".grid-scroll"));
  }

  // ---------- Rendering: notes & stats ----------

  function renderNotes() {
    const key = monthKey(viewDate);
    const mData = ensureMonth(key);
    const obs = document.getElementById("observations");
    const goals = document.getElementById("goals");
    obs.value = mData.observations || "";
    goals.value = mData.goals || "";
    obs.oninput = () => { mData.observations = obs.value; saveState(); };
    goals.oninput = () => { mData.goals = goals.value; saveState(); };
  }

  function renderStats() {
    const stats = document.getElementById("stats");
    stats.innerHTML = "";
    if (state.habits.length === 0) return;
    const N = daysInMonth(viewDate);
    const key = monthKey(viewDate);
    const mData = state.months[key];
    let totalDone = 0, totalPossible = state.habits.length * N;
    if (mData) {
      state.habits.forEach((h) => {
        for (let d = 1; d <= N; d++) if (getEntry(mData, h.id, d) === 1) totalDone++;
      });
    }
    const pct = totalPossible ? Math.round((totalDone / totalPossible) * 100) : 0;
    const bestStreak = Math.max(0, ...state.habits.map((h) => computeStreak(h.id)));

    const pill1 = document.createElement("span");
    pill1.className = "stat-pill";
    pill1.innerHTML = `Cumplimiento del mes: <b>${pct}%</b>`;
    const pill2 = document.createElement("span");
    pill2.className = "stat-pill";
    pill2.innerHTML = `Mejor racha activa: <b>${bestStreak} día${bestStreak === 1 ? "" : "s"}</b>`;
    stats.append(pill1, pill2);
  }

  // ---------- View switching ----------

  function setView(view) {
    currentView = view;
    localStorage.setItem("mandala:view", view);
    const radial = document.getElementById("view-radial");
    const grid = document.getElementById("view-grid");
    radial.hidden = view !== "radial";
    grid.hidden = view !== "grid";
    pulseFade(view === "radial" ? radial : grid);
    document.querySelectorAll(".switch-btn").forEach((b) => {
      const active = b.dataset.view === view;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
  }

  // ---------- Toast ----------

  let toastTimer;
  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-visible"), 1800);
  }

  // ---------- Master render ----------

  function renderAll() {
    renderHeader();
    renderMandala();
    renderLegend();
    renderGrid();
    renderNotes();
    renderStats();
  }

  // ---------- Events ----------

  document.getElementById("prevMonth").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
    renderAll();
  });
  document.getElementById("nextMonth").addEventListener("click", () => {
    viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
    renderAll();
  });

  document.querySelectorAll(".switch-btn").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });

  document.getElementById("addHabitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("newHabitInput");
    addHabit(input.value);
    input.value = "";
  });

  document.getElementById("addHabitFormGrid").addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("newHabitInputGrid");
    addHabit(input.value);
    input.value = "";
  });

  // ---------- Init ----------

  setView(currentView);
  renderAll();
  showRandomPhrase();
  startMotvTimer();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch((e) => console.warn("SW no registrado", e));
    });
  }
})();
