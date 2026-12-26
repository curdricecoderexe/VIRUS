"use strict";

// "My Brain": one tree of everything the user is growing — study topics,
// projects and their tasks, habits, goals, notes, money, body and life
// balance — with a 0–100 progress on every branch, plus a today-vs-yesterday
// recap for the daily check-up.

const Project = require("../models/Project");
const Task = require("../models/Task");
const Habit = require("../models/Habit");
const HabitEntry = require("../models/HabitEntry");
const Note = require("../models/Note");
const DayLog = require("../models/DayLog");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
const StudySession = require("../models/StudySession");
const LibraryItem = require("../models/LibraryItem");
const Place = require("../models/Place");
const study = require("./study.service");
const life = require("./life.service");

const DAY = 86400000;
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const r1 = (n) => Math.round(n * 10) / 10;
const pctOf = (v, t) => (t > 0 ? clamp((v / t) * 100) : null);
const mean = (xs) => {
  const ok = xs.filter((x) => typeof x === "number");
  return ok.length ? clamp(ok.reduce((a, b) => a + b, 0) / ok.length) : null;
};

/** Generic node: value/target in `unit`, progress 0–100 (or null). */
function node(id, name, extra = {}) {
  return { id: String(id), name, value: 0, target: 0, unit: "", done: false, progress: null, children: [], ...extra };
}

/** Progress of a parent = average of its children's progress. */
function roll(n) {
  if (!n.children.length) return n.progress;
  const kids = n.children.map(roll);
  if (n.progress === null || n.progress === undefined) n.progress = mean(kids);
  return n.progress;
}

function emptyArea(area, name, href, hint) {
  area.children.push(node(`${area.id}-empty`, name, { href, hint, empty: true }));
  return area;
}

// ── areas ─────────────────────────────────────────────

async function studyArea(userId, todayKey, tz) {
  const [tree, recent] = await Promise.all([
    study.topics.tree(userId),
    StudySession.find({ user: userId, startedAt: { $gte: new Date(Date.now() - 2 * DAY) } })
      .select("focusSeconds startedAt")
      .lean(),
  ]);
  const area = node("study", "Study", { kind: "study", unit: "min", href: "/study?tab=Topics", icon: "🎓" });
  const map = (t) =>
    node(t.id, t.name, {
      unit: "min",
      value: t.totalMinutes || 0,
      target: t.totalTargetMinutes || 0,
      done: !!t.done,
      progress: t.done ? 100 : t.children.length ? null : pctOf(t.totalMinutes || 0, t.totalTargetMinutes || 0),
      lastAt: t.lastStudiedAt || null,
      href: "/study?tab=Topics",
      children: t.children.map(map),
    });
  area.children = tree.map(map);
  area.value = r1(tree.reduce((s, t) => s + (t.totalMinutes || 0), 0));
  area.target = tree.reduce((s, t) => s + (t.totalTargetMinutes || 0), 0);
  area.today = Math.round(
    recent.filter((s) => life.localYMD(s.startedAt, tz) === todayKey).reduce((s, x) => s + x.focusSeconds / 60, 0)
  );
  if (!area.children.length) emptyArea(area, "Map a subject", "/study?tab=Topics", "Add a subject and its topics");
  return area;
}

async function workArea(userId, todayKey, tz) {
  const [projects, tasks] = await Promise.all([
    Project.find({ user: userId, status: { $ne: "ARCHIVED" } }).sort({ order: 1, updatedAt: -1 }).limit(14).lean(),
    Task.find({ user: userId }).select("title status project completedAt updatedAt dueDate").sort({ updatedAt: -1 }).limit(600).lean(),
  ]);
  const area = node("work", "Projects & tasks", { kind: "work", unit: "tasks", href: "/projects", icon: "🛠️" });
  const byProject = new Map();
  for (const t of tasks) {
    const k = t.project ? String(t.project) : "loose";
    if (!byProject.has(k)) byProject.set(k, []);
    byProject.get(k).push(t);
  }
  const taskLeaf = (t) =>
    node(t._id, t.title, {
      unit: "task",
      value: t.status === "DONE" ? 1 : 0,
      target: 1,
      done: t.status === "DONE",
      progress: t.status === "DONE" ? 100 : t.status === "IN_PROGRESS" ? 50 : 0,
      lastAt: t.completedAt || t.updatedAt,
      href: t.project ? `/projects/${t.project}` : "/tasks",
    });
  const group = (id, name, list, extra) => {
    const open = list.filter((t) => t.status !== "DONE")
    const done = list.filter((t) => t.status === "DONE")
    const shown = [...open.slice(0, 14), ...done.slice(0, Math.max(4, 18 - Math.min(open.length, 14)))];
    return node(id, name, {
      unit: "tasks",
      value: done.length,
      target: list.length,
      progress: pctOf(done.length, list.length),
      lastAt: list[0]?.updatedAt || null,
      children: shown.map(taskLeaf),
      ...extra,
    });
  };
  for (const p of projects) {
    const list = byProject.get(String(p._id)) || [];
    const g = group(p._id, p.name, list, { href: `/projects/${p._id}`, color: p.color, done: p.status === "COMPLETED" });
    if (!list.length) g.progress = p.status === "COMPLETED" ? 100 : p.progress || 0;
    area.children.push(g);
  }
  const loose = byProject.get("loose") || [];
  if (loose.length) area.children.push(group("tasks-loose", "Everyday tasks", loose, { href: "/tasks" }));
  area.value = tasks.filter((t) => t.status === "DONE").length;
  area.target = tasks.length;
  area.today = tasks.filter((t) => t.completedAt && life.localYMD(t.completedAt, tz) === todayKey).length;
  if (!area.children.length) emptyArea(area, "Start a project", "/projects", "Projects and tasks grow here");
  return area;
}

async function habitArea(userId, todayKey) {
  const from = life.addDays(todayKey, -29);
  const [habits, entries] = await Promise.all([
    Habit.find({ user: userId, active: true, archivedAt: null }).sort({ order: 1 }).lean(),
    HabitEntry.find({ user: userId, completed: true, date: { $gte: from, $lte: todayKey } }).select("habit date").lean(),
  ]);
  const area = node("habits", "Habits", { kind: "habits", unit: "days", href: "/consistency", icon: "🌱" });
  const counts = new Map();
  const todaySet = new Set();
  for (const e of entries) {
    const k = String(e.habit);
    counts.set(k, (counts.get(k) || 0) + 1);
    if (e.date === todayKey) todaySet.add(k);
  }
  for (const h of habits) {
    const k = String(h._id);
    const weekly = h.frequency?.type === "weekly";
    const target = weekly ? Math.max(1, h.frequency?.target || 1) * 4 : 30;
    const v = counts.get(k) || 0;
    area.children.push(
      node(k, h.name, {
        unit: "days",
        value: v,
        target,
        progress: pctOf(v, target),
        done: todaySet.has(k),
        streak: h.stats?.currentStreak || 0,
        lastAt: h.stats?.lastCompletedOn || null,
        href: "/consistency",
        color: h.color,
      })
    );
  }
  area.value = entries.length;
  area.today = todaySet.size;
  area.todayOf = habits.length;
  if (!area.children.length) emptyArea(area, "Plant a habit", "/consistency", "Daily habits bloom here");
  return area;
}

async function goalsArea(userId, year, profile) {
  const area = node("goals", "Goals & balance", { kind: "goals", unit: "%", href: "/life", icon: "🎯" });
  const goals = (profile.goals || []).filter((g) => g.year === year);
  if (goals.length) {
    area.children.push(
      node("goals-year", `${year} goals`, {
        unit: "%",
        href: "/life",
        children: goals.map((g) =>
          node(g._id || g.id || g.title, g.title, {
            unit: "%",
            value: g.done ? 100 : g.progress || 0,
            target: 100,
            done: !!g.done,
            progress: g.done ? 100 : clamp(g.progress || 0),
            href: "/life",
          })
        ),
      })
    );
  }
  const wheel = (profile.wheel || []).at(-1);
  if (wheel?.ratings) {
    const ratings = wheel.ratings instanceof Map ? Object.fromEntries(wheel.ratings) : wheel.ratings;
    area.children.push(
      node("wheel", "Life balance", {
        unit: "/10",
        href: "/life",
        children: life.LIFE_AREAS.map((a) =>
          node(`wheel-${a}`, a[0].toUpperCase() + a.slice(1), {
            unit: "/10",
            value: ratings[a] || 0,
            target: 10,
            progress: pctOf(ratings[a] || 0, 10),
            href: "/life",
          })
        ),
      })
    );
  }
  if (!area.children.length) emptyArea(area, "Set a goal", "/life", "Goals and your life wheel live here");
  return area;
}

async function notesArea(userId, todayKey, tz) {
  const notes = await Note.find({ user: userId, archived: { $ne: true } })
    .select("title folder body createdAt updatedAt favorite")
    .sort({ updatedAt: -1 })
    .limit(300)
    .lean();
  const area = node("notes", "Notes & ideas", { kind: "notes", unit: "words", href: "/notes", icon: "💡" });
  const folders = new Map();
  for (const n of notes) {
    const f = n.folder || "Unfiled";
    if (!folders.has(f)) folders.set(f, []);
    folders.get(f).push(n);
  }
  const words = (b) => (b ? String(b).split(/\s+/).filter(Boolean).length : 0);
  for (const [f, list] of [...folders.entries()].slice(0, 8)) {
    const kids = list.slice(0, 10).map((n) =>
      node(n._id, n.title, { unit: "words", value: words(n.body), done: !!n.favorite, lastAt: n.updatedAt, href: `/notes/${n._id}` })
    );
    area.children.push(
      node(`folder-${f}`, f, { unit: "words", value: kids.reduce((s, k) => s + k.value, 0), count: list.length, lastAt: list[0].updatedAt, href: "/notes", children: kids })
    );
  }
  area.value = notes.length;
  area.today = notes.filter((n) => life.localYMD(n.createdAt, tz) === todayKey).length;
  if (!area.children.length) emptyArea(area, "Write a note", "/notes", "Ideas and notes connect here");
  return area;
}

async function bodyArea(userId, todayKey, profile) {
  const from = life.addDays(todayKey, -6);
  const logs = await DayLog.find({ user: userId, date: { $gte: from, $lte: todayKey } }).lean();
  const area = node("body", "Body & mind", { kind: "body", unit: "", href: "/today", icon: "💧" });
  const avg = (k, filter = (v) => v !== null && v !== undefined) => {
    const xs = logs.map((l) => l[k]).filter(filter);
    return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  };
  const sum = (k) => logs.reduce((s, l) => s + (l[k] || 0), 0);
  const water = avg("water", (v) => typeof v === "number" && v > 0);
  const sleep = avg("sleepMinutes", (v) => typeof v === "number" && v > 0);
  const mood = avg("mood", (v) => typeof v === "number");
  const energy = avg("energy", (v) => typeof v === "number");
  const score = avg("score", (v) => typeof v === "number");
  const leaf = (id, name, value, target, unit) =>
    node(`body-${id}`, name, { unit, value: value === null ? 0 : r1(value), target, progress: value === null ? null : pctOf(value, target), href: "/today" });
  area.children = [
    leaf("water", "Water (glasses/day)", water, profile.waterGoal || 8, "glasses"),
    leaf("sleep", "Sleep (avg)", sleep, profile.sleepGoalMinutes || 480, "min"),
    leaf("mood", "Mood", mood, 5, "/5"),
    leaf("energy", "Energy", energy, 100, "%"),
    leaf("breath", "Breathing (7 days)", sum("breathMinutes"), 35, "min"),
    leaf("score", "Day score (avg)", score, 100, "/100"),
  ];
  area.value = logs.length;
  area.target = 7;
  return area;
}

async function moneyArea(userId, tz) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1) - DAY); // a day early covers any tz
  const [tx, budgets] = await Promise.all([
    Transaction.find({ user: userId, date: { $gte: monthStart } }).populate("category", "name").lean(),
    Budget.find({ user: userId, active: true }).populate("category", "name").lean(),
  ]);
  const month = life.localYMD(now, tz).slice(0, 7);
  const mine = tx.filter((t) => life.localYMD(t.date, tz).slice(0, 7) === month);
  const area = node("money", "Money", { kind: "money", unit: "₹", href: "/finance", icon: "💰" });
  const spentBy = new Map();
  let income = 0;
  let expense = 0;
  for (const t of mine) {
    if (t.kind === "income") income += t.amount;
    else if (t.kind === "expense") {
      expense += t.amount;
      const name = t.category?.name || "Other";
      spentBy.set(name, (spentBy.get(name) || 0) + t.amount);
    }
  }
  const budgetBy = new Map(budgets.filter((b) => b.period === "monthly").map((b) => [b.category?.name || "Other", b.amount]));
  const names = new Set([...spentBy.keys(), ...budgetBy.keys()]);
  const cats = [...names].map((n) => {
    const v = spentBy.get(n) || 0;
    const t = budgetBy.get(n) || 0;
    // Under budget is good: progress = how much of the budget is still free.
    return node(`money-${n}`, n, { unit: "₹", value: Math.round(v), target: t, progress: t ? clamp(100 - (v / t) * 100) : null, href: "/finance" });
  });
  if (cats.length) area.children.push(node("money-spend", "Spending this month", { unit: "₹", value: Math.round(expense), href: "/finance", children: cats }));
  if (income || expense) {
    const saved = income - expense;
    area.children.push(
      node("money-saved", "Saved this month", { unit: "₹", value: Math.max(0, Math.round(saved)), target: Math.round(income * 0.2), progress: income ? clamp((saved / (income * 0.2)) * 100) : null, href: "/finance" })
    );
  }
  area.value = Math.round(income - expense);
  if (!area.children.length) emptyArea(area, "Log money", "/finance", "Budgets and savings show here");
  return area;
}

// ── recap ─────────────────────────────────────────────

async function recap(userId, todayKey, tz, profile, areas) {
  const yKey = life.addDays(todayKey, -1);
  const since = new Date(Date.now() - 3 * DAY);
  const [scores, tasks, habitEntries, habitsCount, notes, sessions, logs] = await Promise.all([
    life.scoreRange(userId, yKey, todayKey, tz, profile),
    Task.find({ user: userId, completedAt: { $gte: since } }).select("completedAt").lean(),
    HabitEntry.find({ user: userId, completed: true, date: { $in: [yKey, todayKey] } }).select("date").lean(),
    Habit.countDocuments({ user: userId, active: true, archivedAt: null }),
    Note.find({ user: userId, createdAt: { $gte: since } }).select("createdAt").lean(),
    StudySession.find({ user: userId, startedAt: { $gte: since } }).select("focusSeconds startedAt").lean(),
    DayLog.find({ user: userId, date: { $in: [yKey, todayKey] } }).lean(),
  ]);
  const day = (key) => {
    const s = scores.find((x) => x.date === key) || {};
    const log = logs.find((l) => l.date === key) || {};
    return {
      date: key,
      score: s.score || 0,
      studyMinutes: Math.round(sessions.filter((x) => life.localYMD(x.startedAt, tz) === key).reduce((a, x) => a + x.focusSeconds / 60, 0)),
      tasksDone: tasks.filter((t) => life.localYMD(t.completedAt, tz) === key).length,
      habitsDone: habitEntries.filter((e) => e.date === key).length,
      habitsTotal: habitsCount,
      notesWritten: notes.filter((n) => life.localYMD(n.createdAt, tz) === key).length,
      water: log.water || 0,
      top3Done: (log.top3 || []).filter((t) => t.done).length,
      mood: log.mood ?? null,
    };
  };
  const ranked = areas.filter((a) => typeof a.progress === "number").sort((a, b) => b.progress - a.progress);
  return {
    today: day(todayKey),
    yesterday: day(yKey),
    strongest: ranked[0] ? { id: ranked[0].id, name: ranked[0].name, progress: ranked[0].progress } : null,
    needsLove: ranked.length > 1 ? { id: ranked.at(-1).id, name: ranked.at(-1).name, progress: ranked.at(-1).progress } : null,
  };
}

const LIB_LABEL = { book: "Books", novel: "Novels", movie: "Movies", series: "Series", anime: "Anime", manga: "Manga", podcast: "Podcasts", game: "Games" };
const PLACE_LABEL = { trip: "Trips", food: "Food spots", cafe: "Cafes", place: "Places", activity: "Activities", stay: "Stays" };

/** Explore & enjoy: trips, food spots and places, plus books/movies/anime. */
async function exploreArea(userId, todayKey, tz) {
  const [lib, places] = await Promise.all([
    LibraryItem.find({ user: userId }).select("kind title status progress total unit updatedAt finishedAt").sort({ updatedAt: -1 }).limit(400).lean(),
    Place.find({ user: userId }).select("kind title status city checklist updatedAt visitedAt startDate").sort({ updatedAt: -1 }).limit(400).lean(),
  ]);
  const area = node("explore", "Explore & enjoy", { kind: "explore", unit: "items", href: "/explore", icon: "🧭" });
  const libProgress = (it) =>
    it.status === "done" ? 100 : it.total ? clamp((it.progress / it.total) * 100) : it.status === "in_progress" ? 50 : 0;
  const placeProgress = (p) => {
    if (p.status === "visited") return 100;
    if (p.checklist?.length) return clamp((p.checklist.filter((c) => c.done).length / p.checklist.length) * 50 + (p.status === "planned" ? 25 : 0));
    return p.status === "planned" ? 30 : 0;
  };
  const group = (id, name, list, href, toNode) => {
    if (!list.length) return;
    const kids = list.slice(0, 12).map(toNode);
    const done = list.filter((x) => x.status === "done" || x.status === "visited").length;
    area.children.push(
      node(id, name, { unit: "items", value: done, target: list.length, count: list.length, href, lastAt: list[0].updatedAt, progress: clamp((done / list.length) * 100), children: kids })
    );
  };
  for (const kind of Object.keys(PLACE_LABEL)) {
    group(`explore-${kind}`, PLACE_LABEL[kind], places.filter((p) => p.kind === kind), `/explore?kind=${kind}`, (p) =>
      node(p._id, p.title, { unit: "", done: p.status === "visited", progress: placeProgress(p), lastAt: p.updatedAt, hint: p.city || p.status, href: "/explore" })
    );
  }
  for (const kind of Object.keys(LIB_LABEL)) {
    group(`library-${kind}`, LIB_LABEL[kind], lib.filter((x) => x.kind === kind), `/library?kind=${kind}`, (x) =>
      node(x._id, x.title, { unit: x.unit || "", value: x.progress || 0, target: x.total || 0, done: x.status === "done", progress: libProgress(x), lastAt: x.updatedAt, href: "/library" })
    );
  }
  area.value = lib.length + places.length;
  area.today =
    lib.filter((x) => x.finishedAt && life.localYMD(x.finishedAt, tz) === todayKey).length +
    places.filter((p) => p.visitedAt && life.localYMD(p.visitedAt, tz) === todayKey).length;
  if (!area.children.length) emptyArea(area, "Plan a trip or add a book", "/explore", "Trips, food spots, books, movies and anime connect here");
  return area;
}

async function brain(userId, { tz = "UTC" } = {}) {
  const todayKey = life.localYMD(new Date(), tz);
  const profile = await life.getProfile(userId);
  const plain = profile.toObject ? profile.toObject() : profile;
  const areas = await Promise.all([
    studyArea(userId, todayKey, tz),
    workArea(userId, todayKey, tz),
    habitArea(userId, todayKey),
    goalsArea(userId, Number(todayKey.slice(0, 4)), plain),
    notesArea(userId, todayKey, tz),
    bodyArea(userId, todayKey, plain),
    moneyArea(userId, tz),
    exploreArea(userId, todayKey, tz),
  ]);
  areas.forEach(roll);
  const overall = mean(areas.map((a) => a.progress)) ?? 0;
  return { date: todayKey, overall, areas, recap: await recap(userId, todayKey, tz, plain, areas) };
}

// ── analytics ─────────────────────────────────────────

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function hourIn(date, tz) {
  const h = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", hourCycle: "h23" }).format(date);
  return Number(h) % 24;
}

/** Pearson r over paired values (null when too few pairs or no spread). */
function pearson(pairs) {
  const ps = pairs.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  if (ps.length < 5) return null;
  const n = ps.length;
  const ma = ps.reduce((s, p) => s + p[0], 0) / n;
  const mb = ps.reduce((s, p) => s + p[1], 0) / n;
  let num = 0;
  let da = 0;
  let db = 0;
  for (const [a, b] of ps) {
    num += (a - ma) * (b - mb);
    da += (a - ma) ** 2;
    db += (b - mb) ** 2;
  }
  return da && db ? Math.round((num / Math.sqrt(da * db)) * 100) / 100 : null;
}

async function analytics(userId, { tz = "UTC", days = 90 } = {}) {
  const span = [30, 90, 180, 365].includes(Number(days)) ? Number(days) : 90;
  const to = life.localYMD(new Date(), tz);
  const from = life.addDays(to, -(span - 1));
  const prevTo = life.addDays(from, -1);
  const prevFrom = life.addDays(prevTo, -(Math.min(span, 30) - 1)); // a recent baseline, cheap
  const winStart = new Date(Date.parse(`${from}T00:00:00Z`) - DAY);
  const profile = await life.getProfile(userId);
  const plain = profile.toObject ? profile.toObject() : profile;

  const [libDone, visited] = await Promise.all([
    LibraryItem.find({ user: userId, finishedAt: { $gte: winStart } }).select("finishedAt kind").lean(),
    Place.find({ user: userId, visitedAt: { $gte: winStart } }).select("visitedAt kind").lean(),
  ]);
  const [rows, prevRows, tasksDoneList, tasksCreated, allTasks, notes, sessions, habits, entries, tx] = await Promise.all([
    life.scoreRange(userId, from, to, tz, plain),
    life.scoreRange(userId, prevFrom, prevTo, tz, plain),
    Task.find({ user: userId, completedAt: { $gte: winStart } }).select("completedAt").lean(),
    Task.find({ user: userId, createdAt: { $gte: winStart } }).select("createdAt").lean(),
    Task.find({ user: userId }).select("status priority dueDate").lean(),
    Note.find({ user: userId, createdAt: { $gte: winStart } }).select("createdAt body").lean(),
    StudySession.find({ user: userId, startedAt: { $gte: winStart } }).select("startedAt focusSeconds subject").lean(),
    Habit.find({ user: userId, active: true, archivedAt: null }).select("name color createdAt").lean(),
    HabitEntry.find({ user: userId, completed: true, date: { $gte: from, $lte: to } }).select("habit date").lean(),
    Transaction.find({ user: userId, date: { $gte: winStart } }).populate("category", "name").select("kind amount date category").lean(),
  ]);

  const inRange = (k) => k >= from && k <= to;
  const bump = (m, k, v = 1) => m.set(k, (m.get(k) || 0) + v);
  const done = new Map();
  const created = new Map();
  const noteN = new Map();
  const wordN = new Map();
  const study = new Map();
  const spend = new Map();
  const earn = new Map();
  const byHour = Array.from({ length: 24 }, (_, hour) => ({ hour, study: 0, tasks: 0 }));
  const subjects = new Map();
  const categories = new Map();

  for (const t of tasksDoneList) {
    const k = life.localYMD(t.completedAt, tz);
    if (!inRange(k)) continue;
    bump(done, k);
    byHour[hourIn(t.completedAt, tz)].tasks += 1;
  }
  for (const t of tasksCreated) {
    const k = life.localYMD(t.createdAt, tz);
    if (inRange(k)) bump(created, k);
  }
  for (const n of notes) {
    const k = life.localYMD(n.createdAt, tz);
    if (!inRange(k)) continue;
    bump(noteN, k);
    bump(wordN, k, n.body ? String(n.body).split(/\s+/).filter(Boolean).length : 0);
  }
  for (const s of sessions) {
    const k = life.localYMD(s.startedAt, tz);
    if (!inRange(k)) continue;
    const m = (s.focusSeconds || 0) / 60;
    bump(study, k, m);
    byHour[hourIn(s.startedAt, tz)].study += m;
    bump(subjects, s.subject || "General", m);
  }
  for (const t of tx) {
    const k = life.localYMD(t.date, tz);
    if (!inRange(k)) continue;
    if (t.kind === "expense") {
      bump(spend, k, t.amount);
      bump(categories, t.category?.name || "Other", t.amount);
    } else if (t.kind === "income") bump(earn, k, t.amount);
  }

  const enjoyed = new Map();
  const explored = new Map();
  for (const x of libDone) {
    const k = life.localYMD(x.finishedAt, tz);
    if (inRange(k)) bump(enjoyed, k);
  }
  for (const p of visited) {
    const k = life.localYMD(p.visitedAt, tz);
    if (inRange(k)) bump(explored, k);
  }

  const daily = rows.map((r) => ({
    date: r.date,
    score: r.score,
    study: Math.round(study.get(r.date) || 0),
    tasksDone: done.get(r.date) || 0,
    tasksCreated: created.get(r.date) || 0,
    habitsDone: r.habitsDone,
    habitsDue: r.habitsDue,
    notes: noteN.get(r.date) || 0,
    words: wordN.get(r.date) || 0,
    water: r.water || 0,
    sleep: r.sleepMinutes,
    mood: r.mood,
    energy: r.energy,
    top3: r.top3Done,
    logged: r.logged,
    expense: Math.round(spend.get(r.date) || 0),
    income: Math.round(earn.get(r.date) || 0),
    finished: enjoyed.get(r.date) || 0,
    visited: explored.get(r.date) || 0,
  }));

  // Weekday pattern (averages over the days of that weekday in range).
  const wk = WEEKDAYS.map((day) => ({ day, n: 0, score: 0, study: 0, tasks: 0, habits: 0 }));
  for (const d of daily) {
    const w = (new Date(`${d.date}T00:00:00Z`).getUTCDay() + 6) % 7;
    const x = wk[w];
    x.n += 1;
    x.score += d.score;
    x.study += d.study;
    x.tasks += d.tasksDone;
    x.habits += d.habitsDue ? d.habitsDone / d.habitsDue : 0;
  }
  const byWeekday = wk.map(({ day, n, score, study: st, tasks, habits: hb }) => ({
    day,
    score: n ? Math.round(score / n) : 0,
    study: n ? Math.round(st / n) : 0,
    tasks: n ? r1(tasks / n) : 0,
    habitRate: n ? Math.round((hb / n) * 100) : 0,
  }));

  // Habit-by-habit completion rate over the days each habit existed.
  const perHabit = new Map();
  for (const e of entries) bump(perHabit, String(e.habit));
  const habitRates = habits
    .map((h) => {
      const born = life.localYMD(h.createdAt, tz);
      const start = born > from ? born : from;
      const due = Math.max(1, Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY) + 1);
      const n = perHabit.get(String(h._id)) || 0;
      return { name: h.name, done: n, due, rate: Math.min(100, Math.round((n / due) * 100)) };
    })
    .sort((a, b) => b.rate - a.rate);

  const sum = (k) => daily.reduce((s, d) => s + (d[k] || 0), 0);
  const avgOf = (list, k) => {
    const xs = list.map((d) => d[k]).filter((v) => typeof v === "number");
    return xs.length ? r1(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
  };
  const dueSum = sum("habitsDue");
  let streak = 0;
  let best = 0;
  let run = 0;
  for (const d of daily) {
    run = d.score >= 40 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  for (let i = daily.length - 1; i >= 0 && daily[i].score >= 40; i -= 1) streak += 1;
  const income = sum("income");
  const expense = sum("expense");

  const totals = {
    avgScore: avgOf(daily, "score") || 0,
    studyMinutes: sum("study"),
    tasksDone: sum("tasksDone"),
    tasksCreated: sum("tasksCreated"),
    habitRate: dueSum ? Math.round((sum("habitsDone") / dueSum) * 100) : null,
    notes: sum("notes"),
    words: sum("words"),
    income,
    expense,
    saved: income - expense,
    finished: sum("finished"),
    visited: sum("visited"),
    avgSleep: avgOf(daily.filter((d) => d.sleep), "sleep"),
    avgMood: avgOf(daily, "mood"),
    avgWater: avgOf(daily.filter((d) => d.logged), "water"),
    goodDays: daily.filter((d) => d.score >= 70).length,
    showedUp: daily.filter((d) => d.score >= 40).length,
    loggedDays: daily.filter((d) => d.logged).length,
    currentStreak: streak,
    bestStreak: best,
  };
  const prevDue = prevRows.reduce((s, d) => s + d.habitsDue, 0);
  const recent = daily.slice(-Math.min(span, 30));
  const recentDue = recent.reduce((s, d) => s + d.habitsDue, 0);
  const compare = {
    window: prevRows.length,
    recentScore: avgOf(recent, "score") || 0,
    prevScore: avgOf(prevRows, "score") || 0,
    recentHabitRate: recentDue ? Math.round((recent.reduce((s, d) => s + d.habitsDone, 0) / recentDue) * 100) : null,
    prevHabitRate: prevDue ? Math.round((prevRows.reduce((s, d) => s + d.habitsDone, 0) / prevDue) * 100) : null,
  };

  const statusCount = {};
  const openPriority = {};
  let overdue = 0;
  const now = Date.now();
  for (const t of allTasks) {
    statusCount[t.status] = (statusCount[t.status] || 0) + 1;
    if (t.status !== "DONE") {
      openPriority[t.priority] = (openPriority[t.priority] || 0) + 1;
      if (t.dueDate && t.dueDate.getTime() < now) overdue += 1;
    }
  }

  const logged = daily.filter((d) => d.logged);
  const correlations = {
    sleep: pearson(logged.filter((d) => d.sleep).map((d) => [d.sleep / 60, d.score])),
    mood: pearson(logged.filter((d) => d.mood !== null).map((d) => [d.mood, d.score])),
    water: pearson(logged.map((d) => [d.water, d.score])),
    study: daily.filter((d) => d.study > 0).length >= 5 ? pearson(daily.map((d) => [d.study, d.score])) : null,
  };

  return {
    from,
    to,
    days: span,
    daily,
    byWeekday,
    byHour: byHour.map((h) => ({ ...h, study: Math.round(h.study) })),
    subjects: [...subjects.entries()].map(([name, minutes]) => ({ name, minutes: Math.round(minutes) })).sort((a, b) => b.minutes - a.minutes),
    habits: habitRates,
    spending: [...categories.entries()].map(([name, amount]) => ({ name, amount: Math.round(amount) })).sort((a, b) => b.amount - a.amount),
    tasks: { byStatus: statusCount, openByPriority: openPriority, overdue },
    totals,
    compare,
    correlations,
  };
}

module.exports = { brain, analytics };
