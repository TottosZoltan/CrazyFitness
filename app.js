import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, updateProfile, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, doc, collection, setDoc, addDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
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
const dayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const r1 = n => Math.round(n * 10) / 10;
const num = v => { const n = parseFloat(String(v).replace(",", ".")); return Number.isFinite(n) ? n : NaN; };

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.hidden = true, 3500);
}
const fail = e => { console.error(e); toast("Hiba: " + (e.code || e.message || e)); };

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
    setProfile: o => setDoc(me, o, { merge: true }),
    setDay: (d, o) => setDoc(dr(d), o, { merge: true }),
    addFood: (d, f) => addDoc(collection(dr(d), "foods"), f),
    delFood: (d, id) => deleteDoc(doc(dr(d), "foods", id))
  };
}

function localStore() {
  const K = "cf_local";
  const read = () => { try { return JSON.parse(localStorage.getItem(K)) || { profile: {}, days: {} }; } catch { return { profile: {}, days: {} }; } };
  const subs = new Set();
  const write = x => { try { localStorage.setItem(K, JSON.stringify(x)); } catch (e) { fail(e); } subs.forEach(f => f()); };
  const watch = fn => { subs.add(fn); queueMicrotask(fn); return () => subs.delete(fn); };
  const day = (x, d) => (x.days[d] ??= { day: {}, foods: [] });
  return {
    kind: "local",
    profile: cb => watch(() => cb(read().profile)),
    foods: (d, cb) => watch(() => cb(read().days[d]?.foods || [])),
    dayDoc: (d, cb) => watch(() => cb(read().days[d]?.day || {})),
    setProfile: async o => { const x = read(); x.profile = { ...x.profile, ...o }; write(x); },
    setDay: async (d, o) => { const x = read(); const e = day(x, d); e.day = { ...e.day, ...o }; write(x); },
    addFood: async (d, f) => { const x = read(); day(x, d).foods.push({ id: Date.now() + "" + Math.random(), ...f }); write(x); },
    delFood: async (d, id) => { const x = read(); const e = day(x, d); e.foods = e.foods.filter(f => f.id !== id); write(x); }
  };
}

/* ---------- állapot ---------- */
let store = null, current = null, ready = false;
let subs = [], daySubs = [], boundDay = null, pending = new Set();
const S = { profile: {}, foods: [], day: {} };

function loaded(key) {
  pending.delete(key);
  if (!pending.size) $("app").classList.remove("loading");
}
function teardown() {
  subs.forEach(f => f()); daySubs.forEach(f => f());
  subs = []; daySubs = []; boundDay = null;
}

function bindDay() {
  const d = dayKey();
  if (d === boundDay || !store) return;
  boundDay = d;
  daySubs.forEach(f => f());
  daySubs = [
    store.foods(d, list => { S.foods = list.sort((a, b) => (a.at || 0) - (b.at || 0)); renderToday(); renderFoods(); loaded("f"); }),
    store.dayDoc(d, x => { S.day = x; renderToday(); loaded("d"); })
  ];
}

function startApp(st) {
  store = st;
  $("auth").hidden = true; $("app").hidden = false;
  $("app").classList.add("loading");
  pending = new Set(["p", "f", "d"]);
  S.profile = {}; S.foods = []; S.day = {};
  subs = [st.profile(p => { S.profile = p; renderAll(); loaded("p"); })];
  bindDay();
  renderAll();
  setTimeout(() => $("app").classList.remove("loading"), 5000); // biztonsági tartalék
}

function route() {
  teardown(); store = null;
  if (current) return startApp(cloudStore(current));
  if (localStorage.getItem("cf_guest") === "1") return startApp(localStore());
  $("app").hidden = true; $("auth").hidden = false;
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
  const ok = await confirmDialog("Ha ezt választod, nem menti a felhőbe az adataid, folytatod?", "Igen", "Nem");
  if (!ok) return;
  localStorage.setItem("cf_guest", "1");
  route();
};

/* ---------- fülek ---------- */
const titles = {};
document.querySelectorAll("#nav [data-go]").forEach(b => b.onclick = () => {
  document.querySelectorAll("[data-tab]").forEach(s => s.hidden = s.dataset.tab !== b.dataset.go);
  document.querySelectorAll("#nav [data-go]").forEach(x => x.classList.toggle("on", x === b));
  scrollTo(0, 0);
});

/* ---------- Ma ---------- */
const C = 326.7;
const goal = () => S.profile.goal || 2000;
const sum = k => S.foods.reduce((a, f) => a + (f[k] || 0), 0);

function renderToday() {
  const kcal = Math.round(sum("kcal")), g = goal();
  $("kcal").textContent = kcal;
  $("kRing").style.strokeDashoffset = C * (1 - Math.min(kcal / g, 1));
  $("kLeft").textContent = kcal <= g ? `még ${g - kcal} kcal` : `${kcal - g} kcal felett`;
  const p = sum("p"), c = sum("c"), f = sum("f"), t = p + c + f || 1;
  $("mp").textContent = Math.round(p) + " g"; $("bp").style.width = (p / t * 100) + "%";
  $("mc").textContent = Math.round(c) + " g"; $("bc").style.width = (c / t * 100) + "%";
  $("mf").textContent = Math.round(f) + " g"; $("bf").style.width = (f / t * 100) + "%";
  $("steps").textContent = S.day.steps ?? "–";
}
$("stepBtn").onclick = () => numberSheet("Mai lépésszám", S.day.steps ?? "", n => store.setDay(dayKey(), { steps: Math.round(n) }).catch(fail));

function numberSheet(title, value, onSave, min = 0) {
  const inp = h("input", { type: "number", inputmode: "numeric", value: String(value), min: String(min) });
  openSheet(h("div", {}, h("h2", {}, title), inp,
    h("button", { onclick: () => { const n = num(inp.value); if (n >= min) { onSave(n); closeSheet(); } } }, "Mentés")));
  setTimeout(() => inp.focus(), 50);
}

/* ---------- Étel: lista ---------- */
function renderFoods() {
  const ul = $("foodList");
  if (!S.foods.length) return ul.replaceChildren(h("li", { class: "empty mut" }, "Ma még nem ettél semmit"));
  ul.replaceChildren(...S.foods.map(f => h("li", {},
    h("div", { class: "t" }, h("b", {}, f.name), h("span", { class: "mut sm" }, `${f.grams} g`)),
    h("span", { class: "k" }, `${f.kcal} kcal`),
    h("button", { class: "x", "aria-label": "Törlés", onclick: () => store.delFood(dayKey(), f.id).catch(fail) }, "✕"))));
}

function addFood(p, grams) {
  bindDay();
  const k = grams / 100;
  return store.addFood(dayKey(), {
    name: p.name, grams, at: Date.now(),
    kcal: Math.round(p.kcal * k), p: r1((p.p || 0) * k), c: r1((p.c || 0) * k), f: r1((p.f || 0) * k)
  }).catch(fail);
}

/* ---------- Étel: kereső ---------- */
document.querySelectorAll("[data-fm]").forEach(b => b.onclick = () => {
  document.querySelectorAll("[data-fm]").forEach(x => x.classList.toggle("on", x === b));
  $("fSearch").hidden = b.dataset.fm !== "search";
  $("fManual").hidden = b.dataset.fm !== "manual";
});

const BRANDS = ["Pick", "Univer", "Gyermelyi", "Sió", "Szerencsi", "Győri Édes", "Boci", "Mizo", "Pölöskei", "Hajdú", "Szentkirályi", "Kométa", "Stühmer", "Sága", "Piros Arany", "Eroszta", "Nagymama", "Vitalia"];
let brand = "", onlyHu = false, searchCtl = null, searchTimer;

function renderChips() {
  $("chips").replaceChildren(
    h("button", { class: "chip" + (onlyHu ? " on" : ""), onclick: () => { onlyHu = !onlyHu; renderChips(); runSearch(); } }, "🇭🇺 Magyar termékek"),
    ...BRANDS.map(b => h("button", { class: "chip" + (brand === b ? " on" : ""), onclick: () => { brand = brand === b ? "" : b; renderChips(); runSearch(); } }, b)));
}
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
  const p = new URLSearchParams({ search_simple: 1, action: "process", json: 1, page_size: 30, sort_by: "unique_scans_n", fields: "code,product_name,product_name_hu,brands,nutriments" });
  if (q) p.set("search_terms", q);
  let i = 0;
  if (onlyHu) { p.set(`tagtype_${i}`, "countries"); p.set(`tag_contains_${i}`, "contains"); p.set(`tag_${i}`, "hungary"); i++; }
  if (brand) { p.set(`tagtype_${i}`, "brands"); p.set(`tag_contains_${i}`, "contains"); p.set(`tag_${i}`, brand); }
  const r = await fetch("https://world.openfoodfacts.org/cgi/search.pl?" + p, { signal });
  if (!r.ok) throw new Error("HTTP " + r.status);
  return ((await r.json()).products || []).map(normalize).filter(Boolean);
}

function runSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(doSearch, 350);
}
async function doSearch() {
  const q = $("q").value.trim(), box = $("results");
  searchCtl?.abort();
  if (q.length < 2 && !brand && !onlyHu) return box.replaceChildren();
  searchCtl = new AbortController();
  box.replaceChildren(...[0, 1, 2, 3].map(() => h("div", { class: "sk-row", style: "height:52px;border-radius:14px;margin:8px 0;background:var(--skel)" })));
  try {
    const list = await searchOFF(q, searchCtl.signal);
    if (!list.length) return box.replaceChildren(h("div", { class: "empty mut" }, "Nincs találat. Próbáld másképp, vagy add hozzá kézzel."));
    box.replaceChildren(h("ul", { class: "list" }, ...list.map(p => h("li", { onclick: () => productSheet(p), style: "cursor:pointer" },
      h("div", { class: "t" }, h("b", {}, p.name), h("span", { class: "mut sm" }, p.brand || " ")),
      h("span", { class: "k" }, `${Math.round(p.kcal)} kcal`), h("span", { class: "mut sm" }, "/100 g")))));
  } catch (e) {
    if (e.name === "AbortError") return;
    box.replaceChildren(h("div", { class: "empty mut" }, "Nem sikerült a keresés (hálózat vagy az adatbázis lassú). ",
      h("button", { class: "alt", onclick: doSearch }, "Újra")));
  }
}
$("q").oninput = runSearch;

function productSheet(p) {
  const grams = h("input", { type: "number", inputmode: "numeric", value: "100", min: "1" });
  const info = h("div", { class: "mut sm c" });
  const upd = () => {
    const g = num(grams.value) || 0, k = g / 100;
    info.textContent = `${Math.round(p.kcal * k)} kcal · F ${r1(p.p * k)} g · Sz ${r1(p.c * k)} g · Zs ${r1(p.f * k)} g`;
  };
  grams.oninput = upd; upd();
  openSheet(h("div", {}, h("h2", {}, p.name), h("div", { class: "mut sm" }, `${p.brand ? p.brand + " · " : ""}${Math.round(p.kcal)} kcal / 100 g`),
    h("div", { class: "mut", style: "margin-top:12px" }, "Mennyiség (g)"), grams, info,
    h("button", { onclick: async () => { const g = num(grams.value); if (!(g > 0)) return; await addFood(p, g); closeSheet(); toast("Hozzáadva ✓"); } }, "Hozzáadás")));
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
    if (!p) return toast("Nincs az adatbázisban vagy nincs kalóriaadat. Add hozzá kézzel.");
    productSheet(p);
  } catch { toast("Hálózati hiba."); }
}

/* kézi hozzáadás */
$("fManual").onsubmit = async e => {
  e.preventDefault();
  const name = $("mName").value.trim(), kcal = num($("mKcal").value), g = num($("mGrams").value);
  if (!name || !(kcal >= 0) || !(g > 0)) return toast("Töltsd ki a nevet, a kalóriát és a mennyiséget.");
  await addFood({ name, kcal, p: num($("mP").value) || 0, c: num($("mC").value) || 0, f: num($("mF").value) || 0 }, g);
  e.target.reset(); toast("Hozzáadva ✓");
};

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
}
$("fastBtn").onclick = async () => {
  const st = S.profile.fastStart;
  if (st && Date.now() - st < (S.profile.fastHours || 16) * 36e5) {
    if (!await confirmDialog("A böjt célját még nem érted el. Biztosan befejezed?", "Befejezem", "Folytatom")) return;
  }
  store.setProfile({ fastStart: st ? null : Date.now() }).catch(fail);
};

/* ---------- Profil ---------- */
function renderProfile() {
  const u = store?.user;
  const name = u?.displayName || (u ? u.email : "Vendég");
  $("avatar").textContent = (name || "?").trim()[0]?.toUpperCase() || "?";
  $("pName").textContent = u?.displayName || (u ? "Profilom" : "Vendég mód");
  $("pSub").textContent = u ? u.email : "Az adatok csak ezen a telefonon vannak, nincsenek felhőbe mentve.";
  $("goalVal").textContent = goal() + " kcal";
  $("pActions").replaceChildren(u
    ? h("button", { class: "alt", onclick: () => signOut(auth).catch(fail) }, "Kijelentkezés")
    : h("div", {}, h("button", { onclick: () => { localStorage.removeItem("cf_guest"); route(); } }, "Profil létrehozása / belépés"),
        h("p", { class: "mut sm c" }, "A vendég módban rögzített adatok nem kerülnek át az új profilba.")));
}
$("goalBtn").onclick = () => numberSheet("Napi kalóriacél (kcal)", goal(), n => n > 0 && store.setProfile({ goal: Math.round(n) }).catch(fail), 1);

/* ---------- közös ---------- */
function renderAll() { renderToday(); renderFoods(); renderPlans(); renderFast(); renderProfile(); }
setInterval(() => { bindDay(); renderFast(); }, 1000);
