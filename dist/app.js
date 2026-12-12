import { createFlowControls } from "./flow-controls.js";
import { createFocusAudio, soundPresets } from "./focus-audio.js";
import { installThemedControls } from "./themed-controls.js";
import { achievements, activityFor, dayDate, dayKey, defaults, earnedFreezes, newTimer, nextTimer, normalizeUsername, offsetDay, spotifySource, streakFor, timerLabels, timerRemaining, usageByDay, wrappedFor } from "./core.js";
import { cleanSubtasks, focusByTask, getTaskMeta, nextRecurrenceDate, readAllTaskMeta, recurrenceLabels, setTaskMeta } from "./task-extras.js";
import { buildExportJson, buildFlowCsv, buildTasksCsv, downloadText } from "./export-data.js";

import { connectSupabase, getConfig, publicConfig } from "./supabase.js";

import { extensionMessage, nativeMessage } from "./mob-platform.js";

import { createFlow } from "./flow.js";



const icons = {
  notes: '<path d="M5 3h14v13l-5 5H5zM14 21v-5h5M8 8h8M8 12h5"/>',

  today: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4m8-4v4"/><rect x="8" y="13" width="3" height="3" rx=".5"/>',

  tasks: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m7 12 3 3 7-7"/>',

  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6m3 4 2-2"/>',

  calendar: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4m8-4v4m-8 7h.01m4 0h.01m4 0h.01m-8 4h.01m4 0h.01"/>',

  social: '<path d="M8 21h8m-4-4v4M7 4h10v6a5 5 0 0 1-10 0zm0 2H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',

  activity: '<path d="M3 19h18M6 15v-4m4 4V7m4 8V4m4 11V9"/>',

  settings: '<path d="M10 3h4l.7 2.4 2 .9L19 5l2 3-1.7 1.8v2.4l1.7 1.7-2 3-2.3-.9-2 .9L14 20h-4l-.7-3.1-2-.9-2.3.9-2-3 1.7-1.7V9.8L3 8l2-3 2.3 1.3 2-.9z"/><circle cx="12" cy="11.5" r="2.5"/>',

  sidebar: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16m7-11-3 3 3 3"/>',

  flow: '<path d="M2 12h4l3-7 4 14 3-7h6"/>',

  shield: '<path d="M12 22s7-3 7-9V5l-7-3-7 3v8c0 6 7 9 7 9z"/><path d="m9 12 2 2 4-4"/>',

  music: '<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',

  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',

  theater: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 15h10"/>',

  fullscreen: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',

  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',

  layers: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',

  "chevron-right": '<path d="m9 5 7 7-7 7"/>',

  "chevron-left": '<path d="m15 5-7 7 7 7"/>',

  plus: '<path d="M12 5v14M5 12h14"/>',

  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8m-11 11a2 2 0 0 0 4 0"/>',

  spotify: '<circle cx="12" cy="12" r="11" fill="#1ed760" stroke="none"/><path d="M5.6 9c4.2-1.2 8.9-.8 12.8 1.4M6.7 12.4c3.5-1 7.3-.6 10.3 1.1M7.8 15.5c2.7-.7 5.4-.4 7.7.9" stroke="#102417" stroke-width="1.65"/>',
  flame: '<path fill="#ff662c" stroke="none" d="M13 1c1 5-3 7-2 11-2-1-3-3-3-5-4 4-5 7-4 10a8 8 0 0 0 16-2c0-4-2-7-4-9 0 3-1 4-1 4 0-4-1-6-2-9Z"/><path fill="#ffd45a" stroke="none" d="M13 12c1 3 4 4 3 7a4 4 0 0 1-8-1c0-2 1-3 2-4 0 2 1 2 1 2Z"/>' ,

  check: '<path d="m5 12 4 4L19 6"/>',

  play: '<path d="m8 5 12 7-12 7z"/>',

  pause: '<path d="M9 5v14m6-14v14"/>',

  reset: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 6v6h6"/>',

  skip: '<path d="m6 5 10 7-10 7zm13 0v14"/>',

  spark: '<path d="m12 2 2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/>',

  close: '<path d="m6 6 12 12M18 6 6 18"/>',

  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>'

};

const icon = name => `<i data-icon="${name}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg></i>`;

for (const placeholder of document.querySelectorAll("i[data-icon]")) {

  placeholder.outerHTML = icon(placeholder.dataset.icon);

}



const $ = selector => document.querySelector(selector);

const escape = (value = "") => String(value).replace(/[&<>"']/g, character => ({

  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"

})[character]);

const formatDay = (key, options) => new Intl.DateTimeFormat(undefined, options).format(dayDate(key));

const longDay = key => formatDay(key, { weekday: "long", month: "long", day: "numeric" });

const dateWithYear = key => formatDay(key, { month: "long", year: "numeric" });

const views = { notes:["Notes","notes"], today: ["Today", "today"], tasks: ["Tasks", "tasks"], focus: ["Focus", "timer"], calendar: ["Calendar", "calendar"], flow: ["Flow", "flow"], social: ["Social", "social"], settings: ["Settings", "settings"], profile: ["Profile", "user"] };

// Android keeps a Flow placeholder; it never starts usage collection.

const id = () => crypto.randomUUID();



function read(key, fallback) {

  try { return JSON.parse(localStorage.getItem("mob:" + key)) ?? fallback; }

  catch { return fallback; }

}

function save(key, value) {

  localStorage.setItem("mob:" + key, JSON.stringify(value));

}



const initialDay = dayKey();

let account = null;

let api = null;

let backendError = "";

let subscriptions = [];

let handleLoaded = false;

let handle = "";

let leaderboard = [];

let leaderboardStatus = "";
let handleLoadFailed = false;

let lastRanking = 0;

let syncSessionBusy = false;

let extensionAvailable = false;

let extensionStatus;

let youtubeCloud = null;

let youtubeSyncing = false;

let nativeCompanionBusy = false;

const budgetDay = () => new Date().toISOString().slice(0, 10);

let companionBusy = false;

let nativeStatus = {};

let permissionJourney = 1;

let guest = read("guest", { settings: {}, tasks: [], sessions: [] });

const devicePreferenceKeys = ["focus", "short", "long", "interval", "focusGoal", "autoBreak", "autoFocus", "sound", "motion"];
const devicePreferences = () => {
  const value = read("device-preferences", {});
  return Object.fromEntries(devicePreferenceKeys.filter(key => Object.hasOwn(value, key)).map(key => [key, value[key]]));
};
if(read("twilight:guest",false)){
  guest.settings.theme="violet";save("guest",guest);localStorage.removeItem("mob:twilight:guest");
}
let settings = { ...defaults, ...guest.settings, ...devicePreferences() };

let tasks = guest.tasks;

let sessions = guest.sessions;
let wilts = guest.wilts || [];

let timer = read("timer:guest", newTimer(settings));

let syncingTimer = false;

const pendingTimerKey = () => "timer-pending:" + scope();

let day = initialDay;

let selectedDay = day;

let month = day.slice(0, 7) + "-01";

let showUndatedTasks = false;

let sidebarCollapsed = read("sidebar", false);

let theater = false;

const deviceId = read("device", null) || id();

save("device", deviceId);

const deviceKind = (navigator.userAgentData?.mobile || /Android|iPhone|iPad|Mobile/.test(navigator.userAgent)) ? "mobile" : "desktop";

let youtubeLastRead = 0;

let audio;

let toastTimeout;

let dialogType = "";

let reminderSweep = 0;

const scope = () => account?.uid || "guest";

const timerKey = () => "timer:" + scope();

const queueKey = () => "session-queue:" + scope();
const wiltQueueKey = () => "wilt-queue:" + scope();

const route = () => {
  const page = location.hash.slice(1);
  return page === "calendar" ? "tasks" : Object.hasOwn(views, page) ? page : "today";
};

let trackingAllowed = read("device-tracking", false);

let browserTracking = read("browser-tracking", false);

const flow = createFlow({

  read, save, device: deviceId, source: window.MobDesktop ? "desktop" : deviceKind === "mobile" ? "mobile" : "web",

  enabled: () => Boolean(window.MobDesktop) && trackingAllowed, active: () => !document.hidden && document.hasFocus() && extensionStatus?.userActive !== false,

  native: Boolean(window.MobDesktop || window.MobAndroid),

  uploads: !window.MobAndroid,

  onEpoch: since => nativeMessage("flow", { enabled: trackingAllowed, since, owner: account?.uid || "" })

});

let lastUsagePolicy=0;
const flowControls=createFlowControls({document,snapshot:()=>flow.ruleState(),settings:()=>settings,save:saveSettings,modal:(title,body)=>modal('usage-rule',title,body),close:closeDialog});
window.MobDesktop?.watchActivity(({ kind, label, seconds, at }) => {

  if (kind !== "desktop" && kind !== "app") return;

  if (Date.now() - at >= 1000 || Date.now() < at) return;

  flow.count(kind === "app" ? "desktop" : "app", "", 0, at);

  flow.count(kind, label, seconds, at);

});



function toast(message) {

  $("#toast").textContent = message;

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => { $("#toast").textContent = ""; }, 4100);

}



function changeTheme() {

  const theme = ({ dusk: "ocean", moss: "forest" })[settings.theme] || settings.theme;

  document.documentElement.dataset.theme = theme;
  try {
    if (localStorage.getItem("mob:last-palette") !== theme) localStorage.setItem("mob:last-palette", theme);
  } catch { /* The current page can still apply its palette. */ }

  const photo = /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(settings.photo) ? settings.photo : "";

  document.body.style.setProperty("--custom-background", photo ? `url("${photo}")` : "none");

  $('meta[name="theme-color"]').content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();

}



function saveGuest() {

  guest = { tasks, sessions, settings, wilts };

  save("guest", guest);

}

function writeError() { toast("Changes couldn’t be saved. Please try again."); }

function cloud(promise) { promise.catch(writeError); }

function saveSettings({ flowTracking, ...changes }) {

  if (typeof flowTracking === "boolean") {

    flow.background();

    trackingAllowed = flowTracking;

    save("device-tracking", flowTracking);

  }

  const localChanges = Object.fromEntries(devicePreferenceKeys.filter(key => Object.hasOwn(changes, key)).map(key => [key, changes[key]]));
  if (Object.keys(localChanges).length) save("device-preferences", { ...devicePreferences(), ...localChanges });
  const old = settings;

  settings = { ...settings, ...changes };

  if (account && Object.keys(changes).length) {

    cloud(api.put(account.uid, "profile", "settings", changes).then(() => {

      if (extensionAvailable) extensionMessage("policy-changed");

    }));

  } else if (!account) {

    saveGuest();

    if (extensionAvailable && (Object.hasOwn(changes, "blockShorts") || Object.hasOwn(changes, "dailyLimit"))) {

      extensionMessage("policy-changed", { local: { blockShorts: settings.blockShorts, limit: settings.dailyLimit } });

    }

  }

  if (settings[timer.mode] !== old[timer.mode] && !timer.id) {

    setTimer(newTimer(settings, timer.mode, { rounds: timer.rounds, taskId: timer.taskId }), false, false);

  }

  render();

  sendPlatformSettings();

}

function saveTask(task) {

  const { id: key, completedDay, createdAt, ...data } = task;

  if (account) {

    const exists = tasks.some(existing => existing.id === key);

    tasks = [...tasks.filter(existing => existing.id !== key), task];

    render(); sendPlatformSettings();

    cloud(api.put(account.uid, "tasks", key, { ...data, completedDay, createdAt }));

    return;

  }

  tasks = [...tasks.filter(existing => existing.id !== key), task];

  saveGuest();

  render();

  sendPlatformSettings();

}

function deleteTask(key) {

  setTaskMeta(read, save, scope(), key, { recurrence: "", subtasks: [] });

  if (account) { tasks=tasks.filter(task=>task.id!==key); render(); sendPlatformSettings(); cloud(api.remove(account.uid, "tasks", key)); return; }

  tasks = tasks.filter(task => task.id !== key);

  saveGuest();

  render();

  sendPlatformSettings();

}

function taskMetaFor(task) {
  const local = getTaskMeta(read, scope(), task.id);
  const recurrence = typeof task.recurrence === "string" && Object.hasOwn(recurrenceLabels, task.recurrence) ? task.recurrence : local.recurrence;
  const subtasks = Array.isArray(task.subtasks) ? cleanSubtasks(task.subtasks) : local.subtasks;
  return { recurrence, subtasks };
}

function streakOptions(daysMap) {
  const restDays = Array.isArray(settings.restDays) ? settings.restDays : read("streak-rest:" + scope(), []);
  const rawBest = streakFor(daysMap, day).best;
  return { restDays: Array.isArray(restDays) ? restDays : [], freezes: earnedFreezes(rawBest) };
}

function recordSession(session) {

  if (sessions.some(entry => entry.id === session.id)) return;

  sessions = [...sessions, session];

  if (account) {

    const queue = read(queueKey(), {});

    save(queueKey(), { ...queue, [session.id]: session });

    if (!window.MobAndroid) void syncSessions();

  } else saveGuest();

}



async function syncSessions() {

  if (!account || syncSessionBusy || !navigator.onLine) return;

  const uid = account.uid;

  const key = queueKey();
  const wiltKey = wiltQueueKey();

  const queue = read(key, {});
  const wiltQueue = read(wiltKey, {});

  if (!Object.keys(queue).length && !Object.keys(wiltQueue).length) return;

  syncSessionBusy = true;

  try {

    const queued = Object.values(queue);
    const fresh = queued.filter(session => !session.androidDeviceId);
    const batch = (fresh.length ? fresh : queued).slice(0, 100);
    const wiltBatch = Object.values(wiltQueue).slice(0, 100);
    for (const [storageKey, rows, write] of [
      [key, batch, api.putSessions],
      [wiltKey, wiltBatch, api.putWilts]
    ]) {
      if (!rows.length) continue;
      await write(uid, rows);
      const current = read(storageKey, {});
      for (const row of rows) delete current[row.id];
      save(storageKey, current);
    }

    if (account?.uid === uid && route() === "social") void refreshLeaderboard();

  } catch {

    // Completed sessions stay on the device and retry when sync resumes.

  } finally {

    syncSessionBusy = false;

  }

}

function settleWilt(now) {
  if (timer.mode !== "focus" || timer.endsAt || !timer.id || !Number.isFinite(timer.pausedAt) || now < timer.pausedAt + 5000) return;
  if (wilts.some(plant => plant.id === timer.id)) return;
  const plant = { id: timer.id, day: dayKey(timer.pausedAt + 5000) };
  wilts = [...wilts, plant];
  if (account) {
    const key = wiltQueueKey();
    save(key, { ...read(key, {}), [plant.id]: plant });
    if (!window.MobAndroid) void syncSessions();
  } else saveGuest();
  toast("A Withered Sapling was added to your garden.");
  if (route() === "profile") render();
}


function navigationOrder() {
  const saved=read("navigation:"+scope(),[]);
  const available = window.MobAndroid ? ["today", "tasks", "notes", "focus", "social", "settings"] : ["today", "tasks", "notes", "focus", "flow", "social"];
  return [...new Set([...saved, ...available])].filter(key => available.includes(key));
}
let customAvatar = "";
function avatarMarkup() {
  if (customAvatar) return `<img src="${escape(customAvatar)}" alt="">`;
  const photo=account?.photoURL||"";
  return /^https:\/\/(?:[^/]+\.)?googleusercontent\.com\//i.test(photo) ? `<img src="${escape(photo)}" alt="Your Google profile photo" referrerpolicy="no-referrer">` : account&&handle ? escape(handle[0].toUpperCase()) : icon("user");
}

function navMarkup() {

  return navigationOrder().map(key => [key,views[key]]).map(([key, [label, glyph]]) =>

    `<a class="nav-button ${key === (route() === "calendar" ? "tasks" : route()) ? "active" : ""}" href="#${key}" aria-label="${label}" title="${label}${key === "tasks" ? " (Alt+Shift+T)" : key === "focus" ? " (Alt+Shift+F)" : ""}" ${key === (route() === "calendar" ? "tasks" : route()) ? 'aria-current="page"' : ""}>${icon(glyph)}<span>${label}</span></a>`

  ).join("");

}



document.addEventListener("error",event=>{
 const image=event.target;
 if(image?.tagName==="IMG"&&(image.closest(".mobile-account")||image.closest(".avatar")||image.closest(".leader-avatar"))){if(image.closest(".leader-avatar"))image.parentElement.textContent=image.parentElement.dataset.initial||"?";else image.parentElement.innerHTML=account&&handle?escape(handle[0].toUpperCase()):icon("user");}
},true);

function profileMarkup() {

  const display = handle ? "@" + handle : account ? "Your account" : "Login";

  const detail = account ? "Account" : "Sync your devices";

  const picture = avatarMarkup();

  return `<span class="avatar">${picture}</span><span class="profile-text"><strong>${escape(display)}</strong><small>${detail}</small></span>${icon("chevron-right")}`;

}



function heading(title, description = "", extra = "") {

  return `<div class="page-heading"><div><h1>${title}</h1>${description ? `<p class="muted">${description}</p>` : ""}</div>${extra}</div>`;

}



function sectionTitle(glyph, title, subtitle, extra = "") {

  return `<div class="card-header"><div class="inline"><span class="section-icon">${icon(glyph)}</span><div><h2>${title}</h2>${subtitle ? `<p>${subtitle}</p>` : ""}</div></div>${extra}</div>`;

}



function orderTasks(list) {

  return [...list].sort((a,b) => Number(Boolean(a.completedDay)) - Number(Boolean(b.completedDay))

    || (a.date || "9999").localeCompare(b.date || "9999")

    || (a.time || "99").localeCompare(b.time || "99") || a.createdAt - b.createdAt);

}

function taskRows(list, empty = "No tasks here yet.", showCompleted = false) {

  if (!list.length) return `<div class="empty">${empty}</div>`;

  const taskFocus = focusByTask(sessions);

  const row = task => {

    const completed = Boolean(task.completedDay);
    const focus = taskFocus.get(task.id);
    const meta = taskMetaFor(task);
    const doneSteps = meta.subtasks.filter(item => item.done).length;

    const details = [
      task.date ? (task.date === day ? "Today" : formatDay(task.date, { month: "short", day: "numeric" })) : "",
      task.completedDay && task.completedDay !== task.date ? "Done " + formatDay(task.completedDay, { month: "short", day: "numeric" }) : "",
      task.time,
      meta.recurrence ? recurrenceLabels[meta.recurrence] : "",
      meta.subtasks.length ? `${doneSteps}/${meta.subtasks.length} steps` : "",
      focus ? `${timeUsed(focus.minutes * 60)} (${focus.sessions})` : ""
    ].filter(Boolean).join(" · ");

    return `<div class="task-row ${completed ? "completed" : ""}">

      <button class="check ${completed ? "done" : ""}" data-action="task-check" data-id="${escape(task.id)}" aria-label="${completed ? "Reopen" : "Complete"} ${escape(task.title)}" aria-pressed="${completed}">${completed ? icon("check") : ""}</button>

      <button class="task-summary" data-action="task-edit" data-id="${escape(task.id)}"><strong>${escape(task.title)}</strong><small>${escape(details || "No due date")}</small></button>

      ${task.project ? `<span class="tag desktop-only">${escape(task.project)}</span>` : ""}

      <span class="tag ${escape(task.priority)}">${({ high: "High", medium: "Medium", low: "Low" })[task.priority] || "Medium"}</span>

    </div>`;

  };
  const ordered = orderTasks(list);
  if (showCompleted) return ordered.map(row).join("");
  const open = ordered.filter(task => !task.completedDay);
  const completed = ordered.filter(task => task.completedDay);
  return open.map(row).join("") + (completed.length
    ? `<details class="completed-tasks"><summary>Completed (${completed.length})</summary>${completed.map(row).join("")}</details>`
    : "");


}



function gardenTree() {
  return `<svg viewBox="0 0 144 144" aria-hidden="true" focusable="false">
    <ellipse class="garden-tree-shadow" cx="72" cy="127" rx="34" ry="7"/>
    <g class="garden-tree-shoot">
      <path class="garden-tree-trunk" d="M70 128c-3-16-1-34 2-48l5-10 2 3c-4 22-4 40 2 55z"/>
      <path class="garden-tree-light" d="M72 115c-12-2-19-7-22-16 10 0 19 4 22 11m4 1c10-10 16-12 25-10-7 9-15 13-25 13"/>
    </g>
    <g class="garden-tree-crown">
      <path class="garden-tree-trunk" d="M68 108 53 82l5-5 16 18 17-20 5 5-20 28z"/>
      <path class="garden-tree-dark" d="M39 94c-18-1-23-19-12-30-5-15 6-28 20-28 5-19 27-24 40-10 17-4 30 7 29 22 18 11 14 36-4 41-10 11-24 9-34 2-13 11-27 12-39 3z"/>
      <path class="garden-tree-middle" d="M32 72c-6-13 4-26 20-26 2-17 18-24 31-13 13-4 26 5 24 18 14 5 14 22 1 29-9 7-21 4-28-2-14 11-29 11-37 1-5-1-8-3-11-7z"/>
      <path class="garden-tree-light" d="M46 58c0-8 6-13 16-12 4-11 15-14 23-4 11-3 19 3 17 11 7 3 10 9 5 15-6 5-16 1-21-2-8 7-22 8-29 2-8 0-11-4-11-10z"/>
      <path class="garden-tree-glint" d="M61 46c5-6 12-7 16-4m10 9c4-2 8-1 11 1M40 68l6 2"/>
    </g>
  </svg>`;
}

function witheredTree() {
  return `<svg viewBox="0 0 144 144" aria-hidden="true">
    <ellipse cx="72" cy="127" rx="29" ry="5" class="garden-tree-shadow"/>
    <g fill="none" stroke="#8d6b49" stroke-linecap="round" stroke-linejoin="round">
      <path stroke-width="6" d="M72 126q-4-19 0-39t-3-27q-5-9-16-7"/>
      <path stroke-width="4" d="M71 100Q56 91 50 76l-12-5m34 26q14-8 18-25l10-6M68 82q10-9 11-22l6-5"/>
      <path stroke-width="2" d="m51 80-7-4-1-8m43 13 8-4 5 2m-31-9-8-3"/>
    </g>
  </svg>`;
}

function focusGarden() {
  const todayTrees = sessions.filter(session => session.day === day).length;
  return `<div class="focus-garden">
    <div class="garden-heading"><div><strong>Focus garden</strong><span data-garden-caption></span></div><span class="garden-today">${todayTrees} ${todayTrees === 1 ? "tree" : "trees"} today</span></div>
    <div class="garden-scene" id="garden-scene" aria-hidden="true">
      <svg class="hills" viewBox="0 0 360 210" preserveAspectRatio="none">
        <path fill="#94b6a1" d="M0 92Q55 45 135 104T360 64V210H0Z"/>
        <path fill="#598e78" d="M0 95Q70 155 203 109T360 113V210H0Z"/>
        <path fill="#38715e" d="M0 116Q100 104 179 143T360 128V210H0Z"/>
        <path fill="#235549" d="M0 153Q118 194 245 153T360 145V210H0Z"/>
        <path fill="#153f38" d="M0 188Q170 141 360 186V210H0Z"/>
        <path d="M55 45q4 -3 8 2q3 -6 8 -5m9 13q4 -3 7 1q2 -4 6 -4" fill="none" stroke="#416358" stroke-width="1.6"/>
      </svg><span class="garden-lawn"></span><span class="new-leaf"></span><span class="garden-plant">${gardenTree()}</span><span class="garden-plant garden-withered">${witheredTree()}</span>
    </div>
  </div>`;
}

function focusMarkup(large = false) {

  const modes = Object.entries(timerLabels).map(([mode, label]) =>

    `<button class="${timer.mode === mode ? "active" : ""}" aria-pressed="${timer.mode === mode}" data-action="timer-mode" data-id="${mode}">${label}</button>`

  ).join("");

  const completed = timer.rounds % settings.interval || (timer.rounds && timer.mode !== "focus" ? settings.interval : 0);

  const rounds = Array.from({ length: settings.interval }, (_, index) => `<span class="round-dot ${index < completed ? "filled" : ""}"></span>`).join("");

  const focusTask = tasks.find(task => task.id === timer.taskId);

  return `<section class="card focus-card ${large ? "large-focus" : ""}">

    ${large ? focusGarden() : sectionTitle("timer", "Pomodoro", "Focus and break timer")}

    <div class="timer-content">

      <div class="segments" aria-label="Timer modes">${modes}</div>

      <div class="timer-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="track" cx="60" cy="60" r="54"/><circle class="progress" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="100 100"/></svg><div><div class="time" role="timer">25:00</div><span class="timer-caption">${timer.endsAt ? "In progress" : timer.id ? "Paused" : "Ready to start"}</span></div></div>

      <div class="timer-buttons"><button class="button primary" data-action="timer-toggle" aria-keyshortcuts="Alt+Shift+S" title="Start a focus session with Alt+Shift+S">${icon(timer.endsAt ? "pause" : "play")} ${timer.endsAt ? "Pause" : timer.id ? "Resume" : "Start"}</button><button class="icon-button" data-action="timer-reset" aria-label="Reset timer" title="Reset timer">${icon("reset")}</button><button class="icon-button" data-action="timer-skip" aria-label="Skip phase" title="Skip phase">${icon("skip")}</button></div>

      <div class="rounds" aria-label="${completed} of ${settings.interval} rounds">${rounds}<span>${completed}/${settings.interval} rounds</span></div>

      ${!large && focusTask ? `<span class="small-text muted">Focusing on ${escape(focusTask.title)}</span>` : ""}

    </div>

    ${large ? `<label class="field timer-task">Task for this session<select id="focus-task"><option value="">Unlinked session</option>${tasks.filter(task => !task.completedDay || task.id === timer.taskId).map(task => `<option value="${escape(task.id)}" ${task.id === timer.taskId ? "selected" : ""}>${escape(task.title)}</option>`).join("")}</select></label>` : ""}

  </section>`;

}



const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

let clipOverride;

let spotifyOpen = false;

let focusSound;
let soundBusy = false;
function soundSettings() {
  const value = settings.focusAudio;
  return {
    preset: soundPresets.some(([key]) => key === value?.preset) ? value.preset : "rain",
    volume: 1, minutes: 0
  };
}
function soundCard() {
  const { preset } = soundSettings();
  return `<form id="sound-form" class="dialog-body">
    <div class="sound-intro"><div><h2>Soundscapes</h2><p class="muted">Choose a backdrop for your next session.</p></div>
      <button type="button" class="button" data-action="sound-preview">${icon(focusSound?.playing ? "pause" : "play")} ${focusSound?.playing ? "Pause" : "Listen"}</button></div>
    <div class="sound-choices">${soundPresets.map(([key,label],i)=>`<label class="sound-tile" data-sound="${key}"><input type="radio" name="preset" value="${key}" ${preset===key?"checked":""}><span>${label}</span><small>${["Coffee shop","Soft rainfall","Water drops","Evening crickets","Rolling tracks","Deep and steady","Soft and balanced"][i]}</small></label>`).join("")}</div>
    <button class="button primary" type="submit">Save sound preferences</button>
  </form>`;
}

function focusSoundButton() {
  const playing = Boolean(focusSound?.playing);
  const label = playing ? "Pause focus sound" : "Play focus sound";
  return `<button class="icon-button stage-icon" data-action="sound-toggle" aria-label="${label}" aria-pressed="${playing}" title="${label}" ${soundBusy ? "disabled" : ""}>${icon(playing ? "pause" : "play")}</button>`;
}

async function previewSound(restart) {
  const form = $("#sound-form");
  if (!form) return;
  focusSound ||= createFocusAudio(() => render());
  const button = form.querySelector("[data-action=sound-preview]");
  if (!restart && (focusSound.playing || soundBusy)) {
    focusSound.pause();
    soundBusy = false;
  } else {
    const mix = new FormData(form);
    soundBusy = true;
    button.textContent = "Loading…";
    try { await focusSound.play(mix.get("preset"),1,0); }
    catch { toast("Couldn’t play this recording. Check your connection and retry."); }
    finally { soundBusy=false; }
  }
  button.innerHTML = focusSound.playing ? icon("pause")+" Pause" : icon("play")+" Listen";
}
async function toggleFocusSound(){
 if(soundBusy)return;
 focusSound ||= createFocusAudio(() => render());
 if(focusSound.playing){focusSound.pause();render();return;}
  soundBusy=true;
  try {
    const { preset } = soundSettings();
    const playback = focusSound.play(preset, 1, 0);
    render();
    await playback;
  } catch(error){toast(error.message||"Sound could not start. Tap Play to retry.");}
 finally{soundBusy=false;render();}
}




function focusView() {

  return `${heading("Focus")}

    <div class="focus-layout" id="focus-layout">

      <section class="focus-stage" id="focus-stage" aria-label="Pomodoro timer">

        <video muted loop playsinline preload="none" poster="./focus-shore.jpg" aria-hidden="true"></video>

        <div class="stage-controls" id="stage-controls"></div>

        <div class="form-actions" id="music-actions"></div>
        <div id="spotify-player" hidden></div>
      </section>

    </div>`;

}



function renderFocus() {

  const stage = $("#focus-stage");

  const layout = $("#focus-layout");
  const fullscreen = document.fullscreenElement === layout;
  const expanded = theater || fullscreen;


  const canPlayByDefault = window.MobAndroid || (!matchMedia("(pointer: coarse)").matches && !navigator.connection?.saveData);
  const showMotion = clipOverride ?? (settings.motion && !reducedMotion.matches && canPlayByDefault);

  const video = stage.querySelector("video");

  layout.classList.toggle("expanded", expanded);

  stage.classList.toggle("motion-on", showMotion);

  document.body.classList.toggle("focus-expanded", theater || fullscreen);

  if (!video.getAttribute("src")) {
    video.preload = "auto";
    video.src = "./focus-shore-loop.mp4";
  }
  if (showMotion) {

    if (video.paused) void video.play().catch(() => {});

  } else video.pause();

  $("#stage-controls").innerHTML = `

    <div class="stage-tools">
      ${focusSoundButton()}

      <button class="icon-button stage-icon" data-action="motion" aria-pressed="${showMotion}" aria-label="${showMotion ? "Pause video" : "Play video"}" title="${showMotion ? "Pause video" : "Play video"}">${icon("video")}</button>

      <button class="icon-button stage-icon" data-action="theater" aria-pressed="${theater}" aria-label="${theater ? "Exit theater" : "Theater"}" title="${theater ? "Exit theater" : "Theater"}">${icon("theater")}</button>

      ${window.MobAndroid ? "" : `      <button class="icon-button stage-icon" data-action="fullscreen" aria-pressed="${fullscreen}" aria-label="${fullscreen ? "Exit fullscreen" : "Fullscreen"}" title="${fullscreen ? "Exit fullscreen" : "Fullscreen"}">${icon("fullscreen")}</button>`}

    </div>

    ${focusMarkup(true)}`;

  renderMusic(expanded);

}



function renderMusic(expanded) {

  let url = "";

  try {

    if (settings.spotify) url = spotifySource(settings.spotify);

  } catch {

    // Older or manually edited settings can contain a stale URL.

  }

  const player = $("#spotify-player");


  const open = spotifyOpen;
  if (open || player.dataset.source) {

    url ||= "https://open.spotify.com/playlist/37i9dQZF1DWZeKCadgRdKQ";

    const source = url.replace("open.spotify.com/", "open.spotify.com/embed/");

    if (player.dataset.source !== source) {

      player.dataset.source = source;

      player.innerHTML = `<iframe title="Spotify focus music" src="${escape(source)}" height="352" loading="lazy" allow="autoplay; clipboard-write; encrypted-media"></iframe>`;

    }

  }

  player.hidden = !open;
  const frame = player.querySelector("iframe");
  if (frame) frame.height = "352";

  const actions = $("#music-actions");

  const label = open ? "Minimize Spotify player" : "Expand Spotify player";
  const markup = `<button class="button spotify-launcher" data-action="spotify-player" aria-controls="spotify-player" aria-expanded="${open}" aria-label="${label}" title="${label}">${icon("spotify")}${open ? " ×" : ""}</button>${open && !expanded ? '<button class="button" title="Change Spotify link" aria-label="Change Spotify link" data-action="spotify-link">↗</button>' : ""}`;

  if (actions.innerHTML !== markup) actions.innerHTML = markup;

}



async function fullScreen() {
  if (window.MobAndroid) return;

  const stage = $("#focus-layout");

  if (!stage) return;

  if (document.fullscreenElement === stage) {

    await document.exitFullscreen();

    return;

  }

  try {

    await stage.requestFullscreen();

    theater = false;

    render();

  } catch {

    theater = true;

    render();

    toast("Opened theater mode. Fullscreen is unavailable in this browser.");

  }

}



function todayView() {

  const todays = tasks.filter(task => task.date === day);

  const done = todays.filter(task => task.completedDay).length;

  const days = activityFor(tasks, sessions);

  const streak = streakFor(days, day, streakOptions(days)).current;

  const focusCount = sessions.filter(session => session.day === day).length;

  const upcoming = orderTasks(tasks.filter(task => task.date >= day && task.time && !task.completedDay))

    .find(task => reminderTimestamp(task) > Date.now());

  return `<div class="page-heading"><div><div class="kicker">${longDay(day)}</div><h1>Today</h1></div><div class="home-actions"><button class="recap-launch" data-action="open-wrapped">${icon("spark")} 2026 Wrapped</button><div class="inline streak-pill">${icon("flame")} ${streak} day streak</div></div></div>

    <section class="hero quest"><div class="hero-copy"><h2>Daily focus</h2><p>${focusCount} / ${settings.focusGoal} sessions</p><progress aria-label="Daily focus goal" value="${focusCount}" max="${settings.focusGoal}"></progress></div><a class="button primary" href="#focus">${icon("play")} Focus</a></section>

    <div class="dashboard">

      <section class="card">

        ${sectionTitle("tasks", "Today’s tasks", `${done} of ${todays.length} completed`, '<a class="text-action" href="#tasks">All tasks ' + icon("arrow") + '</a>')}

        <div class="task-list">${taskRows(orderTasks(todays).slice(0, 4), "Nothing planned for today.")}</div>

        <div class="task-footer"><button class="text-action" data-action="task-new">${icon("plus")} Add a task</button></div>

      </section>

      ${focusMarkup()}

    </div>

    ${upcoming ? `<section class="card next-reminder">${sectionTitle("bell", "Next reminder", escape(upcoming.title) + " · " + escape(new Date(reminderTimestamp(upcoming)).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })), `<button class="text-action" data-action="task-edit" data-id="${escape(upcoming.id)}">Edit</button>`)}</section>` : ""}`;

}



let achievementScope=null;
let achievementReady={tasks:false,sessions:false};
let achievementTimeout;
function checkAchievements(){
 if(account&&(!achievementReady.tasks||!achievementReady.sessions))return;
 const uid=scope(),key='achievement-notices:'+uid,earned=achievements(tasks,sessions,day).filter(b=>b.current>=b.goal).map(b=>b.name);
 if(achievementScope!==uid){achievementScope=uid;const previous=read(key,null);if(previous===null)save(key,earned);return;}
 const previous=read(key,[]),fresh=earned.filter(name=>!previous.includes(name));
 if(!fresh.length)return;save(key,[...new Set([...previous,...fresh])]);
 let popup=document.querySelector('#achievement-popup');if(!popup){popup=document.createElement('div');popup.id='achievement-popup';popup.className='achievement-popup';popup.setAttribute('role','status');popup.setAttribute('aria-live','polite');document.body.append(popup);}
 popup.innerHTML=`<span class="achievement-celebration" aria-hidden="true">${icon("spark")}</span><div><small>Achievement unlocked</small><strong>${fresh.map(escape).join(" · ")}</strong></div><button type="button" aria-label="Dismiss achievement">×</button>`;
 popup.hidden=false;
 popup.querySelector('button').onclick=()=>popup.hidden=true;
 clearTimeout(achievementTimeout);
 achievementTimeout=setTimeout(()=>popup.hidden=true,6500);
}
function achievementView() {

  const badges = achievements(tasks, sessions, day);

  const unlocked = badges.filter(badge => badge.current >= badge.goal).length;

  return `<section class="card achievement-card">${sectionTitle("social", "Achievements", `${unlocked} of ${badges.length} unlocked`)}

    <div class="achievement-grid">${badges.map((badge, index) => {

      const current = Math.min(badge.current, badge.goal);

      const earned = current === badge.goal;

      return `<div class="achievement ${earned ? "earned" : ""}" style="--badge:${index}"><span class="badge-art">${icon(badge.icon)}</span><strong>${badge.name}</strong><small>${earned ? "Unlocked" : `${current} / ${badge.goal} ${badge.unit}`}</small><progress aria-label="${badge.name}" value="${current}" max="${badge.goal}"></progress></div>`;

    }).join("")}</div></section>`;

}



// Local-first workspace. Only dirty keys are queued, never a second copy of note bodies.
let deskTimer, workspaceBusy = false;
function records(kind, data) {
  if(kind==="notes") return new Map(data.map(note=>["note:"+note.id,note]));
  if(kind==="day-tags") return new Map(Object.entries(data).map(([day,tags])=>["date:"+day,tags]));
  return new Map([["navigation",data]]);
}
function queueWorkspace(kind,before,after,seed=false){
  if(!account)return;
  const old=records(kind,before), next=records(kind,after);
  const key="desk-queue:"+scope(), pending=read(key,{});
  for(const name of new Set([...old.keys(),...next.keys()])){
    if(JSON.stringify(old.get(name))===JSON.stringify(next.get(name)))continue;
    if(!seed || !pending[name])pending[name]={token:id(),seed};
  }
  save(key,pending);
  clearTimeout(deskTimer);
  deskTimer=setTimeout(syncDesk,1600);
}
function startDesk(){
  if(!account || !api?.syncWorkspace)return;
  if(!read("desk-seeded:"+scope(),false)){
    queueWorkspace("notes",[],notebook(),true);
    queueWorkspace("day-tags",{},calendarTags(),true);
    const order=read("navigation-order",[]);
    if(order.length){save("navigation:"+scope(),order);queueWorkspace("navigation",[],order,true);}
    save("desk-seeded:"+scope(),true);
  }
  void syncDesk();
}
async function syncDesk(){
  if(!account || !api?.syncWorkspace || !navigator.onLine || workspaceBusy)return;
  const owner=scope(), key="desk-queue:"+owner, cursor="desk-cursor:"+owner;
  workspaceBusy=true;
  try {
    const pending=read(key,{});
    const all=new Map([...records("notes",notebook()),...records("day-tags",calendarTags()),["navigation",read("navigation:"+owner,[])]]);
    const changes=[];
    let bytes=0;
    for(const [name,meta] of Object.entries(pending)){
      const entry={key:name,value:all.get(name)??null,seed:meta.seed};
      const size=new Blob([JSON.stringify(entry)]).size;
      if(size>255000){if($("#note-status"))$("#note-status").textContent="Note too large to sync";continue;}
      if(changes.length===64 || bytes+size>800000)break;
      changes.push(entry);bytes+=size;
    }
    const delta=await api.syncWorkspace(owner,read(cursor,0),changes);
    if(owner!==scope())return;
    const latest=read(key,{});
    for(const item of changes)if(latest[item.key]?.token===pending[item.key].token)delete latest[item.key];
    const notes=records("notes",notebook()),tags=calendarTags();
    let changed=false;
    for(const [name,value] of delta.rows){
      if(latest[name])continue;
      if(name.startsWith("note:")){
        const noteId=name.slice(5);
        if(noteId===activeNote && document.activeElement?.closest("#note-editor")){
          document.activeElement.blur();
        }
        if(value)notes.set(name,{id:noteId,title:value.title,body:value.body,updated:value.updated});
        else notes.delete(name);
      }else if(name.startsWith("date:")){
        if(value)tags[name.slice(5)]=value;else delete tags[name.slice(5)];
      }else if(name==="navigation")save("navigation:"+owner,value||[]);
      changed=true;
    }
    if(changed){
      save("notes:"+owner,[...notes.values()].sort((a,b)=>b.updated-a.updated));
      save("day-tags:"+owner,tags);
    }
    save(key,latest);save(cursor,delta.cursor);
    save("desk-pull:"+owner,Date.now());
    if(changed && ["notes","tasks","settings"].includes(route()))render();
    if($("#note-status"))$("#note-status").textContent=Object.keys(latest).length?"Saved locally · sync pending":"Synced";
    if(delta.more || (changes.length && Object.keys(latest).length))deskTimer=setTimeout(syncDesk,1800);
  } catch {
    if(owner===scope() && $("#note-status"))$("#note-status").textContent="Saved locally · retrying later";
  } finally {
    workspaceBusy=false;
    if(account && owner!==scope())void syncDesk();
  }
}
function refreshDesk(){
  if(account && !document.hidden && (Date.now()-read("desk-pull:"+scope(),0)>300000 || Object.keys(read("desk-queue:"+scope(),{})).length))void syncDesk();
}
window.addEventListener("online",refreshDesk);
window.addEventListener("hashchange",()=>{if(["notes","tasks"].includes(route()))refreshDesk();});
document.addEventListener("visibilitychange",refreshDesk);
setInterval(()=>{if(["notes","tasks"].includes(route()))refreshDesk();},300000);

const notebook = () => read("notes:"+scope(), []);
const calendarTags = () => read("day-tags:"+scope(), {});
let activeNote = "", tagFilter = "";
function storeLocal(key,value) {
  try {
    const previous=read(key+":"+scope(),key==="day-tags"?{}:[]);
    save(key+":"+scope(),value);
    queueWorkspace(key,previous,value);
    return true;
  }
  catch { toast("Storage full. Changes were not saved."); return false; }
}
function noteList(notes,selected) {
  return notes.map(note => `<button class="note-row" data-action="note-open" data-id="${note.id}" aria-pressed="${note.id===selected}">
    <strong>${escape(note.title.trim() || "Untitled note")}</strong>
    <span>${escape(note.body.trim().split("\n")[0] || "Empty note")}</span>
    <small>${new Date(note.updated).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</small></button>`).join("");
}
function notesView() {
  const notes = notebook();
  const current = notes.find(n=>n.id===activeNote) || notes[0];
  activeNote=current?.id || "";
  return heading("Notes","",`<button class="button primary" data-action="note-new">${icon("plus")} New note</button>`)+
    `<div class="notebook">
      <aside class="card"><input type="search" id="note-search" placeholder="Search notes" aria-label="Search notes">
      <div id="note-list">${noteList(notes,activeNote)}</div><p class="no-notes muted">No notes here</p></aside>
      ${current ? `<section class="card" id="note-editor" data-owner="${scope()}">
        <div class="card-header"><span class="muted" id="note-status">${account?"Account notes":"Saved on this device"}</span>
        <button class="text-action" data-action="note-delete">Delete note</button></div>
        <input id="note-title" aria-label="Note title" maxlength="120" placeholder="Untitled note" value="${escape(current.title)}">
        <textarea id="note-body" aria-label="Note body" placeholder="Start writing…">${escape(current.body)}</textarea>
      </section>` : `<section class="card blank-note">${icon("notes")}<h2>Your notebook</h2><p>Keep your ideas and class notes together.</p><button class="button primary" data-action="note-new">Write your first note</button></section>`}
    </div>`;
}
document.addEventListener("input",({target})=>{
  if(target.id==="note-search"){
    const term=target.value.toLowerCase().trim();
    $("#note-list").innerHTML=noteList(notebook().filter(n=>(n.title+" "+n.body).toLowerCase().includes(term)),activeNote);
  }
  if(!target.closest("#note-editor") || target.closest("#note-editor").dataset.owner!==scope()) return;
  const notes=notebook(),note=notes.find(n=>n.id===activeNote);
  if(!note)return;
  Object.assign(note,{title:$("#note-title").value,body:$("#note-body").value,updated:Date.now()});
  const ordered=[note,...notes.filter(n=>n!==note)];
  const ok=storeLocal("notes",ordered);
  $("#note-status").textContent=ok?(account?"Saved locally · syncing":"Saved on this device"):"Unsaved changes";
  if(ok){$("#note-search").value="";$("#note-list").innerHTML=noteList(ordered,activeNote);}
});
function tagEditor(){

  const week=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  modal("day-tags","Add tags",`<form class="dialog-body" id="day-tags" data-owner="${scope()}">
    <label class="field">Tag name<input name="tag" required maxlength="32" placeholder="Tag name" autocomplete="off" autofocus></label>
    <label class="field">Starting on<input type="date" required name="from" value="${selectedDay}"></label>
    <label class="repeat-choice"><input type="checkbox" name="repeat"> Repeat on specific weekdays</label>
    <div class="repeat-fields"><div class="tag-row">${week.map((d,i)=>`<label><input type="checkbox" name="weekday" value="${i}" ${i===dayDate(selectedDay).getDay()?"checked":""}> ${d}</label>`).join("")}</div>
      <label class="field">Through<input type="date" name="until" value="${offsetDay(selectedDay,28)}"></label></div>
    <p class="muted small-text">${account?"Tags sync with your account.":"Sign in to sync new tags."}</p><p class="error" role="alert"></p>
    <div class="form-actions"><button class="button primary" type="submit">Apply tag</button></div></form>`);
}
function applyDayTags(form,values){
  if(form.dataset.owner!==scope())return closeDialog();
  const tags=calendarTags(), start=values.get("from"), repeat=values.has("repeat");
  const end=repeat?values.get("until"):start, weekdays=values.getAll("weekday");
  const label=values.get("tag").trim().replace(/\s+/g," ");
  if(!label || !/^\d{4}-/.test(start) || !/^\d{4}-/.test(end) || end<start || end>offsetDay(start,366))return formError(form,"Enter a tag and choose a date range up to one year.");
  const name=Object.values(tags).flat().find(t=>t.toLowerCase()===label.toLowerCase()) || label;
  let first="",count=0;
  for(let d=start, i=0;d<=end && i<=366;i++,d=offsetDay(d,1)){
    if(repeat&&!weekdays.includes(String(dayDate(d).getDay())))continue;
    first ||= d;
    const before=tags[d]||[];
    const after=[...new Set([...before,name])];
    if(before.length!==after.length)count++;
    if(after.length)tags[d]=after;else delete tags[d];
  }
  if(!first)return formError(form,"Choose a weekday that occurs in this range.");
  if(!storeLocal("day-tags",tags))return;
  tagFilter="";closeDialog();actions["calendar-day"](first);
  toast(count ? `${count} ${count===1?"day":"days"} updated` : "No tags changed");
}
const deskActions={
  "note-open":key=>{activeNote=key;render();},
  "note-new":()=>{
    const item={id:id(),title:"",body:"",updated:Date.now()};
    if(!storeLocal("notes",[item,...notebook()]))return;
    activeNote=item.id;render();$("#note-title").focus();
  },
  "note-delete":()=>modal("note-delete","Delete this note?",`<div class="form-actions"><button class="button" data-action="close">Cancel</button><button class="button danger" data-action="note-confirm" data-id="${activeNote}">Delete</button></div>`),
  "note-confirm":key=>{if(storeLocal("notes",notebook().filter(n=>n.id!==key))){closeDialog();activeNote="";render();}},
  "tag-days":tagEditor,
  "tag-remove":name=>{
    const tags=calendarTags();
    tags[selectedDay]=(tags[selectedDay]||[]).filter(t=>t!==name);
    if(!tags[selectedDay].length)delete tags[selectedDay];
    if(storeLocal("day-tags",tags)){tagFilter="";render();}
  },
  "tag-filter":name=>{
    tagFilter=tagFilter===name?"":name;
    const tags=calendarTags();
    if(tagFilter){
      const matches=Object.keys(tags).filter(d=>tags[d].includes(name)).sort();
      actions["calendar-day"](matches.find(d=>d>=selectedDay)||matches[0]);
    }else render();
  }
};

function tasksView() {
  const tags = calendarTags();
  const labels = [...new Set(Object.values(tags).flat())].sort();
  const matches = Object.keys(tags).filter(d=>tags[d].includes(tagFilter)).sort();
  const chips = labels.map(t=>`<button class="tag-chip" data-action="tag-filter" data-id="${escape(t)}" aria-pressed="${tagFilter===t}">${escape(t)}</button>`).join("");
  const filterBar = chips ? `<div class="tag-row filters"><button class="tag-chip" aria-pressed="${!tagFilter}" data-action="tag-filter" data-id="">All days</button>${chips}</div>` : "";
  const selectedTags = (tags[selectedDay]||[]).map(t=>`<button class="tag-chip" data-action="tag-remove" title="Remove from this date" data-id="${escape(t)}">${escape(t)} ×</button>`).join("");

  const first = dayDate(month);

  const gridStart = offsetDay(month, -((first.getDay() + 6) % 7));

  const taskCounts = new Map();

  for (const task of tasks) {

    for (const key of new Set([task.date, task.completedDay].filter(Boolean))) {
      taskCounts.set(key, (taskCounts.get(key) || 0) + 1);
    }

  }

  const days = Array.from({ length: 42 }, (_, index) => {

    const key = offsetDay(gridStart, index);

    const count = taskCounts.get(key) || 0;

    const selected = !showUndatedTasks && key === selectedDay;
    return `<button class="calendar-day ${tagFilter && !matches.includes(key)?"unmatched":""} ${selected ? "selected" : ""} ${key === day ? "today" : ""} ${key.slice(0,7) !== month.slice(0,7) ? "other" : ""}" data-action="calendar-day" data-id="${key}" title="${escape((tags[key]||[]).join(", "))}" aria-label="${longDay(key)}, ${count} tasks ${escape((tags[key]||[]).join(", "))}" aria-pressed="${selected}">${Number(key.slice(8))}${tags[key]?`<span class="date-tag">${escape(tags[key][0])}${tags[key].length>1?" +"+(tags[key].length-1):""}</span>`:""}<span class="calendar-mark ${count ? "" : "none"}" style="width:${Math.min(count, 4) * 4 + 5}px"></span></button>`;

  }).join("");

  const headers = Array.from({ length: 7 }, (_, index) => `<span class="weekday">${formatDay(offsetDay(gridStart, index), { weekday: "short" })}</span>`).join("");

  const list = tasks.filter(task => showUndatedTasks
    ? !task.date && !task.completedDay
    : task.date === selectedDay || task.completedDay === selectedDay);
  const undated = tasks.filter(task => !task.date && !task.completedDay).length;

  return `${heading("Tasks","",`<div class="tag-tools">${filterBar}<button class="button primary" data-action="tag-days">${icon("plus")} Add tags</button></div>`)}<div class="calendar-layout"><section class="card">

    <div class="card-header"><h2>${dateWithYear(month)}</h2><div class="section-actions"><button class="icon-button small" data-action="month-prev" aria-label="Previous month">${icon("chevron-left")}</button><button class="text-action" data-action="month-today">Today</button><button class="icon-button small" data-action="month-next" aria-label="Next month">${icon("chevron-right")}</button></div></div>


    <div class="calendar-grid">${headers}${days}</div>
    ${undated ? `<button class="text-action calendar-undated" data-action="undated" aria-pressed="${showUndatedTasks}">Undated tasks (${undated})</button>` : ""}</section><section class="card">${sectionTitle("calendar", showUndatedTasks ? "Undated tasks" : longDay(selectedDay), `${list.length} ${list.length === 1 ? "task" : "tasks"}`)}${!showUndatedTasks && selectedTags?`<div class="tag-row">${selectedTags}</div>`:""}<div class="task-list">${taskRows(list, "No tasks for this date.", true)}</div>${window.MobAndroid ? "" : `<div class="task-footer"><button class="text-action" data-action="task-new" data-id="${selectedDay}">${icon("plus")} Add a task</button></div>`}${tagFilter?`<div class="match-list"><strong>${escape(tagFilter)} · ${matches.length} dates</strong>${matches.map(d=>`<button class="text-action" data-action="calendar-day" data-id="${d}">${longDay(d)}</button>`).join("")}</div>`:""}</section></div>`;

}



async function refreshLeaderboard(force = false) {

  if (!account || !api) return;

  if (leaderboardStatus === "loading" || (!force && Date.now() - lastRanking < (window.MobAndroid?300_000:60_000))) return;

  const uid = account.uid;

  leaderboardStatus = "loading";

  if (route() === "social") render();

  try {

    const data = await api.leaderboard();

    if (account?.uid !== uid) return;

    leaderboard = data;

    lastRanking = Date.now();

    leaderboardStatus = "ready";

  } catch {

    if (account?.uid !== uid) return;

    leaderboardStatus = "failed";

  }

  if (route() === "social") render();

}



function socialView() {

  const rows = leaderboard.map(({ username, minutes, position, photo_url }) =>

    `<li class="leader-row ${Number(position) <= 3 ? "podium" : ""} ${username === handle ? "own-rank" : ""}"><span class="rank">${Number(position)}</span><span class="leader-avatar" data-initial="${escape(username[0].toUpperCase())}">${/^https:\/\/(?:[^/]+\.)?googleusercontent\.com\//i.test(photo_url||"")?`<img src="${escape(photo_url)}" alt="" loading="lazy" referrerpolicy="no-referrer">`:escape(username[0].toUpperCase())}</span><strong>@${escape(username)}${username === handle ? ' <small>You</small>' : ""}</strong><span>${Math.floor(minutes / 60)}h ${minutes % 60}m</span></li>`).join("");

  const accountAction = !account ? '<button class="button primary" data-action="account">Login</button>'

    : !handleLoaded ? `<span class="muted">${handleLoadFailed ? "Username unavailable. Reload to retry." : "Loading your profile…"}</span>`
    : !handle ? '<button class="button primary" data-action="onboard">Choose username to share</button>'

    : `<label class="switch"><input type="checkbox" id="share-score" role="switch" ${settings.shareScore ? "checked" : ""}> Show my score</label>`;

  let empty = "No scores yet. Choose a username and enable score sharing to join.";

  if (leaderboardStatus === "schema") empty = "Rankings are waiting for the account database update.";

  else if (!account) empty = "Log in to see the rankings.";

  else if (leaderboardStatus === "loading") empty = "Loading rankings…";

  else if (leaderboardStatus === "failed") empty = "Couldn’t load rankings. Try refreshing.";

  return `${heading("Social", "Focus together. Share only the score you choose.")}

    <section class="card leaderboard">${sectionTitle("social", "Global leaderboard", window.MobAndroid?"Completed focus minutes · refreshes every 5 minutes":"All-time completed Pomodoro minutes", accountAction)}

      ${rows ? `<ol class="leader-list">${rows}</ol>` : `<p class="empty">${empty}</p>`}

      ${account ? '<div class="task-footer"><button class="text-action" data-action="rank-refresh">Refresh rankings</button></div>' : ""}

    </section>`;

}



function timeUsed(seconds) {

  const hours = Math.floor(seconds / 3600);

  const minutes = Math.floor(seconds / 60) % 60;

  if (hours) return `${hours}h ${minutes}m`;

  return minutes ? `${minutes}m` : `${Math.floor(seconds)}s`;

}



function youtubeSeconds() {

  const cloud = youtubeCloud?.day === budgetDay() ? youtubeCloud.seconds : 0;

  const browser = extensionStatus?.usage?.day === budgetDay() ? extensionStatus.total : 0;

  const android = nativeStatus.youtubeDay === budgetDay() ? nativeStatus.youtubeSeconds : 0;

  return Math.max(cloud, browser || 0, android || 0);

}



async function refreshYouTubeBudget() {

  if (window.MobAndroid || !account || youtubeSyncing || document.hidden || route() !== "flow") return;

  if (Date.now() - youtubeLastRead < 300_000) return;

  youtubeLastRead = Date.now();

  youtubeSyncing = true;

  const uid = account.uid;

  const date = budgetDay();

  try {

    const seconds = await api.youtubeSeconds(date);

    if (account?.uid === uid) {

      youtubeCloud = { day: date, seconds };

      drawBudget();

    }

  } catch {

    // The local companion can still block and report its last-known total.

  } finally { youtubeSyncing = false; }

}



async function linkAndroidBudget() {}



function drawBudget() {

  const deviceStatus=$("#device-tracking-status");

  if (deviceStatus) {

    deviceStatus.textContent=window.MobAndroid

      ? (!nativeStatus.usage ? "Allow Usage Access to track foreground apps" : nativeStatus.flowStatus || "Waiting for Android tracking")

      : window.MobDesktop

        ? (nativeStatus.desktop?.running ? "Foreground tracker running" : "Checking foreground tracker")

          + (nativeStatus.desktop?.startup ? " · Starts at sign-in" : "")

        : extensionAvailable ? (extensionStatus?.linked ? "Extension linked · " + (extensionStatus.tracking ? "Website tracking on" : "Website tracking off") + (extensionStatus.granted ? "" : " · YouTube access needed") + " · " + (extensionStatus.syncStatus || "Waiting to sync") : "Extension installed") : "Install the extension to track browser tabs";

  }

  const summary = $("#youtube-budget");

  if (!summary) return;

  const seconds = youtubeSeconds();

  const limit = settings.dailyLimit * 60;

  summary.querySelector("strong").textContent = limit && seconds >= limit ? "Limit reached" : timeUsed(seconds) + " used";

  summary.querySelector("small").textContent = limit ? timeUsed(limit) + " daily budget" : "No daily limit";

  const progress = summary.querySelector("progress");

  progress.hidden = !limit;

  progress.max = limit || 1;

  progress.value = Math.min(seconds, progress.max);

}



let flowPanel="overview";
function flowView() {
  if(window.MobAndroid)return `${heading("Flow", "Your focus, with room to grow.")}<section class="card coming-soon">${icon("flow")}<span class="pill">Coming soon</span><h2>Flow for Android</h2><p>App usage tracking and usage limits are not available on Android yet.</p><p class="muted">For now, use tasks, Pomodoro, Social and local YouTube Shorts blocking. Website and Windows usage stay on those devices.</p></section>`;



  const browserSetup = window.MobDesktop ? "" : extensionStatus?.linked
    ? '<label class="switch browser-tracking"><input id="browser-tracking" type="checkbox" role="switch" ' + (browserTracking ? "checked" : "") + '> Track active browser tabs</label>'
    : `<div class="card flow-control">${extensionAvailable ? "<p>Sign in and open Flow to connect your browser.</p>" : extensionDownload()}</div>`;
  const tracking = window.MobDesktop
    ? `<label class="switch"><input type="checkbox" id="flow-tracking" role="switch" ${trackingAllowed ? "checked" : ""}> Track foreground apps</label>`
    : browserSetup;
  const trackingMenu = `<details class="flow-tracking-menu"><summary class="button">${icon("flow")} Tracking</summary><div class="card flow-tracking-panel">${tracking}<p class="small-text muted" id="device-tracking-status" role="status"></p></div></details>`;
  return `${heading("Flow", "", trackingMenu)}
    <div class="flow-tabs">${[["overview","Overview"],["limits","Limits & blocking"]].map(([key,name])=>`<button data-action="flow-panel" data-id="${key}" aria-pressed="${flowPanel===key}">${name}</button>`).join("")}</div>
    <div id="flow-dashboard" ${flowPanel==="overview"?"":"hidden"}></div>
    <div class="limit-panel" ${flowPanel==="limits"?"":"hidden"}>${flowControls.render()}
    <div class="flow-layout">

      <section class="card flow-safety">${sectionTitle("shield", "Focus blocking", "")}

        <div class="youtube-budget" id="youtube-budget"><strong></strong><small></small><progress aria-label="Daily YouTube budget"></progress></div>

        <label class="switch"><input type="checkbox" id="shorts-toggle" role="switch" ${settings.blockShorts ? "checked" : ""}> Block YouTube Shorts</label>



      </section>

    </div></div>`;

}



function drawFlow() {
  if(window.MobAndroid)return;

  drawBudget();

  flow.draw();

}



function sendFocusPolicy() {

  nativeMessage("focus-policy", { sites: settings.blockedSites || [], until: timer.mode==="focus" ? timer.endsAt : null });

  if (extensionAvailable && extensionStatus?.linked) extensionMessage("focus-policy", {

    owner:account?.uid,

    policy: { rules:settings.usageRules||[], siteLimits:settings.siteLimits || {}, sites: settings.blockedSites || [], until: timer.mode === "focus" ? timer.endsAt : null, theme: settings.theme,

      shorts:settings.blockShorts,limit:settings.dailyLimit }

  });

}



function renderSidebar() {

  document.body.classList.toggle("sidebar-collapsed", sidebarCollapsed);

  const button = $("#sidebar-toggle");

  const label = sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar";

  button.setAttribute("aria-label", label);

  button.setAttribute("aria-expanded", String(!sidebarCollapsed));

  button.title = label;

  button.querySelector("span").textContent = label;

}



function render() {

  const page = route();
  $("#view").removeAttribute("aria-busy");

  const nav = navMarkup();
  document.body.dataset.view = page;
  const settingsLink = $("#settings-link");
  settingsLink.classList.toggle("active", page === "settings");
  if (page === "settings") settingsLink.setAttribute("aria-current", "page");
  else settingsLink.removeAttribute("aria-current");
  document.body.classList.toggle("android-app",Boolean(window.MobAndroid));
  $("#sidebar").inert = Boolean(window.MobAndroid);

  $("#nav").innerHTML = nav;

  $("#mobile-nav").innerHTML = nav + (window.MobAndroid ? "" : `<a class="nav-button ${page === "settings" ? "active" : ""}" href="#settings">${icon("settings")}<span>Settings</span></a>`);

  $("#profile").innerHTML = `<span class="avatar">${avatarMarkup()}</span>`;

  $("#profile").setAttribute("aria-label", account ? "Open profile" : "Log in");

  renderSidebar();


  const markup = { notes: notesView, today: todayView, tasks: tasksView, social: socialView, focus: focusView, flow: flowView, settings: settingsView, profile: profileView };

  const active = document.activeElement;

  const activeAction = active?.dataset?.action;

  const activeId = active?.dataset?.id;

  const selected = active?.selectedOptions ? active.id : "";

  const activeInView = active && $("#view").contains(active);

  const editingSettings = page === "settings" && $("#view form")?.contains(active) && !refreshSettingsView;
  refreshSettingsView = false;
  if (!(page === "notes" && active?.closest("#note-editor") && active.closest("#note-editor").dataset.owner === scope()) && !editingSettings && (page !== "focus" || !$("#focus-stage"))) $("#view").innerHTML = markup[page]();

  if (page === "focus") renderFocus();

  if (page === "flow") drawFlow();

  if (activeInView && activeAction) {

    [...$("#view").querySelectorAll("[data-action]")].find(button => button.dataset.action === activeAction && button.dataset.id === activeId)?.focus({ preventScroll: true });

  } else if (selected) {

    document.getElementById(selected)?.focus({ preventScroll: true });

  }

  changeTheme();

  drawClock();

}



function drawClock() {

  const remaining = timerRemaining(timer);

  const seconds = Math.ceil(remaining / 1000);

  const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const secondsLabel = String(seconds % 60).padStart(2, "0");
  const time = seconds >= 3600 ? `${Math.floor(seconds / 3600)}:${minutes}:${secondsLabel}` : `${minutes}:${secondsLabel}`;

  const field = $(".time");

  if (field && field.textContent !== time) {
    field.textContent = time;
    field.toggleAttribute("data-hours", seconds >= 3600);
  }

  $(".timer-ring .progress")?.setAttribute("stroke-dasharray", `${100 * remaining / timer.duration} 100`);

  const garden = $("#garden-scene");
  if (garden) {
    const isFocus = timer.mode === "focus";
    const progress = isFocus ? Math.max(0, Math.min(1, 1 - remaining / timer.duration)) : 0;
    const withered = isFocus && !timer.endsAt && wilts.some(plant => plant.id === timer.id);
    const phase = !isFocus ? "rest" : !timer.id ? "seed" : withered ? "withered" : progress < .33 ? "sprout" : progress < .67 ? "sapling" : "canopy";
    garden.style.setProperty("--growth", progress * 100 + "%");
    if (garden.dataset.phase !== phase) garden.dataset.phase = phase;
    const caption = $("[data-garden-caption]");
    const label = !isFocus ? "Rest between sessions" : !timer.id ? "Start a session to grow a tree" : withered ? "Withered Sapling · Resume to plant again" : !timer.endsAt ? "Growth paused" : `${Math.floor(progress * 100)}% grown`;
    if (caption.textContent !== label) caption.textContent = label;
  }
  document.title = timer.endsAt ? `${time} · ${timerLabels[timer.mode]} · Mob` : `Mob · ${views[route()][0]}`;

}



function validCloudTimer(value) {

  return value && typeof value === "object" && Object.hasOwn(timerLabels, value.mode)

    && Number.isFinite(value.duration) && value.duration > 0 && value.duration <= 7_200_000

    && Number.isFinite(value.remaining) && value.remaining >= 0 && value.remaining <= value.duration

    && (value.endsAt === null || Number.isFinite(value.endsAt))

    && Number.isInteger(value.rounds) && value.rounds >= 0

    && typeof value.taskId === "string" && typeof value.id === "string"

    && Number.isFinite(value.updatedAt);

}



function setTimer(next, redraw = true, sync = true) {

  timer = { ...next, updatedAt: sync ? Date.now() : next.updatedAt };

  save(timerKey(), timer);

  if (account && sync) {

    save(pendingTimerKey(), timer);

    void syncTimer();

  }

  sendFocusPolicy();

  if (redraw) render();

}



async function syncTimer() {

  if (window.MobAndroid) return;

  if (!account || syncingTimer || !navigator.onLine) return;

  const uid = account.uid;

  const key = pendingTimerKey();

  const value = read(key, null);

  if (!value) return;

  syncingTimer = true;

  let uploaded = false;

  try {

    await api.put(uid, "profile", "settings", { activeTimer: value });

    uploaded = true;

    if (read(key, null)?.updatedAt === value.updatedAt) localStorage.removeItem("mob:" + key);

  } catch {

    // The timer remains usable and its latest pending state retries after reconnecting.

  } finally {

    syncingTimer = false;

    if (uploaded && read(key, null) && account?.uid === uid) void syncTimer();

  }

}



function notify(title, body, tag) {

  if (!settings.notifications || !read("device-notifications", false)) return;

  if (nativeMessage("notify", { title, body, tag })) return;

  if (globalThis.Notification?.permission !== "granted") return;

  const options = { body, tag, icon: "./icon-192.png", badge: "./icon-192.png" };

  void (async () => {

    try {

      const registration = await navigator.serviceWorker?.getRegistration();

      if (registration) await registration.showNotification(title, options);

      else new Notification(title, options);

    } catch {

      toast(title + " · " + body);

    }

  })();

}



function reminderTimestamp(task) {

  return Date.parse(task.remindAt || `${task.date}T${task.time}:00`);

}



function sendPlatformSettings() {

  nativeMessage("flow", { enabled: trackingAllowed, since: flow.epoch(), owner: account?.uid || "" });

  sendFocusPolicy();

  nativeMessage("policy", { blockShorts: settings.blockShorts, dailyLimit: 0 });

  nativeMessage("reminders", {

    items: settings.notifications && read("device-notifications", false) ? tasks

      .filter(task => task.date && task.time && !task.completedDay && reminderTimestamp(task) > Date.now())

      .map(task => ({ id: task.id, title: task.title, at: reminderTimestamp(task) })) : []

  });

}



function unlockAudio() {

  if (!settings.sound || !globalThis.AudioContext) return;

  try {

    audio ||= new AudioContext();

    void audio.resume().catch(() => {});

  } catch {

    // The timer remains usable if sound is unavailable.

  }

}



function chime() {

  if (!settings.sound || audio?.state !== "running") return;

  const oscillator = audio.createOscillator();

  const volume = audio.createGain();

  const now = audio.currentTime;

  oscillator.type = "sine";

  oscillator.frequency.setValueAtTime(600, now);

  oscillator.frequency.setValueAtTime(850, now + .13);

  volume.gain.setValueAtTime(.1, now);

  volume.gain.exponentialRampToValueAtTime(.001, now + .45);

  oscillator.connect(volume).connect(audio.destination);

  oscillator.start(now);

  oscillator.stop(now + .46);

}



function finishTimer(now) {

  const last = read(timerKey(), timer);

  if (last.id !== timer.id || last.endsAt !== timer.endsAt) {

    timer = last;

    render();

    return;

  }

  const ended = timer;

  setTimer(nextTimer(ended, settings, now, true), false);

  const wasFocus = ended.mode === "focus";

  if (wasFocus) {

    recordSession({ id: ended.id, day: dayKey(ended.endsAt), minutes: ended.duration / 60_000, taskId: ended.taskId });

  }

  const title = wasFocus ? "Focus session complete" : "Break finished";

  const body = wasFocus ? `Take a ${timer.mode === "long" ? "long" : "short"} break.` : "Ready for another focus session?";

  toast(title + " · " + body);

  chime();

  notify(title, body, "session-" + ended.id);

  render();

}



function checkReminders(now) {

  if (now - reminderSweep < 1500) return;

  reminderSweep = now;

  const key = "reminders:" + scope();

  const seen = read(key, {});

  let changed = false;

  for (const task of tasks) {

    if (!task.date || !task.time || task.completedDay) continue;

    const due = reminderTimestamp(task);

    const tag = `${task.id}-${due}`;

    if (!Number.isFinite(due) || due > now || due < now - 5 * 60_000 || seen[tag]) continue;

    seen[tag] = due;

    changed = true;

    toast("Task due · " + task.title);

    if (!window.MobAndroid) notify("Task due", task.title, tag);

  }

  if (changed) save(key, Object.fromEntries(Object.entries(seen).filter(([, due]) => due >= now - 86_400_000)));

}



let lastUsageReminderMinute = -1;
function tick() {

  const now = Date.now();

  const today = dayKey(now);

  if (today !== day) {

    if (selectedDay === day) selectedDay = today;

    if (month === day.slice(0,7) + "-01") month = today.slice(0,7) + "-01";

    day = today;

    render();

  }

  flow.tick();
  if (window.MobDesktop?.usageReminder && trackingAllowed && Math.floor(now / 60000) !== lastUsageReminderMinute) {
    lastUsageReminderMinute = Math.floor(now / 60000);
    const reminder = read("usage-reminder", null);
    const local = new Date(now);
    const time = [local.getHours(), local.getMinutes()].map(value => String(value).padStart(2, "0")).join(":");
    if (reminder?.enabled && time === reminder.at && read("usage-reminder-day", "") !== today) {
      save("usage-reminder-day", today);
      local.setHours(0, 0, 0, 0);
      const seconds = flow.desktopTime(local.getTime(), now);
      void window.MobDesktop.usageReminder(timeUsed(seconds) || "0s").catch(() => {});
    }
  }
  checkAchievements();
  if(window.MobDesktop?.setUsagePolicy&&Date.now()-lastUsagePolicy>=2000) {
    lastUsagePolicy=Date.now();
    const state=flow.ruleState();
    window.MobDesktop.setUsagePolicy({...state,rules:settings.usageRules||[],theme:settings.theme,focusUntil:timer.mode==='focus'?timer.endsAt:0,enabled:trackingAllowed});
  }

  if (timer.endsAt && timer.endsAt <= now) finishTimer(now);
  settleWilt(now);

  drawClock();

  checkReminders(now);

}



const dialog = $("#dialog");

function modal(type, title, body) {

  dialogType = type;

  dialog.setAttribute("aria-labelledby", "dialog-heading");

  dialog.innerHTML = `<div class="dialog-title"><h2 id="dialog-heading">${title}</h2><button class="icon-button small" data-action="close" aria-label="Close">${icon("close")}</button></div>${body}`;

  if (!dialog.open) dialog.showModal();

  dialog.querySelector("[autofocus]")?.focus();

}



function closeDialog() { dialog.close(); }

dialog.addEventListener("close", () => {

  if (dialog.open) return;

  const previous = dialogType;

  dialogType = "";

  if(previous==="welcome"){save("welcome:"+platformName(),true);return;}
  if (previous !== "onboard" && previous !== "browser-consent") maybeOnboard();

});



let draftSubtasks = [];
function renderDraftSubtasks() {
  const list = $("#subtask-draft-list");
  if (!list) return;
  list.innerHTML = draftSubtasks.length
    ? draftSubtasks.map((item, index) => `<li class="subtask-draft-item"><label><input type="checkbox" data-subtask-toggle="${index}" ${item.done ? "checked" : ""}><span>${escape(item.text)}</span></label><button type="button" class="icon-button small" data-subtask-remove="${index}" aria-label="Remove step">${icon("close")}</button></li>`).join("")
    : '<li class="small-text muted">No checklist steps yet.</li>';
}

function taskDialog(key, date) {

  const task = tasks.find(item => item.id === key);

  const value = task || { title: "", date: date || day, project: "", time: "", priority: "medium", recurrence: "", subtasks: [] };
  const meta = task ? taskMetaFor(task) : { recurrence: "", subtasks: [] };
  draftSubtasks = cleanSubtasks(meta.subtasks);
  const repeatOptions = Object.entries(recurrenceLabels).map(([k, label]) => `<option value="${k}" ${meta.recurrence === k ? "selected" : ""}>${label}</option>`).join("");

  modal("task", task ? "Edit task" : "New task", `<form id="task-form" class="dialog-body" data-id="${escape(key || "")}">

    <label class="field">Task name<input name="title" required maxlength="140" value="${escape(value.title)}" autofocus placeholder="What needs to get done?"></label>

    <div class="form-grid"><label class="field">Due date<input name="date" type="date" min="1900-01-01" max="2199-12-31" value="${escape(value.date)}"></label><label class="field">Reminder time<input name="time" type="time" value="${escape(value.time)}"></label></div>

    <div class="form-grid"><label class="field">Project<input name="project" maxlength="35" value="${escape(value.project)}" placeholder="Optional"></label><label class="field">Repeat<select name="recurrence">${repeatOptions}</select></label></div>

    <fieldset class="field priority-group"><legend>Priority</legend><div class="segments priority-options">${Object.entries({ low: "Low", medium: "Medium", high: "High" }).map(([level, label]) => `<label><input type="radio" name="priority" value="${level}" ${level === value.priority ? "checked" : ""}><span class="priority-${level}">${label}</span></label>`).join("")}</div></fieldset>

    <div class="field"><label>Checklist steps</label><div class="subtask-add-row"><input id="subtask-input" type="text" maxlength="120" placeholder="Add a step"><button type="button" class="button" data-action="subtask-add">Add</button></div><ul class="subtask-draft-list" id="subtask-draft-list"></ul></div>

    <p class="error" role="alert"></p>

    <div class="form-actions">${task ? `<button type="button" class="button danger" data-action="task-delete-confirm" data-id="${escape(key)}">Delete</button>` : ""}<button type="button" class="button" data-action="close">Cancel</button><button class="button primary" type="submit">Save task</button></div></form>`);
  renderDraftSubtasks();

}



function switchField(name, label) {

  if(window.MobAndroid && name==="flowTracking") return "";

  return `<label class="switch"><input type="checkbox" name="${name}" role="switch" ${(name === "flowTracking" ? trackingAllowed : settings[name]) ? "checked" : ""}> ${label}</label>`;

}

function numberField(name, label, min, max) {

  return `<label class="field">${label}<input type="number" required name="${name}" min="${min}" max="${max}" value="${settings[name]}"></label>`;

}



let settingsTab = "appearance";
let refreshSettingsView = false;
function openSettings(tab = "appearance") {
  settingsTab = tab;
  refreshSettingsView = true;
  if (route() === "settings") render();
  else location.hash = "settings";
}
function settingsView(tab = settingsTab) {

  const tabs = { appearance: "Appearance", timer: "Timer", sounds: "Focus sounds", ...(window.MobDesktop?.usageReminder ? { usage: "Usage reminder" } : {}), ...(window.MobAndroid?{shorts:"Shorts",navigation:"Navigation"}:{}) };
  if(!tabs[tab])tab="appearance";

  const nav = `<div class="segments settings-tabs" aria-label="Settings sections">${Object.entries(tabs).map(([key, label]) =>

    `<button type="button" class="${key === tab ? "active" : ""}" aria-pressed="${key === tab}" data-action="settings-tab" data-id="${key}">${label}</button>`).join("")}</div>`;

  const themeOptions = {

    plain: ["Graphite", "linear-gradient(135deg,#131618 55%,#afe7c7 55%)"],

    daylight: ["Daylight", "linear-gradient(135deg,#f7f7f1 55%,#315b40 55%)"],

    ocean: ["Deep ocean", "linear-gradient(135deg,#0c1725 55%,#b4e4fd 55%)"],

    violet: ["Twilight", "linear-gradient(135deg,#191721 55%,#d3c2ff 55%)"],
    forest: ["Evergreen", "linear-gradient(135deg,#0c201a 55%,#d0edaa 55%)"],

    photo: ["Custom photo", "url('./focus-lake.jpg') center/cover"]

  };

  const selected = document.documentElement.dataset.theme;

  const appearance = `<form id="appearance-form" class="dialog-body">

    <fieldset class="field theme-options"><legend>App theme</legend>${Object.entries(themeOptions).map(([value, [label, color]]) => `<label class="theme-option"><input type="radio" name="theme" value="${value}" ${selected === value ? "checked" : ""}><span class="theme-swatch" style="--swatch:${color}"></span><span>${label}</span></label>`).join("")}</fieldset>

    <label class="field">Background photo<input type="file" name="photo" accept="image/*"></label>

    ${settings.photo ? switchField("removePhoto", "Remove saved photo") : ""}

    <p class="error" role="alert"></p>

    <div class="form-actions"><button class="button primary" type="submit">Apply theme</button></div>

  </form>`;

  const restDays = new Set(Array.isArray(settings.restDays) ? settings.restDays : read("streak-rest:" + scope(), []));
  const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const timerForm = `<form id="settings-form" class="dialog-body">

    <div class="form-grid">${numberField("focus", "Focus minutes", 1, 120)}${numberField("short", "Short break minutes", 1, 60)}${numberField("long", "Long break minutes", 1, 90)}${numberField("interval", "Rounds per long break", 2, 12)}${numberField("focusGoal", "Daily focus goal", 1, 20)}</div>

    ${switchField("autoBreak", "Automatically start breaks")}${switchField("autoFocus", "Automatically start focus sessions")}${switchField("sound", "Play a chime when a phase ends")}${switchField("motion", "Play the background video")}

    <fieldset class="field"><legend>Streak rest days</legend><div class="rest-days-row">${weekdayNames.map((label, i) => `<label class="rest-day-chip"><input type="checkbox" name="restDays" value="${i}" ${restDays.has(i) ? "checked" : ""}><span>${label}</span></label>`).join("")}</div></fieldset>

    <div class="form-actions"><button type="button" class="button" data-action="notifications">Notifications</button><button type="button" class="button" data-action="export-json">Export backup</button><button class="button primary" type="submit">Save settings</button></div>

  </form>`;

  const shorts = `<div class="dialog-body"><h3>YouTube Shorts</h3><p>Keep regular YouTube videos and dismiss the Shorts player locally.</p><label class="switch"><input id="shorts-toggle" type="checkbox" ${settings.blockShorts?"checked":""}> Block YouTube Shorts</label><p class="permission-status" role="status">${settings.blockShorts?(nativeStatus.blocking?"Blocking is enabled.":"Turn on Mob in Android Accessibility settings to finish setup."):"Blocking is off."}</p><button class="button" data-action="native-blocking">Open Accessibility settings</button><small class="muted">Mob reads only the active YouTube screen to recognize Shorts. No app usage is collected or uploaded.</small></div>`;
  const navigation = `<div class="dialog-body"><p>Arrange the bottom bar in the order that works for you. Sign in to sync your layout.</p><ol class="navigation-editor">${navigationOrder().map((key,i)=>`<li><span>${icon(views[key][1])} ${views[key][0]}</span><button class="icon-button small" data-action="nav-move" data-id="${key}:-1" aria-label="Move ${views[key][0]} earlier" ${i===0?"disabled":""}>${icon("chevron-left")}</button><button class="icon-button small" data-action="nav-move" data-id="${key}:1" aria-label="Move ${views[key][0]} later" ${i===navigationOrder().length-1?"disabled":""}>${icon("chevron-right")}</button></li>`).join("")}</ol><button class="button" data-action="nav-reset">Reset order</button></div>`;
  const reminder = read("usage-reminder", { at: "20:00", enabled: false });
  const usage = `<form id="usage-reminder-form" class="dialog-body"><h3>Daily desktop usage</h3><p>See how much time you’ve spent in desktop apps today. Mob must be running with foreground tracking enabled.</p><label class="switch"><input name="enabled" type="checkbox" ${reminder.enabled ? "checked" : ""}> Show a daily Windows notification</label><label class="field">Local time<input name="at" type="time" required value="${escape(reminder.at)}"></label><button class="button primary" type="submit">Save reminder</button></form>`;
  const panels = { appearance, timer: timerForm, shorts, navigation, usage };
  return `${heading("Settings", "", `<button class="button" data-action="account">${icon("user")} ${account ? "Profile" : "Sign in"}</button>`)}<section class="card settings-page">${nav}${tab === "sounds" ? soundCard() : panels[tab]}</section>`;

}



async function requestNotifications() {

  if (nativeMessage("notification-permission")) return;

  if (!globalThis.Notification) { toast("Notifications are unavailable in this browser."); return; }

  try {

    const granted = await Notification.requestPermission() === "granted";

    save("device-notifications", granted);

    if (granted) saveSettings({ notifications: true });

    if (dialogType === "notifications") notificationDialog();

    else if (dialogType === "onboard") $(".permission-status").textContent = granted ? "Notifications enabled." : "Notifications are off.";

  } catch { toast("This browser couldn’t enable notifications."); }

}



function notificationDialog() {

  const permission = globalThis.Notification?.permission;

  const native = Boolean(window.MobAndroid);

  const enabled = settings.notifications && read("device-notifications", false) && (native || permission === "granted");

  const blocked = !native && (!permission || permission === "denied");

  const detail = native ? "Android can alert you when a task is due, including when Mob is closed."

    : "Get an alert when a timer ends or a task is due while Mob is open.";

  modal("notifications", "Reminders", `<div class="dialog-body"><p>${detail}</p>

    ${native ? '<button class="button" data-action="exact-reminders">Allow exact reminder times</button>' : ""}

    ${blocked ? '<p class="muted">Check notification permissions in your browser settings.</p>' : `<button class="button primary" data-action="${enabled ? "notifications-off" : "notifications-enable"}">${enabled ? "Turn off on this device" : "Allow notifications"}</button>`}

  </div>`);

}



const grovePageSize = 24;
function openGrove(requestedPage = 0) {
  if (!account) return;
  const plants = [...sessions, ...wilts.map(plant => ({ ...plant, withered: true }))];
  const pageCount = Math.max(1, Math.ceil(plants.length / grovePageSize));
  const page = Math.min(pageCount - 1, Math.max(0, Number(requestedPage) || 0));
  const start = page * grovePageSize;
  const trees = plants.reverse().sort((a, b) => b.day.localeCompare(a.day)).slice(start, start + grovePageSize);
  modal("grove", "Your garden", `<div class="dialog-body garden-visit">
    <p class="garden-guide">${sessions.length} grown · ${wilts.length} withered</p>
    ${trees.length ? `<ul class="grove-grid">${trees.map(plant => `<li title="${escape(formatDay(plant.day, { dateStyle: "medium" }))}">${plant.withered ? witheredTree() : gardenTree()}<span>${plant.withered ? "Withered Sapling" : "Focus tree"}</span><small>${escape(formatDay(plant.day, { month: "short", day: "numeric" }))}${plant.withered ? "" : " · " + timeUsed(plant.minutes * 60)}</small></li>`).join("")}</ul>` : '<p class="empty">Finish a focus session to grow your first tree.</p>'}
    ${pageCount > 1 ? `<div class="form-actions grove-pages" aria-label="Grove pages">
      <button class="button" data-action="open-grove" data-id="${page - 1}" ${page === 0 ? "disabled" : ""}>Previous</button>
      <button class="button" data-action="open-grove" data-id="${page + 1}" ${page + 1 === pageCount ? "disabled" : ""}>Next</button>
    </div>` : ""}
  </div>`);
}

function focusHeatmap() {
  const daily = new Map();
  for (const session of sessions) {
    daily.set(session.day, (daily.get(session.day) || 0) + (Number(session.minutes) || 0));
  }
  const monday = offsetDay(day, -((dayDate(day).getDay() + 6) % 7));
  const start = offsetDay(monday, -84);
  const cells = Array.from({ length: 91 }, (_, index) => {
    const key = offsetDay(start, index);
    if (key > day) return '<span class="heat-cell future" aria-hidden="true"></span>';
    const minutes = daily.get(key) || 0;
    const intensity = minutes >= 120 ? 4 : minutes >= 60 ? 3 : minutes >= 25 ? 2 : minutes > 0 ? 1 : 0;
    const label = escape(`${formatDay(key, { dateStyle: "full" })} · ${timeUsed(minutes * 60)}`);
    return `<span class="heat-cell" data-level="${intensity}" role="img" aria-label="${label}" title="${label}"></span>`;
  }).join("");
  return `<div class="profile-heatmap" role="group" aria-label="Focus minutes by day">${cells}</div>
    <div class="heat-legend" aria-label="From no focus time to two hours or more">Less ${[0, 1, 2, 3, 4].map(level => `<span class="heat-cell" data-level="${level}" aria-hidden="true"></span>`).join("")} More</div>`;
}

function openWrapped() {
  if (account && (!achievementReady.tasks || !achievementReady.sessions)) {
    toast("Your history is still loading. Try again shortly.");
    return;
  }
  const owner = scope();
  const stats = wrappedFor(tasks, sessions, 2026);
  const weekdays = Array(7).fill(0);
  for (const session of sessions) {
    if (session.day.startsWith("2026-")) weekdays[dayDate(session.day).getDay()] += session.minutes;
  }
  const bestWeekday = weekdays.indexOf(Math.max(...weekdays));
  const weekdayName = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][bestWeekday];
  const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const max = Math.max(...stats.months);
  const chart = stats.months.map((minutes,i) =>
    `<li title="${months[i]} · ${minutes} min"><span style="--total:${max ? 100 * minutes / max : 0}%"></span><small>${months[i]}</small></li>`).join("");
  const slides = [
    ["Your 2026 in focus", stats.sessions ? timeUsed(stats.minutes * 60) : "Your year", stats.sessions ?
      `Across ${stats.sessions} completed ${stats.sessions === 1 ? "Pomodoro" : "Pomodoros"} on ${stats.days} active ${stats.days === 1 ? "day" : "days"}.` :
      "Finish a Pomodoro to start your focus history.", ""],
    ["Your weekly rhythm", stats.sessions ? weekdayName : "No sessions",
      stats.sessions ? `You focused most on ${weekdayName}s, logging ${timeUsed(weekdays[bestWeekday] * 60)} in total.` : "Your most focused weekday will appear here.",
      stats.sessions ? `<b>${(stats.minutes / stats.sessions).toFixed(1)} min per session on average</b>` : ""],
    ["Longest focus streak", `${stats.longest} ${stats.longest === 1 ? "day" : "days"}`,
      stats.topDay ? `Your biggest day was ${formatDay(stats.topDay[0], {month:"long",day:"numeric"})} with ${timeUsed(stats.topDay[1] * 60)} in focus.` : "Your streak starts with a single session.", ""],
    ["Month by month", max ? months[stats.months.indexOf(max)] : "2026",
      max ? `${timeUsed(max * 60)} in your strongest month.` : "No focus time logged yet.",
      `<ul class="wrapped-chart" aria-label="Focus minutes by month">${chart}</ul>`],
    ["Things you finished", stats.tasks.toLocaleString(), `${stats.tasks === 1 ? "Task" : "Tasks"} marked complete in 2026. You also planted ${stats.sessions} ${stats.sessions === 1 ? "tree" : "trees"} in your focus garden.`, ""],
    ["Recent Flow usage", "Flow", "Checking for a usage report…", ""]
  ];
  modal("wrapped","2026 Wrapped",`<div class="story">
    <div class="story-steps">${slides.map((_,i)=>`<button aria-label="Slide ${i+1}" data-step="${i}"></button>`).join("")}</div>
    <div class="story-page" aria-live="polite"></div>
    <div class="story-controls"><button class="button" data-back>← Back</button><span></span><button class="button primary" data-next>Next →</button></div>
  </div>`);
  const root = dialog.querySelector(".story");
  let current = 0;
  const show = index => {
    if (index >= slides.length) return closeDialog();
    current = Math.max(0,index);
    const [title,number,detail,extra] = slides[current];
    root.dataset.slide = current;
    dialog.scrollTop = 0;
    root.querySelector(".story-page").innerHTML = `<section><h3>${escape(title)}</h3><strong>${escape(String(number))}</strong><p>${escape(detail)}</p>${extra}</section>`;
    root.querySelectorAll("[data-step]").forEach((el,i)=>el.setAttribute("aria-current",String(i===current)));
    root.querySelector("[data-back]").disabled = !current;
    root.querySelector("[data-next]").textContent = current===slides.length-1 ? "Done" : "Next →";
    root.querySelector(".story-controls span").textContent = `${current+1} / ${slides.length}`;
  };
  root.onclick = e => {
    const btn = e.target.closest("button");
    if (btn) show(btn.hasAttribute("data-step") ? Number(btn.dataset.step) : current + (btn.hasAttribute("data-back") ? -1 : 1));
  };
  const keys = e => {
    if (["ArrowLeft","ArrowRight"].includes(e.key)) {
      e.preventDefault();show(current+(e.key==="ArrowLeft"?-1:1));
    }
  };
  dialog.addEventListener("keydown",keys);
  dialog.addEventListener("close",()=>dialog.removeEventListener("keydown",keys),{once:true});
  let start;
  root.ontouchstart = e => {start = e.touches[0].clientX};
  root.ontouchend = e => {
    const dx = e.changedTouches[0].clientX - start;
    if (Math.abs(dx)>55) show(Math.min(slides.length-1,current+(dx<0?1:-1)));
  };
  show(0);
  const usage = flow.recap(window.MobAndroid && account ? api : null);
  usage.catch(()=>null).then(report=>{
    if (!root.isConnected || !dialog.open || scope()!==owner) return;
    const totals = {apps:0,sites:0};
    for (const [stamp,kind,seconds] of report?.hours || []) {
      if (new Date(stamp*1000).getUTCFullYear()!==2026) continue;
      totals[["web","website"].includes(kind)?"sites":"apps"] += Number(seconds);
    }
    const date = ms=>new Date(ms).toLocaleDateString(undefined,{month:"short",day:"numeric",timeZone:"UTC"});
    const range = report ? date(Math.max(report.start,Date.UTC(2026,0)))+" – "+date(Math.min(report.end-1,Date.UTC(2027,0)-1))+" UTC" : "";
    const hasData = totals.apps || totals.sites;
    const trackedDays = new Set((report?.hours || []).filter(([stamp,,seconds]) =>
      seconds > 0 && new Date(stamp * 1000).getUTCFullYear() === 2026).map(([stamp])=>Math.floor(stamp/86400))).size;
    slides[5] = hasData ? ["Flow · "+range, timeUsed(totals.apps || totals.sites),
      `Tracked ${totals.apps ? "app" : "website"} time across ${trackedDays} ${trackedDays===1?"day":"days"} with records.` + (totals.apps && totals.sites ? " Website time can overlap." : ""),
      totals.apps && totals.sites ? `<b>${timeUsed(totals.sites)} on websites</b>` : ""]
      : ["Recent Flow usage","No report",report ? "No 2026 activity is available in the recent Flow report." : "Usage is unavailable. Try again when Flow is connected.",""];
    if (hasData && report.start>=Date.UTC(2026,0) && report.end<=Date.UTC(2027,0)) {
      const top = [...report.items].sort((a,b)=>b[2]-a[2]).slice(0,3);
      if(top.length) slides[5][3] += '<ol class="story-list">'+top.map(([,name,seconds])=>`<li><span>${escape(name)}</span> ${timeUsed(seconds)}</li>`).join("")+'</ol>';
    }
    if(current===5) show(5);
  });
}
let passwordStatus = null;
function profileView() {
  if (!account) return `${heading("Profile")}<p class="muted">Sign in to view your profile.</p>`;
  const passwordLabel = passwordStatus === false ? "Set a password" : passwordStatus === true ? "Change password" : "Manage password";
  const totalMinutes = sessions.reduce((sum, session) => sum + (Number(session.minutes) || 0), 0);
  const sessionDays = activityFor([], sessions);
  const streak = streakFor(sessionDays, day, streakOptions(sessionDays));
  const freezes = earnedFreezes(streak.best);
  const completedTasks = tasks.filter(task => task.completedDay).length;
  const stats = [
    ["Focus time", timeUsed(totalMinutes * 60), "timer"],
    ["Sessions completed", sessions.length, "play"],
    ["Current focus streak", `${streak.current} ${streak.current === 1 ? "day" : "days"}${freezes ? ` · ${freezes} freeze${freezes === 1 ? "" : "s"}` : ""}`, "flame"],
    ["Tasks completed", completedTasks, "check"]
  ];
  return `<div class="profile-dashboard">
    <section class="card profile-hero">
      <div class="profile-identity"><span class="avatar">${avatarMarkup()}</span><div>
        <p class="profile-kicker">Profile</p>
        <h1>${escape(account.displayName || (handle ? "@" + handle : "Mob account"))}</h1>
        ${handle ? `<p class="muted">@${escape(handle)}</p>` : ""}
      </div></div>
      <div class="profile-edit"><button class="button" data-action="edit-avatar">Edit photo</button>${handleLoaded ? `<button class="button" data-action="edit-handle">${handle ? "Change username" : "Choose username"}</button>` : ""}</div>
    </section>
    <div class="profile-stats" aria-label="Your progress">${stats.map(([label, value, glyph]) => `<section class="card profile-stat">${icon(glyph)}<span>${label}</span><strong>${value}</strong></section>`).join("")}</div>
    <section class="card wrapped-entry">
      ${sectionTitle("spark", "2026 Wrapped", "Your year in focus")}
      <button class="button primary" data-action="open-wrapped" ${achievementReady.tasks && achievementReady.sessions ? "" : "disabled"}>View your recap</button>
    </section>
    <div class="profile-activity">
      <section class="card profile-grove">
        ${sectionTitle("spark", "Your garden", "One tree for every completed focus session")}
        <div class="grove-summary">${gardenTree()}<div><strong>${sessions.length} ${sessions.length === 1 ? "tree" : "trees"}</strong>
        <button class="button" data-action="open-grove">Visit your garden</button></div></div>
      </section>
      <section class="card profile-week">
        ${sectionTitle("calendar", "Focus heatmap", "Last 13 weeks")}
        ${focusHeatmap()}
        <p class="muted">Best focus streak <strong>${streak.best} ${streak.best === 1 ? "day" : "days"}</strong></p>
      </section>
    </div>
    ${achievementView()}
    <section class="card profile-account">
      ${sectionTitle("user", "Account", escape(account.email || ""))}
      <div class="account-actions"><button class="button" data-action="account-password">${icon("user")} ${passwordLabel}</button><button class="button" data-action="export-json">${icon("notes")} Export JSON</button><button class="button" data-action="export-tasks-csv">${icon("tasks")} Tasks CSV</button>${!window.MobAndroid ? '<button class="button" data-action="export-flow-csv">Flow CSV</button>' : ""}<button class="button" data-action="signout">Log out</button><button class="button danger" data-action="delete-account">Delete account</button></div>
    </section>
  </div>`;
}

function accountDialog(mode = "login") {

  if (account) { closeDialog(); location.hash = "profile"; return; }
  const signup = mode === "signup";

  const reset = mode === "reset";

  const title = signup ? "Create an account" : reset ? "Reset password" : "Login";

  const authNotice = !getConfig() ? "Account sync needs a configured Supabase project."

    : backendError ? "Mob couldn’t connect. Your guest workspace is still available." : api ? "" : "Connecting…";

  const disabled = api ? "" : "disabled";

  modal("account", title, `<form id="auth-form" data-mode="${mode}" class="dialog-body">

    ${authNotice ? `<div class="notice">${authNotice}</div>` : ""}

    ${signup ? '<label class="field">Username<input name="username" autocomplete="username" autocapitalize="none" minlength="3" maxlength="24" required placeholder="e.g. quiet-knight"></label><small class="muted">This is your permanent name on the leaderboard.</small>' : ""}

    <label class="field">${signup || reset ? "Email" : "Email or username"}<input name="email" type="${signup || reset ? "email" : "text"}" required autocomplete="${signup || reset ? "email" : "username"}" autocapitalize="none" ${disabled}></label>

    ${reset ? "" : `<label class="field">Password<input name="password" type="password" minlength="${signup ? 8 : 1}" required autocomplete="${signup ? "new-password" : "current-password"}" ${disabled}></label>`}

    <p class="error" role="alert"></p>

    <div class="account-actions">

      <button class="button primary" type="submit" ${disabled}>${signup ? "Create account" : reset ? "Send reset link" : "Login"}</button>

      ${reset ? "" : `<button class="button" type="button" data-action="google" ${disabled}><span class="google-mark" aria-hidden="true">G</span> Continue with Google</button>`}

      <button class="text-action" type="button" data-action="auth-mode" data-id="${mode === "login" ? "signup" : "login"}">${mode === "login" ? "Create an account" : "Back to login"}</button>

      ${mode === "login" ? '<button class="text-action" type="button" data-action="auth-mode" data-id="reset">Forgot password?</button>' : ""}

    </div></form>`);

}



function platformName(){return window.MobAndroid?"android":window.MobDesktop?"windows":"web";}
function finishSetup(){save("welcome:"+platformName(),true);save("permissions:"+scope(),true);saveSettings({onboarded:true});closeDialog();}
function welcome(step=0){
  step=Math.min(2,Math.max(0,Number(step)||0));
  const native=Boolean(window.MobAndroid),desktop=Boolean(window.MobDesktop);
  const pages=[
    ["Welcome to Mob", "Plan your day with tasks and calendar, then focus on one thing at a time. Guest tasks stay on this device; logging in safely merges them into your account."],
    ["Make room for focus", "Use Pomodoro, local focus sounds and Spotify. Open Theater for a quiet timer and a compact Spotify player. Social is optional: choose whether to share your focus score."],
    [native?"Your Android setup":desktop?"Your Windows setup":"Connect your browser",native?"Reorder the bottom bar in Settings → Navigation. Turn on Shorts blocking in Settings → Shorts; Android asks for accessibility only for that feature. Flow is coming soon; Android app usage is not collected.":desktop?"Keep Mob running or in the tray to track foreground apps. Link the browser extension for active-tab usage and website blocking. Choose visited apps or websites in Flow to set limits.":"Download the Mob extension to track active tabs and use website limits in Flow."]
  ];
  modal("welcome",`${step+1} of 3 · ${pages[step][0]}`,`<div class="dialog-body welcome-journey"><img class="onboard-logo" src="./icon.svg" alt="Mob"><p>${pages[step][1]}</p>${step===2&&!native?extensionDownload():""}<p class="small-text muted">You can revisit setup from Account at any time. Permissions are optional and requested when you enable a feature.</p><div class="form-actions"><button class="button" data-action="setup-finish">Skip for now</button>${step?`<button class="button" data-action="welcome" data-id="${step-1}">Back</button>`:""}<button class="button primary" data-action="${step===2?"onboard":"welcome"}" data-id="${step===2?1:step+1}">${step===2?"Set up features":"Next"}</button></div></div>`);
}

const extensionURL = "https://github.com/mckindobsidian-oss/Mob-Platform/releases/download/v1.5.8/Mob-Browser-Extension-v1.6.10.zip";
function extensionDownload() {
  return `<a class="button primary" href="${extensionURL}">Download Mob extension</a><p class="small-text muted">Extract the ZIP and load it from Chrome or Edge’s Extensions page using Developer mode. Reload Flow when it’s installed.</p>`;
}
let browserPrompt = "";
let pairingKey = "";
const browserConsentKey = () => `browser-consent:${scope()}:${extensionStatus?.device || ""}`;
async function connectBrowser() {
  if (companionBusy || !account || !extensionStatus?.device || extensionStatus.linked) return;
  const uid = account.uid;
  const browser = extensionStatus.device;
  const key = browserConsentKey();
  if (pairingKey === key) return;
  companionBusy = true;
  pairingKey = key;
  try {
    const connection = await api.pairCompanion(browser);
    if (account?.uid === uid && extensionStatus?.device === browser) extensionMessage("pair", connection);
  } catch {
    toast("Couldn’t connect the browser. Reload Flow to try again.");
  } finally { companionBusy = false; }
}
function maybeConnectBrowser() {
  if (route() !== "flow" || window.MobAndroid || !account || !extensionStatus?.device || extensionStatus.linked || dialog.open) return;
  const key = browserConsentKey();
  if (read(key, false)) { void connectBrowser(); return; }
  if (browserPrompt === key) return;
  browserPrompt = key;
  modal("browser-consent", "Enable browser activity?", `<div class="dialog-body"><p>Link the Mob extension to this account. It records time by website domain for your active tab and syncs aggregated usage. You can turn tracking off in Flow.</p><div class="form-actions"><button class="button" data-action="defer-extension">Not now</button><button class="button primary" data-action="allow-extension">Allow</button></div></div>`);
}

function maybeOnboard() {

  if (!settings.onboarded && !read("welcome:"+platformName(),false) && !dialog.open) {welcome();return;}

  if (route() === "flow") maybeConnectBrowser();

}



function onboard(step = 1) {

  permissionJourney = Number(step) || 1;

  if (account && !handle && !handleLoaded) {

    toast(leaderboardStatus === "schema" ? "Username setup is waiting for the account database update." : "Loading your account…");

    return;

  }

  if (account && !handle) {

    const pending = read("pending-handle", {});

    modal("onboard", "Choose your username", `<form id="handle-form" class="dialog-body">

      <p class="muted">Your username is yours to keep. Use it to log in and appear on the leaderboard.</p>

      <label class="field">Username<input name="username" autocomplete="username" autocapitalize="none" minlength="3" maxlength="24" required autofocus value="${pending.email === account.email ? escape(pending.username) : ""}"></label>

      <p class="error" role="alert"></p><div class="form-actions"><button class="button primary" type="submit">Claim username</button></div></form>`);

    return;

  }

  if(window.MobAndroid){
    modal("onboard","Set up Mob on Android",`<div class="dialog-body"><p>Tasks sync with your account. Social shares completed focus minutes only when you opt in and refreshes every five minutes. Your timer and Shorts blocker work locally.</p><label class="switch"><input id="shorts-toggle" type="checkbox" ${settings.blockShorts?"checked":""}> Block YouTube Shorts</label><p class="permission-status">${nativeStatus.blocking?"Accessibility is ready.":"Accessibility is needed only for Shorts blocking."}</p><button class="button" data-action="native-blocking">Set up Shorts blocking</button><button class="button" data-action="notifications">Set up reminders</button><button class="button primary" data-action="setup-finish">Finish setup</button></div>`);return;
  }
  modal("onboard", "Set up Flow", `<div class="dialog-body">${extensionDownload()}<div class="form-actions"><button class="button primary" data-action="setup-finish">Done</button></div></div>`);


}



async function squareAvatar(file) {
  if (!file || file.size > 12_000_000) throw new Error("Choose an image under 12 MB.");
  const image = await createImageBitmap(file);
  try {
    const size = Math.min(image.width, image.height);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 144;
    canvas.getContext("2d").drawImage(image, (image.width-size)/2, (image.height-size)/2, size, size, 0, 0, 144, 144);
    const encoded = canvas.toDataURL("image/jpeg", .78);
    if (encoded.length > 32768) throw new Error("Choose a smaller image.");
    return encoded;
  } finally { image.close(); }
}

async function backgroundPhoto(file) {

  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");

  if (file.size > 20_000_000) throw new Error("Choose an image smaller than 20 MB.");

  const bitmap = await createImageBitmap(file);

  try {

    const scale = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));

    const canvas = document.createElement("canvas");

    canvas.width = Math.max(1, Math.round(bitmap.width * scale));

    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");

    context.fillStyle = "#1a1821";

    context.fillRect(0, 0, canvas.width, canvas.height);

    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    for (const quality of [.8, .6, .4, .2]) {

      const data = canvas.toDataURL("image/jpeg", quality);

      if (data.length <= 120_000) return data;

    }

    throw new Error("Choose a smaller or less detailed photo.");

  } finally {

    bitmap.close();

  }

}



function authError(error) {

  return ({

    invalid_credentials: "That email or username and password didn’t match.",

    login_unavailable: "Username login is temporarily unavailable. You can still log in with your email.",

    user_already_exists: "This email already has an account. Log in or reset your password.",

    email_not_confirmed: "Confirm your email before logging in.",

    over_email_send_rate_limit: "Too many emails were requested. Try again later.",

    weak_password: "Choose a stronger password.",

    same_password: "Choose a different password.",

    validation_failed: "Check your email address and password."

  })[error.code] || "Login couldn’t finish. Please try again.";

}



function formError(form, message) { form.querySelector(".error").textContent = message; }



function recoveryDialog() {

  modal("recovery", "Choose a new password", `<form class="dialog-body" id="recovery-form"><label class="field">New password<input type="password" name="password" minlength="8" autocomplete="new-password" autofocus required></label><p class="error" role="alert"></p><div class="form-actions"><button type="submit" class="button primary">Update password</button></div></form>`);

}



function watchAccount(user, event) {
  if(account?.uid!==user?.uid){tagFilter="";activeNote="";if(dialog.open&&dialogType==="day-tags")closeDialog();}
  if (dialog.open && ["wrapped","note-delete"].includes(dialogType) && account?.uid !== user?.uid) closeDialog();

  if (account?.uid === user?.uid) {

    if (user && user.photoURL !== account.photoURL) { account = user; render(); }

    if (event === "PASSWORD_RECOVERY") recoveryDialog();

    return;

  }

  for (const unsubscribe of subscriptions) unsubscribe();

  subscriptions = [];



  focusSound?.stop();
  if (account) {
    const previous = Object.fromEntries(devicePreferenceKeys.map(key => [key, settings[key]]));
    save("device-preferences", { ...previous, ...devicePreferences() });
  }
  account = user;
  if(user)startDesk();
  customAvatar = "";
  passwordStatus = null;
  if (user && api?.hasPassword) void api.hasPassword().then(value => {
    if (account?.uid !== user.uid) return;
    passwordStatus = value;
    if (route() === "profile") render();
  }).catch(() => {});
  achievementReady = { tasks: false, sessions: false };

  flow.account(window.MobAndroid ? null : user?.uid, api);

  youtubeLastRead = 0;

  youtubeCloud = null;

  if (nativeStatus.owner && nativeStatus.owner !== user?.uid) {

    nativeMessage("youtube-account");

    nativeStatus = { ...nativeStatus, owner: "", youtubeSeconds: 0 };

  }

  handleLoaded = false;
  handleLoadFailed = false;

  handle = "";

  leaderboard = [];

  leaderboardStatus = "";

  lastRanking = 0;

  if (!user) {

    guest = read("guest", guest);

    settings = { ...defaults, ...guest.settings, ...devicePreferences() };

    tasks = guest.tasks;

    sessions = guest.sessions;
    wilts = guest.wilts || [];

    timer = read(timerKey(), newTimer(settings));

    if (dialog.open && dialogType === "account") accountDialog();

    render();

    sendPlatformSettings();

    return;

  }

  const uid = user.uid;
  if (guest.wilts?.length) {
    save(wiltQueueKey(), { ...read(wiltQueueKey(), {}), ...Object.fromEntries(guest.wilts.map(plant => [plant.id, plant])) });
    guest = { ...guest, wilts: [] };
    save("guest", guest);
  }

  if (guest.tasks.length || guest.sessions.length) {

    for (const {id,...task} of guest.tasks) cloud(api.put(uid,"tasks",id,task));

    save("session-queue:" + uid, { ...read("session-queue:" + uid, {}), ...Object.fromEntries(guest.sessions.map(session => [session.id, session])) });

    if (!read("timer:"+uid,null)) save("timer:"+uid,read("timer:guest",newTimer(settings)));


    guest={...guest,tasks:[],sessions:[]}; save("guest",guest);

  }



  settings = { ...defaults, ...devicePreferences() };

  tasks = [];

  if (window.MobAndroid) {
    const legacyKey = "android-sessions:" + uid;
    const legacy = read(legacyKey, []);
    if (legacy.length) {
      const androidDeviceId = read("social-device", "");
      save(queueKey(), { ...read(queueKey(), {}), ...Object.fromEntries(legacy.map(session =>
        [session.id, { ...session, androidDeviceId }]
      )) });
      const queued = read(queueKey(), {});
      if (legacy.every(session => queued[session.id])) localStorage.removeItem("mob:" + legacyKey);
    }
  }
  sessions = Object.values(read(queueKey(), {}));
  wilts = Object.values(read(wiltQueueKey(), {}));

  timer = read(timerKey(), newTimer(settings));

  if (dialog.open && dialogType === "account") closeDialog();

  let profileLoaded = false;

  const stopIdentity = api.watchIdentity(uid, ({ username, photo }) => {

    if (account?.uid !== uid) return;

    handle = username;
    customAvatar = /^data:image\/jpeg;base64,[a-z0-9+/=]{1,32740}$/i.test(photo || "") ? photo : "";

    handleLoaded = true;
    handleLoadFailed = false;

    render();
    maybeConnectBrowser();

    if (profileLoaded || window.MobAndroid) {

      sendPlatformSettings();

      void linkAndroidBudget();

      if (event !== "PASSWORD_RECOVERY") maybeOnboard();

    }

    if (route() === "social") void refreshLeaderboard();

    void refreshYouTubeBudget();

  }, error => {

    if (account?.uid !== uid) return;

    handleLoadFailed = true;
    render();

    if (route() === "social") void refreshLeaderboard(true);

    toast(error.code === "PGRST205" ? "Username setup is waiting for the account database update." : "Couldn’t load your username. Reload Mob to retry.");

  });

  subscriptions = [
    stopIdentity,

    api.watchSettings(uid, data => {

      if (account?.uid !== uid) return;

      if(read("twilight:"+uid,false)){
        localStorage.removeItem("mob:twilight:"+uid);
        data={...data,theme:"violet"};
        cloud(api.put(uid,"profile","settings",{theme:"violet"}));
      }
      const previousAudio=soundSettings();
      settings = { ...defaults, ...data, ...devicePreferences(), focus: data?.focus ?? settings.focus };
      if (data?.focus != null) save("device-preferences", { ...devicePreferences(), focus: data.focus });
      if (data) {
        const preferences = devicePreferences();
        const incoming = Object.fromEntries(devicePreferenceKeys.filter(key => data[key] != null && !Object.hasOwn(preferences, key)).map(key => [key, data[key]]));
        if (Object.keys(incoming).length) save("device-preferences", { ...preferences, ...incoming });
      }
      if(focusSound?.playing){
        if(soundSettings().preset!==previousAudio.preset || soundSettings().minutes!==previousAudio.minutes){focusSound.stop();toast("Sound preferences updated. Press Play to listen.");}
        else focusSound.setVolume(soundSettings().volume);
      }

      if (!window.MobAndroid && validCloudTimer(data?.activeTimer) && data.activeTimer.updatedAt > (timer.updatedAt || 0)) {

        setTimer(data.activeTimer, false, false);

      }
      if (!timer.id && (!timer.updatedAt || timer.duration !== settings[timer.mode] * 60_000)) {
        setTimer(newTimer(settings, timer.mode, { rounds: timer.rounds, taskId: timer.taskId, updatedAt: timer.updatedAt }), false, false);
      }

      void syncTimer();

      render();

      if (handleLoaded) {

        sendPlatformSettings();

        void linkAndroidBudget();

        if (!profileLoaded && event !== "PASSWORD_RECOVERY") maybeOnboard();

      }

      profileLoaded = true;

    }, () => toast("Profile sync unavailable. Try again when connected.")),

    api.watchList(uid, "tasks", result => {

      if (account?.uid !== uid) return;

      achievementReady.tasks=true;
      tasks = result;

      render();

      sendPlatformSettings();

    }, () => toast("Task sync unavailable. Check the Supabase schema.")),

    api.watchList(uid, "sessions", result => {

      if (account?.uid !== uid) return;

      achievementReady.sessions=true;
      const pending = Object.values(read(queueKey(), {}));

      const syncedIds = new Set(result.map(session => session.id));

      const localIds = new Set(sessions.map(session => session.id));
      sessions = [...result, ...sessions.filter(session => !syncedIds.has(session.id)),
        ...pending.filter(session => !syncedIds.has(session.id) && !localIds.has(session.id))];

      render();

    }, () => toast("Focus history sync unavailable. Try again when connected.")),
    api.watchList(uid, "wilts", result => {
      if (account?.uid !== uid) return;
      const plants = new Map([...result, ...wilts].map(plant => [plant.id, plant]));
      wilts = [...plants.values()];
      render();
    }, () => {})

  ];

  if (event === "PASSWORD_RECOVERY") recoveryDialog();
  void syncSessions();
  if (route() === "social") void refreshLeaderboard();
  maybeConnectBrowser();

  render();

  tick();

}



async function initAuth() {

  const config = getConfig();

  if (!config) return;

  try {

    api = await connectSupabase(config);

    api.watchUser(watchAccount);

    if (dialog.open && dialogType === "account") accountDialog($("#auth-form")?.dataset.mode);

  } catch {

    backendError = "connection";

    if (dialog.open && dialogType === "account") accountDialog($("#auth-form")?.dataset.mode);

  }

}



function changeMonth(delta) {

  const date = dayDate(month);

  date.setMonth(date.getMonth() + delta);

  actions["calendar-day"](dayKey(date));

}



function toggleMobileMenu(open = !document.body.classList.contains("mobile-menu-open")) {
  document.body.classList.toggle("mobile-menu-open", open);
  $("#mobile-menu")?.setAttribute("aria-expanded", String(open));
}

const actions = {
  ...deskActions,
  "open-grove": openGrove,
  "open-wrapped": openWrapped,
  "edit-avatar": () => modal("profile-photo", "Profile photo", `<form id="profile-photo-form" class="dialog-body"><label class="field">Choose a square photo<input name="photo" type="file" accept="image/*" required></label><div class="form-actions">${customAvatar ? '<button class="button" type="button" data-action="remove-avatar">Remove photo</button>' : ""}<button class="button primary" type="submit">Save photo</button></div><p class="error" role="alert"></p></form>`),
  "remove-avatar": async () => {
    const uid = account?.uid;
    if (!uid) return;
    try { await api.setProfilePhoto(uid, ""); if (account?.uid === uid) { customAvatar = ""; closeDialog(); render(); } }
    catch { toast("Couldn’t remove the profile photo."); }
  },
  "edit-handle": () => modal("profile-username", handle ? "Change username" : "Choose username", `<form id="profile-username-form" class="dialog-body"><label class="field">Username<input name="username" required minlength="3" maxlength="24" value="${escape(handle)}" autocomplete="username"></label><p>Use 3–24 letters, numbers, or hyphens. Your new username also changes your leaderboard name.</p><button class="button primary" type="submit">Save username</button><p class="error" role="alert"></p></form>`),

  "flow-panel": key=>{flowPanel=key;render();},
  "flow-filter": key=>{save("flow-list-filter",key);flow.draw();},
  "flow-range": key => flow.setRange(key),
  "flow-tz": () => flow.toggleTimeZone(),
  "export-json": () => {
    const { localRows } = flow.exportData();
    const json = buildExportJson({ account, settings, tasks, sessions, flowRows: localRows, notes:notebook(), dayTags:calendarTags(), taskMeta: readAllTaskMeta(read, scope()) });
    downloadText(`mob-backup-${day}.json`, json, "application/json;charset=utf-8");
    toast("Backup exported");
  },
  "export-tasks-csv": () => {
    downloadText(`mob-tasks-${day}.csv`, buildTasksCsv(tasks, focusByTask(sessions)), "text/csv;charset=utf-8");
    toast("Tasks CSV exported");
  },
  "export-flow-csv": () => {
    const { items } = flow.exportData();
    downloadText(`mob-flow-${day}.csv`, buildFlowCsv(items), "text/csv;charset=utf-8");
    toast("Flow CSV exported");
  },
  "subtask-add": () => {
    const input = $("#subtask-input");
    const text = input?.value.trim() || "";
    if (!text) return;
    draftSubtasks = cleanSubtasks([...draftSubtasks, { id: id(), text, done: false }]);
    input.value = "";
    renderDraftSubtasks();
    input.focus();
  },
  "mobile-menu": () => toggleMobileMenu(),
  "sound-toggle": toggleFocusSound,
  "sound-preview": () => previewSound(false),
  "task-new": key => { if (!window.MobAndroid) taskDialog("", key || (route() === "tasks" ? selectedDay : day)); },

  "task-edit": key => taskDialog(key),

  "task-check": key => {

    const task = tasks.find(item => item.id === key);

    if (!task) return;

    const completedDay = task.completedDay ? "" : day;

    saveTask({ ...task, completedDay });

    if (completedDay) {
      const meta = taskMetaFor(task);
      if (meta.recurrence) {
        const nextDate = nextRecurrenceDate(task.date, meta.recurrence, day);
        if (nextDate) {
          const nextId = id();
          const remindAt = task.time ? new Date(`${nextDate}T${task.time}:00`).toISOString() : "";
          const resetSubtasks = meta.subtasks.map(step => ({ ...step, id: id(), done: false }));
          setTaskMeta(read, save, scope(), nextId, { recurrence: meta.recurrence, subtasks: resetSubtasks });
          setTaskMeta(read, save, scope(), task.id, { recurrence: "", subtasks: meta.subtasks });
          saveTask({ ...task, recurrence: "", subtasks: meta.subtasks, completedDay });
          saveTask({ ...task, id: nextId, date: nextDate, remindAt, completedDay: "", recurrence: meta.recurrence, subtasks: resetSubtasks, createdAt: Date.now() });
          toast("Next occurrence scheduled for " + nextDate);
        }
      }
    }

  },

  "task-delete-confirm": key => {

    const task = tasks.find(item => item.id === key);

    if (!task) return;

    modal("task-delete", "Delete task?", `<div class="dialog-body"><p>${escape(task.title)}</p><div class="form-actions"><button class="button" data-action="task-edit" data-id="${escape(key)}">Cancel</button><button class="button danger" data-action="task-delete" data-id="${escape(key)}">Delete task</button></div></div>`);

  },

  "task-delete": key => { deleteTask(key); closeDialog(); },

  "calendar-day": key => { showUndatedTasks = false; selectedDay = key; month = key.slice(0,7) + "-01"; render(); },

  "month-prev": () => changeMonth(-1),

  "month-next": () => changeMonth(1),

  "month-today": () => actions["calendar-day"](day),
  "undated": () => { showUndatedTasks = !showUndatedTasks; render(); },

  "timer-toggle": () => {

    tick();

    if (timer.endsAt) setTimer({ ...timer, remaining: timerRemaining(timer), endsAt: null, pausedAt: Date.now() });

    else {

      unlockAudio();

      setTimer({ ...timer, endsAt: Date.now() + timer.remaining, id: timer.id || id(), pausedAt: null });

    }

  },

  "timer-mode": mode => {

    if (mode === timer.mode) return;

    if (timer.id && !confirm("Switch phases and reset the current timer?")) return;

    setTimer(newTimer(settings, mode, { rounds: timer.rounds, taskId: timer.taskId }));

  },

  "timer-reset": () => setTimer(newTimer(settings, timer.mode, { rounds: timer.rounds, taskId: timer.taskId })),

  "timer-skip": () => setTimer(nextTimer(timer, settings, Date.now(), false)),

  "settings-tab": openSettings,
  "welcome": welcome,
  "setup-finish": finishSetup,
  "nav-move": value=>{const [key,delta]=value.split(":");const order=navigationOrder(),at=order.indexOf(key),to=at+Number(delta);if(at>=0&&to>=0&&to<order.length){[order[at],order[to]]=[order[to],order[at]];storeLocal("navigation",order);render();openSettings("navigation");}},
  "nav-reset": ()=>{storeLocal("navigation",[]);render();openSettings("navigation");},

  "sidebar": () => {

    sidebarCollapsed = !sidebarCollapsed;

    save("sidebar", sidebarCollapsed);

    renderSidebar();

  },

  "motion": () => {

    clipOverride = !$("#focus-stage").classList.contains("motion-on");

    render();

  },

  "theater": () => {

    if (document.fullscreenElement === $("#focus-layout")) { void fullScreen(); return; }

    theater = !theater;

    render();

  },

  "fullscreen": fullScreen,

  "spotify-player": () => {
    spotifyOpen = !spotifyOpen;
    render();
  },

  "spotify-link": () => {

    modal("spotify", "Your Spotify music", `<form id="spotify-form" class="dialog-body"><label class="field">Spotify URL<input name="url" type="url" required placeholder="https://open.spotify.com/playlist/…" value="${escape(settings.spotify)}" autofocus></label><p class="error" role="alert"></p><div class="form-actions">${settings.spotify ? '<button type="button" class="button" data-action="spotify-clear">Use default playlist</button>' : ""}<button class="button primary" type="submit">Load music</button></div></form>`);

  },

  "spotify-clear": () => {

    spotifyOpen = true;

    saveSettings({ spotify: "" });

    closeDialog();

  },

  "supabase-clear": () => {

    localStorage.removeItem("mob:supabase");

    location.reload();

  },

  "notifications": notificationDialog,

  "notifications-enable": requestNotifications,

  "notifications-off": () => {

    save("device-notifications", false);

    nativeMessage("notification-disable");

    sendPlatformSettings();

    notificationDialog();

  },

  "flow-hide": key => flow.manage("hide", key).catch(writeError),

  "flow-show": key => flow.manage("show", key).catch(writeError),

  "flow-clear": async () => {

    if (!confirm(account ? "Clear synced Flow usage for all devices? This cannot be undone." : "Clear tracked usage on this device?")) return;

    try { await flow.manage("clear"); youtubeCloud = null; drawBudget(); toast("Usage cleared"); }

    catch { writeError(); }

  },

  "delete-account": () => modal("delete-account", "Delete account", '<form id="delete-account-form" class="dialog-body"><p>This permanently deletes your Mob account and synced data. Type DELETE to confirm.</p><label class="field">Confirmation<input name="confirmation" required autocomplete="off"></label><p class="error" role="alert"></p><button class="button danger" type="submit">Permanently delete account</button></form>'),

  "native-blocking": () => nativeMessage("blocking-permission"),

  "native-usage": () => nativeMessage("usage-permission"),

  "exact-reminders": () => nativeMessage("exact-reminders"),

  "allow-extension": () => {
    if (!account || !extensionStatus?.device) return;
    save(browserConsentKey(), true);
    closeDialog();
    void connectBrowser();
  },
  "defer-extension": () => { browserPrompt = browserConsentKey(); closeDialog(); },
  "unlink-extension": async () => {

    try {

      if (account && extensionStatus?.device) await api.unpairCompanion(extensionStatus.device);

      extensionMessage("disconnect");

    } catch { toast("Couldn’t unlink the browser. Try again."); }

  },

  "rank-refresh": () => refreshLeaderboard(true),

  "account-password": recoveryDialog,

  "account": () => accountDialog(),

  "auth-mode": accountDialog,

  "google": async () => {

    const form = $("#auth-form");

    try { await api.google(); }

    catch (error) { if (form) formError(form, authError(error)); }

  },

  "signout": async () => {

    try { await api.logout();

      extensionMessage("disconnect");

      closeDialog(); }

    catch { toast("Couldn’t log out. Please try again."); }

  },

  "onboard": onboard,

  "close": closeDialog

};



document.addEventListener("click", event => {

  const removeBtn = event.target.closest("[data-subtask-remove]");
  if (removeBtn) {
    const idx = Number(removeBtn.dataset.subtaskRemove);
    draftSubtasks = draftSubtasks.filter((_, i) => i !== idx);
    renderDraftSubtasks();
    return;
  }

  const button = event.target.closest("[data-action]");

  if (button && Object.hasOwn(actions, button.dataset.action)) {

    actions[button.dataset.action](button.dataset.id);

  }

});



document.addEventListener("change", event => {

  if (event.target.dataset?.subtaskToggle !== undefined) {
    const idx = Number(event.target.dataset.subtaskToggle);
    if (draftSubtasks[idx]) draftSubtasks[idx] = { ...draftSubtasks[idx], done: event.target.checked };
    return;
  }

  if (event.target.id === "focus-task") setTimer({ ...timer, taskId: event.target.value });



  if (event.target.id === "flow-list-filter") {

    save("flow-list-filter",event.target.value);

    flow.draw();

  }

  if (event.target.id === "flow-tracking") {

    saveSettings({ flowTracking: event.target.checked });

    $("#flow-tracking")?.focus();

  }

  if (event.target.id === "share-score" && account) {

    const enabled = event.target.checked;

    settings = { ...settings, shareScore: enabled };

    void api.put(account.uid, "profile", "settings", { shareScore: enabled }).then(() => refreshLeaderboard(true)).catch(writeError);

  }

  if (event.target.id === "browser-tracking") {

    browserTracking = event.target.checked;

    save("browser-tracking", browserTracking);

    extensionMessage("browser-tracking", { enabled: browserTracking });

  }

  if (event.target.form?.id==="sound-form" && event.target.name==="preset" && (focusSound?.playing || soundBusy)) void previewSound(true);
  if (event.target.id === "shorts-toggle") {

    saveSettings({ blockShorts: event.target.checked });

    if(window.MobAndroid&&route()==="settings")openSettings("shorts");
    $("#shorts-toggle")?.focus();

  }

});



document.addEventListener("submit", async event => {

  const form = event.target;

  event.preventDefault();

  const values = new FormData(form);

  if(form.id==="day-tags")return applyDayTags(form,values);
  if (form.id === "sound-form") {
    const preset = values.get("preset");
    if (!soundPresets.some(([key])=>key===preset))return;
    refreshSettingsView=true;
    saveSettings({focusAudio:{preset}});
    toast("Sound saved");
  } else if (form.id === "delete-account-form" && account) {

    if (values.get("confirmation") !== "DELETE") { formError(form, "Type DELETE to confirm."); return; }

    const uid = account.uid;

    const submit = form.querySelector('[type="submit"]');

    submit.disabled = true;

    try { await api.deleteAccount(uid); }

    catch { formError(form, "Account deletion failed. Try again."); submit.disabled = false; return; }

    flow.forget(uid);

    for (const key of ["notes:", "day-tags:", "navigation:", "desk-queue:", "desk-cursor:", "desk-pull:", "desk-seeded:", "timer:", "timer-pending:", "session-queue:", "sessions-cache:", "android-sessions:", "wilt-queue:", "wilts-cache:", "permissions:", "settings-queue:", "profile-cache:", "wallpaper-cache:", "identity-cache:", "tasks-cache:"])

      localStorage.removeItem("mob:" + key + uid);

    if (account?.uid!==uid) {

      nativeMessage("delete-local-account",{owner:uid});

      if (dialogType==="delete-account") closeDialog();

      toast("Mob account deleted");

      return;

    }

    trackingAllowed=false;

    save("device-tracking",false);

    nativeMessage("flow",{enabled:false,since:0,owner:uid});

    nativeMessage("delete-local-account",{owner:uid});

    extensionMessage("disconnect");

    nativeMessage("youtube-account");

    await api.logout().catch(() => {});

    watchAccount(null);

    closeDialog();

    toast("Mob account deleted");

  } else if (form.id === "task-form") {

    const key = form.dataset.id;

    const previous = tasks.find(task => task.id === key);

    if (key && !previous) { formError(form, "This task is no longer available."); return; }

    const title = values.get("title").trim();

    const date = values.get("date");

    const time = values.get("time");

    if (!title) { formError(form, "Enter a task name."); return; }

    if (time && !date) { formError(form, "Choose a due date for the reminder."); return; }

    const remindAt = date && time ? (previous?.date === date && previous?.time === time && previous.remindAt || new Date(`${date}T${time}:00`).toISOString()) : "";

    const taskId = key || id();
    const pendingStep = $("#subtask-input")?.value.trim();
    const finalSubtasks = cleanSubtasks(pendingStep ? [...draftSubtasks, { id: id(), text: pendingStep, done: false }] : draftSubtasks);
    const recurrence = String(values.get("recurrence") || "");
    const task = { ...previous, id: taskId, title, date, time, remindAt, project: values.get("project").trim(), priority: values.get("priority"), recurrence, subtasks: finalSubtasks, completedDay: previous?.completedDay || "", createdAt: previous?.createdAt || Date.now() };
    setTaskMeta(read, save, scope(), taskId, { recurrence, subtasks: finalSubtasks });

    saveTask(task);

    closeDialog();

  } else if (form.id === "supabase-form") {

    try {

      const config = publicConfig(values.get("url"), values.get("key"));

      save("supabase", config);

      location.reload();

    } catch (error) { formError(form, error.message || "Check the project URL and publishable key."); }

  } else if (["profile-photo-form", "profile-username-form"].includes(form.id) && account) {
    const uid = account.uid;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      if (form.id === "profile-photo-form") {
        const photo = await squareAvatar(values.get("photo"));
        if (account?.uid !== uid) return;
        await api.setProfilePhoto(uid, photo);
        if (account?.uid !== uid) return;
        customAvatar = photo;
      } else {
        const username = normalizeUsername(values.get("username"));
        const saved = handle ? await api.renameHandle(uid, username) : await api.chooseHandle(username);
        if (account?.uid !== uid) return;
        handle = saved.username;
        lastRanking = 0;
      }
      closeDialog(); render(); toast("Profile updated");
    } catch (error) {
      formError(form, error.code === "23505" ? "That username is already taken." : "Couldn’t save your profile.");
    } finally { submit.disabled = false; }
  } else if (form.id === "usage-reminder-form") {
    const at = String(values.get("at") || "");
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) return;
    save("usage-reminder", { at, enabled: values.has("enabled") });
    toast("Usage reminder saved");
  } else if (form.id === "settings-form") {

    const changes = Object.fromEntries(["focus", "short", "long", "interval", "focusGoal"].map(key => [key, Number(values.get(key))]));

    for (const name of ["autoBreak", "autoFocus", "sound", "motion"]) changes[name] = values.has(name);
    const restDays = values.getAll("restDays").map(Number).filter(n => Number.isInteger(n) && n >= 0 && n < 7);
    changes.restDays = restDays;
    save("streak-rest:" + scope(), restDays);

    clipOverride = undefined;
    refreshSettingsView = true;

    saveSettings(changes);

    toast("Timer settings saved");

  } else if (form.id === "appearance-form") {

    const submit = form.querySelector('[type="submit"]');

    submit.disabled = true;

    const owner = scope();

    const changes = { theme: values.get("theme") || "plain" };

    try {

      const photo = values.get("photo");

      if (photo.size) {

        changes.photo = await backgroundPhoto(photo);

        changes.theme = "photo";

      } else if (values.has("removePhoto")) {

        changes.photo = "";

      }

      if (changes.theme === "photo" && !(changes.photo ?? settings.photo)) {

        formError(form, "Choose a photo or select a different theme.");

        if (!values.has("removePhoto")) return;

        changes.theme = "plain";

      }

      if (!form.isConnected || route() !== "settings" || scope() !== owner) return;

      refreshSettingsView = true;
      localStorage.removeItem("mob:twilight:"+owner);
      saveSettings(changes);
      toast("Theme applied");

    } catch (error) {

      formError(form, error.message || "This image couldn’t be opened.");

    } finally { submit.disabled = false; }

  } else if (form.id === "spotify-form") {

    try {

      const spotify = spotifySource(values.get("url").trim());

      spotifyOpen = true;

      saveSettings({ spotify });

      closeDialog();

    } catch (error) { formError(form, error.message); }

  } else if (form.id === "limit-form") {

    const blockedSites = [...new Set(values.get("blockedSites").split(/[,\s]+/).filter(Boolean).map(site => site.toLowerCase()))];

    if (blockedSites.length > 30 || blockedSites.some(site => site.length > 100 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/.test(site))) {

      formError(form, "Enter up to 30 domains, such as reddit.com, separated by commas.");

      return;

    }

    const siteLimits={};

    for (const entry of String(values.get("siteLimits") || "").split(/[,\s]+/).filter(Boolean)) {

      const [domain,minutes]=entry.toLowerCase().split("=");

      if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/.test(domain) || !Number.isInteger(Number(minutes)) || Number(minutes)<1 || Number(minutes)>1440 || Object.keys(siteLimits).length>=30) {formError(form,"Use up to 30 domain=minutes limits, from 1 to 1440 minutes.");return;}

      siteLimits[domain]=Number(minutes);

    }

    saveSettings({ dailyLimit: Number(values.get("dailyLimit")), blockedSites, siteLimits });

    toast("Blocking settings saved");

  } else if (form.id === "recovery-form" && api) {

    const submit = form.querySelector('[type="submit"]');

    submit.disabled = true;

    try {

      await api.changePassword(values.get("password"));
      passwordStatus = true;
      if (route() === "profile") render();

      closeDialog();

      toast("Password updated");

    } catch (error) { formError(form, authError(error)); }

    finally { submit.disabled = false; }

  } else if (form.id === "handle-form" && account) {

    const submit = form.querySelector('[type="submit"]');

    submit.disabled = true;

    const uid = account.uid;

    try {

      const desired = normalizeUsername(values.get("username"));

      try {

        const saved = await api.chooseHandle(desired);

        if (account?.uid !== uid) return;

        handle = saved.username;

      } catch (error) {

        if (error.code !== "23505" || account?.uid !== uid) throw error;

        const owned = await api.handle();

        if (!owned || account?.uid !== uid) throw new Error("That username is already taken.");

        handle = owned;

      }

      localStorage.removeItem("mob:pending-handle");

      render();

      sendPlatformSettings();

      closeDialog();
      void refreshLeaderboard(true);

    } catch (error) { formError(form, error instanceof Error ? error.message : "Couldn’t save your username. Try again."); }

    finally { submit.disabled = false; }

  } else if (form.id === "auth-form" && api) {

    const mode = form.dataset.mode;

    const submit = form.querySelector('[type="submit"]');

    submit.disabled = true;

    try {

      const email = values.get("email").trim();

      if (mode === "signup") save("pending-handle", { email: email.toLowerCase(), username: normalizeUsername(values.get("username")) });

      const result = await api[mode](email, values.get("password"));

      if (mode === "signup" && !result.session && form.isConnected && dialog.open) {

        modal("account", "Check your email", `<div class="dialog-body"><p>Open the confirmation link to finish creating your Mob account.</p><button class="button" data-action="auth-mode" data-id="login">Back to login</button></div>`);

      }

      if (mode === "reset" && form.isConnected && dialog.open) {

        closeDialog();

        toast("If the email has an account, you’ll receive a reset link.");

      }

    } catch (error) { formError(form, error instanceof Error && !error.code ? error.message : authError(error)); }

    finally { submit.disabled = false; }

  }

});



window.addEventListener("hashchange", () => {

  if (route() !== "focus") {

    theater = false;

    document.body.classList.remove("focus-expanded");

    if (document.fullscreenElement && document.fullscreenElement === $("#focus-layout")) void document.exitFullscreen();

  }

  render();

  if (route() === "social") void refreshLeaderboard();
  if (route() === "flow") maybeConnectBrowser();
  toggleMobileMenu(false);
  if (route() === "tasks" && searchAfterNavigation) {
    searchAfterNavigation = false;
    $(".calendar-day.selected")?.focus();
  }
  window.scrollTo(0, 0);

});

document.addEventListener("fullscreenchange", () => { if (route() === "focus") render(); });

let searchAfterNavigation = false;
document.addEventListener("keydown", event => {
  if (event.defaultPrevented || event.isComposing || event.repeat || dialog.open) return;
  const key = event.key.toLowerCase();
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && key === "k") {
    event.preventDefault();
    if (route() === "tasks") $(".calendar-day.selected")?.focus();
    else { searchAfterNavigation = true; location.hash = "tasks"; }
    return;
  }
  if (event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey && !event.target.closest?.("input,textarea,select,[contenteditable]")) {
    const target = { t: "tasks", c: "calendar", f: "focus", s: "focus" }[key];
    if (target) {
      event.preventDefault();
      location.hash = target;
      if (key === "s" && !timer.endsAt) {
        if (timer.mode !== "focus") setTimer(newTimer(settings, "focus", { rounds: timer.rounds, taskId: timer.taskId }));
        actions["timer-toggle"]();
      }
      return;
    }
  }
  if (event.key === "Escape" && document.body.classList.contains("mobile-menu-open")) {
    toggleMobileMenu(false);
    $("#mobile-menu")?.focus();
    return;
  }

  if (event.key === "Escape" && theater && !dialog.open) {

    theater = false;

    render();

    document.querySelector('[data-action="theater"]')?.focus();

  }

});

reducedMotion.addEventListener("change", () => { if (route() === "focus") render(); });

window.addEventListener("storage", event => {

  if (event.key === "mob:" + timerKey()) {

    timer = read(timerKey(), newTimer(settings));

    render();

  }

  if (event.key === "mob:guest" && !account) {

    guest = read("guest", guest);

    settings = { ...defaults, ...guest.settings, ...devicePreferences() };

    tasks = guest.tasks;

    sessions = guest.sessions;

    render();

  }

  if (event.key === "mob:device-tracking") { trackingAllowed = read("device-tracking", false); render(); }

});

document.addEventListener("visibilitychange", () => {

  flow.background();

  if (!document.hidden) { tick(); void flow.sync(); }

});

window.addEventListener("focus", tick);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});

if (!read("guest", null)) saveGuest();

render();

tick();

setInterval(tick, 400);
setTimeout(maybeOnboard,700);
setInterval(() => {
  if (document.hidden) return;
  if (window.MobAndroid) void syncSessions();
  if (route() === "social") void refreshLeaderboard();
}, 300_000);

async function refreshDesktopTracking() {

  if (!window.MobDesktop?.trackingStatus) return;

  try { nativeStatus.desktop=await window.MobDesktop.trackingStatus(); drawBudget(); }

  catch { nativeStatus.desktop={running:false}; drawBudget(); }

}

void refreshDesktopTracking();

setInterval(refreshDesktopTracking,30_000);

setInterval(() => { if (!document.hidden) drawFlow(); }, 3000);

setInterval(() => { void refreshYouTubeBudget(); void flow.sync(); }, 300_000);

window.addEventListener("hashchange", refreshYouTubeBudget);

setInterval(() => { if (!document.hidden && !window.MobAndroid) { void syncSessions(); void syncTimer(); } }, 60_000);

window.addEventListener("online", () => { void flow.sync(); void syncSessions(); void syncTimer(); });

window.addEventListener("message", event => {

  if (event.source !== window || event.origin !== location.origin || event.data?.source !== "mob-extension") return;

  const { type, status } = event.data;

  if (status?.device) {

    if (account && status.linked && status.owner!==account.uid) {

      extensionMessage("disconnect");

      return;

    }

    const changed = !extensionAvailable || extensionStatus?.linked !== status.linked || extensionStatus?.tracking !== status.tracking;

    extensionAvailable = true;

    extensionStatus = status;
    if (typeof status.tracking === "boolean") browserTracking = status.tracking;
    flow.importBrowser(status);

    if (changed) sendFocusPolicy();
    maybeConnectBrowser();

    if (route() === "flow" && changed) render();

    else drawBudget();

  }

  if (type === "paired") {
    browserTracking=true;save("browser-tracking",true);

    extensionMessage("browser-tracking", { enabled: browserTracking });

    toast("Browser linked");

  }

  if (type === "pair-failed") toast("Couldn’t link the browser. Try again when account sync is available.");

});

window.addEventListener("mob-native-status", event => {

  nativeStatus = event.detail;

  if (window.MobAndroid && typeof nativeStatus.flowEnabled === "boolean") {

    trackingAllowed = nativeStatus.flowEnabled;

    save("device-tracking",trackingAllowed);

  }

  if (window.MobAndroid && (account?.uid || "")===(nativeStatus.owner || ""))

    void 0;

  void linkAndroidBudget();

  drawBudget();

  const status = $(".permission-status");
  if(window.MobAndroid&&dialogType==="settings"&&status)status.textContent=settings.blockShorts?(nativeStatus.blocking?"Blocking is enabled.":"Turn on Mob in Android Accessibility settings to finish setup."):"Blocking is off.";

  if (permissionJourney === 1 && status && dialogType === "onboard") {

    status.textContent = `Shorts blocking ${settings.blockShorts && nativeStatus.blocking ? "enabled" : settings.blockShorts ? "needs Accessibility permission" : "off"}`;

  }

  if (typeof nativeStatus.notifications === "boolean") {

    save("device-notifications", nativeStatus.notifications);

    if (nativeStatus.notifications && !settings.notifications) saveSettings({ notifications: true });

    else sendPlatformSettings();

    if (permissionJourney === 2 && status) status.textContent = nativeStatus.notifications ? "Notifications enabled." : "Notifications are off.";

    if (dialogType === "notifications") notificationDialog();

  }

});

extensionMessage("discover");

nativeMessage("ready");

const initialParams = new URL(location.href).searchParams;

if (initialParams.has("pair")) location.hash = "flow";

if (initialParams.has("auth-error")) toast("Google login did not finish. Try again from Login.");

void initAuth();


installThemedControls();

// Keep native text and form menus available for editing, spelling, and accessibility.
let contextMenu;
function closeContextMenu() { contextMenu?.remove(); contextMenu = null; }
document.addEventListener("contextmenu", event => {
  const target=event.target;
  if(target.closest("input,textarea,select,[contenteditable],a,iframe,dialog") || getSelection()?.toString())return;
  const row=target.closest(".task-row");
  const task=row?.querySelector('[data-action="task-edit"]')?.dataset.id;
  const date=target.closest(".calendar-day")?.dataset.id;
  const note=target.closest(".note-row")?.dataset.id || (target.closest("#note-editor") && activeNote);
  const usage=target.closest(".usage-list li");
  const sound=target.closest(".sound-tile");
  const kind=[];
  let title="Mob";
  const add=(symbol,label,run)=>kind.push([symbol,label,run]);
  const go=page=>{location.hash=page};
  if(task){
    title=row.querySelector("strong")?.textContent;
    add("tasks","Edit task",()=>actions["task-edit"](task));
    add("check",row.classList.contains("completed")?"Reopen task":"Complete task",()=>actions["task-check"](task));
    if(!row.classList.contains("completed"))add("timer","Focus on this task",()=>{setTimer({...timer,taskId:task});go("focus")});
    add("close","Delete task…",()=>actions["task-delete-confirm"](task));
  }else if(date){
    title=longDay(date);
    add("calendar","View day",()=>actions["calendar-day"](date));
    if(!window.MobAndroid)add("plus","Add task",()=>actions["task-new"](date));
    add("layers","Add tags",()=>{actions["calendar-day"](date);tagEditor()});
    for(const t of calendarTags()[date]||[]) add("close","Remove "+t,()=>{actions["calendar-day"](date);actions["tag-remove"](t)});
  }else if(note){
    title="Notes";
    add("notes","Open note",()=>actions["note-open"](note));
    add("plus","New note",actions["note-new"]);
    add("layers","Duplicate note",()=>{
      const notes=notebook(),original=notes.find(n=>n.id===note);
      if(!original)return;
      const copy={...original,id:id(),title:(original.title+" (copy)").slice(0,120),updated:Date.now()};
      if(storeLocal("notes",[copy,...notes]))actions["note-open"](copy.id);
    });
    add("close","Delete note…",()=>{actions["note-open"](note);actions["note-delete"]()});
  }else if(usage?.querySelector(".usage-hide")){
    title=usage.querySelector("strong").textContent;
    add("shield","Set a limit",()=>usage.querySelector(".usage-set-limit").click());
    add("close","Hide from report",()=>usage.querySelector(".usage-hide").click());
  }else if(sound){
    title=sound.querySelector("span").textContent;
    add("play","Listen",()=>{sound.querySelector("input").checked=true;void previewSound(true)});
    add("check","Set as default",()=>{sound.querySelector("input").checked=true;sound.closest("form").requestSubmit()});
  }else if(target.closest(".focus-stage,.focus-card")){
    title="Focus";
    add(timer.endsAt?"pause":"play",timer.endsAt?"Pause":"Start or resume",actions["timer-toggle"]);
    add("music",focusSound?.playing?"Pause sound":"Play sound",toggleFocusSound);
    if(route()==="focus")add("spotify",spotifyOpen?"Hide Spotify":"Show Spotify",actions["spotify-player"]);
    add("settings","Soundscapes",()=>openSettings("sounds"));
  }else if(route()==="flow" && !window.MobAndroid){
    title="Flow";
    add("shield","Add limit",()=>{flowPanel="limits";render();document.querySelector('[data-rule-action="new"]')?.click()});
    add("calendar","Show today",()=>{flowPanel="overview";render();flow.setRange("today")});
    add("notes","Export usage CSV",actions["export-flow-csv"]);
  }else{
    if(route()==="notes")add("plus","New note",actions["note-new"]);
    else if(!window.MobAndroid)add("plus","New task",()=>actions["task-new"]());
    if(route()==="tasks")add("layers","Add tags",tagEditor);
    add("timer","Go to Focus",()=>go("focus"));
    if(route()!=="notes")add("notes","Open Notes",()=>go("notes"));
    add("settings","Appearance",()=>openSettings("appearance"));
  }
  event.preventDefault();
  closeContextMenu();
  contextMenu=document.createElement("div");
  contextMenu.className="mob-context-menu";
  contextMenu.setAttribute("role","menu");
  contextMenu.setAttribute("aria-label",title);
  for(const [symbol,label,run] of kind){
    const button=document.createElement("button");
    button.type="button";button.role="menuitem";
    button.innerHTML=icon(symbol)+"<span>"+escape(label)+"</span>";
    button.onclick=()=>{closeContextMenu();run()};
    contextMenu.append(button);
  }
  (document.fullscreenElement||document.body).append(contextMenu);
  contextMenu.style.left=Math.max(6,Math.min(event.clientX,innerWidth-contextMenu.offsetWidth-6))+"px";
  contextMenu.style.top=Math.max(6,Math.min(event.clientY,innerHeight-contextMenu.offsetHeight-6))+"px";
  contextMenu.firstElementChild.focus({preventScroll:true});
});
document.addEventListener("pointerdown", event => { if (!contextMenu?.contains(event.target)) closeContextMenu(); });
document.addEventListener("keydown", event => {
  if (!contextMenu) return;
  if (event.key === "Escape" || event.key === "Tab") { closeContextMenu(); return; }
  if (!["ArrowDown","ArrowUp","Home","End"].includes(event.key)) return;
  event.preventDefault();
  const buttons = [...contextMenu.children];
  const index = buttons.indexOf(document.activeElement);
  buttons[event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) % buttons.length]?.focus();
});
window.addEventListener("hashchange", closeContextMenu);
window.addEventListener("resize", closeContextMenu);
