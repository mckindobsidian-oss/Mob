import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";
import { activityFor, earnedFreezes, streakFor, wrappedFor } from "./dist/core.js";
import { cleanSubtasks, focusByProject, focusByTask, getTaskMeta, nextRecurrenceDate, setTaskMeta } from "./dist/task-extras.js";
import { buildExportJson, buildFlowCsv, buildTasksCsv } from "./dist/export-data.js";

// 1. Service Worker FILES must exist on disk; focus sounds cache on first play.
const swSource = await readFile(new URL("./dist/sw.js", import.meta.url), "utf8");
const filesMatch = swSource.match(/const FILES = \[([\s\S]*?)\];/);
assert(filesMatch, "FILES array missing in sw.js");
const swFiles = [...filesMatch[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
for (const file of ["focus-shore.jpg", "focus-audio.js", "task-extras.js", "export-data.js"]) {
  assert(swFiles.includes("./" + file), `sw.js missing ./${file}`);
}
for (const file of ["focus-rain.ogg", "focus-drips.ogg", "focus-shore-loop.mp4"]) {
  await access(new URL("./dist/" + file, import.meta.url));
  assert(!swFiles.includes("./" + file), `.${file} should load on demand`);
}
for (const entry of swFiles) {
  if (entry === "./") continue;
  await access(new URL("./dist/" + entry.slice(2), import.meta.url));
}

// 2. Android MainActivity allows local static footer pages inside WebView.
const mainActivity = await readFile(new URL("./clients/android/app/src/main/java/com/northdesigner/mob/MainActivity.java", import.meta.url), "utf8");
for (const page of ["/assets/privacy.html", "/assets/terms.html", "/assets/metiq-credits.html"]) {
  assert(mainActivity.includes(page), `MainActivity.java missing ${page}`);
}

// 3. Firefox MV3 manifest is valid and includes background scripts.
const firefoxManifest = JSON.parse(await readFile(new URL("./clients/extension/manifest.firefox.json", import.meta.url), "utf8"));
assert.equal(firefoxManifest.manifest_version, 3);
assert(firefoxManifest.browser_specific_settings?.gecko?.id);
assert.deepEqual(firefoxManifest.background.scripts, ["usage-rules.js", "background.js"]);

// 4. Streak rest days and earned freezes.
const days = activityFor([], [{ day: "2026-11-16" }, { day: "2026-11-17" }, { day: "2026-11-20" }]); // Mon, Tue, Fri (missed Wed, Thu)
assert.equal(streakFor(days, "2026-11-20").current, 1);
assert.equal(streakFor(days, "2026-11-20", { restDays: [3, 4] }).current, 3);
assert.equal(streakFor(days, "2026-11-20", { freezes: 2 }).current, 3);
assert.equal(earnedFreezes(14), 2);

// 5. Task attribution, recurrence, and subtask metadata.
const sampleTasks = [
  { id: "t1", title: "Write \"docs\", please", project: "Mob", priority: "high", date: "2026-11-20", time: "09:00", completedDay: "" },
  { id: "t2", title: "Review PR", project: "", priority: "medium", date: "2026-11-20", time: "", completedDay: "2026-11-20" }
];
const sampleSessions = [
  { id: "s1", day: "2026-11-20", minutes: 25, taskId: "t1" },
  { id: "s2", day: "2026-11-20", minutes: 25, taskId: "t1" },
  { id: "s3", day: "2026-11-20", minutes: 15, taskId: "t2" }
];
const wrapped = wrappedFor([...sampleTasks, { completedDay: "2025-12-31" }], [
  ...sampleSessions, { day: "2026-11-21", minutes: 30 }, { day: "2027-01-01", minutes: 99 }
], 2026);
assert.equal(wrapped.minutes, 95);
assert.equal(wrapped.tasks, 1);
assert.equal(wrapped.longest, 2);
assert.deepEqual(wrapped.topDay, ["2026-11-20", 65]);
const taskMap = focusByTask(sampleSessions);
assert.deepEqual(taskMap.get("t1"), { sessions: 2, minutes: 50 });
const projectStats = focusByProject(sampleTasks, sampleSessions);
assert.deepEqual(projectStats[0], { project: "Mob", sessions: 2, minutes: 50 });
assert.equal(nextRecurrenceDate("2026-11-20", "weekdays", "2026-11-20"), "2026-11-23"); // Friday -> Monday
assert.equal(nextRecurrenceDate("2026-01-31", "monthly", "2026-01-31"), "2026-02-28");
const store = {};
const read = (k, f) => (k in store ? structuredClone(store[k]) : f);
const save = (k, v) => { store[k] = structuredClone(v); };
setTaskMeta(read, save, "guest", "t1", { recurrence: "daily", subtasks: cleanSubtasks([{ text: "Step 1", done: true }]) });
assert.equal(getTaskMeta(read, "guest", "t1").recurrence, "daily");
assert.equal(getTaskMeta(read, "guest", "t1").subtasks.length, 1);

// 6. Export JSON and CSV.
const json = JSON.parse(buildExportJson({ account: null, settings: {}, tasks: sampleTasks, sessions: sampleSessions, flowRows: [], taskMeta: {} }));
assert.equal(json.tasks.length, 2);
const tasksCsv = buildTasksCsv(sampleTasks, taskMap);
assert(tasksCsv.includes('"Write ""docs"", please"'));
assert(tasksCsv.includes(",2,50"));
const flowCsv = buildFlowCsv([["website", "example.com", 120.4, 3]]);
assert(flowCsv.includes("website,example.com,120,3"));

// 7. Flow timezone toggle & exportData.
const flowSource = await readFile(new URL("./dist/flow.js", import.meta.url), "utf8");
const flowStore = {};
const flow = runInNewContext(flowSource.replace("export function createFlow", "function createFlow") + "\ncreateFlow(options)", {
  options: {
    read: (k, f) => (k in flowStore ? structuredClone(flowStore[k]) : f),
    save: (k, v) => { flowStore[k] = structuredClone(v); },
    device: "dev", source: "web", enabled: () => true, active: () => true
  },
  document: { querySelector: () => null }
});
flow.toggleTimeZone();
assert.equal(flowStore["flow-tz"], "local");
assert.deepEqual(JSON.parse(JSON.stringify(flow.exportData())), { items: [], localRows: [] });

// 8. Extension snooze pass disables blocking rules until expiry.
const workerSource = await readFile(new URL("./clients/extension/background.js", import.meta.url), "utf8");
const rulesSource = await readFile(new URL("./dist/usage-rules.js", import.meta.url), "utf8");
let messageListener;
let now = Date.now();
const extStorage = {
  focusPolicy: { sites: ["example.com"], until: now + 20 * 60_000, rules: [], siteLimits: {} }
};
let sessionRules = [];
const noopEvent = { addListener() {} };
const mockChrome = {
  storage: {
    local: {
      get: async keys => Object.fromEntries([keys].flat().filter(k => k in extStorage).map(k => [k, structuredClone(extStorage[k])])),
      set: async obj => Object.assign(extStorage, structuredClone(obj)),
      remove: async keys => { for (const k of [keys].flat()) delete extStorage[k]; }
    }
  },
  scripting: { getRegisteredContentScripts: async () => [] },
  permissions: { contains: async () => false, onAdded: noopEvent, onRemoved: noopEvent },
  declarativeNetRequest: {
    updateDynamicRules: async () => {},
    updateSessionRules: async ({ addRules = [] }) => { sessionRules = addRules; }
  },
  runtime: {
    getURL: p => "chrome-extension://test/" + p.replace(/^\//, ""),
    onInstalled: noopEvent, onStartup: noopEvent,
    onMessage: { addListener: fn => { messageListener = fn; } }
  },
  alarms: { onAlarm: noopEvent, clear: async () => {}, create: async () => {} },
  tabs: { onActivated: noopEvent, onUpdated: noopEvent, onRemoved: noopEvent, query: async () => [] },
  windows: { onFocusChanged: noopEvent },
  idle: { onStateChanged: noopEvent, queryState: async () => "active" }
};
class MockDate extends Date { static now() { return now; } }
const workerCtx = runInNewContext(rulesSource + "\n" + workerSource + "\n({ apply })", { chrome: mockChrome, URL, Date: MockDate, AbortSignal });
await workerCtx.apply();
assert.equal(sessionRules.length, 1);
const snoozeRes = await new Promise(resolve => messageListener({ type: "snooze", minutes: 5 }, { url: "chrome-extension://test/blocked.html" }, resolve));
assert.equal(snoozeRes.ok, true);
assert.equal(sessionRules.length, 0);
now += 6 * 60_000;
await workerCtx.apply();
assert.equal(sessionRules.length, 1);

// 9. Supabase client maps recurrence, subtasks, restDays, and mob_flow_report_tz.
const supaSource = await readFile(new URL("./dist/supabase.js", import.meta.url), "utf8");
for (const token of ["rest_days", "recurrence", "subtasks", "mob_flow_report_tz"]) {
  assert(supaSource.includes(token), `supabase.js missing ${token}`);
}

console.log("All new feature and bugfix checks passed.");
