# CrazyFitness (Kapi)

## Frissítés a GitHubon
1. Csomagold ki a zipet. A **config.js fájlt NE írd felül** (nincs a zipben).
2. Töltsd fel az összes kibontott fájlt a repóba, commit.
3. **Firebase → Firestore → Rules:** másold be a `firestore.rules` tartalmát, Publish.
4. iPhone-on a régi verziónál töröld a főképernyős ikont, nyisd meg Safariban, add hozzá újra.

## Adatforrások
- Burger King: burgerking.hu hivatalos tápérték-táblázat (2026.11.17.)
- KFC: kfc.hu hivatalos tápérték-táblázat PDF (2026.02.14.)
- Egyéb termékek: Open Food Facts

## Frissítés után (fontos)
A Firebase konzolban: Firestore Database → Rules → illeszd be a `firestore.rules` teljes tartalmát → Publish.
Ez kell a lépés-kulcs létrehozásához, a saját ételek mentéséhez és a barátokhoz (`public` gyűjtemény).
Ha az app „Nincs jogosultság” üzenetet ad, ez a lépés hiányzik.
