import { dayKey, offsetDay } from "./core.js";

export const recurrenceLabels = {
  "": "Does not repeat",
  daily: "Every day",
  weekdays: "Weekdays (Mon–Fri)",
  weekly: "Every week",
  monthly: "Every month"
};

/** Compute completed Pomodoro session counts and minutes keyed by taskId. */
export function focusByTask(sessions) {
  const map = new Map();
  for (const session of sessions) {
    if (!session.taskId) continue;
    const entry = map.get(session.taskId) || { sessions: 0, minutes: 0 };
    entry.sessions += 1;
    entry.minutes += Math.max(0, Number(session.minutes) || 0);
    map.set(session.taskId, entry);
  }
  return map;
}

/** Aggregate focus minutes across tasks grouped by project name. */
export function focusByProject(tasks, sessions) {
  const taskMap = new Map(tasks.map(task => [task.id, task]));
  const totals = new Map();
  for (const session of sessions) {
    if (!session.taskId) continue;
    const project = taskMap.get(session.taskId)?.project?.trim() || "No project";
    const entry = totals.get(project) || { project, sessions: 0, minutes: 0 };
    entry.sessions += 1;
    entry.minutes += Math.max(0, Number(session.minutes) || 0);
    totals.set(project, entry);
  }
  return [...totals.values()].sort((a, b) => b.minutes - a.minutes || a.project.localeCompare(b.project));
}

/** Compute the next due date YYYY-MM-DD for a recurring task. */
export function nextRecurrenceDate(dateStr, rule, today = dayKey()) {
  if (!rule || !Object.hasOwn(recurrenceLabels, rule)) return "";
  const anchor = dateStr && dateStr >= today ? dateStr : today;
  if (rule === "daily") return offsetDay(anchor, 1);
  if (rule === "weekly") return offsetDay(anchor, 7);
  if (rule === "weekdays") {
    let next = offsetDay(anchor, 1);
    while ([0, 6].includes(new Date(next + "T12:00:00").getDay())) {
      next = offsetDay(next, 1);
    }
    return next;
  }
  if (rule === "monthly") {
    const [y, m, d] = anchor.split("-").map(Number);
    const targetMonth = m === 12 ? 0 : m;
    const targetYear = m === 12 ? y + 1 : y;
    const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
    const clampedDay = Math.min(d, lastDay);
    return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
  }
  return "";
}

/** Normalize and sanitize checklist items for local task metadata. */
export function cleanSubtasks(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter(item => item && typeof item.text === "string" && item.text.trim())
    .slice(0, 20)
    .map(item => ({
      id: typeof item.id === "string" && item.id ? item.id.slice(0, 40) : crypto.randomUUID(),
      text: item.text.trim().slice(0, 120),
      done: Boolean(item.done)
    }));
}

export function readAllTaskMeta(read, scope) {
  const raw = read("task-meta:" + scope, {});
  return raw && typeof raw === "object" ? raw : {};
}

export function getTaskMeta(read, scope, taskId) {
  const all = readAllTaskMeta(read, scope);
  const entry = all[taskId];
  return {
    recurrence: typeof entry?.recurrence === "string" && Object.hasOwn(recurrenceLabels, entry.recurrence) ? entry.recurrence : "",
    subtasks: cleanSubtasks(entry?.subtasks)
  };
}

export function setTaskMeta(read, save, scope, taskId, meta) {
  const all = { ...readAllTaskMeta(read, scope) };
  const recurrence = typeof meta?.recurrence === "string" && Object.hasOwn(recurrenceLabels, meta.recurrence) ? meta.recurrence : "";
  const subtasks = cleanSubtasks(meta?.subtasks);
  if (!recurrence && !subtasks.length) delete all[taskId];
  else all[taskId] = { recurrence, subtasks };
  save("task-meta:" + scope, all);
}
