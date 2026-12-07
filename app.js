import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, doc, collection, setDoc, addDoc, deleteDoc, onSnapshot, getDoc, query, orderBy, limit, documentId } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./config.js";

/* ---------- segédek ---------- */
const $ = id => document.getElementById(id);
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter(x => x != null && x !== false));
  return e;
};
const pad = n => String(Math.floor(n)).padStart(2, "0");
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const r1 = n => Math.round(n * 10) / 10;
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
const lit = n => (n / 1000).toFixed(2).replace(".", ",").replace(/,?0+$/, "") || "0";

/* ---------- Kapi, a capibara ---------- */
function capySVG(mood = "happy") {
  const E = "#2b1d14";
  const open = `<circle cx="72" cy="90" r="8"/><circle cx="128" cy="90" r="8"/><circle cx="74.5" cy="87.5" r="2.8" fill="#fff"/><circle cx="130.5" cy="87.5" r="2.8" fill="#fff"/>`;
  const eyes = {
    happy: `<g class="blink" fill="${E}">${open}</g>`,
    wow: `<g fill="${E}"><circle cx="72" cy="90" r="10"/><circle cx="128" cy="90" r="10"/><circle cx="75" cy="86.5" r="3.4" fill="#fff"/><circle cx="131" cy="86.5" r="3.4" fill="#fff"/></g>`,
    worry: `<g class="blink" fill="${E}">${open}</g><path d="M60 78l22-7M140 78l-22-7" stroke="${E}" stroke-width="4" stroke-linecap="round"/>`,
    cheer: `<path d="M62 94q10-13 20 0M118 94q10-13 20 0" fill="none" stroke="${E}" stroke-width="5" stroke-linecap="round"/>`,
    sleepy: `<path d="M62 88q10 9 20 0M118 88q10 9 20 0" fill="none" stroke="${E}" stroke-width="5" stroke-linecap="round"/>`
  }[mood] || "";
  const mouth = {
    happy: `<path d="M86 132q14 12 28 0" fill="none" stroke="#5b3a29" stroke-width="4" stroke-linecap="round"/>`,
    cheer: `<path d="M82 128q18 26 36 0z" fill="#7a2e2e"/><path d="M92 142q8 6 16 0q-8-5-16 0z" fill="#ff8a8a"/>`,
    sleepy: `<path d="M90 135q10 6 20 0" fill="none" stroke="#5b3a29" stroke-width="4" stroke-linecap="round"/>`,
    worry: `<path d="M88 140q12-11 24 0" fill="none" stroke="#5b3a29" stroke-width="4" stroke-linecap="round"/>`,
    wow: `<ellipse cx="100" cy="138" rx="8" ry="10" fill="#7a2e2e"/>`
  }[mood] || "";
  const extra = {
    cheer: `<g fill="#ffd23d"><path d="M18 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/><path d="M180 30l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/></g>`,
    sleepy: `<g fill="#6e6e73" font-family="sans-serif" font-weight="700"><text x="152" y="36" font-size="22">z</text><text x="170" y="18" font-size="15">z</text></g>`,
    worry: `<path d="M156 66q-8 14 0 18q8-4 0-18z" fill="#6ec6ff"/>`
  }[mood] || "";
  return `<svg viewBox="0 0 200 190" aria-hidden="true"><ellipse cx="100" cy="180" rx="66" ry="42" fill="#a8704a"/>
<circle cx="55" cy="46" r="15" fill="#a56a45"/><circle cx="145" cy="46" r="15" fill="#a56a45"/><circle cx="55" cy="47" r="7" fill="#e0a98a"/><circle cx="145" cy="47" r="7" fill="#e0a98a"/>
<rect x="35" y="45" width="130" height="110" rx="50" fill="#b87c52"/>
<path d="M36 70Q100 56 164 70V84Q100 70 36 84Z" fill="#fff"/><path d="M36 76Q100 62 164 76V84Q100 70 36 84Z" fill="#ff5a1f"/>
<rect x="58" y="97" width="84" height="56" rx="28" fill="#d9a77f"/><rect x="84" y="104" width="32" height="18" rx="9" fill="#5b3a29"/><circle cx="94" cy="113" r="2.4" fill="${E}"/><circle cx="106" cy="113" r="2.4" fill="${E}"/>
<ellipse cx="58" cy="116" rx="9" ry="6" fill="#ff8a8a" opacity=".5"/><ellipse cx="142" cy="116" rx="9" ry="6" fill="#ff8a8a" opacity=".5"/>
${eyes}${mouth}${extra}</svg>`;
}
function capyEl(mood, size) {
  const d = document.createElement("div");
  d.className = "capy"; d.style.width = size + "px"; d.innerHTML = capySVG(mood);
  return d;
}
function mount(id, mood, text, size = 84) {
  const el = $(id), sig = mood + "|" + text + "|" + size;
  if (!el || el.dataset.sig === sig) return;
  el.dataset.sig = sig;
  el.replaceChildren(h("div", { class: "bubble glass" }, text));
}

let toastTimer;
function toast(msg, mood) {
  const t = $("toast");
  t.replaceChildren(h("span", {}, msg));
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.hidden = true, 3200);
}
const cheer = msg => toast(msg, "cheer");
const fail = e => {
  console.error(e);
  const c = e && e.code;
  toast(c === "permission-denied" ? "Nincs jogosultság: tedd közzé az új Firestore szabályokat (README)." : "Hiba: " + (c || e.message || e), "worry");
};

function openSheet(node, mid = false) {
  $("sheet").replaceChildren(node);
  $("wrap").className = mid ? "mid" : "";
  $("wrap").hidden = false;
}
const closeSheet = () => $("wrap").hidden = true;
$("wrap").querySelector(".bd").onclick = closeSheet;

function confirmDialog(text, yes, no) {
  return new Promise(res => {
    const done = v => { closeSheet(); res(v); };
    openSheet(h("div", { class: "c" },
      h("p", { style: "font-size:18px;margin:0 0 6px" }, text),
      h("button", { onclick: () => done(true) }, yes),
      h("button", { class: "alt", onclick: () => done(false) }, no)), true);
  });
}

/* ---------- Firebase ---------- */
let auth = null, db = null, fbError = null;
try {
  if (firebaseConfig.apiKey === "IDE") throw new Error("töltsd ki a config.js fájlt");
  const fb = initializeApp(firebaseConfig);
  auth = getAuth(fb);
  db = initializeFirestore(fb, { localCache: persistentLocalCache() });
} catch (e) { fbError = e; console.error(e); }

/* ---------- adattárolás: felhő (Firestore) vagy helyi (vendég) ---------- */
function cloudStore(u) {
  const me = doc(db, "users", u.uid);
  const dr = d => doc(me, "days", d);
  return {
    kind: "cloud", user: u,
    profile: cb => onSnapshot(me, s => cb(s.data() || {}), fail),
    foods: (d, cb) => onSnapshot(collection(dr(d), "foods"), s => cb(s.docs.map(x => ({ id: x.id, ...x.data() }))), fail),
    dayDoc: (d, cb) => onSnapshot(dr(d), s => cb(s.data() || {}), fail),
    history: cb => onSnapshot(query(collection(me, "days"), orderBy(documentId(), "desc"), limit(30)), s => cb(s.docs.map(x => ({ id: x.id, ...x.data() }))), fail),
    setProfile: o => setDoc(me, o, { merge: true }),
    setDay: (d, o) => setDoc(dr(d), o, { merge: true }),
    addFood: (d, f) => addDoc(collection(dr(d), "foods"), f),
    delFood: (d, id) => deleteDoc(doc(dr(d), "foods", id)),
    createSync: k => setDoc(doc(db, "sync", k), { uid: u.uid }),
    setPublic: (c, o) => setDoc(doc(db, "public", c), o, { merge: true }),
    delPublic: c => deleteDoc(doc(db, "public", c)),
    getPublic: async c => { const x = await getDoc(doc(db, "public", c)); return x.exists() ? x.data() : null; },
    watchSync: (k, d, cb) => onSnapshot(doc(db, "sync", k, "days", "latest"), s => { const x = s.data(); cb(x && x.day === d ? x.steps : null); }, fail),
    report: o => addDoc(collection(db, "reports"), { uid: u.uid, name: String(o.name).slice(0, 150), brand: String(o.brand || "").slice(0, 80), kcal: Math.round(o.kcal), note: String(o.note || "").slice(0, 400), at: Date.now() })
  };
}

function localStore() {
  const K = "cf_local";
  const read = () => { try { return JSON.parse(localStorage.getItem(K)) || { profile: {}, days: {} }; } catch { return { profile: {}, days: {} }; } };
  const subs = new Set();
  const write = x => { const j = JSON.stringify(x); try { if (localStorage.getItem(K) === j) return; localStorage.setItem(K, j); } catch (e) { fail(e); } subs.forEach(f => f()); };
  const watch = fn => { subs.add(fn); queueMicrotask(fn); return () => subs.delete(fn); };
  const day = (x, d) => (x.days[d] ??= { day: {}, foods: [] });
  return {
    kind: "local",
    profile: cb => watch(() => cb(read().profile)),
    foods: (d, cb) => watch(() => cb(read().days[d]?.foods || [])),
    dayDoc: (d, cb) => watch(() => cb(read().days[d]?.day || {})),
    history: cb => watch(() => cb(Object.entries(read().days).map(([id, v]) => ({ id, ...v.day })).sort((a, b) => b.id.localeCompare(a.id)).slice(0, 30))),
    setProfile: async o => { const x = read(); x.profile = { ...x.profile, ...o }; write(x); },
    setDay: async (d, o) => { const x = read(); const e = day(x, d); e.day = { ...e.day, ...o }; write(x); },
    addFood: async (d, f) => { const x = read(); day(x, d).foods.push({ id: Date.now() + "" + Math.random(), ...f }); write(x); },
    delFood: async (d, id) => { const x = read(); const e = day(x, d); e.foods = e.foods.filter(f => f.id !== id); write(x); }
  };
}

/* ---------- állapot ---------- */
let store = null, current = null, ready = false;
let subs = [], daySubs = [], boundDay = null, pending = new Set();
const S = { profile: {}, foods: [], day: {}, hist: [], sync: null };
let syncUnsub = null, syncBound = "", tipN = 0, lastPub = "";

function loaded(key) {
  pending.delete(key);
  if (!pending.size) $("app").classList.remove("loading");
}
function teardown() {
  subs.forEach(f => f()); daySubs.forEach(f => f());
  subs = []; daySubs = []; boundDay = null;
  syncUnsub?.(); syncUnsub = null; syncBound = ""; S.sync = null;
}

function bindDay() {
  const d = dayKey();
  if (d === boundDay || !store) return;
  boundDay = d;
  daySubs.forEach(f => f());
  S.foods = []; S.day = {}; pending.add("f"); pending.add("d");
  daySubs = [
    store.foods(d, list => { S.foods = list.sort((a, b) => (a.at || 0) - (b.at || 0)); renderToday(); renderFoods(); loaded("f"); syncKcal(); }),
    store.dayDoc(d, x => { S.day = x; renderToday(); renderLog(); loaded("d"); syncKcal(); })
  ];
}

// A napi összegzést a naplóhoz a nap dokumentumában is tároljuk.
function syncKcal() {
  if (!store || pending.size) return;
  const k = Math.round(sum("kcal"));
  if ((S.day.kcal || 0) !== k) store.setDay(dayKey(), { kcal: k }).catch(() => {});
}

function bindSync() {
  const k = S.profile.syncKey, d = dayKey(), id = store?.watchSync && k ? k + d : "";
  if (id === syncBound) return;
  syncBound = id; syncUnsub?.(); syncUnsub = null; S.sync = null;
  if (id) syncUnsub = store.watchSync(k, d, v => {
    S.sync = v; renderToday();
    if (v != null && !pending.has("d") && S.day.steps !== v) store.setDay(dayKey(), { steps: v }).catch(() => {});
  });
}

function startApp(st) {
  store = st;
  $("auth").hidden = true; $("app").hidden = false;
  $("app").classList.add("loading");
  pending = new Set(["p", "f", "d"]);
  S.profile = {}; S.foods = []; S.day = {}; S.hist = [];
  subs = [
    st.profile(p => { S.profile = p; bindSync(); renderAll(); loaded("p"); }),
    st.history(list => { S.hist = list; renderLog(); renderToday(); })
  ];
  bindDay();
  renderAll();
  setTimeout(() => $("app").classList.remove("loading"), 5000);
}

function route() {
  teardown(); store = null;
  if (current) return startApp(cloudStore(current));
  if (localStorage.getItem("cf_guest") === "1") return startApp(localStore());
  $("app").hidden = true; $("auth").hidden = false;
  mount("mAuth", "cheer", "Segítek, hogy fitt és jókedvű légy.", 110);
}

/* ---------- indítás: splash + auth ---------- */
const minSplash = new Promise(r => setTimeout(r, 1300));
const authKnown = new Promise(res => {
  if (!auth) return res();
  let first = true;
  onAuthStateChanged(auth, u => {
    current = u;
    if (first) { first = false; res(); } else if (ready) route();
  });
  setTimeout(res, 4000);
});
Promise.all([authKnown, minSplash]).then(() => {
  ready = true;
  route();
  $("splash").classList.add("out");
  setTimeout(() => $("splash").remove(), 600);
});
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));

/* ---------- auth képernyő ---------- */
let mode = "in";
document.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => {
  mode = b.dataset.mode;
  document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("on", x === b));
  $("aName").hidden = mode !== "up";
  $("aGo").textContent = mode === "up" ? "Profil létrehozása" : "Belépés";
  $("aPass").autocomplete = mode === "up" ? "new-password" : "current-password";
  $("aErr").textContent = "";
});
const AUTH_ERR = {
  "auth/invalid-email": "Hibás e-mail cím.",
  "auth/missing-password": "Add meg a jelszót.",
  "auth/weak-password": "A jelszó legalább 6 karakter legyen.",
  "auth/email-already-in-use": "Ezzel az e-mail címmel már van profil.",
  "auth/invalid-credential": "Hibás e-mail cím vagy jelszó.",
  "auth/user-not-found": "Hibás e-mail cím vagy jelszó.",
  "auth/wrong-password": "Hibás e-mail cím vagy jelszó.",
  "auth/too-many-requests": "Túl sok próbálkozás, várj egy kicsit.",
  "auth/network-request-failed": "Nincs hálózat.",
  "auth/operation-not-allowed": "Az E-mail/jelszó belépés nincs bekapcsolva a Firebase-ben."
};
const authMsg = e => AUTH_ERR[e.code] || ("Hiba: " + (e.code || e.message));
$("authForm").onsubmit = async e => {
  e.preventDefault();
  $("aErr").textContent = "";
  if (!auth) return $("aErr").textContent = "A felhő nem érhető el: " + (fbError?.message || "");
  const mail = $("aMail").value.trim(), pass = $("aPass").value;
  $("aGo").disabled = true;
  try {
    if (mode === "up") {
      const { user } = await createUserWithEmailAndPassword(auth, mail, pass);
      const name = $("aName").value.trim();
      if (name) await updateProfile(user, { displayName: name }).catch(() => {});
    } else await signInWithEmailAndPassword(auth, mail, pass);
    localStorage.removeItem("cf_guest");
  } catch (err) { $("aErr").textContent = authMsg(err); }
  $("aGo").disabled = false;
};
$("aReset").onclick = async () => {
  const mail = $("aMail").value.trim();
  if (!auth || !mail) return $("aErr").textContent = "Írd be az e-mail címed fent.";
  try { await sendPasswordResetEmail(auth, mail); toast("Elküldtük a jelszó-visszaállító e-mailt."); }
  catch (err) { $("aErr").textContent = authMsg(err); }
};
$("guestBtn").onclick = async () => {
  if (!await confirmDialog("Ha ezt választod, nem menti a felhőbe az adataid, folytatod?", "Igen", "Nem")) return;
  localStorage.setItem("cf_guest", "1");
  route();
};

/* ---------- fülek ---------- */
document.querySelectorAll("#nav [data-go]").forEach(b => b.onclick = () => {
  document.querySelectorAll("[data-tab]").forEach(s => s.hidden = s.dataset.tab !== b.dataset.go);
  document.querySelectorAll("#nav [data-go]").forEach(x => x.classList.toggle("on", x === b));
  scrollTo(0, 0); document.querySelector("main").scrollTop = 0;
});

/* ---------- Ma ---------- */
const C = 326.7, WATER_STEP = 250, WATER_GOAL = 2000;
const goal = () => S.profile.goal || 2000;
const sum = k => S.foods.reduce((a, f) => a + (f[k] || 0), 0);
const TIPS = ["Egy pohár víz most jól jön!", "A kis lépések is számítanak.", "Nem kell tökéletesnek lenni, csak következetesnek.", "Egy rövid séta is előrébb visz.", "Ma is jól csinálod!"];

function streak() {
  const have = new Set(S.hist.filter(x => x.kcal > 0).map(x => x.id));
  if (sum("kcal") > 0) have.add(dayKey());
  const d = new Date();
  if (!have.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (have.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function todayMascot() {
  const hr = new Date().getHours(), kcal = Math.round(sum("kcal")), g = goal(), w = S.day.water || 0, st = streak();
  const fs = S.profile.fastStart, fg = S.profile.fastHours || 16;
  if (kcal > g * 1.1) return ["worry", "Ma többet ettünk a tervnél. Nem baj, holnap új nap!"];
  if (kcal >= g * 0.9) return ["cheer", "Pont a célnál vagy! Szép munka! 🎉"];
  if (fs && Date.now() - fs >= fg * 36e5) return ["cheer", "Megvan a böjt célja! Büszke vagyok rád!"];
  if (hr >= 22 || hr < 5) return ["sleepy", "Késő van… ideje pihenni. Jó éjt!"];
  if (!S.foods.length && hr < 11) return ["happy", "Jó reggelt! Mit eszünk ma reggelire?"];
  if (w < 1000 && hr >= 14) return ["wow", `Ma csak ${lit(w)} l vizet ittál. Igyunk egy pohárral!`];
  if (st >= 3) return ["cheer", `${st} napja vezeted az étkezéseidet. Csak így tovább!`];
  return ["happy", TIPS[tipN % TIPS.length]];
}
$("mToday").onclick = () => { tipN++; $("mToday").dataset.sig = ""; renderToday(); };

function renderToday() {
  const kcal = Math.round(sum("kcal")), g = goal();
  $("kcal").textContent = kcal;
  $("kRing").style.strokeDashoffset = C * (1 - Math.min(kcal / g, 1));
  $("kLeft").textContent = kcal <= g ? `még ${g - kcal} kcal` : `${kcal - g} kcal felett`;
  const p = sum("p"), c = sum("c"), f = sum("f"), t = p + c + f || 1;
  $("mp").textContent = Math.round(p) + " g"; $("bp").style.width = (p / t * 100) + "%";
  $("mc").textContent = Math.round(c) + " g"; $("bc").style.width = (c / t * 100) + "%";
  $("mf").textContent = Math.round(f) + " g"; $("bf").style.width = (f / t * 100) + "%";
  const w = S.day.water || 0;
  $("water").textContent = lit(w) + " l";
  $("wBar").style.width = Math.min(w / WATER_GOAL, 1) * 100 + "%";
  const auto = S.sync != null, st = auto ? S.sync : S.day.steps;
  $("steps").textContent = st ?? "–";
  $("stepSrc").textContent = auto ? "automatikusan az Egészség appból" : "";
  $("stepBtn").hidden = auto;
  const [mood, text] = todayMascot();
  mount("mToday", mood, text);
  renderSuggest().catch(e => console.error("sugg", e));
}
$("wPlus").onclick = () => { store.setDay(dayKey(), { water: (S.day.water || 0) + WATER_STEP }).catch(fail); if ((S.day.water || 0) + WATER_STEP >= WATER_GOAL && (S.day.water || 0) < WATER_GOAL) cheer("Megvan a napi víz!"); };
$("wMinus").onclick = () => store.setDay(dayKey(), { water: Math.max(0, (S.day.water || 0) - WATER_STEP) }).catch(fail);
$("stepBtn").onclick = () => numberSheet("Mai lépésszám", S.day.steps ?? "", n => store.setDay(dayKey(), { steps: Math.round(n) }).catch(fail));

function numberSheet(title, value, onSave, min = 0) {
  const inp = h("input", { type: "number", inputmode: "numeric", value: String(value), min: String(min) });
  openSheet(h("div", {}, h("h2", {}, title), inp,
    h("button", { onclick: () => { const n = num(inp.value); if (n >= min) { onSave(n); closeSheet(); } } }, "Mentés")));
  setTimeout(() => inp.focus(), 50);
}

/* ---------- Étel: napi lista étkezések szerint ---------- */
const MEALS = [["b", "Reggeli"], ["l", "Ebéd"], ["d", "Vacsora"], ["s", "Nasi"]];
const mealOf = ts => { const hr = new Date(ts).getHours(); return hr >= 5 && hr < 10 ? "b" : hr >= 10 && hr < 15 ? "l" : hr >= 18 && hr < 22 ? "d" : "s"; };
function mealPicker() {
  let cur = mealOf(Date.now());
  const wrap = h("div", { class: "chips wrap" });
  const draw = () => wrap.replaceChildren(...MEALS.map(([k, l]) => h("button", { type: "button", class: "chip" + (k === cur ? " on" : ""), onclick: () => { cur = k; draw(); } }, l)));
  draw();
  return { node: wrap, get: () => cur };
}

function renderFoods() {
  const box = $("foodList");
  if (!S.foods.length) return box.replaceChildren(h("li", { class: "empty mut" }, "Ma még nem ettél semmit"));
  const out = [];
  for (const [k, l] of MEALS) {
    const items = S.foods.filter(f => (f.meal || mealOf(f.at || Date.now())) === k);
    if (!items.length) continue;
    out.push(h("li", { class: "grp" }, h("b", {}, l), h("span", { class: "mut sm" }, Math.round(items.reduce((a, f) => a + f.kcal, 0)) + " kcal")),
      ...items.map(f => h("li", {},
        h("div", { class: "t" }, h("b", {}, f.name), h("span", { class: "mut sm" }, f.unit ? `${f.qty}× ${f.unit}` : `${f.grams} g`)),
        h("span", { class: "k" }, `${f.kcal} kcal`),
        h("button", { class: "x", "aria-label": "Törlés", onclick: () => store.delFood(dayKey(), f.id).catch(fail) }, "✕"))));
  }
  box.replaceChildren(...out);
}

function touchRecent(p) {
  const key = x => `${x.brand || ""}|${x.name}|${x.portion ? "P" : "G"}`;
  const list = [...(S.profile.recent || [])];
  const i = list.findIndex(x => key(x) === key(p));
  const item = { name: p.name, brand: p.brand || "", kcal: p.kcal, p: p.p || 0, c: p.c || 0, f: p.f || 0, portion: !!p.portion, serving: p.serving || "", n: (i >= 0 ? list[i].n : 0) + 1, last: Date.now() };
  if (i >= 0) list.splice(i, 1);
  list.unshift(item);
  store.setProfile({ recent: list.slice(0, 40) }).catch(() => {});
}

function addFood(p, grams, meal) {
  bindDay(); touchRecent(p);
  const k = grams / 100;
  return store.addFood(dayKey(), { name: p.brand && p.brand !== "Saját" ? `${p.brand} ${p.name}` : p.name, grams, meal, at: Date.now(),
    kcal: Math.round(p.kcal * k), p: r1((p.p || 0) * k), c: r1((p.c || 0) * k), f: r1((p.f || 0) * k) }).catch(fail);
}
function addPortion(p, q, meal) {
  bindDay(); touchRecent(p);
  return store.addFood(dayKey(), { name: p.brand && p.brand !== "Saját" ? `${p.brand} ${p.name}` : p.name, qty: q, unit: p.serving, grams: null, meal, at: Date.now(),
    kcal: Math.round(p.kcal * q), p: r1((p.p || 0) * q), c: r1((p.c || 0) * q), f: r1((p.f || 0) * q) }).catch(fail);
}
const addCustom = item => store.setProfile({ custom: [...(S.profile.custom || []), item] }).catch(fail);

/* ---------- Étel: kereső ---------- */
document.querySelectorAll("[data-fm]").forEach(b => b.onclick = () => {
  document.querySelectorAll("[data-fm]").forEach(x => x.classList.toggle("on", x === b));
  $("fSearch").hidden = b.dataset.fm !== "search";
  $("fManual").hidden = b.dataset.fm !== "manual";
});

const BRANDS = ["Pick", "Univer", "Gyermelyi", "Sió", "Szerencsi", "Győri Édes", "Boci", "Mizo", "Pölöskei", "Hajdú", "Szentkirályi", "Kométa", "Stühmer", "Sága", "Piros Arany", "Eroszta", "Nagymama", "Vitalia"];
let brand = "", onlyHu = false, chain = "", chains = [], searchCtl = null, searchTimer, FAST = null;

function renderChips() {
  $("chips").replaceChildren(
    ...chains.map(c => h("button", { class: "chip" + (chain === c ? " on" : ""), onclick: () => { chain = chain === c ? "" : c; brand = ""; renderChips(); runSearch(); } }, "🍔 " + c)),
    h("button", { class: "chip" + (onlyHu ? " on" : ""), onclick: () => { onlyHu = !onlyHu; chain = ""; renderChips(); runSearch(); } }, "🇭🇺 Magyar termékek"),
    ...BRANDS.map(b => h("button", { class: "chip" + (brand === b ? " on" : ""), onclick: () => { brand = brand === b ? "" : b; chain = ""; renderChips(); runSearch(); } }, b)));
}
async function fastList() {
  if (!FAST) { try { FAST = await (await fetch("foods.json?v=3")).json(); } catch { FAST = []; } }
  return FAST;
}
const fold = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
// 1 betűnyi elütés még találat ("wopper" -> "whopper")
function lev1(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (a.length < b.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}
const matchTok = (t, hay) => hay.includes(t) || (t.length >= 4 && hay.split(/[^a-z0-9]+/).some(w => w.length >= 4 && lev1(t, w)));
fastList().then(l => { chains = [...new Set(l.map(x => x.chain))]; renderChips(); });
renderChips();

const normalize = p => {
  const n = p.nutriments || {};
  let kcal = n["energy-kcal_100g"];
  if (kcal == null && n["energy_100g"] != null) kcal = n["energy_100g"] / 4.184;
  if (kcal == null || !Number.isFinite(+kcal)) return null;
  const name = (p.product_name_hu || p.product_name || "").trim();
  if (!name) return null;
  return { name, brand: (p.brands || "").split(",")[0].trim(), kcal: +kcal, p: +n.proteins_100g || 0, c: +n.carbohydrates_100g || 0, f: +n.fat_100g || 0 };
};

async function searchOFF(q, signal) {
  const run = async term => {
    const p = new URLSearchParams({ search_simple: 1, action: "process", json: 1, page_size: 30, sort_by: "unique_scans_n", fields: "code,product_name,product_name_hu,brands,nutriments" });
    if (term) p.set("search_terms", term);
    let i = 0;
    if (onlyHu) { p.set(`tagtype_${i}`, "countries"); p.set(`tag_contains_${i}`, "contains"); p.set(`tag_${i}`, "hungary"); i++; }
    if (brand) { p.set(`tagtype_${i}`, "brands"); p.set(`tag_contains_${i}`, "contains"); p.set(`tag_${i}`, brand); }
    const r = await fetch("https://world.openfoodfacts.org/cgi/search.pl?" + p, { signal });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return ((await r.json()).products || []).map(normalize).filter(Boolean);
  };
  let list = await run(q);
  if (!list.length && q && fold(q) !== q) list = await run(fold(q)); // ékezet nélkül még egyszer
  return list;
}

function runSearch() { clearTimeout(searchTimer); searchTimer = setTimeout(doSearch, 350); }
$("q").oninput = runSearch;

const rowFor = p => h("li", { onclick: () => itemSheet(p), style: "cursor:pointer" },
  h("div", { class: "t" }, h("b", {}, p.name), h("span", { class: "mut sm" }, p.portion ? `${p.brand ? p.brand + " · " : ""}${p.serving}` : (p.brand || " "))),
  h("span", { class: "k" }, `${Math.round(p.kcal)} kcal`), h("span", { class: "mut sm" }, p.portion ? "/adag" : "/100 g"));
const head = t => h("div", { class: "sec" }, t);
const listOf = items => h("ul", { class: "list" }, ...items.map(rowFor));
const asItem = x => ({ name: x.name, brand: x.brand ?? x.chain, serving: x.serving, kcal: x.kcal, p: x.p, c: x.c, f: x.f, portion: x.portion ?? !!x.serving });

function renderIdle() {
  const box = $("results");
  const rec = (S.profile.recent || []), parts = [];
  if (rec.length) {
    const last = rec.slice(0, 6);
    const freq = [...rec].filter(x => x.n >= 2 && !last.includes(x)).sort((a, b) => b.n - a.n).slice(0, 6);
    parts.push(head("Legutóbbi"), listOf(last));
    if (freq.length) parts.push(head("Gyakori"), listOf(freq));
  }
  const cu = (S.profile.custom || []).slice(0, 8);
  if (cu.length) parts.push(head("Saját ételeim"), listOf(cu.map(asItem)));
  box.replaceChildren(...parts);
  mount("mFood", "happy", rec.length ? "Ezeket szoktad enni. Koppints, és már fel is vetted!" : "Mit eszünk? Keress rá, vagy olvasd be a vonalkódot!", 70);
}

async function doSearch() {
  const q = $("q").value.trim(), box = $("results");
  searchCtl?.abort();
  if (q.length < 2 && !brand && !onlyHu && !chain) return renderIdle();
  const toks = fold(q).split(/\s+/).filter(Boolean);
  const hit = x => toks.every(t => matchTok(t, fold((x.chain || x.brand || "") + " " + x.name)));
  const mine = (S.profile.custom || []).filter(x => !chain && !brand && !onlyHu && hit(x)).map(asItem);
  const local = (await fastList()).filter(x => (!chain || x.chain === chain) && !brand && !onlyHu && hit(x)).map(asItem);
  const parts = [];
  if (mine.length) parts.push(head("Saját ételeim"), listOf(mine));
  if (local.length) parts.push(head("Éttermek (hivatalos tápérték-táblázatok)"), listOf(chain ? local : local.slice(0, 30)));
  if (chain) return box.replaceChildren(...(parts.length ? parts : [h("div", { class: "empty mut" }, "Nincs találat.")]));
  if (q.length < 2 && !brand && !onlyHu) return renderIdle();
  const ctl = searchCtl = new AbortController();
  box.replaceChildren(...parts, ...[0, 1, 2].map(() => h("div", { style: "height:52px;border-radius:14px;margin:8px 0;background:var(--skel)" })));
  try {
    const list = await searchOFF(q, ctl.signal);
    const more = list.length ? [head("Termékek"), listOf(list)]
      : parts.length ? [] : [h("div", { class: "empty mut" }, "Nincs találat. Próbáld másképp, vagy add hozzá kézzel.")];
    box.replaceChildren(...parts, ...more);
  } catch (e) {
    if (e.name === "AbortError") return;
    box.replaceChildren(...parts, h("div", { class: "empty mut" }, "A termékkeresés most nem sikerült (hálózat vagy lassú adatbázis). ",
      h("button", { class: "alt", onclick: doSearch }, "Újra")));
  }
}

function itemSheet(p) {
  const portion = !!p.portion;
  const inp = h("input", { type: "number", inputmode: "decimal", value: portion ? "1" : "100", min: portion ? "0.5" : "1", step: portion ? "0.5" : "1" });
  const info = h("div", { class: "mut sm c" });
  const upd = () => {
    const v = num(inp.value) || 0, k = portion ? v : v / 100;
    info.textContent = `${Math.round(p.kcal * k)} kcal · F ${r1((p.p || 0) * k)} g · Sz ${r1((p.c || 0) * k)} g · Zs ${r1((p.f || 0) * k)} g`;
  };
  inp.oninput = upd; upd();
  const mp = mealPicker();
  openSheet(h("div", {},
    h("h2", {}, p.brand && p.brand !== "Saját" && portion ? `${p.brand}: ${p.name}` : p.name),
    h("div", { class: "mut sm" }, portion ? `1 adag: ${p.serving} · ${Math.round(p.kcal)} kcal` : `${p.brand ? p.brand + " · " : ""}${Math.round(p.kcal)} kcal / 100 g`),
    h("div", { class: "mut", style: "margin-top:12px" }, portion ? "Hány adag?" : "Mennyiség (g)"), inp, info,
    h("div", { class: "mut", style: "margin-top:12px" }, "Étkezés"), mp.node,
    h("button", { onclick: async () => {
      const v = num(inp.value); if (!(v > 0)) return;
      await (portion ? addPortion(p, v, mp.get()) : addFood(p, v, mp.get()));
      closeSheet(); cheer("Nyam! Hozzáadva ✓");
    } }, "Hozzáadás"),
    h("button", { class: "link", onclick: () => reportSheet(p) }, "Hibás az adat? Jelezd")));
}

function reportSheet(p) {
  if (store?.kind !== "cloud") return openSheet(h("div", {}, h("h2", {}, "Hibás adat jelzése"), h("p", { class: "mut" }, "Ehhez profil kell. Addig a Kézi hozzáadással javíthatod a saját értéket, és elmentheted saját ételként.")));
  const note = h("input", { placeholder: "Mi a hiba? (pl. a csomagoláson 250 kcal áll)" });
  openSheet(h("div", {}, h("h2", {}, "Hibás adat jelzése"), h("div", { class: "mut sm" }, p.name), note,
    h("button", { onclick: async () => { try { await store.report({ ...p, note: note.value }); closeSheet(); toast("Köszönjük, rögzítettük."); } catch (e) { fail(e); } } }, "Küldés")));
}

/* vonalkód */
let scanner = null;
async function stopScan() {
  const s = scanner; scanner = null;
  $("scan").hidden = true;
  if (s) { try { await s.stop(); s.clear(); } catch {} }
}
$("scanCancel").onclick = stopScan;
$("scanBtn").onclick = async () => {
  if (typeof Html5Qrcode === "undefined") return toast("A vonalkódolvasó nem töltődött be.");
  $("scan").hidden = false;
  try {
    scanner = new Html5Qrcode("reader");
    await scanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 260, height: 160 } }, async code => {
      if (!scanner || !/^\d{8,14}$/.test(code)) return;
      await stopScan();
      lookup(code);
    });
  } catch { await stopScan(); toast("A kamera nem elérhető. Engedélyezd, vagy keress név alapján."); }
};
async function lookup(code) {
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_hu,brands,nutriments`);
    if (!r.ok && r.status !== 404) throw new Error();
    const prod = (await r.json()).product;
    const p = prod && normalize(prod);
    if (!p) return toast("Nincs az adatbázisban vagy nincs kalóriaadat. Add hozzá kézzel.", "wow");
    itemSheet(p);
  } catch { toast("Hálózati hiba.", "worry"); }
}

/* kézi hozzáadás + recept */
const manualMeal = mealPicker();
$("mMeal").replaceChildren(h("div", { class: "mut" }, "Étkezés"), manualMeal.node);
let mMode = "total";
$("mMode").onclick = e => {
  const b = e.target.closest("[data-mm]"); if (!b) return;
  mMode = b.dataset.mm;
  [...$("mMode").children].forEach(x => x.classList.toggle("on", x === b));
  const per = mMode === "100";
  $("mGrams").hidden = !per;
  $("mKcal").placeholder = per ? "Kalória / 100 g (kcal)" : "Kalória (kcal)";
  $("mP").placeholder = per ? "Fehérje / 100 g (nem kötelező)" : "Fehérje (g, nem kötelező)";
  $("mC").placeholder = per ? "Szénhidrát / 100 g (nem kötelező)" : "Szénhidrát (g, nem kötelező)";
  $("mF").placeholder = per ? "Zsír / 100 g (nem kötelező)" : "Zsír (g, nem kötelező)";
};
$("fManual").onsubmit = async e => {
  e.preventDefault();
  try {
    const name = $("mName").value.trim(), kcal = num($("mKcal").value), g = num($("mGrams").value), per = mMode === "100";
    if (!name || !(kcal >= 0) || (per && !(g > 0))) return toast(per ? "Töltsd ki a nevet, a kalóriát és a mennyiséget." : "Töltsd ki a nevet és a kalóriát.");
    const p = { name, kcal, p: num($("mP").value) || 0, c: num($("mC").value) || 0, f: num($("mF").value) || 0 };
    if (per) {
      if ($("mSave").checked) await addCustom({ ...p, brand: "Saját", portion: false, serving: "" });
      await addFood(p, g, manualMeal.get());
    } else {
      const it = { ...p, brand: "Saját", portion: true, serving: "1 adag" };
      if ($("mSave").checked) await addCustom(it);
      await addPortion(it, 1, manualMeal.get());
    }
    e.target.reset(); cheer("Hozzáadva ✓");
  } catch (err) { fail(err); }
};
$("recipeBtn").onclick = () => recipeSheet();

function recipeSheet() {
  const rows = [];
  const list = h("div");
  const name = h("input", { placeholder: "Recept neve" });
  const portions = h("input", { type: "number", inputmode: "numeric", value: "1", min: "1" });
  const mk = (ph, type = "number") => h("input", { type, inputmode: "decimal", step: "any", min: "0", placeholder: ph });
  const addRow = () => {
    const r = { n: mk("Hozzávaló", "text"), k: mk("kcal / 100 g"), g: mk("gramm"), p: mk("F/100 g"), c: mk("Sz/100 g"), f: mk("Zs/100 g") };
    rows.push(r);
    list.append(h("div", { class: "rrow" }, r.n, h("div", { class: "g2" }, r.k, r.g), h("div", { class: "g3" }, r.p, r.c, r.f)));
  };
  addRow(); addRow();
  openSheet(h("div", {}, h("h2", {}, "Recept készítése"), name, h("div", { class: "mut sm", style: "margin-top:10px" }, "Hozzávalók (a makrók nem kötelezők)"), list,
    h("button", { class: "alt", type: "button", onclick: addRow }, "+ Hozzávaló"),
    h("div", { class: "mut", style: "margin-top:12px" }, "Hány adag lesz belőle?"), portions,
    h("button", { onclick: async () => {
      let k = 0, p = 0, c = 0, f = 0;
      for (const r of rows) {
        const g = num(r.g.value), kc = num(r.k.value);
        if (!(g > 0) || !(kc >= 0)) continue;
        k += kc * g / 100; p += (num(r.p.value) || 0) * g / 100; c += (num(r.c.value) || 0) * g / 100; f += (num(r.f.value) || 0) * g / 100;
      }
      const n = Math.max(1, Math.round(num(portions.value) || 1));
      if (!name.value.trim() || k <= 0) return toast("Adj nevet, és tölts ki legalább egy hozzávalót (kcal és gramm).");
      await addCustom({ name: name.value.trim(), brand: "Saját", kcal: Math.round(k / n), p: r1(p / n), c: r1(c / n), f: r1(f / n), portion: true, serving: "1 adag" });
      closeSheet(); cheer("Recept elmentve a Saját ételeid közé!");
    } }, "Mentés")));
}

/* ---------- Böjt ---------- */
const PLANS = [12, 14, 16, 18, 20];
const STAGES = [
  ["0–4 óra", "Emésztés", "A szervezet a legutóbbi étkezést dolgozza fel, a vércukor és az inzulin magasabb."],
  ["4–12 óra", "Nyugvó", "A vércukor és az inzulinszint csökken, a szervezet egyre több tárolt energiát használ."],
  ["12–18 óra", "Zsírégetés", "A zsírok szerepe az energiatermelésben általában megnő."],
  ["18+ óra", "Mély", "Tovább nő a zsíranyagcsere. Hosszabb böjtöt csak megfontoltan, szükség esetén orvossal."]
];
const stageIdx = hrs => hrs < 4 ? 0 : hrs < 12 ? 1 : hrs < 18 ? 2 : 3;

function renderPlans() {
  const hrs = S.profile.fastHours || 16;
  $("plans").replaceChildren(...PLANS.map(p => h("button", { class: "chip" + (p === hrs ? " on" : ""), onclick: () => store.setProfile({ fastHours: p }).catch(fail) }, `${p}:${24 - p}`)));
}
function renderFast() {
  if (!store) return;
  const hrsGoal = S.profile.fastHours || 16, st = S.profile.fastStart;
  const ms = st ? Math.max(0, Date.now() - st) : 0, hrs = ms / 36e5, s = ms / 1000;
  $("clock").textContent = `${pad(s / 3600)}:${pad((s / 60) % 60)}:${pad(s % 60)}`;
  $("fRing").style.strokeDashoffset = C * (1 - Math.min(hrs / hrsGoal, 1));
  const left = Math.ceil((hrsGoal - hrs) * 60);
  $("fSub").textContent = !st ? `cél: ${hrsGoal} óra` : left <= 0 ? "Cél elérve! 🎉" : `még ${left >= 60 ? Math.floor(left / 60) + " ó " : ""}${left % 60} p`;
  const idx = st ? stageIdx(hrs) : -1;
  const sig = idx + "|" + hrsGoal;
  if ($("stages").dataset.sig !== sig) {
    $("stages").dataset.sig = sig;
    $("stages").replaceChildren(...STAGES.map((x, i) => h("div", { class: i === idx ? "on" : i < idx ? "past" : "" }, h("b", {}, x[1]), x[0])));
    $("stageText").textContent = idx >= 0 ? STAGES[idx][2] : "Indítsd el a böjtöt, ha az étkezésed véget ért.";
  }
  $("fastBtn").textContent = st ? "Böjt vége" : "Böjt indítása";
  $("fastBtn").className = st ? "alt" : "";
  const [mood, text] = !st ? ["happy", "Készen állsz? Indítsd el, ha befejezted az evést."]
    : left <= 0 ? ["cheer", "Szuper, megvan a célod! Ha jól érzed magad, befejezheted."]
    : idx >= 2 ? ["wow", "Már a zsírégetési szakaszban jársz. Igyál vizet!"] : ["happy", "Jól haladsz! Ne felejts el vizet inni."];
  mount("mFast", mood, text);
}
$("fastBtn").onclick = async () => {
  const st = S.profile.fastStart, g = S.profile.fastHours || 16;
  if (!st) return store.setProfile({ fastStart: Date.now() }).catch(fail);
  if (Date.now() - st < g * 36e5 && !await confirmDialog("A böjt célját még nem érted el. Biztosan befejezed?", "Befejezem", "Folytatom")) return;
  const fasts = [{ s: st, e: Date.now(), g }, ...(S.profile.fasts || [])].slice(0, 60);
  store.setProfile({ fastStart: null, fasts }).catch(fail);
};

/* ---------- Napló ---------- */
const DAYN = ["V", "H", "K", "Sze", "Cs", "P", "Szo"];
function last7() {
  const out = [], map = Object.fromEntries(S.hist.map(x => [x.id, x]));
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const id = dayKey(d), x = i === 0 ? { ...map[id], ...S.day, kcal: Math.round(sum("kcal")), steps: S.sync ?? S.day.steps } : map[id] || {};
    out.push({ label: DAYN[d.getDay()], kcal: x.kcal || 0, steps: x.steps || 0 });
  }
  return out;
}
function bars(vals, labels, goalV) {
  const max = Math.max(...vals, goalV || 0, 1), W = 320, bw = 26, step = W / vals.length;
  let s = `<svg viewBox="0 0 ${W} 150" role="img">`;
  if (goalV) { const y = 120 - goalV / max * 100; s += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" stroke="#34c759" stroke-dasharray="4 4" stroke-width="1.5"/><text x="${W - 2}" y="${y - 4}" text-anchor="end">cél</text>`; }
  vals.forEach((v, i) => {
    const hh = v / max * 100, x = i * step + (step - bw) / 2;
    s += `<rect x="${x}" y="${120 - hh}" width="${bw}" height="${Math.max(hh, v > 0 ? 2 : 0)}" rx="8" fill="#ff7a3d"/>`;
    if (v > 0) s += `<text x="${x + bw / 2}" y="${114 - hh}" text-anchor="middle">${Math.round(v)}</text>`;
    s += `<text x="${x + bw / 2}" y="140" text-anchor="middle">${labels[i]}</text>`;
  });
  return s + "</svg>";
}
function line(points) {
  if (points.length < 2) return `<div class="mut sm c" style="padding:12px 0">Két mérés után jelenik meg a grafikon.</div>`;
  const ys = points.map(p => p.v), lo = Math.min(...ys) - 0.5, hi = Math.max(...ys) + 0.5, W = 320;
  const xy = points.map((p, i) => [8 + i * (W - 16) / (points.length - 1), 110 - (p.v - lo) / (hi - lo) * 90]);
  return `<svg viewBox="0 0 ${W} 140"><polyline fill="none" stroke="#ff5a1f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${xy.map(a => a.join(",")).join(" ")}"/>${xy.map(a => `<circle cx="${a[0]}" cy="${a[1]}" r="4" fill="#ff5a1f"/>`).join("")}<text x="8" y="136">${points[0].v} kg</text><text x="${W - 8}" y="136" text-anchor="end">${points.at(-1).v} kg</text></svg>`;
}
function renderLog() {
  if (!store) return;
  const d = last7();
  $("chKcal").innerHTML = bars(d.map(x => x.kcal), d.map(x => x.label), goal());
  $("chSteps").innerHTML = bars(d.map(x => x.steps), d.map(x => x.label));
  const w = [...S.hist].reverse().filter(x => x.weight > 0).map(x => ({ v: x.weight }));
  $("chW").innerHTML = line(w);
  const fl = S.profile.fasts || [];
  $("fastLog").replaceChildren(...(fl.length ? fl.slice(0, 8).map(f => {
    const mins = Math.round((f.e - f.s) / 6e4), ok = mins >= f.g * 60;
    return h("li", {}, h("div", { class: "t" }, h("b", {}, new Date(f.s).toLocaleDateString("hu-HU", { month: "short", day: "numeric" })), h("span", { class: "mut sm" }, `cél: ${f.g} óra`)),
      h("span", { class: "k" }, `${Math.floor(mins / 60)} ó ${mins % 60} p ${ok ? "✅" : ""}`));
  }) : [h("li", { class: "empty mut" }, "Még nincs befejezett böjt")]));
  const st = streak();
  mount("mLog", st >= 3 ? "cheer" : "happy", st ? `${st} napja vezeted az étkezéseidet${st >= 3 ? ", szuper vagy!" : "."}` : "Vedd fel ma az első ételt, és indul a sorozatod!");
}
$("wBtn").onclick = () => {
  const v = num($("wIn").value);
  if (!(v >= 20 && v <= 400)) return toast("Adj meg érvényes súlyt kg-ban.");
  store.setDay(dayKey(), { weight: Math.round(v * 10) / 10 }).catch(fail); $("wIn").value = ""; cheer("Súly rögzítve ✓");
};

/* ---------- Profil, cél, saját ételek ---------- */
function renderProfile() {
  const u = store?.user;
  const av = $("avatar"); av.className = "avatar"; av.style.cssText = "width:96px;height:96px;font-size:40px;margin:0 auto 8px;cursor:pointer"; av.onclick = () => $("photoIn").click();
  const nm = S.profile.name || u?.displayName || u?.email || "V";
  av.replaceChildren(S.profile.photo ? h("img", { src: S.profile.photo, alt: "", style: "width:100%;height:100%;border-radius:50%;object-fit:cover" }) : document.createTextNode((nm[0] || "V").toUpperCase()));
  $("pName").textContent = S.profile.name || u?.displayName || (u ? "Profilom" : "Vendég mód");
  $("pSub").textContent = u ? u.email : "Az adatok csak ezen a telefonon vannak, nincsenek felhőbe mentve.";
  $("goalVal").textContent = goal() + " kcal";
  $("pActions").replaceChildren(u
    ? h("button", { class: "alt", onclick: () => signOut(auth).catch(fail) }, "Kijelentkezés")
    : h("div", {}, h("button", { onclick: () => { localStorage.removeItem("cf_guest"); route(); } }, "Profil létrehozása / belépés"),
        h("p", { class: "mut sm c" }, "A vendég módban rögzített adatok nem kerülnek át az új profilba.")));
}
$("goalBtn").onclick = () => numberSheet("Napi kalóriacél (kcal)", goal(), n => n > 0 && store.setProfile({ goal: Math.round(n) }).catch(fail), 1);

// Mifflin–St Jeor becslés. Ez általános becslés, nem orvosi tanács.
function calcGoal(b) {
  const bmr = 10 * b.weight + 6.25 * b.height - 5 * b.age + (b.sex === "m" ? 5 : -161);
  const tdee = bmr * ({ 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725 }[b.activity] || 1.2);
  const young = b.age < 18;
  const adj = young ? 0 : { lose: -450, keep: 0, gain: 300 }[b.goalType] ?? 0;
  const floor = b.sex === "m" ? 1500 : 1200;
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), target: Math.max(floor, Math.round((tdee + adj) / 50) * 50), young };
}
function bodySheet() {
  const b = S.profile.body || {};
  const inp = (v, ph) => h("input", { type: "number", inputmode: "decimal", value: v ?? "", placeholder: ph });
  const sel = (opts, val) => { const s = h("select", {}, ...opts.map(([v, l]) => h("option", { value: v }, l))); s.value = val; return s; };
  const sex = sel([["f", "Nő"], ["m", "Férfi"]], b.sex || "f"), age = inp(b.age, "Életkor (év)"), ht = inp(b.height, "Magasság (cm)"), wt = inp(b.weight, "Testsúly (kg)");
  const act = sel([["1", "Keveset mozgok (ülő munka)"], ["2", "Könnyű mozgás, heti 1–3 edzés"], ["3", "Közepes, heti 3–5 edzés"], ["4", "Nagyon aktív, napi edzés"]], String(b.activity || 2));
  const gt = sel([["lose", "Fogyás (lassú, kb. −450 kcal)"], ["keep", "Szinten tartás"], ["gain", "Tömegnövelés (+300 kcal)"]], b.goalType || "keep");
  const out = h("div", { class: "sm", style: "margin-top:12px" });
  openSheet(h("div", {}, h("h2", {}, "Személyre szabott cél"), sex, age, ht, wt, act, gt,
    h("button", { onclick: async () => {
      const nb = { sex: sex.value, age: num(age.value), height: num(ht.value), weight: num(wt.value), activity: +act.value, goalType: gt.value };
      if (!(nb.age >= 10 && nb.age <= 100 && nb.height >= 100 && nb.height <= 250 && nb.weight >= 25 && nb.weight <= 300)) return out.textContent = "Töltsd ki az adatokat érvényes értékekkel.";
      const r = calcGoal(nb);
      await store.setProfile({ body: nb }).catch(fail);
      out.replaceChildren(h("div", {}, `Alapanyagcsere: ~${r.bmr} kcal, napi összforgalom: ~${r.tdee} kcal.`),
        h("div", { class: "big", style: "font-size:34px;margin:8px 0" }, `${r.target} kcal`),
        ...(r.young ? [h("p", { class: "mut" }, "18 év alatt nem javaslunk fogyókúrás célt. Ez a szinten tartó érték, a gyermekorvos tud személyre szabott tanácsot adni.")] : []),
        h("p", { class: "mut" }, "Ez általános becslés, nem orvosi tanács."),
        h("button", { onclick: () => { store.setProfile({ goal: r.target }).catch(fail); closeSheet(); cheer("Új napi célod: " + r.target + " kcal"); } }, "Beállítom napi célnak"));
    } }, "Számolás"), out));
}
$("bodyBtn").onclick = bodySheet;

$("customBtn").onclick = () => {
  const items = S.profile.custom || [];
  openSheet(h("div", {}, h("h2", {}, "Saját ételeim"),
    items.length ? h("ul", { class: "list" }, ...items.map((x, i) => h("li", {},
      h("div", { class: "t" }, h("b", {}, x.name), h("span", { class: "mut sm" }, x.portion ? `1 adag · ${x.kcal} kcal` : `${x.kcal} kcal / 100 g`)),
      h("button", { class: "x", onclick: async () => { await store.setProfile({ custom: items.filter((_, j) => j !== i) }).catch(fail); $("customBtn").onclick(); } }, "✕"))))
      : h("p", { class: "mut" }, "Még nincs saját ételed. A Kézi hozzáadásnál bepipálhatod a „Mentés saját ételként” opciót, vagy készíthetsz receptet.")));
};

/* ---------- iPhone lépés-szinkron (Parancsok app) ---------- */
const copy = t => navigator.clipboard.writeText(t).then(() => toast("Másolva ✓"), () => toast("A másolás nem sikerült"));
function syncSheet(key) {
  const head = h("h2", {}, "Automatikus lépésszám");
  if (store?.kind !== "cloud")
    return openSheet(h("div", {}, head, h("p", { class: "mut" }, "Ehhez profil kell, mert vendég módban nincs felhő. Hozz létre profilt a Profil fülön.")));
  const k = key || S.profile.syncKey;
  if (!k) return openSheet(h("div", {}, head,
    h("p", { class: "mut" }, "Az iPhone a Parancsok (Shortcuts) appal küldi át az Egészség app lépéseit. Egyszeri beállítás, ami a személyes kulcsod létrehozásával kezdődik."),
    h("button", { onclick: async () => {
      const nk = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, "0")).join("");
      try { await store.createSync(nk); await store.setProfile({ syncKey: nk }); syncSheet(nk); } catch (e) { fail(e); }
    } }, "Kulcs létrehozása")));
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/sync/${k}/days/latest?updateMask.fieldPaths=steps&updateMask.fieldPaths=day&key=${firebaseConfig.apiKey}`;
  const body = '{"fields":{"steps":{"integerValue":"LÉPÉS"},"day":{"stringValue":"DÁTUM"}}}';
  openSheet(h("div", {}, head,
    h("p", { class: "mut sm" }, "Először másold ki az alábbi két dolgot (Szövegsablon és URL), mert a 5. és 6. lépésnél kelleni fognak. Utána nyisd meg az iPhone-on a Parancsok (Shortcuts) appot, koppints a + jelre (új parancs), és a „Művelet hozzáadása” gombbal add hozzá ezeket sorban, a keresőbe beírva a nevüket:"),
    h("ol", { class: "sm", style: "padding-left:20px;margin:0;line-height:1.5" },
      h("li", {}, "„Egészségügyi minták keresése” (Find Health Samples): Típus = Lépések, szűrő: Kezdő dátum = Ma."),
      h("li", {}, "„Statisztika számítása” (Calculate Statistics): Összeg (Sum)."),
      h("li", {}, "„Kerekítés” (Round): az előző lépés eredményét kerekíti."),
      h("li", {}, "„Dátum formázása” (Format Date): a Dátum mezőbe az „Aktuális dátum”, Dátumformátum = Egyéni, Formátum: yyyy-MM-dd."),
      h("li", {}, "„Szöveg” (Text): koppints a szövegmezőbe, és illeszd be a Szövegsablont. Utána a LÉPÉS szót jelöld ki, és a billentyűzet feletti sorban válaszd a „Kerekített szám” változót. A DÁTUM szót ugyanígy cseréld a „Formázott dátum” változóra."),
      h("li", {}, "„URL tartalmának lekérése” (Get Contents of URL): a művelet legfelső mezője az „URL”, ide illeszd be a másolt URL-t (a mezőre koppintva, hosszan nyomva: Beillesztés). Ezután koppints a művelet alján a kis nyílra (Mutass többet / Show More), így megjelennek a további beállítások:"),
      h("li", {}, "A megjelenő beállítások: Módszer = PATCH. Fejlécek → „Új fejléc hozzáadása”: Kulcs = Content-Type, Érték = application/json. Kérés törzse = Fájl, és a Fájl mezőbe válaszd a 5. lépés Szövegét (a „Szöveg” változót)."),
      h("li", {}, "Próba: nyomj a parancson a lejátszás gombra. Ha nem jön hiba, nyisd meg az appot, és a Ma fülön megjelenik a lépésszám."),
      h("li", {}, "Automatikus futtatás: Parancsok → Automatizálás → + → Napszak → pl. 12:00, majd ismételd 18:00 és 22:00 időponttal is → válaszd ki a parancsot → „Futtatás azonnal”, és kapcsold ki a „Futtatás előtt kérdezzen” opciót.")),
    h("button", { class: "alt", onclick: () => copy(body) }, "Szövegsablon másolása"),
    h("button", { class: "alt", onclick: () => copy(url) }, "URL másolása"),
    h("p", { class: "mut sm" }, "A kulcs a te titkod: aki ismeri, a lépésszámod módosíthatja. Apple Watch mellett ellenőrizd, hogy az érték egyezik-e az Egészség app napi összegével, mert egyes minták duplán számolódhatnak.")));
}
$("syncBtn").onclick = () => syncSheet();

/* ---------- közös ---------- */
function renderAll() { publishPub(); renderToday(); renderFoods(); renderPlans(); renderFast(); renderProfile(); renderLog(); if (!$("q").value && !brand && !onlyHu && !chain) renderIdle(); }
setInterval(() => { bindDay(); bindSync(); renderFast(); }, 1000);


/* ---------- Profilkép ---------- */
$("photoIn").onchange = async e => {
  const f = e.target.files[0]; e.target.value = "";
  if (!f || !store) return;
  try {
    const bmp = await createImageBitmap(f);
    const s = 160, c = document.createElement("canvas"); c.width = c.height = s;
    const k = Math.min(bmp.width, bmp.height), g = c.getContext("2d");
    g.drawImage(bmp, (bmp.width - k) / 2, (bmp.height - k) / 2, k, k, 0, 0, s, s);
    await store.setProfile({ photo: c.toDataURL("image/jpeg", 0.72) });
    cheer("Profilkép beállítva ✓");
  } catch (err) { fail(err); }
};
$("photoBtn").onclick = () => $("photoIn").click();

/* ---------- Barátok ---------- */
function pubData() {
  const steps = S.sync ?? S.day.steps ?? null;
  const o = { uid: store.user.uid, name: String(S.profile.name || store.user.displayName || "Névtelen").slice(0, 40), photo: S.profile.photo || "",
    day: dayKey(), kcal: Math.round(sum("kcal")), goal: goal() };
  if (steps != null) o.steps = Math.round(steps);
  return o;
}
function publishPub() {
  if (store?.kind !== "cloud" || !S.profile.pub || pending.size) return;
  const o = pubData(), sig = S.profile.pub + JSON.stringify(o);
  if (sig === lastPub) return;
  lastPub = sig;
  store.setPublic(S.profile.pub, o).catch(() => { lastPub = ""; });
}
const CODE_CH = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => CODE_CH[b % CODE_CH.length]).join("");
const avatarEl = (p, size = 40) => h("div", { class: "avatar", style: `width:${size}px;height:${size}px;font-size:${size * 0.42}px;margin:0;flex:none` },
  p.photo ? h("img", { src: p.photo, alt: "", style: "width:100%;height:100%;border-radius:50%;object-fit:cover" }) : (p.name || "?")[0].toUpperCase());

async function friendsSheet() {
  const head = h("h2", {}, "Barátok");
  if (store?.kind !== "cloud")
    return openSheet(h("div", {}, head, h("p", { class: "mut" }, "Barátokhoz profil kell, mert vendég módban nincs felhő. Hozz létre profilt a Profil fülön.")));
  const code = S.profile.pub, wrap = h("div", {}, head);
  if (!code) {
    wrap.append(h("p", { class: "mut" }, "Bekapcsolás után a barátaid egy kóddal követhetnek. Ők a neved, a profilképed, a mai kalóriád és a lépésszámod látják, mást semmit."),
      h("button", { onclick: async () => {
        const c = newCode();
        try { await store.setPublic(c, pubData()); await store.setProfile({ pub: c }); cheer("Barát-profil bekapcsolva ✓"); friendsSheet(); } catch (e) { fail(e); }
      } }, "Barát-profil bekapcsolása"));
    return openSheet(wrap);
  }
  const inp = h("input", { placeholder: "Barát kódja", autocapitalize: "characters", maxlength: "8" });
  wrap.append(h("div", { class: "mut sm" }, "A te kódod"), h("div", { class: "row", style: "justify-content:space-between" }, h("b", { style: "font-size:24px;letter-spacing:.12em" }, code),
    h("button", { class: "alt", style: "width:auto;margin:0", onclick: () => copy(code) }, "Másolás")),
    h("div", { class: "mut sm", style: "margin-top:12px" }, "Barát követése"), inp,
    h("button", { onclick: async () => {
      const c = inp.value.trim().toUpperCase();
      if (c.length !== 8) return toast("A kód 8 karakter.");
      if (c === code) return toast("Magadat nem követheted. :)");
      const cur = S.profile.following || [];
      if (cur.some(x => x.code === c)) return toast("Már követed.");
      try {
        const p = await store.getPublic(c);
        if (!p) return toast("Nincs ilyen kód.", "wow");
        await store.setProfile({ following: [...cur, { code: c, name: p.name }] });
        friendsSheet();
      } catch (e) { fail(e); }
    } }, "Követés"));
  const list = h("ul", { class: "list" }, h("li", { class: "mut" }, "Betöltés…"));
  wrap.append(h("div", { class: "mut sm", style: "margin-top:14px" }, "Akiket követsz"), list,
    h("button", { class: "alt", onclick: async () => { await store.delPublic(code).catch(() => {}); await store.setProfile({ pub: null }).catch(fail); lastPub = ""; friendsSheet(); } }, "Barát-profil kikapcsolása"));
  openSheet(wrap);
  const fl = S.profile.following || [];
  if (!fl.length) return list.replaceChildren(h("li", { class: "mut" }, "Még senkit nem követsz."));
  const data = await Promise.all(fl.map(f => store.getPublic(f.code).catch(() => null)));
  list.replaceChildren(...fl.map((f, i) => {
    const p = data[i];
    const sub = !p ? "Már nem elérhető" : p.day === dayKey() ? `${p.kcal} / ${p.goal} kcal${p.steps != null ? " · " + p.steps + " lépés" : ""}` : "Ma még nem volt aktív";
    return h("li", { class: "row", style: "gap:10px" }, avatarEl(p || { name: f.name }), h("div", { style: "flex:1;min-width:0" }, h("b", {}, p?.name || f.name), h("div", { class: "mut sm" }, sub)),
      h("button", { class: "x", onclick: async () => { await store.setProfile({ following: fl.filter(x => x.code !== f.code) }).catch(fail); friendsSheet(); } }, "✕"));
  }));
}
$("friendsBtn").onclick = friendsSheet;


/* ---------- Étel-ajánló ---------- */
let SUG = null, sugShift = { h: 0, l: 0, q: 0, f: 0 }, sugSig = "";
const SUG_TAGS = { h: ["Egészséges", "#30d158"], l: ["Laktató", "#ff9f0a"], q: ["Gyors", "#0a84ff"] };
async function renderSuggest() {
  const box = $("sugg"), g = goal(), kcal = Math.round(sum("kcal"));
  if (!S.foods.length) { box.hidden = true; return; }
  if (!SUG) { try { SUG = await (await fetch("suggest.json?v=2")).json(); } catch { SUG = {}; } }
  const left = g - kcal;
  box.hidden = false;
  const eatenNames = new Set(S.foods.map(f => f.name));
  if (left < 120) {
    if (left < 15) {
      $("suggSub").textContent = left < 0 ? "A mai keretet elérted. Holnap új nap, új lehetőség." : "Mára gyakorlatilag elég. Egy pohár víz még jól jön.";
      $("suggList").replaceChildren(); return;
    }
    $("suggSub").textContent = `Még ${left} kcal fér bele, ide gyümölcs a legjobb.`;
    const fr = (SUG.f || []).filter(x => x.k <= left && !eatenNames.has(x.n)).sort((a, b) => Math.abs(a.k - left * 0.8) - Math.abs(b.k - left * 0.8));
    const fshow = [0, 1, 2].map(i => fr[(i + sugShift.f) % Math.max(fr.length, 1)]).filter((x, i, arr) => x && arr.indexOf(x) === i);
    $("suggList").replaceChildren(...fshow.map(it => sugRow(it, "Gyümölcs", "#ff375f", () => { sugShift.f++; renderSuggest(); })));
    return;
  }
  const want = { p: Math.max(0, g * 0.25 / 4 - sum("p")), c: Math.max(0, g * 0.45 / 4 - sum("c")), f: Math.max(0, g * 0.30 / 9 - sum("f")) };
  const dv = [want.p * 4, want.c * 4, want.f * 9], dn = Math.hypot(...dv) || 1;
  const target = Math.min(Math.max(left * 0.65, 90), 750);
  const eaten = new Set(S.foods.map(f => f.name));
  $("suggSub").textContent = `Még ${left} kcal fér bele. Az ételek becsült, általános értékek.`;
  const rows = [];
  for (const key of ["h", "l", "q"]) {
    let list = (SUG[key] || []).filter(x => x.k <= left * 0.95 && !eaten.has(x.n)).map(x => {
      const v = [x.p * 4, x.c * 4, x.f * 9], cos = (v[0] * dv[0] + v[1] * dv[1] + v[2] * dv[2]) / ((Math.hypot(...v) || 1) * dn);
      const size = key === "q" ? Math.abs(x.k - Math.min(target, 250)) / 250 : Math.abs(x.k - target) / target;
      return { x, sc: size + (1 - cos) * 0.9 };
    }).sort((a, b) => a.sc - b.sc);
    if (!list.length) continue;
    const it = list[sugShift[key] % Math.min(list.length, 4)].x, [tag, col] = SUG_TAGS[key];
    rows.push(sugRow(it, tag, col, () => { sugShift[key]++; renderSuggest(); }));
  }
  $("suggList").replaceChildren(...rows);
}

function sugRow(it, tag, col, more) {
  return h("li", { class: "row", style: "gap:10px;align-items:center" },
    h("div", { class: "t" }, h("span", { style: `font-size:12px;font-weight:700;color:${col};text-transform:uppercase;letter-spacing:.04em` }, tag),
      h("b", { style: "white-space:normal" }, it.n), h("span", { class: "mut sm" }, `${it.s} · ${it.k} kcal · F ${it.p} · Sz ${it.c} · Zs ${it.f}`)),
    h("button", { class: "alt", style: "width:auto;margin:0;padding:8px 12px", "aria-label": "Hozzáadás", onclick: () => { const hr = new Date().getHours(); addPortion({ name: it.n, kcal: it.k, p: it.p, c: it.c, f: it.f, serving: it.s, brand: "Saját" }, 1, hr < 10 ? "b" : hr < 15 ? "l" : hr < 21 ? "d" : "s"); cheer("Hozzáadva ✓"); } }, "+"),
    h("button", { class: "x", "aria-label": "Másik ötlet", onclick: more }, "↻"));
}
document.addEventListener("gesturestart", e => e.preventDefault());
