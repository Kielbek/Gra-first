# Wirusik — prototyp

Grywalny prototyp w przeglądarce (HTML5 Canvas, czysty JS, bez zależności). Styl: pixel-art — gra rysuje do bufora 130×282 px i skaluje go bez wygładzania; własny font 3×5 z polskimi znakami, ręcznie rysowane ikony 12×12, ograniczona paleta, dithering zamiast rozmytych poświat. Projekt gry: `../docs/GDD-Wirusik.md`.

**Uruchomienie:** otwórz `index.html` w przeglądarce (najlepiej w widoku telefonu w narzędziach deweloperskich) albo na telefonie.

**Sterowanie:** dotknij sąsiedni kafelek (8 kierunków) albo przesuń palcem. Na klawiaturze: strzałki/WASD oraz Q/E/Z/C na ukos. P/Esc to pauza.

**Co już działa:**
- plansza 4×6, cykl życia kafelka (infekcja, ładowanie, obrót do nowej ikony)
- kafelki: Bateria, Aparat, Muzyka, Powiadomienie, Wi-Fi, Aktualizacja/Skaner, Kosz, zablokowane
- bajty (zwykłe i złote), combo do ×10, 3 rdzenie, nietykalność po trafieniu
- Antywirus: zapowiedź (znaczniki i linia), potem wiązka; skany poziome, pionowe, podwójne, ukośne, krzyż, seria, namierzanie, pełny skan; okienka „Błąd systemu”
- 5 faz trudności; HUD z paskiem skanu; dock z aktywnymi efektami
- ekrany: start z żywą planszą, pauza, „Drugie życie” (udawana reklama), koniec gry, ulepszenia (zapis w localStorage)
- dźwięki syntezowane w WebAudio, wibracje

**Jeszcze nie ma:** skórek, motywów, ustawień, muzyki w tle.
