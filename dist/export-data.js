function csvCell(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function buildExportJson({ account, settings, tasks, sessions, flowRows, taskMeta, notes = [], dayTags = {} }) {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    account: account ? { uid: account.uid, email: account.email || "", displayName: account.displayName || "" } : { guest: true },
    settings,
    tasks,
    taskMeta: taskMeta || {},
    notes,
    dayTags,
    sessions,
    flowRows: flowRows || []
  }, null, 2);
}

export function buildTasksCsv(tasks, focusMap = new Map()) {
  const header = ["id", "title", "project", "priority", "due_date", "reminder_time", "completed_day", "focus_sessions", "focus_minutes"];
  const lines = [header.join(",")];
  for (const task of tasks) {
    const focus = focusMap.get(task.id) || { sessions: 0, minutes: 0 };
    lines.push([
      task.id, task.title, task.project || "", task.priority || "medium",
      task.date || "", task.time || "", task.completedDay || "",
      focus.sessions, focus.minutes
    ].map(csvCell).join(","));
  }
  return lines.join("\n");
}

export function buildFlowCsv(items = []) {
  const header = ["source", "label", "seconds", "visits"];
  const lines = [header.join(",")];
  for (const [source, label, seconds, visits] of items) {
    lines.push([source, label, Math.round(Number(seconds) || 0), Number(visits) || 0].map(csvCell).join(","));
  }
  return lines.join("\n");
}

export function downloadText(filename, content, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
