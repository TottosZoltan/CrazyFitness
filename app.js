import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, doc, collection, setDoc, addDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./config.js";

const $ = id => document.getElementById(id);
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-"); };
const fail = e => { $("msg").hidden = false; $("msg").textContent = "Hiba: " + (e.code || e.message); };

document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => {
  document.querySelectorAll("[data-tab]").forEach(s => s.hidden = s.dataset.tab !== b.dataset.go);
  document.querySelectorAll("[data-go]").forEach(x => x.classList.toggle("on", x === b));
});

async function start() {
  if (firebaseConfig.apiKey === "IDE") throw new Error("töltsd ki a config.js fájlt");
  const fb = initializeApp(firebaseConfig);
  const db = initializeFirestore(fb, { localCache: persistentLocalCache() });
  const { user } = await signInAnonymously(getAuth(fb));
  const me = doc(db, "users", user.uid);
  const save = data => setDoc(me, data, { merge: true }).catch(fail);

  let profile = {}, total = 0, day, stop = [];
  const dayRef = () => doc(me, "days", day);

  function showGoal() {
    const goal = profile.goal || 2000;
    $("goalBtn").textContent = `Cél: ${goal} kcal`;
    $("bar").value = Math.min(total / goal, 1);
  }

  // Éjfél után az új napra iratkozunk fel.
  function watchDay() {
    if (day === today()) return;
    day = today();
    stop.forEach(f => f());
    stop = [
      onSnapshot(collection(dayRef(), "foods"), snap => {
        total = 0;
        $("list").replaceChildren(...snap.docs.map(d => {
          const f = d.data();
          total += f.kcal;
          const li = document.createElement("li");
          const text = document.createElement("span");
          text.textContent = `${f.name}, ${f.grams} g: ${f.kcal} kcal`;
          const del = document.createElement("button");
          del.className = "alt";
          del.textContent = "✕";
          del.onclick = () => deleteDoc(d.ref).catch(fail);
          li.append(text, del);
          return li;
        }));
        $("kcal").textContent = total;
        showGoal();
      }, fail),
      onSnapshot(dayRef(), s => $("steps").textContent = s.data()?.steps ?? "–", fail)
    ];
  }

  function tick() {
    watchDay();
    const hours = profile.fastHours || 16;
    const ms = profile.fastStart ? Math.max(0, Date.now() - profile.fastStart) : 0;
    const s = Math.floor(ms / 1000);
    $("clock").textContent = [s / 3600, (s / 60) % 60, s % 60].map(n => String(Math.floor(n)).padStart(2, "0")).join(":");
    $("fbar").value = Math.min(ms / (hours * 3600000), 1);
    $("hours").value = hours;
    $("fstate").textContent = ms >= hours * 3600000 ? "Kész, szép munka!" : `cél: ${hours} óra`;
    $("fastBtn").textContent = profile.fastStart ? "Böjt vége" : "Böjt indítása";
  }

  onSnapshot(me, s => { profile = s.data() || {}; showGoal(); tick(); }, fail);
  setInterval(tick, 1000);

  const ask = (label, apply) => {
    const n = parseInt(prompt(label), 10);
    if (n >= 0) apply(n);
  };
  $("goalBtn").onclick = () => ask("Napi kalóriacél (kcal)", n => n && save({ goal: n }));
  $("stepBtn").onclick = () => ask("Mai lépésszám", n => setDoc(dayRef(), { steps: n }, { merge: true }).catch(fail));
  $("hours").onchange = e => save({ fastHours: Number(e.target.value) });
  $("fastBtn").onclick = () => save({ fastStart: profile.fastStart ? null : Date.now() });

  $("form").onsubmit = e => {
    e.preventDefault();
    watchDay();
    const grams = Number($("grams").value);
    addDoc(collection(dayRef(), "foods"), {
      name: $("name").value.trim(), grams,
      kcal: Math.round(Number($("per100").value) * grams / 100)
    }).catch(fail);
    e.target.reset();
  };

  $("msg").hidden = true;
  $("app").hidden = false;
}

let scanner;
async function stopScan() {
  const s = scanner;
  scanner = null;
  if (s) { await s.stop(); s.clear(); }
  $("scanBtn").textContent = "Vonalkód beolvasása";
}

$("scanBtn").onclick = async () => {
  if (scanner) return stopScan();
  try {
    scanner = new Html5Qrcode("reader");
    $("scanBtn").textContent = "Mégse";
    await scanner.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 250, height: 150 } }, async code => {
      if (!scanner || !/^\d{8,14}$/.test(code)) return;
      await stopScan();
      lookup(code);
    });
  } catch {
    scanner = null;
    $("scanBtn").textContent = "Vonalkód beolvasása";
    alert("A kamera nem elérhető. Engedélyezd, vagy írd be kézzel.");
  }
};

async function lookup(code) {
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_hu,nutriments`);
    if (!res.ok && res.status !== 404) throw new Error();
    const p = (await res.json()).product;
    if (!p) return alert("Nincs az adatbázisban, írd be kézzel.");
    $("name").value = p.product_name_hu || p.product_name || "";
    const kcal = p.nutriments?.["energy-kcal_100g"];
    $("per100").value = kcal ?? "";
    if (kcal == null) alert("Nincs kalóriaadat, nézd meg a csomagoláson.");
    else $("grams").focus();
  } catch {
    alert("Hálózati hiba, írd be kézzel.");
  }
}

start().catch(fail);
