import { supabaseConfig } from "./supabase-config.js";
import { dayKey, offsetDay, normalizeUsername } from "./core.js";
import { settingsQueue } from "./settings-queue.js";

export function publicConfig(url, publishableKey) {
  let project;
  try { project = new URL(url.trim()); }
  catch { throw new Error("Enter the HTTPS project URL from Supabase."); }
  if (project.protocol !== "https:" || project.username || project.password || project.pathname !== "/" || project.search || project.hash) {
    throw new Error("Enter the HTTPS project URL from Supabase.");
  }
  const key = publishableKey.trim();
  if (!/^sb_publishable_[a-z0-9_-]+$/i.test(key)) {
    let isLegacyAnon = false;
    try {
      const payload = key.split(".")[1].replaceAll("-", "+").replaceAll("_", "/");
      isLegacyAnon = key.split(".").length === 3 && JSON.parse(atob(payload)).role === "anon";
    } catch {
      // Legacy JWTs must explicitly carry the anon role.
    }
    if (!isLegacyAnon) throw new Error("Use the publishable API key from your Supabase project.");
  }
  return { url: project.origin, publishableKey: key };
}

export function getConfig() {
  try {
    const saved = JSON.parse(localStorage.getItem("mob:supabase") || "null") || supabaseConfig;
    return publicConfig(saved.url, saved.publishableKey);
  } catch {
    return null;
  }
}

const tables = { profile: "mob_settings", tasks: "mob_tasks", sessions: "mob_focus_sessions", wilts: "mob_garden_wilts", usage: "mob_usage" };
const fieldMap = {
  profile: {
    username: "username", focus: "focus_minutes", short: "short_minutes", long: "long_minutes", interval: "long_every",
    focusGoal: "focus_goal", autoBreak: "auto_break", autoFocus: "auto_focus", sound: "sound", notifications: "notifications",
    theme: "theme", photo: "photo", onboarded: "onboarded", flowTracking: "flow_tracking", blockShorts: "block_shorts",
    motion: "motion", spotify: "spotify", dailyLimit: "daily_limit_minutes", blockedSites: "blocked_sites",
    usageRules: "usage_rules", focusAudio: "focus_audio", siteLimits: "site_limits", hideUsage: "flow_hide_usage", hideList: "flow_hide_list", shareScore: "share_score", activeTimer: "timer_state", restDays: "rest_days"
  },
  tasks: { id: "id", title: "title", project: "project", priority: "priority", date: "due_date", time: "reminder_time", remindAt: "remind_at", completedDay: "completed_day", createdAt: "created_at", recurrence: "recurrence", subtasks: "subtasks" },
  sessions: { id: "id", day: "day", minutes: "minutes", taskId: "task_id" },
  wilts: { id: "id", day: "day" }
};
const optional = new Set(["due_date", "reminder_time", "remind_at", "completed_day", "task_id"]);

function toRow(type, value) {
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => Object.hasOwn(fieldMap[type], key))
    .map(([key, data]) => {
      const column = fieldMap[type][key];
      if (column === "created_at") return [column, new Date(data).toISOString()];
      return [column, optional.has(column) && data === "" ? null : data];
    }));
}
function fromRow(type, row) {
  return Object.fromEntries(Object.entries(fieldMap[type]).filter(([, column]) => Object.hasOwn(row, column)).map(([key, column]) => {
    if (column === "created_at") return [key, Date.parse(row[column])];
    if (column === "reminder_time") return [key, row[column]?.slice(0, 5) || ""];
    return [key, row[column] ?? ""];
  }));
}

async function result(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}
function userProfile(user) {
  if (!user) return null;
  const identity=user.identities?.find(value=>value.provider==="google")?.identity_data||{};
  const profile = {...identity,...(user.user_metadata || {})};
  return { uid: user.id, email: user.email, displayName: profile.full_name || profile.name, photoURL: profile.avatar_url || profile.picture };
}

export async function connectSupabase(config) {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/+esm");
  const desktop = window.MobDesktop;
  const native = Boolean(window.MobAndroid || desktop);
  const client = createClient(config.url, config.publishableKey, {
    auth: { flowType: "pkce" },
    global: {
      fetch: (url, options={}) => fetch(url,{
        ...options,
        signal:options.signal ? AbortSignal.any([options.signal,AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000)
      })
    }
  });
  const redirectTo = desktop ? location.origin + "/auth/callback" : native ? "mobnorth://auth/callback" : new URL("./", location.href).href;
  const listeners = new Map();
  let activeUid=null;
  const flushing=new Map();
  const taskRuns=new Map(), taskTimers=new Map();
  const taskQueue=uid=>settingsQueue(localStorage,"tasks:"+uid);
  async function flushTasks(uid) {
    if (!navigator.onLine || activeUid!==uid || taskRuns.has(uid)) return;
    const run=(async()=>{
      const queue=taskQueue(uid), snapshot=queue.snapshot();
      for (const [id,record] of Object.entries(snapshot)) {
        if (activeUid!==uid) break;
        const value=record.value;
        if (value.deleted) await result(client.from(tables.tasks).delete().eq("user_id",uid).eq("id",id));
        else await result(client.from(tables.tasks).upsert({user_id:uid,id,...toRow("tasks",value.row)},{onConflict:"user_id,id",defaultToNull:false}));
        queue.acknowledge({[id]:record});
      }
    })();
    taskRuns.set(uid,run);
    try { await run; } finally {taskRuns.delete(uid);}
  }
  function queueTask(uid,id,value) {
    const queue=taskQueue(uid), previous=queue.values()[id];
    queue.add({[id]:value.deleted ? value : {row:{...previous?.row,...value.row}}});
    clearTimeout(taskTimers.get(uid));
    taskTimers.set(uid,setTimeout(()=>{void flushTasks(uid).then(()=>listeners.get("tasks")?.(true)).catch(()=>{});},600));
    return Promise.resolve();
  }
  window.addEventListener("online",()=>{if(activeUid) void flushTasks(activeUid).then(()=>listeners.get("tasks")?.(true)).catch(()=>{});});
  async function flushSettings(uid) {
    if (!navigator.onLine || activeUid!==uid) return;
    if (flushing.has(uid)) return flushing.get(uid);
    const run=async () => {
      const queue=settingsQueue(localStorage,uid);
      const pending=queue.snapshot();
      if (!Object.keys(pending).length || activeUid!==uid) return;
      await result(client.from(tables.profile).upsert({user_id:uid,...toRow("profile",queue.values(pending))},
        {onConflict:"user_id",defaultToNull:false}));
      queue.acknowledge(pending);
    };
    const request=navigator.locks
      ? navigator.locks.request("mob-settings-"+uid,run) : run();
    flushing.set(uid,request);
    try { await request; } finally { flushing.delete(uid); }
  }
  window.addEventListener("online",()=>{ if (activeUid) void flushSettings(activeUid).catch(()=>{}); });
  setInterval(()=>{ if (activeUid) void flushSettings(activeUid).catch(()=>{}); },60_000);

  function watch(uid, type, handler, onError) {
    let closed = false;
    let pending = false;
    let again = false;
    let failed = false;
    if (type==="tasks") {
      try {
        const merged=new Map(JSON.parse(localStorage.getItem("mob:tasks-cache:"+uid)||"[]").map(row=>[row.id,row]));
        for(const [id,entry] of Object.entries(taskQueue(uid).values())) {
          if(entry.deleted) merged.delete(id); else merged.set(id,{...merged.get(id),...entry.row,id});
        }
        handler([...merged.values()]);
      } catch {}
    }
    let previous;
    let taskRevision = null;
    let lastRead = 0;
    const cadence = type === "profile" && !window.MobAndroid ? 30_000 : 300_000;
    const history = type === "sessions" || type === "wilts";
    const sessionsKey = `mob:${type}-cache:${uid}`;
    let cachedSessions = null;
    if (history) {
      try {
        cachedSessions = JSON.parse(localStorage.getItem(sessionsKey) || "null");
        if (Array.isArray(cachedSessions)) handler(cachedSessions);
        else cachedSessions = null;
      } catch { cachedSessions = null; }
    }
    let photo;
    let photoEtag;
    if (type==="profile") {
      try {
        const cachedPhoto = JSON.parse(localStorage.getItem("mob:wallpaper-cache:" + uid) || "null");
        if (cachedPhoto) ({ photo, etag: photoEtag } = cachedPhoto);
        const cached=JSON.parse(localStorage.getItem("mob:profile-cache:"+uid)||"null");
        if (cached) handler({...cached,...settingsQueue(localStorage,uid).values()});
      } catch { /* The first successful read fills the cache. */ }
    }
    const refresh = async (force = false) => {
      if (closed) return;
      if (pending) { again = true; return; }
      if (force !== true && Date.now() - lastRead < cadence) return;
      pending = true;
      lastRead = Date.now();
      try {
        if (type==="profile") await flushSettings(uid);
        if (type==="tasks") await flushTasks(uid);
        let nextTaskRevision;
        if(type==="tasks") {
          nextTaskRevision=await result(client.rpc("mob_task_revision"));
          if(taskRevision!==null && nextTaskRevision===taskRevision) return;
        }
        let sessionCount;
        if (history && cachedSessions) {
          const response = await client.from(tables[type]).select("id", { count: "exact", head: true }).eq("user_id", uid);
          if (response.error) throw response.error;
          sessionCount = response.count;
          if (sessionCount === cachedSessions.length) return;
        }
        const columns = type === "profile"
          ? [...Object.values(fieldMap.profile).filter(column => column !== "photo"), "photo_etag"].join(",")
          : history ? Object.values(fieldMap[type]).join(",") : "*";
        let query = client.from(tables[type]).select(columns).eq("user_id", uid);
        if (type === "profile") query = query.maybeSingle();
        if (type === "usage") query = query.gte("day", offsetDay(dayKey(), -13));
        let rows;
        if (type === "tasks" || history) {
          query = query.order("id");
          const readPages = async request => {
            const collected = [];
            for (let start = 0; !closed; start += 500) {
              const page = await result(request.range(start, start + 499));
              collected.push(...page);
              if (page.length < 500) break;
            }
            return collected;
          };
          if (history && cachedSessions && sessionCount > cachedSessions.length) {
            const recent = await readPages(client.from(tables[type]).select(columns).eq("user_id", uid)
              .gte("day", offsetDay(dayKey(), -2)).order("id"));
            const merged = new Map(cachedSessions.map(session => [session.id, session]));
            for (const row of recent) merged.set(row.id, fromRow(type, row));
            if (merged.size === sessionCount) {
              cachedSessions = [...merged.values()];
              try { localStorage.setItem(sessionsKey, JSON.stringify(cachedSessions)); } catch {}
              if (!closed) handler(cachedSessions);
              return;
            }
          }
          rows = await readPages(query);
        } else {
          rows = await result(query);
        }
        if (closed) return;
        if (type === "profile" && rows) {
          if (rows.photo_etag !== photoEtag) {
            const updated = await result(client.from(tables.profile).select("photo").eq("user_id", uid)
              .eq("photo_etag", rows.photo_etag).maybeSingle());
            if (updated) {
              photo = updated.photo;
              photoEtag = rows.photo_etag;
              try { localStorage.setItem("mob:wallpaper-cache:" + uid, JSON.stringify({ photo, etag: photoEtag })); } catch {}
            }
          }
          rows.photo = photo || "";
        }
        if (closed) return;
        const snapshot = JSON.stringify(rows);
        if (previous !== snapshot) {
          previous = snapshot;
          const value = type === "profile" ? (rows ? fromRow(type, rows) : null)
            : type === "usage" ? rows : rows.map(row => fromRow(type, row));
          if (type==="profile") {
            const merged={...value,...settingsQueue(localStorage,uid).values()};
            localStorage.setItem("mob:profile-cache:"+uid,JSON.stringify(merged));
            handler(merged);
          } else if (type==="tasks") {
            const merged=new Map(value.map(row=>[row.id,row]));
            for (const [id,entry] of Object.entries(taskQueue(uid).values())) {
              if (entry.deleted) merged.delete(id); else merged.set(id,{...merged.get(id),...entry.row,id});
            }
            const tasks=[...merged.values()];
            localStorage.setItem("mob:tasks-cache:"+uid,JSON.stringify(tasks));
            handler(tasks);
          } else if (history) {
            cachedSessions = value;
            try { localStorage.setItem(sessionsKey, JSON.stringify(value)); } catch {}
            handler(value);
          } else handler(value);
        }
        failed = false;
        if(type==="tasks") taskRevision=nextTaskRevision;
      } catch (error) {
        if (!closed && !failed) onError(error);
        failed = true;
      } finally {
        pending = false;
        if (again && !closed) { again = false; void refresh(true); }
      }
    };
    listeners.set(type, refresh);
    const interval = setInterval(() => { if (!document.hidden) void refresh(); }, cadence);
    window.addEventListener("focus", refresh);
    void refresh();
    return () => {
      closed = true;
      if (listeners.get(type) === refresh) listeners.delete(type);
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }

  async function write(type, request) {
    const data = await result(request);
    void listeners.get(type)?.(true);
    return data;
  }

  return {
    watchUser(handler) {
      client.auth.onAuthStateChange((event, session) => {
        activeUid=session?.user.id || null;
        setTimeout(() => handler(userProfile(session?.user), event), 0);
      });
    },
    async google() {
      const { url } = await result(client.auth.signInWithOAuth({
        provider: "google", options: { redirectTo, skipBrowserRedirect: native }
      }));
      if (desktop) await desktop.oauth(url);
      else if (native) window.MobAndroid.postMessage(JSON.stringify({ type: "oauth", url }));
    },
    async login(identifier, password) {
      if (identifier.indexOf("@") > 0) return result(client.auth.signInWithPassword({ email: identifier, password }));
      let username;
      try { username = normalizeUsername(identifier.replace(/^@/, "")); }
      catch { throw { code: "invalid_credentials" }; }
      const response = await fetch(config.url + "/functions/v1/mob-login", {
        method: "POST",
        headers: { apikey: config.publishableKey, "content-type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (!response.ok) throw data;
      return result(client.auth.setSession(data));
    },
    syncWorkspace: (expected,since_rev,edits) => result(client.rpc("mob_workspace_sync",{expected,since_rev,edits})),
    async handle() {
      const row = await result(client.from("mob_handles").select("username").maybeSingle());
      return row?.username || "";
    },
    async profilePhoto(uid) {
      const row = await result(client.from("mob_profile_photos").select("photo").eq("user_id",uid).maybeSingle());
      return row?.photo || "";
    },
    watchIdentity(uid, handler, onError) {
      const key = "mob:identity-cache:" + uid;
      let saved;
      try { saved = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
      if (saved) handler(saved);
      let closed = false;
      let busy = false;
      let lastRead = -Infinity;
      let supportsIdentity = true;
      const refresh = async () => {
        if (closed || busy || document.hidden || Date.now() - lastRead < 300_000) return;
        busy = true;
        lastRead = Date.now();
        try {
          let state;
          if (supportsIdentity) {
            try { state = await result(client.rpc("mob_profile_identity")); }
            catch (error) {
              if (error.code !== "PGRST202") throw error;
              supportsIdentity = false;
            }
          }
          let next;
          if (state) {
            const etag = state.photo_etag;
            if (saved?.username === state.username && saved?.etag === etag) return;
            const photo = !etag ? "" : etag === saved?.etag ? saved.photo :
              (await result(client.from("mob_profile_photos").select("photo").eq("user_id", uid).eq("photo_etag", etag).single())).photo;
            next = { username: state.username, etag, photo };
          } else {
            const [handle, photo] = await Promise.all([
              result(client.from("mob_handles").select("username").eq("user_id", uid).maybeSingle()),
              result(client.from("mob_profile_photos").select("photo").eq("user_id", uid).maybeSingle())
            ]);
            next = { username: handle?.username || "", photo: photo?.photo || "" };
          }
          if (closed) return;
          saved = next;
          try { localStorage.setItem(key, JSON.stringify(next)); } catch {}
          handler(next);
        } catch (error) {
          if (!closed && !saved) onError(error);
        } finally {
          busy = false;
        }
      };
      const interval = setInterval(refresh, 300_000);
      document.addEventListener("visibilitychange", refresh);
      void refresh();
      return () => {
        closed = true;
        clearInterval(interval);
        document.removeEventListener("visibilitychange", refresh);
      };
    },
    setProfilePhoto(uid, photo) {
      const photos = client.from("mob_profile_photos");
      return result(photo ? photos.upsert({user_id:uid,photo}) : photos.delete().eq("user_id",uid));
    },
    renameHandle(uid, username) {
      return result(client.from("mob_handles").update({username}).eq("user_id",uid).select("username").single());
    },
    chooseHandle(username) {
      return result(client.from("mob_handles").insert({ username }).select("username").single());
    },
    leaderboard: () => result(client.rpc("mob_leaderboard_photos")),
    androidSocial: (device, minutes) => result(client.rpc("mob_android_social",{device,total_minutes:Math.min(100000000,Math.floor(minutes))})),
    flowSync: (device, generation, batch) => result(client.rpc("mob_flow_sync", { device, generation, batch })),
    flowSnapshot: (device, usage_range, tzOffset = null) => Number.isInteger(tzOffset)
      ? result(client.rpc("mob_flow_report_tz", { device, usage_range, tz_offset: tzOffset }))
      : result(client.rpc("mob_flow_report", { device, usage_range })),
    flowManage: (action, item = null) => result(client.rpc("mob_flow_manage", { action, item })),
    deleteAccount: uid => result(client.rpc("mob_delete_account", {expected_user:uid})),
    async youtubeSeconds(day) {
      const rows = await result(client.from("mob_youtube_usage").select("seconds").eq("day", day));
      return rows.reduce((total, row) => total + row.seconds, 0);
    },
    unpairCompanion(device) {
      return result(client.from("mob_companion").delete().eq("device_id", device));
    },
    async pairCompanion(device, kind = "browser") {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      const hex = value => Array.from(value, byte => byte.toString(16).padStart(2, "0")).join("");
      const token = hex(bytes);
      const hash = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))));
      await result(client.from("mob_companion").upsert({ device_id: device, token_hash: hash, device_kind: kind }, { onConflict: "user_id,device_id" }));
      return { token, url: config.url, key: config.publishableKey, version: 2, owner: activeUid };
    },
    signup: (email, password) => result(client.auth.signUp({ email, password, options: { emailRedirectTo: redirectTo } })),
    reset: email => result(client.auth.resetPasswordForEmail(email, { redirectTo })),
    hasPassword: () => result(client.rpc("mob_has_password")),
    changePassword: password => result(client.auth.updateUser({ password })),
    logout: () => result(client.auth.signOut({ scope: "local" })),
    watchSettings: (uid, handler, onError) => watch(uid, "profile", handler, onError),
    watchList: watch,
    async putWilts(uid, plants) {
      if (activeUid !== uid) throw new Error("Account changed.");
      const rows = plants.map(plant => ({ user_id: uid, ...toRow("wilts", plant) }));
      await result(client.from(tables.wilts).upsert(rows, { onConflict: "user_id,id", ignoreDuplicates: true }));
    },
    async putSessions(uid, sessions) {
      if (activeUid !== uid) throw new Error("Account changed.");
      if (!sessions.length) return;
      const rows = sessions.map(({ androidDeviceId, ...session }) => ({
        user_id: uid,
        ...toRow("sessions", session),
        ...(androidDeviceId ? { android_device_id: androidDeviceId } : {})
      }));
      await result(client.from(tables.sessions).upsert(rows, { onConflict: "user_id,id", ignoreDuplicates: true }));
    },
    put(uid, type, id, value) {
      if(type==="tasks") return queueTask(uid,id,{row:value});
      if (type==="profile") {
        const queue=settingsQueue(localStorage,uid);
        queue.add(value);
        const cached=JSON.parse(localStorage.getItem("mob:profile-cache:"+uid)||"{}");
        localStorage.setItem("mob:profile-cache:"+uid,JSON.stringify({...cached,...value}));
        return flushSettings(uid).then(()=>{ void listeners.get("profile")?.(true); });
      }
      const row = { user_id: uid, ...(type === "profile" ? {} : { id }), ...toRow(type, value) };
      const query = client.from(tables[type]);
      if (type === "tasks") return write(type, query.upsert(row,{onConflict:"user_id,id",defaultToNull:false}));
      return write(type, query.upsert(row, { onConflict: type === "profile" ? "user_id" : "user_id,id", defaultToNull: false }));
    },
    update(uid, type, id, value) {
      if(type==="tasks") return queueTask(uid,id,{row:value});
      return write(type, client.from(tables[type]).update(toRow(type, value)).eq("user_id", uid).eq("id", id).select("id").single());
    },
    remove(uid, type, id) {
      if(type==="tasks") return queueTask(uid,id,{deleted:true});
      return write(type, client.from(tables[type]).delete().eq("user_id", uid).eq("id", id));
    },
    recordUsage(day, device, kind, seconds) {
      return write("usage", client.rpc("mob_record_usage", { p_day: day, p_device: device, p_kind: kind, p_seconds: seconds }));
    }
  };
}
