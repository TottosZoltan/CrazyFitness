# CrazyFitness (webapp)

## 1. Firebase (Windows, böngészőben)
1. https://console.firebase.google.com → új projekt.
2. Authentication → Sign-in method → **Anonymous** bekapcsolása.
3. Firestore Database → létrehozás. A Rules fülre másold be a `firestore.rules` tartalmát → Publish.
4. Project settings → Your apps → **Web** (`</>`) → regisztrálás. A kapott `firebaseConfig`
   értékeit írd be a `config.js` fájlba (az `export` maradjon).

## 2. GitHub
1. https://github.com/new → név: `crazyfitness`, **Public** (ingyenes fiókon a Pages ehhez kell).
2. "uploading an existing file" → húzd be az összes fájlt → Commit changes.
3. Settings → Pages → Source: **Deploy from a branch**, `main`, `/ (root)` → Save.
4. Pár perc múlva él: `https://FELHASZNALONEV.github.io/crazyfitness/`

## 3. iPhone
Safari → nyisd meg a címet → Megosztás → **Főképernyőhöz adás**. Mindig erről az ikonról használd
(a Safari-lap és az ikon külön adatot tárolhat).

## Jó tudni
- Webapp nem olvashatja az iPhone lépésszámlálóját: a lépést az Egészség appból kézzel kell beírni.
- Névtelen belépés: ha törlöd az appot vagy az adatait, a korábbi bejegyzések nem érhetők el.
- A Firebase webes `apiKey` nem titok; az adatokat a `firestore.rules` védi.
