# WIRUSIK — Game Design Document

> **Wersja:** 1.0 · **Platforma:** iOS / Android, orientacja pionowa (portrait) · **Gatunek:** arcade / zręcznościowa „survival-score-attack” · **Sesja:** 1–4 minuty · **Grupa docelowa:** gracze casualowi i mid-core, 12+

---

## Spis treści

0. [Karta gry (High Concept)](#0-karta-gry-high-concept)
1. [Wygląd ekranu, klimat i świat gry](#1-wygląd-ekranu-klimat-i-świat-gry)
2. [Bohater „Wirusik” i jego animacje](#2-bohater-wirusik-i-jego-animacje)
3. [Sterowanie i pętla rozgrywki](#3-sterowanie-i-pętla-rozgrywki)
4. [Plansza, ikony aplikacji i rodzaje pól](#4-plansza-ikony-aplikacji-i-rodzaje-pól)
5. [Przeciwnik „Antywirus” i ewolucja trudności](#5-przeciwnik-antywirus-i-ewolucja-trudności)
6. [Punktacja, combo, życia i waluta](#6-punktacja-combo-życia-i-waluta)
7. [Ekrany gry](#7-ekrany-gry)
8. [Ulepszenia](#8-ulepszenia)
9. [Skórki Wirusika i motywy pulpitu](#9-skórki-wirusika-i-motywy-pulpitu)
10. [Dźwięk i muzyka](#10-dźwięk-i-muzyka)
11. [Haptyka (wibracje)](#11-haptyka-wibracje)
12. [Ustawienia i dostępność](#12-ustawienia-i-dostępność)
13. [Przykładowa minuta rozgrywki](#13-przykładowa-minuta-rozgrywki)
14. [Tabele balansu (wartości startowe)](#14-tabele-balansu-wartości-startowe)

---

## 0. Karta gry (High Concept)

**Jednym zdaniem:** Jesteś małym, psotnym wirusem, który skacze po ikonach aplikacji na ekranie głównym smartfona, zbiera bajty, odpala efekty aplikacji i ucieka przed coraz sprytniejszym Antywirusem tnącym ekran laserowymi skanami.

**Filary doświadczenia:**

| Filar | Co to znaczy w praktyce |
|---|---|
| **Psota, nie zagłada** | Wirusik jest uroczy i bezczelny, nie groźny. Infekcja kafelka to „naklejka”, nie zniszczenie. Ton: zabawa, figle, mrugnięcie okiem. |
| **Czytelność ponad wszystko** | Każde zagrożenie jest zapowiedziane (telegrafowane) wizualnie, dźwiękowo i haptycznie. Śmierć zawsze jest „moją winą”, nigdy niesprawiedliwa. |
| **Soczystość (juice)** | Każdy skok, każdy bajt i każdy efekt ma natychmiastową, przesadzoną reakcję: sprężystość, glitch, poświata, dźwięk, wibracja. |
| **Jedna ręka, jeden kciuk** | Gra w całości obsługiwana kciukiem w pionie, w kolejce, w autobusie, na kanapie. |
| **„Jeszcze jedna runda”** | Krótkie sesje, natychmiastowy restart, stały postęp w sklepie. |

**Rdzeń pętli (core loop):**
Skacz po kafelkach → aktywuj efekty aplikacji → zbieraj bajty i buduj combo → unikaj skanów Antywirusa → zgiń → wydaj bajty na ulepszenia/skórki → zagraj ponownie (lepiej).

---

## 1. Wygląd ekranu, klimat i świat gry

### 1.1 Koncepcja świata

Akcja dzieje się **wewnątrz ekranu głównego smartfona** — w „cyfrowej przestrzeni” za szybą. Gracz patrzy na telefon, który pokazuje… telefon: ramka gry imituje obudowę smartfona z zaokrąglonymi rogami (promień ok. 6% szerokości ekranu) i delikatnym, ciemnym bezelem z cienką, cyjanową krawędzią świetlną (1 px, krycie 25%). Całość sprawia wrażenie, jakbyśmy zajrzeli „pod szkło” ekranu.

### 1.2 Paleta barw

| Rola | Kolor | HEX (propozycja) | Gdzie używany |
|---|---|---|---|
| Tło pulpitu | Głęboki grafit | `#0D1117` | Główne tło planszy |
| Tło warstwy 2 | Ciemny granat | `#161B22` | Kafelki w spoczynku, panele UI |
| Bohater / akcent główny | Neonowy cyjan | `#00F0FF` | Wirusik, ślad pikseli, aktywne podświetlenie, bajty |
| Akcent 2 | Neonowy fiolet | `#B14CFF` | Muzyka, combo, glitch, przyciski drugorzędne |
| Akcent 3 | Elektryczna żółć | `#FFE14D` | Powiadomienia, złote bajty, napisy bonusowe |
| Akcent 4 | Neonowa zieleń | `#39FF88` | Bateria, tarcza, sukces |
| Akcent 5 | Jasny błękit | `#7CC8FF` | Aparat, flesz, Wi-Fi |
| Ostrzeżenie | Pomarańcz | `#FF9A1F` | Wskaźnik skanu (faza 2), kafelek Aktualizacji |
| Alarm | Czerwień alarmowa | `#FF2D55` | Antywirus, wiązki, linie ostrzegawcze, utrata życia |
| Tekst główny | Złamana biel | `#E6EDF3` | Teksty UI |
| Tekst pomocniczy | Szarość | `#8B949E` | Etykiety, opisy |

**Zasada kolorystyczna:** czerwień jest **zarezerwowana wyłącznie dla zagrożeń**. Gracz od pierwszych sekund uczy się: czerwone = uciekaj. Żaden bonus nie używa czerwieni jako koloru dominującego (wyjątek: mała czerwona kropka na dzwonku Powiadomienia — celowo mała i jasna, nigdy pulsująca jak alarm).

### 1.3 Warstwy tła (od najgłębszej)

1. **Pulpit** — jednolity `#0D1117` z bardzo delikatną winietą (ciemniejsze rogi, -8% jasności).
2. **Siatka** — cienkie linie (1 px, cyjan, krycie 6%) w rastrze ok. 32 px. Siatka **powoli dryfuje** po przekątnej (w górę-prawo), ok. 4 px/s, w pętli bez szwu. Co kilkanaście sekund przez siatkę przepływa jaśniejsza „fala danych” — pozioma smuga (krycie 12%), która przesuwa się od dołu do góry w ok. 2 s.
3. **Zakłócenia sygnału** — co 6–12 s (losowo) na 80–150 ms pojawia się subtelny glitch tła: jedna–trzy cienkie poziome paski przesunięte o 2–6 px w bok, z lekkim rozszczepieniem RGB. Nie dotyczy to kafelków ani bohatera — tylko tła, żeby nie zaburzać czytelności.
4. **Pył cyfrowy** — 15–25 drobnych, kwadratowych „pikseli” (2–3 px) unoszących się powoli w górę, krycie 10–20%, w kolorach akcentów. Daje głębię i wrażenie „żywego” wnętrza.
5. **Poświata (glow)** — każdy aktywny element (Wirusik, aktywny kafelek, bajt, wiązka) ma miękką, rozmytą poświatę w swoim kolorze (promień 8–24 px, krycie 30–60%). Elementy nieaktywne nie świecą — **światło = znaczenie**.
6. **Scanline (opcjonalnie, w ustawieniach)** — bardzo delikatne linie CRT co 3 px, krycie 3%.

### 1.4 Górny pasek telefonu (Status Bar / HUD)

Wysokość: ok. 6% wysokości ekranu, poniżej systemowego notcha/wyspy (bezpieczny obszar). Tło: półprzezroczysty `#0D1117` (krycie 85%) z cienką dolną linią cyjanu (krycie 20%).

**Lewa strona — zegar i bateria:**
- **Zegar** pokazuje **czas trwania rundy** w formacie `MM:SS` (stylizowany na zegar telefonu), krój monospace pixel/terminal, kolor `#E6EDF3`.
- **Efekt drżenia cyfr:** co 2–4 s jedna losowa cyfra na 60–100 ms „glitchuje” — przesuwa się o 1–2 px, zmienia na losowy znak (`#`, `0`, `7`, `%`) i wraca. Gdy skan jest blisko (faza czerwona), drżenie przyspiesza do ok. 3 razy na sekundę.
- **Ikona baterii** obok zegara — to zabawna, „fabularna” bateria telefonu. Pokazuje **stan tarczy z kafelka Baterii**: pusta (szary kontur) gdy brak tarczy, napełniona na zielono i ubywająca w czasie, gdy tarcza jest aktywna. Gdy tarcza zaraz zniknie (ostatnia sekunda), bateria miga.

**Środek — bajty i combo:**
- **Licznik bajtów** — duża liczba (największy tekst HUD), np. `1 284 B`, kolor cyjan z poświatą. Przy każdym przyroście liczba **„podskakuje”** (skala 1.0 → 1.15 → 1.0 w 150 ms), a nowe cyfry „przewijają się” jak licznik mechaniczny (roll-up, 200–400 ms).
- **Mnożnik combo** — tuż pod lub obok, mniejszy: `×2`, `×3`… w fiolecie. Dookoła mnożnika cienki **pierścień czasu combo** — okrąg, który się opróżnia, pokazując ile czasu zostało do wygaśnięcia combo. Przy `×5` i wyżej mnożnik dostaje żółtą obwódkę i delikatne iskry; przy `×10` (maksimum) — tęczowy glitch.
- Gdy combo wygasa, mnożnik „pęka” na piksele, które opadają i znikają (300 ms), z cichym, opadającym dźwiękiem.

**Prawa strona — życia i dźwięk:**
- **Życia (rdzenie)** — 3 małe ikony w kształcie **pikselowych serc-rdzeni** (serce z obwodem drukowanym w środku), kolor cyjan. Utracone życie: ikona pęka, rozsypuje się na czerwone piksele, zostaje szary pusty kontur.
- Przy ostatnim życiu pozostały rdzeń **powoli pulsuje na czerwono** (bicie serca co ok. 1 s), co subtelnie podnosi napięcie.
- **Ikona dźwięku** — głośniczek; tap przełącza: dźwięk włączony / tylko muzyka wyłączona / całkowite wyciszenie. Długie przytrzymanie otwiera pauzę.

### 1.5 Wskaźnik nadchodzącego skanu Antywirusa

Bezpośrednio pod paskiem statusu, na całą szerokość, **pozioma belka postępu** (wys. ok. 6–8 px, zaokrąglone końce), podpisana małą ikonką oka skanera po lewej.

| Faza | Wypełnienie | Kolor | Zachowanie | Dźwięk |
|---|---|---|---|---|
| **Spokój** | 0–60% | Neutralny szary-błękit `#3A4A5C` | Wypełnia się płynnie, bez animacji | brak |
| **Ostrzeżenie** | 60–85% | Pomarańcz `#FF9A1F` | Delikatny połysk przesuwający się po belce, ikona oka otwiera się do połowy | cichy, niski „tik” co 1 s |
| **Alarm** | 85–100% | Pulsująca czerwień `#FF2D55` | Belka pulsuje (krycie 60↔100%, ok. 3 Hz), ikona oka w pełni otwarta i czerwona, lekkie drgania belki (±1 px) | szybsze „tik-tik-tik”, rosnąca wysokość tonu |
| **Atak** | 100% | Czerwień, błysk | Belka rozbłyska na biało na 80 ms, następnie pojawia się linia ostrzegawcza na planszy (patrz rozdz. 5), belka resetuje się do 0 | „alarmowy” akord |

Pasek reaguje na mechaniki: kafelek **Aktualizacji** skokowo dopełnia belkę (widoczny „skok” z błyskiem pomarańczu), **Aparat** cofa belkę/zatrzymuje ją na czas ogłuszenia (belka zamraża się i pokrywa „szronem” jasnego błękitu).

---

## 2. Bohater „Wirusik” i jego animacje

### 2.1 Wygląd

- **Forma:** mała, miękka, galaretowata kulka (proporcje ok. 1 : 0.92 — minimalnie szersza niż wyższa), rozmiar ok. **55% szerokości kafelka**, tak by zawsze był wyraźnie widoczny „na” ikonie.
- **Kolor:** neonowy cyjan `#00F0FF` z jaśniejszym rdzeniem (prawie biały środek) i ciemniejszą, półprzezroczystą krawędzią — jak żelek podświetlony od środka.
- **Wypustki:** 5–6 krótkich, zaokrąglonych „kolców” (jak u stylizowanego wirusa), które **falują** niezależnie, z przesunięciem fazy, jakby stworek oddychał. Kolce mają jaśniejsze końcówki.
- **Oczy:** dwa **duże, owalne oczy** (razem ok. 45% powierzchni twarzy), białe białka, czarne źrenice z dwoma białymi refleksami. Oczy mrugają co 3–6 s (losowo), czasem podwójnie.
- **Buzia:** mała, zmienna — kreska, uśmieszek, „o”, wystawiony język (przy psocie).
- **Poświata:** cyjanowa aura (promień ok. 30% rozmiaru ciała), lekko pulsująca w rytm „oddechu” (ok. 0.5 Hz).

### 2.2 Oczy — osobowość i informacja

Oczy to **najważniejsze narzędzie komunikacji** bohatera:

| Sytuacja | Zachowanie oczu |
|---|---|
| Bezczynność | Rozglądają się leniwie, czasem patrzą „na gracza” (prosto w ekran) i mrugają |
| Wybór celu / ruch | Źrenice przesuwają się **w kierunku skoku** na ok. 100 ms przed wybiciem |
| Antywirus aktywny | Źrenice **śledzą drona skanera** — gracz zawsze widzi „gdzie on jest” również przez spojrzenie bohatera |
| Linia ostrzegawcza | Oczy rozszerzają się (skala 1.3), źrenice się zwężają — przestrach |
| Tarcza aktywna | Oczy zmrużone w pewnym siebie uśmiechu, „cwaniackie” brwi |
| Zebranie bonusu | Oczy zamieniają się na 300 ms w **gwiazdki / pikselowe serduszka** |
| Spowolnienie (Kosz) | Oczy półprzymknięte, senne, z „zawieszonym” spinnerem ładowania nad głową |
| Trafienie | Oczy w kształcie „X X” na 400 ms, potem mruganie i otrząśnięcie |
| Ostatnie życie | Ślad potu (mała pikselowa kropla) co kilka sekund |

### 2.3 Cykl animacji skoku

Skok trwa domyślnie **ok. 180–220 ms** (szybki i responsywny), w czasie przyspieszenia ok. 130 ms, w spowolnieniu ok. 350 ms.

1. **Przyczajenie (anticipation, 40 ms):** ciało ściska się pionowo (skala 1.15 × 0.85), kolce przylegają, oczy patrzą w kierunku celu.
2. **Wybicie:** krótki błysk pod bohaterem (mały pierścień cyjanu na kafelku startowym), dźwięk „bloop”.
3. **Lot:** ciało **wydłuża się w kierunku ruchu** (skala 0.8 × 1.25 wzdłuż osi lotu), kolce odchylają się do tyłu. Tor lotu to delikatny łuk (w widoku z góry — lekkie powiększenie bohatera w połowie lotu o 10–15%, sugerujące wysokość, plus cień pod spodem, który się zmniejsza i powiększa).
4. **Ślad pikseli:** za bohaterem zostaje **smuga 6–10 kwadratowych pikseli** w cyjanie (przy przyspieszeniu w fiolecie), które zmniejszają się i zanikają w ciągu 250–400 ms. Część pikseli lekko „spada” w dół, jak okruszki.
5. **Lądowanie (squash, 60 ms):** ciało **rozpłaszcza się** (skala 1.3 × 0.7), od miejsca lądowania rozchodzi się mała fala/pierścień w kolorze kafelka, kolce sprężynują.
6. **Powrót (stretch & settle, 120 ms):** 2–3 tłumione oscylacje sprężyny (1.3×0.7 → 0.9×1.1 → 1.05×0.95 → 1.0), jak galaretka.

### 2.4 Efekt „glitcha” (po bonusie lub trafieniu)

- **Rozwarstwienie barw (chromatic aberration):** obraz bohatera rozdziela się na trzy kopie — czerwoną, zieloną i niebieską — przesunięte o 3–6 px w różnych kierunkach, na 120–200 ms.
- **Przesunięcie pikseli:** sylwetkę tną 2–4 poziome paski, które przesuwają się w bok o 4–10 px i wracają.
- **Mikro-drżenie ekranu:** cała plansza drży (amplituda 2–4 px przy bonusie, 6–10 px przy trafieniu, czas 100–250 ms, szybko wygasające).
- **Różnica bonus vs trafienie:**
  - *Bonus:* glitch w kolorze bonusu (np. zielony dla Baterii), krótki, „radosny”, bez spowolnienia czasu.
  - *Trafienie:* glitch czerwony, intensywniejszy, z **hit-stopem** (zatrzymanie gry na 80 ms), krótkim błyskiem czerwonej winiety na krawędziach ekranu i chwilowym desaturowaniem tła.

### 2.5 Napisy wyskakujące nad bohaterem (floating text)

- **Styl:** gruby, pikselowy/terminalowy krój, obrys 2 px w kolorze `#0D1117`, poświata w kolorze akcji. Pojawiają się nad bohaterem, **podskakują** (skala 0 → 1.3 → 1.0 w 150 ms), unoszą się ok. 40–60 px w górę i znikają w ciągu 700–900 ms.
- **Krótkie, max 1–2 słowa,** zawsze WIELKIMI LITERAMI dla komunikatów, liczby z plusem dla punktów.
- **Kolejkowanie:** jeśli kilka napisów pojawia się naraz, układają się w małą kolumnę (nowsze niżej), aby się nie nakładać. Napisy liczbowe łączą się w ciągu 300 ms (np. trzy „+10” zamieniają się w jedno „+30”).

| Napis | Kolor | Kiedy |
|---|---|---|
| `+10`, `+20`… | Cyjan | Zebranie bajtu / infekcja kafelka |
| `+50` | Żółty | Złoty bajt, bonus specjalny |
| `+250 RYZYKO!` | Pomarańcz | Szybkie przejście przez kafelek Aktualizacji |
| `TARCZA!` | Zielony | Bateria |
| `FLESZ!` | Jasny błękit | Aparat |
| `PRZYŚPIESZENIE!` | Fiolet | Muzyka |
| `PING!` / `+COMBO` | Żółty | Powiadomienie |
| `MAGNES!` | Błękit | Wi-Fi |
| `SPOWOLNIENIE!` | Szary z niebieskawą poświatą, lekko „rozmyty” | Kosz |
| `UNIK!` | Biały | Wiązka minęła bohatera o włos (≤ ½ kafelka) — bonus +20 |
| `COMBO ×5!` | Fiolet/żółty | Osiągnięcie progu combo |
| `BLOK!` | Zielony | Tarcza zablokowała trafienie |
| `AŁA!` | Czerwony | Utrata życia |

---

## 3. Sterowanie i pętla rozgrywki

### 3.1 Sterowanie

- **Podstawowe: TAP na kafelek.** Wirusik skacze na wskazany kafelek, jeśli jest w zasięgu skoku (domyślnie: **sąsiedni kafelek w 8 kierunkach** — także na ukos).
- **Alternatywne: SWIPE** w jednym z 8 kierunków w dowolnym miejscu ekranu — skok o jedno pole w tym kierunku (wygodne przy grze jedną ręką; włączane w ustawieniach, domyślnie oba sposoby aktywne).
- **Kolejkowanie ruchu:** jeśli gracz tapnie w trakcie skoku, następny skok zostaje zbuforowany (max 1 ruch w kolejce), co daje płynne łańcuchy.
- **Podgląd zasięgu:** kafelki osiągalne mają cienką, jasną obwódkę (krycie 30%). Kafelek pod palcem przy tapnięciu rozbłyskuje na 80 ms.
- **Próba skoku poza zasięg:** Wirusik robi „nie” — krótkie potrząśnięcie, mini-dźwięk „bonk”, kafelek docelowy miga szaro.

### 3.2 Pętla jednej rundy

1. Runda startuje: Wirusik „wpełza” na środkowy kafelek dolnej części planszy (wychodzi z małego pikselowego portalu).
2. Gracz skacze po kafelkach. **Każde wskoczenie na aktywny kafelek** = infekcja (punkty) + efekt aplikacji.
3. Na planszy unoszą się **bajty** (do zbierania) — pojawiają się losowo, wypadają z Powiadomień, są rozrzucane przez falę Muzyki, przyciągane przez Wi-Fi.
4. Pasek skanu stale się wypełnia → Antywirus atakuje wiązkami → gracz musi zejść z linii ognia.
5. Szybkie, nieprzerwane infekcje budują **combo** (mnożnik).
6. Trafienie wiązką = utrata rdzenia (życia) + krótka nietykalność. Po utracie wszystkich — koniec gry.
7. Im wyższy wynik, tym wyższa **faza trudności** (rozdz. 5.4).

### 3.3 Bajty — obiekty do zbierania

- **Zwykły bajt:** mały, obracający się sześcianik / romb z pikseli (wielkość ok. 20% kafelka), cyjan z białym rdzeniem, unosi się i lekko faluje w pionie. Wartość: **10 B**. Zbierany automatycznie, gdy Wirusik wyląduje na kafelku, na którym bajt się znajduje, lub przeleci tuż obok (promień zbierania ≈ 0.5 kafelka).
- **Złoty bajt:** większy, żółty, z iskierkami i cichym „dzwonieniem”. Wartość: **50 B**. Pojawia się rzadko (ok. 1 na 12 bajtów) lub z efektów.
- **Pakiet danych (rzadki):** fioletowa „paczka” z ikoną folderu, rozpada się na 5 bajtów + 1 złoty po zebraniu.
- **Znikanie:** bajt żyje ok. 6 s; przez ostatnie 1.5 s miga i zmniejsza się.
- **Zebranie:** bajt leci łukiem do licznika w HUD (mała smuga), licznik podskakuje, dźwięk „pling” z rosnącą wysokością tonu przy kolejnych bajtach w krótkim czasie (szereg nut tworzy mini-melodię).

---

## 4. Plansza, ikony aplikacji i rodzaje pól

### 4.1 Układ planszy

- **Siatka 4 kolumny × 6 rzędów** (24 kafelki) — jak typowy ekran główny smartfona. Na bardzo wysokich ekranach (proporcje ≥ 20:9) dodatkowy, 7. rząd.
- **Kafelek:** kwadrat z zaokrąglonymi rogami („squircle”, promień ok. 22% boku), rozmiar ok. **19% szerokości ekranu**, odstęp między kafelkami ok. 4–5% szerokości. Plansza wyśrodkowana, z marginesem bocznym ok. 5%.
- **Pod planszą** — stylizowany **dock** (pasek ulubionych aplikacji) jako ozdobna, nieaktywna podstawa z czterema przyciemnionymi ikonami i delikatną poświatą; w trakcie gry pokazuje **aktywne efekty z timerami** (ikona + kurczący się pierścień), np. „tarcza 3.2 s”, „magnes 4 s”.
- **Podświetlenie aktywnego pola:** kafelek, na którym stoi Wirusik, ma jaśniejsze tło, cyjanową ramkę 2 px i poświatę; kafelki osiągalne — subtelną obwódkę (patrz 3.1).

### 4.2 Wspólny wygląd kafelka-ikony

- Tło kafelka: ciemny gradient (`#161B22` → `#1E2530`), cienki wewnętrzny obrys 1 px w kolorze ikony (krycie 35%).
- W centrum **neonowy, płaski symbol** aplikacji (styl liniowy, grubość kreski ok. 8% boku) z poświatą w swoim kolorze.
- Kafelki „specjalne” (efektowe) delikatnie **oddychają** — poświata pulsuje co ok. 1.5 s — żeby przyciągały wzrok. Kafelki zagrożeń (Aktualizacja, Kosz) mają własny, odmienny rytm (patrz niżej).
- Jak na prawdziwym telefonie, niektóre ikony mają **mały badge** (kropkę lub liczbę) — tylko jako ozdobnik, poza Powiadomieniem, gdzie badge ma znaczenie.

### 4.3 Cykl życia kafelka (po wskoczeniu)

| Etap | Czas | Wygląd | Dźwięk |
|---|---|---|---|
| **1. Reakcja** | 0–250 ms | Kafelek „wciska się” (skala 0.92) i odbija (1.05 → 1.0); symbol rozbłyskuje na biało; z kafelka wyskakuje efekt aplikacji (opisany niżej) | Charakterystyczny dźwięk aplikacji |
| **2. Infekcja** | 250 ms – 2.5 s | Kafelek **ciemnieje** (jasność do 40%), symbol szarzeje; na kafelku pojawia się **ślad infekcji**: mała, cyjanowa „naklejka” z buźką Wirusika lub rozlany pikselowy kleks z wypustkami, delikatnie mieniący się | cichy „bulgot” |
| **3. Odnawianie** | ostatnie 0.5 s | Kafelek „restartuje się”: przez środek przechodzi okrągły **spinner ładowania**, ślad infekcji pikselizuje się i rozsypuje | „ładowanie” — krótki narastający szum |
| **4. Nowa ikona** | — | Kafelek **obraca się (flip 3D wokół osi pionowej, 200 ms)** i pokazuje **inną, losową ikonę** z puli dostępnej w danej fazie | „klik” |

**Ważne:** na zainfekowany (ciemny) kafelek **można** wskoczyć — służy jako bezpieczne przejście — ale nie daje punktów ani efektu i **przerywa combo, jeśli gracz stoi na takich polach zbyt długo** (patrz 6.2). Zachęca to do ciągłego ruchu w kierunku „świeżych” ikon.

### 4.4 Rodzaje kafelków — przegląd

| Kafelek | Kolor | Symbol | Typ | Efekt w skrócie | Czas efektu (bazowo) |
|---|---|---|---|---|---|
| **Zwykła aplikacja** | różne, stonowane | kalendarz, mapa, notatki, kalkulator, poczta, pogoda… | neutralny | +10 B za infekcję, utrzymuje combo | — |
| **Bateria** | zielony `#39FF88` | piorun w obrysie baterii | bonus | Tarcza ochronna | 4 s |
| **Aparat** | jasny błękit `#7CC8FF` | obiektyw | bonus | Flesz — ogłusza Antywirusa | 2 s ogłuszenia |
| **Muzyka** | fiolet `#B14CFF` | nuta | bonus | Przyspieszenie + fala dźwiękowa | 5 s |
| **Powiadomienie** | żółty `#FFE14D` | dzwonek z czerwoną kropką | bonus | Fontanna bajtów + combo +1 | natychmiast |
| **Wi-Fi** | niebieski `#3DA9FF` | łuki fal | bonus | Magnes na bajty | 5 s |
| **Aktualizacja / Skaner** | pomarańcz → czerwień | strzałka w kółku / tarcza z wykrzyknikiem | ryzyko | Przyspiesza pasek skanu, duży bonus za szybkie zejście | 1.5 s okna |
| **Kosz** | ciemny `#2A2F38`, zgniła zieleń | kosz | pułapka | Spowolnienie | 2.5 s |
| **Zablokowany** (od fazy 3) | szary z kłódką | kłódka | przeszkoda | Nie można wskoczyć | 3 s |

### 4.5 Szczegóły kafelków specjalnych

#### 🔋 Bateria (zielony piorun) — TARCZA

- **Wygląd w spoczynku:** obrys baterii z piorunem w środku, wnętrze baterii powoli „ładuje się” paskami od dołu do góry (pętla 1.5 s).
- **Aktywacja:** piorun wystrzeliwuje w górę jako mała błyskawica, która **owija się wokół Wirusika**.
- **Tarcza:** półprzezroczysta, zielona **bańka heksagonalna** (wzór plastra miodu, krycie 25%, krawędź 100%) wokół bohatera, z mikro-iskrami przeskakującymi po powierzchni. Wirusik w tym czasie ma pewną siebie minę.
- **Działanie:** blokuje **jedno** trafienie wiązką (lub efekt Kosza). Przy bloku tarcza rozbłyskuje, pęka na zielone sześciokąty rozlatujące się na boki, napis `BLOK!`, dźwięk szkła + elektryczny trzask, po czym bohater ma 1 s nietykalności.
- **Wygasanie:** ostatnia sekunda — tarcza migocze, sześciokąty „wypadają” jeden po drugim; ikonka baterii w HUD miga.
- **Ulepszenie:** dłuższy czas trwania (patrz rozdz. 8).

#### 📷 Aparat (jasnoniebieski obiektyw) — FLESZ

- **Wygląd w spoczynku:** okrągły obiektyw z przesłoną, która co jakiś czas „mruga” (zamyka się i otwiera).
- **Aktywacja:** dźwięk migawki („klik-szszk”), przesłona się zamyka, a potem **cały ekran rozbłyskuje bielą** (z jasnoniebieskim odcieniem): 1 klatka pełnej bieli → wygaszanie w ok. 300 ms. Dla bezpieczeństwa (fotowrażliwość) intensywność flesza jest ograniczona i można ją zmniejszyć w ustawieniach (rozdz. 12).
- **Efekt na Antywirusa:** dron zostaje **ogłuszony** — jego czerwone oko zmienia się w spiralę / „gwiazdki”, dron chwieje się i opada o kawałek, wiązki w trakcie ładowania **gasną** (linie ostrzegawcze znikają z dźwiękiem „pffft”), pasek skanu zamarza (pokryty szronem błękitu). Ogłuszenie: 2 s.
- **Bonus:** jeśli flesz przerwał **aktywną linię ostrzegawczą** — `+50 B` i napis `FLESZ!` w żółtym obrysie.
- **Ulepszenie:** dłuższe ogłuszenie, później — także cofnięcie paska skanu o 15%.

#### 🎵 Muzyka (fioletowa nuta) — PRZYŚPIESZENIE + FALA

- **Wygląd w spoczynku:** nuta, która lekko kołysze się w rytm muzyki w tle (synchronizacja z BPM ścieżki!).
- **Aktywacja:** z kafelka rozchodzi się **pierścieniowa fala dźwiękowa** (fioletowe koncentryczne okręgi, 3 pierścienie, promień do ok. 2 kafelków). Fala **rozrzuca pobliskie bajty** — wyrzuca je w powietrze, gdzie na chwilę rozdzielają się w **mniejsze bajty ×2** (każdy bajt w zasięgu zamienia się w dwa) i lądują na sąsiednich kafelkach.
- **Przyspieszenie:** Wirusik skacze szybciej (czas skoku –35%), ślad pikseli staje się fioletowy, na głowie bohatera pojawiają się **małe słuchawki**, a ciało podryguje w rytm. Muzyka w tle przechodzi na wersję z mocniejszą perkusją (warstwa dodatkowa).
- **Ulepszenie:** większy promień fali, dłuższy czas przyspieszenia.

#### 🔔 Powiadomienie (żółty dzwonek z czerwoną kropką) — FONTANNA BAJTÓW

- **Wygląd w spoczynku:** dzwonek z małą czerwoną kropką-badge’em (z cyfrą 1–3). Dzwonek co ok. 2 s **potrząsa się** („dzyń-dzyń”, wizualnie).
- **Aktywacja:** z kafelka wysuwa się na chwilę **mini-baner powiadomienia** (jak systemowy dymek u góry, ale nad kafelkiem), z zabawnym tekstem (losowo): „Masz 3 nowe bajty!”, „Wirusik polubił Twoje zdjęcie”, „Aktualizacja? Nie, dzięki”, „Bateria: 1%… żartuję”. Baner znika po 0.8 s.
- **Efekt:** dookoła kafelka wystrzeliwuje **fontanna 4–6 bajtów** (liczba zależy od cyfry na badge’u + ulepszenia), które łukiem lądują na sąsiednich polach. **Combo +1** natychmiast i pełne odnowienie timera combo.
- **Ulepszenie:** więcej bajtów z powiadomień, szansa na złoty bajt.

#### 📶 Wi-Fi (niebieskie fale) — MAGNES

- **Wygląd w spoczynku:** trzy łuki fal, które „zapalają się” kolejno od dołu (animacja sygnału).
- **Aktywacja:** nad Wirusikiem pojawia się **mała antenka** z trzema falami, a wokół niego niebieski, przerywany **okrąg zasięgu** (promień ok. 1.5 kafelka), który powoli obraca się.
- **Efekt:** bajty w zasięgu **płyną do bohatera** po zakrzywionych torach, zostawiając błękitne smużki; zbieranie z magnesem ma lekko inny, „kaskadowy” dźwięk. Czas działania: 5 s.
- **Ulepszenie:** większy zasięg przyciągania (do całej planszy na maks. poziomie), dłuższy czas.

#### ⚠️ Aktualizacja systemu / Antywirusowy skaner — POLE RYZYKA

- **Wygląd:** pomarańczowy kafelek ze **strzałką w okręgu** (Aktualizacja) lub tarczą z wykrzyknikiem (Skaner — wariant od fazy 3, mocniejszy). Krawędź kafelka ma **ukośne paski ostrzegawcze** (jak taśma), które powoli przesuwają się. Pulsuje szybciej niż bonusy (co 0.7 s), a w ostatniej fazie przed atakiem — czerwono.
- **Aktywacja:** na kafelku pojawia się pasek postępu „Instalowanie… 0%”, który szybko rośnie. **Pasek skanu w HUD skacze o +20%** (Skaner: +30%), z pomarańczowym błyskiem.
- **Mechanika ryzyka/nagrody:** jeśli Wirusik **zejdzie z kafelka w ciągu 1.5 s** (zanim „instalacja” dojdzie do 100%) — dostaje **+250 B** (Skaner: +400 B), napis `+250 RYZYKO!`, combo +2. Jeśli zostanie dłużej — instalacja kończy się, kafelek wydaje „ding” systemu, a Antywirus natychmiast **namierza ten kafelek** (dodatkowa, szybka linia ostrzegawcza przez to pole).
- **Cel projektowy:** daje odważnym graczom szybką ścieżkę do wysokich wyników kosztem większej presji.

#### 🗑️ Kosz — PUŁAPKA (SPOWOLNIENIE)

- **Wygląd:** ciemny, matowy kafelek z ikoną kosza; z kosza wystają małe, pogniecione „pliki”. Poświata **słaba, zgniłozielona**, migocze nieregularnie (jak psująca się świetlówka). Celowo **mniej atrakcyjny** od bonusów — powinien być rozpoznawalny kątem oka.
- **Aktywacja:** pokrywa kosza się otwiera, Wirusik **wpada do połowy** do środka i z trudem się wygrzebuje; na jego ciele zostaje przez chwilę przyklejona kartka/„plik”.
- **Efekt:** **spowolnienie** na 2.5 s — czas skoku +70%, bohater porusza się jak w syropie; nad głową wisi kręcące się kółko ładowania; ślad pikseli staje się szary i ciągnący; dźwięki bohatera obniżone o ton. Napis `SPOWOLNIENIE!`.
- **Kontra:** tarcza z Baterii pochłania efekt Kosza (ale się przy tym zużywa). Muzyka znosi spowolnienie natychmiast.

#### 🔒 Zablokowany kafelek (przeszkoda, od fazy 3)

- Antywirus „zamyka” kafelki: pojawia się na nich **czerwona kłódka** i szara, przekreślona ikona, krawędź pokrywa się linią przerywaną. Wskoczyć się nie da (Wirusik odbija się z „bonk”). Po 3 s kłódka pęka, kafelek wraca jako nowa ikona.

### 4.6 Losowanie kafelków (pula zależna od fazy)

| Kafelek | Faza 1 | Faza 2 | Faza 3 | Faza 4+ |
|---|---|---|---|---|
| Zwykła aplikacja | 55% | 48% | 42% | 38% |
| Bateria | 8% | 8% | 7% | 6% |
| Aparat | 6% | 7% | 7% | 7% |
| Muzyka | 7% | 7% | 7% | 7% |
| Powiadomienie | 10% | 9% | 9% | 9% |
| Wi-Fi | 8% | 8% | 8% | 8% |
| Aktualizacja / Skaner | 3% | 7% | 10% | 12% |
| Kosz | 3% | 6% | 10% | 13% |

**Zasady losowania:** na planszy jednocześnie max 2 Kosze w fazie 1–2 i max 4 w wyższych; nigdy dwie Baterie obok siebie; po trafieniu gracza gwarantowany jest przynajmniej jeden kafelek Baterii w zasięgu 2 skoków (mechanika „łaski”).

---

## 5. Przeciwnik „Antywirus” i ewolucja trudności

### 5.1 Wygląd

- **Forma:** geometryczny **dron-skaner** — ośmiokątny lub sześciokątny korpus z ostrymi krawędziami, w kolorze ciemnego grafitu z czerwonymi liniami obwodów. Po bokach małe, obracające się „łopatki” (wirniki) z rozmytym ruchem.
- **Oko:** jedno duże, **czerwone, okrągłe oko** (`#FF2D55`) z jaśniejszą źrenicą-soczewką, która **zwęża się i rozszerza**, gdy dron namierza. Oko świeci silną poświatą.
- **Pozycja:** dron **krąży po obrzeżach planszy** (poza siatką kafelków, w strefie marginesów i nad górną krawędzią), płynnie, ze sporą bezwładnością — nie zasłania kafelków. Lekko unosi się i opada (hover).
- **Charakter:** zimny, mechaniczny, „korporacyjny” — mówi krótkimi, syntetycznymi komunikatami w dymkach przy atakach: „ZAGROŻENIE WYKRYTE”, „SKANOWANIE…”, „KWARANTANNA”, „NIE UCIEKNIESZ, PLIKU”.

### 5.2 Cykl ataku (telegrafowanie)

Każdy atak ma **trzy wyraźne fazy**. Zasada nadrzędna: **nigdy nie ma trafienia bez wcześniejszej, czytelnej zapowiedzi.**

| Faza | Czas (faza 1 trudności) | Co widać | Co słychać | Haptyka |
|---|---|---|---|---|
| **1. Namierzanie** | 0.6 s | Dron przelatuje na pozycję startową na krawędzi; na **obu krawędziach ekranu** w miejscu wiązki pojawiają się **pulsujące czerwone znaczniki** (trójkąty/nawiasy `▶ ◀`); oko drona się zwęża | Rosnący „wiiiu” ładowania | lekki tick |
| **2. Linia ostrzegawcza** | 0.7 s | **Cienka, przerywana czerwona linia** przecinająca planszę dokładnie tam, gdzie pójdzie wiązka; linia pulsuje i stopniowo **grubieje**; kafelki pod nią lekko czerwienieją | Szybkie „bip-bip-bip” przyspieszające | dwa ticki |
| **3. Wiązka** | 0.35 s | **Gruba, jasna, czerwono-biała wiązka laserowa** (szerokość ok. 1 rzędu/kolumny kafelków) przecina planszę z błyskiem; wokół wiązki iskry i drgające powietrze; po przejściu na kafelkach zostaje na chwilę **czerwona poświata i „przypalony” ślad skanu** (zanika w 0.5 s) | Ostre „ZZZAP!” | silny impuls (jeśli trafia gracza) |

**Strefa trafienia:** wiązka trafia **cały rząd lub kolumnę kafelków** (lub ukośny pas — patrz niżej). Hitbox bohatera jest **nieco mniejszy** niż jego grafika (ok. 70%) — na korzyść gracza. Jeśli Wirusik jest **w locie** i ląduje poza wiązką — jest bezpieczny.

**Efekt wiązki na planszę:** kafelki trafione wiązką zostają **„oczyszczone”** — ślady infekcji znikają, a bajty leżące na tych polach **ulegają zniszczeniu** (rozsypują się na czerwone piksele). To dodatkowa motywacja, żeby zbierać bajty zanim przyjdzie skan.

**Trafienie gracza:** hit-stop 80 ms → czerwony glitch → Wirusik odbija się (mały odrzut) z oczami „X X” → `AŁA!` → utrata 1 rdzenia → **nietykalność 1.5 s** (bohater miga, półprzezroczysty) → combo resetuje się do ×1.

### 5.3 Typy skanów (repertuar Antywirusa)

| Typ | Opis | Od fazy |
|---|---|---|
| **Wiązka pozioma** | Przecina jeden rząd z lewej do prawej (lub odwrotnie) | 1 |
| **Wiązka pionowa** | Przecina jedną kolumnę z góry na dół | 1 |
| **Szybki skan** | Jak wyżej, ale skrócone fazy zapowiedzi (–25%) | 2 |
| **Podwójna linia** | Dwie równoległe wiązki naraz (2 rzędy lub 2 kolumny, niekoniecznie sąsiednie) | 2 |
| **Krzyż** | Jedna pozioma + jedna pionowa jednocześnie (bezpieczne są wszystkie pola poza krzyżem) | 3 |
| **Skan ukośny** | Wiązka po przekątnej planszy (pas szerokości 1 kafelka) — linia ostrzegawcza ma dodatkowe strzałki pokazujące kierunek | 3 |
| **Seria (sweep)** | 3 wiązki jedna po drugiej, przesuwające się co 1 rząd (np. rząd 1 → 2 → 3) — gracz musi uciekać „przeciw” ruchowi | 4 |
| **Namierzanie** | Wiązka kierowana w aktualny rząd/kolumnę gracza (wywoływana przez kafelek Aktualizacji lub w fazie 5 losowo) | 2 (Aktualizacja) / 5 |
| **Pełny skan systemu** (wydarzenie) | Cała plansza oprócz 3–4 **bezpiecznych kafelków** (podświetlonych na zielono z ikoną „✓”) — zapowiedź wydłużona do 2 s, wyraźny alarm. Gracz musi dobiec do bezpiecznego pola. Za przetrwanie `+300 B` | 4 (co ~60 s) |

### 5.4 Przeszkody Antywirusa

- **Okienko „Błąd systemu”** (od fazy 2): wyskakuje systemowy dialog z ikonką ⚠️, tytułem „Błąd systemu” i przyciskami „OK”/„Anuluj”, **zasłaniając 2×1 lub 2×2 kafelki**. Okno wjeżdża z efektem „pop” i lekkim glitchem. Kafelki pod nim są niedostępne. Gracz może **zamknąć okno, tapując „OK”** (kosztuje to czas i uwagę) albo poczekać 4 s, aż samo zniknie. Zabawny wariant: przycisk „OK” czasem „ucieka” o kawałek przy pierwszym tapnięciu (rzadko, max raz na rundę, tylko w fazie 4+).
- **Zablokowane kafelki** (od fazy 3): patrz 4.5 — kłódki na 1–3 kafelkach na 3 s.
- **Kwarantanna** (od fazy 5): czerwona ramka zamyka obszar 2×2 kafelków na 4 s; jeśli Wirusik jest w środku, musi z niego wyskoczyć przed zamknięciem (ostrzeżenie 1 s).
- **Fałszywy bonus** (od fazy 5, rzadko): kafelek wygląda jak Bateria, ale ma **subtelnie czerwone migotanie oka** w rogu — po wskoczeniu działa jak Kosz. Uczy uważności.

### 5.5 Fazy trudności

Faza rośnie **wraz z wynikiem** (bajtami), a przejście między fazami jest zaznaczone krótkim wydarzeniem: dron unosi się w środek górnej krawędzi, jego oko zmienia kształt, pojawia się napis „ANTYWIRUS v2.0” (v3.0…) w stylu terminala, muzyka dodaje warstwę.

| Faza | Próg wyniku | Odstęp między atakami | Zapowiedź (namierzanie + linia) | Nowości |
|---|---|---|---|---|
| **1 — „Ochrona podstawowa”** | 0 B | 6.0 s | 0.6 + 0.7 s | Pojedyncze wiązki poziome/pionowe |
| **2 — „Skanowanie w tle”** | 1 500 B | 5.0 s | 0.5 + 0.6 s | Szybkie skany, podwójne linie, okienka „Błąd systemu” |
| **3 — „Ochrona w czasie rzeczywistym”** | 4 000 B | 4.2 s | 0.45 + 0.5 s | Skan ukośny, krzyż, zablokowane kafelki, wariant Skaner |
| **4 — „Tryb paranoi”** | 8 000 B | 3.6 s | 0.4 + 0.45 s | Serie (sweep), Pełny skan systemu, ruchomy przycisk „OK” |
| **5 — „Zero Trust”** | 14 000 B | 3.2 s | 0.35 + 0.4 s | Namierzanie gracza, kwarantanna, fałszywe bonusy |
| **6+ — „∞”** | co +8 000 B | –0.1 s / fazę (min. 2.6 s) | min. 0.3 + 0.35 s | Kombinacje wzorów, rzadsze bonusy |

**Minimalny czas reakcji** (linia ostrzegawcza) nigdy nie spada poniżej **0.35 s** — gwarancja uczciwości.

---

## 6. Punktacja, combo, życia i waluta

### 6.1 Punkty

| Akcja | Bazowo |
|---|---|
| Infekcja zwykłego kafelka | 10 B |
| Infekcja kafelka bonusowego | 20 B |
| Zwykły bajt | 10 B |
| Złoty bajt | 50 B |
| Unik o włos (`UNIK!`) | 20 B |
| Flesz przerywający atak | 50 B |
| Szybkie zejście z Aktualizacji / Skanera | 250 / 400 B |
| Przetrwanie Pełnego skanu | 300 B |

Wszystkie wartości są mnożone przez aktualny **mnożnik combo**.

### 6.2 Combo

- Każda infekcja świeżego kafelka w ciągu **1.6 s** od poprzedniej podnosi licznik serii. Co **5 kolejnych infekcji** mnożnik rośnie o 1 (×1 → ×2 → … → maks. **×10**). Powiadomienie daje natychmiast +1 do serii (a Aktualizacja +2).
- Timer combo (pierścień wokół mnożnika) resetuje się przy każdej infekcji. Skok na zainfekowany kafelek **nie** odnawia timera.
- Combo spada do ×1 przy: wygaśnięciu timera, trafieniu wiązką.
- **Feedback progów:** ×2 — fioletowy błysk licznika; ×5 — `COMBO ×5!`, krótki fioletowy „pierścień” po całym ekranie, muzyka dodaje warstwę syntezatora; ×10 — `MAX COMBO!`, tęczowy ślad Wirusika, tło lekko pulsuje w rytm.

### 6.3 Życia (rdzenie)

- Start: **3 rdzenie** (ulepszalne w sklepie do 4 — „Zapasowy rdzeń”, jednorazowy na rundę).
- Odzyskanie rdzenia: rzadki kafelek **„Kopia zapasowa”** (cyjanowa chmurka ze strzałką) pojawia się tylko, gdy gracz ma 1 rdzeń, max raz na 60 s.

### 6.4 Waluta

- **Wynik rundy** (licznik w HUD) = bajty × mnożniki.
- **Portfel** (waluta do sklepu) = **surowe bajty** zebrane w rundzie (bez mnożnika) + premia za fazę (np. +10% za każdą osiągniętą fazę powyżej 1). Na ekranie końca gry widać oba (patrz 7.5).
- Opcja „×2 bajty” po obejrzeniu reklamy na ekranie końca gry (raz na rundę).

---

## 7. Ekrany gry

### 7.1 Mapa ekranów

```
[Splash / logo] → [Ekran startowy (nad żywą planszą)]
                        ├─ [START] → [Rozgrywka] ⇄ [Pauza]
                        │                 └─ [Drugie życie?] → [Koniec gry]
                        │                                         ├─ [Zagraj ponownie] → [Rozgrywka]
                        │                                         └─ [Ulepszenia / Sklep]
                        ├─ [Ulepszenia]
                        ├─ [Skórki i motywy]
                        └─ [Ustawienia]
```

### 7.2 Splash

Czarny ekran → w środku pojawia się mała cyjanowa kropka, która „rozpuchnięciem” zamienia się w Wirusika; Wirusik mruga do gracza, a za nim z glitchem wyskakuje logo. Całość max 1.5 s, do pominięcia tapem.

### 7.3 Ekran główny / startowy

**Tło:** **żywa plansza** w trybie „demo” — kafelki animują się, sporadycznie odnawiają ikony, a Wirusik (sterowany przez prostą „AI”) skacze po nich leniwie; Antywirus od czasu do czasu przelatuje w tle, ale nie atakuje. Na planszę nałożona jest półprzezroczysta warstwa `#0D1117` (krycie 60%) z rozmyciem, by UI było czytelne.

**Układ (od góry):**

1. **Tytuł „WIRUSIK”** — duży, gruby, pikselowo-neonowy napis w cyjanie z fioletowym cieniem. **Efekt glitch:** co 2–3 s napis „rwie się” — litery przesuwają się poziomymi plasterkami, rozwarstwiają na RGB, jedna litera na chwilę zamienia się w inny znak (np. „W1RUS!K”), a potem wraca. Litera „i” ma kropkę w kształcie małego Wirusika, który czasem z niej zeskakuje i wskakuje z powrotem.
2. **Podtytuł:** „Zainfekuj ekran. Unikaj skanu.” — małe, szare litery, z migającym kursorem terminala na końcu.
3. **Najlepszy wynik:** `REKORD: 12 840 B` z małą koroną.
4. **Wizualna legenda kluczowych ikon** — poziomy, przewijalny pasek **mini-kart** (ikona + 1–2 słowa):
   🔋 *Tarcza* · 📷 *Ogłusza* · 🎵 *Szybciej* · 🔔 *Bajty* · 📶 *Magnes* · ⚠️ *Ryzyko* · 🗑️ *Pułapka* · 🔴 *Unikaj wiązki!*
   Każda karta po tapnięciu pokazuje 2-sekundową mini-animację działania.
5. **Przycisk START** — duży, zaokrąglony, cyjanowy z poświatą i delikatnym „oddychaniem” (skala 1.0 ↔ 1.04). Napis „GRAJ”. Po tapnięciu: przycisk zamienia się w pasek „Infekowanie… 100%” (300 ms), nakładka odjeżdża w górę, a demo-Wirusik staje się sterowany przez gracza — **przejście bez ekranu ładowania**.
6. **Rząd przycisków dolnych** (ikony w stylu aplikacji z docka):
   - **Ulepszenia** (ikona strzałki w górę z chipem) — z badge’em, jeśli stać gracza na jakieś ulepszenie.
   - **Skórki** (ikona wieszaka / buźki Wirusika).
   - **Motywy** (ikona tapety).
   - **Ustawienia** (zębatka).
7. **Portfel** w prawym górnym rogu: `💾 3 420 B`.

### 7.4 HUD w trakcie gry

Opisany w 1.4–1.5 i 4.1 (dock z aktywnymi efektami). Dodatkowo:
- **Pauza:** ikona w prawym górnym rogu (lub przytrzymanie ikony dźwięku). Pauza automatyczna przy wyjściu z aplikacji / przychodzącym połączeniu.
- **Ekran pauzy:** plansza zamrożona i rozmyta, z efektem „zawieszonego obrazu” (lekkie, statyczne zakłócenia). Przyciski: „Wznów” (z odliczaniem 3-2-1 w stylu ładowania), „Ustawienia”, „Wyjdź do menu”. Wirusik w pauzie siedzi z kubkiem kawy i patrzy na gracza.

### 7.5 Drugie życie (przed ekranem końca gry)

Po utracie ostatniego rdzenia: czas zwalnia (slow-motion 400 ms), Wirusik rozsypuje się na piksele, które **zawisają w powietrzu**. Pojawia się okno w stylu systemowego dialogu:

- Tytuł: **„Przywrócić Wirusika?”**
- Ikona: piksele bohatera wirujące w okręgu (spinner).
- Przycisk główny: **„Drugie życie ▶ (reklama)”** (cyjan, z ikoną filmu).
- Przycisk drugorzędny: „Nie, dzięki” (tekstowy, szary).
- **Odliczanie 5 s** jako kurczący się pierścień wokół przycisku głównego.
- Dostępne **raz na rundę**.

**Powrót po reklamie:** piksele zbiegają się z powrotem w Wirusika (odwrócona animacja), bohater pojawia się z **1 rdzeniem** i **darmową tarczą na 3 s** (zielona bańka), wszystkie aktualne linie ostrzegawcze są anulowane, pasek skanu cofnięty do 30%, a obok bohatera pojawia się napis `POWRÓT!`. Combo zostaje zresetowane do ×1.

### 7.6 Ekran końca gry

**Wejście:** ekran „zawiesza się” — efekt BSOD-podobnego zakłócenia, ale w kolorach gry (granatowo-fioletowy), z humorystycznym komunikatem terminala, wypisywanym literka po literce:
`> Wirusik.exe został poddany kwarantannie.`
`> ...ale wróci.` (z mrugającym kursorem)

**Panel podsumowania** (karta na środku, wjeżdża od dołu ze sprężystym odbiciem):

1. **WYNIK** — duża liczba, odliczana od 0 (roll-up ok. 1.2 s, dźwięk szybkiego „tikania” zakończony „ding”).
2. Jeśli rekord: **„NOWY REKORD!”** — żółty glitchowy napis, konfetti z pikseli, Wirusik w tle robi taniec.
3. **NAJLEPSZY WYNIK:** mniejszą czcionką.
4. **Statystyki rundy** (ikonki + liczby, w dwóch kolumnach): czas przetrwania, zainfekowane kafelki, najwyższe combo, osiągnięta faza („Antywirus v3.0”), uniki o włos, użyte flesze.
5. **Zebrane bajty do portfela:** `+842 B` z animacją bajtów lecących do ikony portfela; obok przycisk **„×2 (reklama)”**.
6. **Pasek postępu do następnego odblokowania** (np. „Do skórki *Duch*: 1 200 / 2 000 B”).

**Przyciski:**
- **„ZAGRAJ PONOWNIE”** — największy, cyjanowy, z ikoną strzałki w kółku; **natychmiastowy restart** (≤ 0.5 s, bez ładowania). Działa też gest swipe w górę.
- **„Ulepszenia”** i **„Sklep / Skórki”** — dwa mniejsze przyciski obok siebie, z badge’em, jeśli coś jest stać.
- **„Menu”** — mała ikona domku w rogu.

### 7.7 Ekran ulepszeń

Lista kart w stylu „ustawień systemowych” — każda karta to aplikacja-ulepszenie:
- Ikona kafelka (np. Bateria), nazwa ulepszenia, krótki opis efektu („Tarcza trwa dłużej”), **pasek poziomu** z 5 segmentami (wypełnione na zielono), wartość „teraz → po ulepszeniu” (np. `4.0 s → 4.75 s`), przycisk ceny.
- **Zakup:** przycisk zamienia się w pasek „Instalowanie…”, segment poziomu wypełnia się z błyskiem, ikona kafelka robi glitch w swoim kolorze, Wirusik w rogu ekranu klaszcze.
- Brak środków: przycisk szary, przy tapnięciu potrząsa się, napis „Za mało bajtów”.

### 7.8 Ekran skórek i motywów

- **Skórki:** duży podgląd Wirusika na środku (animowany, skacze w miejscu, reaguje na tap), pod spodem karuzela skórek. Zablokowane: sylwetka z kłódką i ceną/warunkiem. Przycisk „Załóż” / „Kup”.
- **Motywy:** podgląd miniatury planszy z danym motywem (żywy, animowany), karuzela, przycisk „Ustaw”.

---

## 8. Ulepszenia

Każde ulepszenie ma 5 poziomów. Ceny rosną geometrycznie, by zapewnić długoterminowy cel.

| Ulepszenie | Kafelek | Poz. 0 | Poz. 1 | Poz. 2 | Poz. 3 | Poz. 4 | Poz. 5 |
|---|---|---|---|---|---|---|---|
| **Pojemna bateria** — czas tarczy | Bateria | 4.0 s | 4.75 s | 5.5 s | 6.25 s | 7.0 s | 8.0 s + tarcza blokuje 2 trafienia |
| **Lampa błyskowa** — ogłuszenie | Aparat | 2.0 s | 2.4 s | 2.8 s | 3.2 s | 3.6 s | 4.0 s + cofa pasek skanu o 15% |
| **Wzmacniacz** — fala i przyspieszenie | Muzyka | 5 s / 2 kaf. | 5.5 s | 6 s / 2.5 kaf. | 6.5 s | 7 s / 3 kaf. | 8 s + fala niszczy linię ostrzegawczą w zasięgu |
| **Router 5G** — zasięg magnesu | Wi-Fi | 1.5 kaf. / 5 s | 1.8 / 5.5 s | 2.1 / 6 s | 2.5 / 6.5 s | 3.0 / 7 s | cała plansza / 7 s |
| **Spam** — bajty z powiadomień | Powiadomienie | 4–6 | 5–7 | 6–8 | 7–9 | 8–10 | 8–10 + 25% szans na złoty bajt w każdym |
| **Odporność na śmieci** — Kosz | Kosz | 2.5 s | 2.2 s | 1.9 s | 1.6 s | 1.3 s | 1.0 s |
| **Zapasowy rdzeń** (jednorazowy na rundę) | — | 3 rdzenie | 4 rdzenie | — | — | — | — |

**Ceny (B):** poziom 1: 300 · 2: 750 · 3: 1 600 · 4: 3 200 · 5: 6 000. Zapasowy rdzeń: 5 000.

---

## 9. Skórki Wirusika i motywy pulpitu

### 9.1 Skórki

Skórki **zmieniają wyłącznie wygląd** (i drobne dźwięki/ślad), nigdy statystyki. Hitbox zawsze identyczny.

| Skórka | Wygląd | Ślad / detal | Odblokowanie |
|---|---|---|---|
| **Klasyczny** | Neonowy cyjan (domyślny) | Cyjanowe piksele | start |
| **Retro** | 8-bitowy, kanciasty, paleta 4-kolorowa jak na starej konsoli przenośnej (zielenie) | Kwadratowe bloki, dźwięki chiptune | 1 500 B |
| **Neon** | Różowo-fioletowy gradient, mocniejsza poświata, kontury jak neon reklamowy | Smuga świetlna zamiast pikseli, cichy „brzęk” neonu przy lądowaniu | 2 500 B |
| **Cwaniak w okularach** | Klasyczny z czarnymi pikselowymi okularami przeciwsłonecznymi, które przy tarczy zjeżdżają na nos | Ślad z małych kropeczek | 3 000 B |
| **Diabełek** | Czerwono-fioletowy (odcień bezpieczny — nie mylący z alarmem: bardziej magenta niż czerwień) z różkami i ogonkiem z grotem | Piksele w kształcie płomyków, złośliwy chichot przy combo ×5 | 5 000 B |
| **Duch** | Półprzezroczysty, biało-błękitny, z falującym dołem zamiast kolców | Mgiełka, przy skoku lekko „przenika” kafelki; dźwięk „uuu” przy trafieniu | Osiągnij 10 000 B w jednej rundzie |
| **Robak** (bonus) | Zielony wirus-gąsienica z segmentami, które podążają za nim | Segmenty jako ślad | Zainfekuj łącznie 5 000 kafelków |
| **Złoty Wirusik** (prestiż) | Złoty, połyskujący, z koroną | Złote iskry | Wszystkie ulepszenia na maks. |

### 9.2 Motywy pulpitu

Motyw zmienia **tło, siatkę, kolor kafelków w spoczynku i ścieżkę muzyczną (wariant)**, ale **nigdy kolorów zagrożeń** (czerwień wiązek zawsze identyczna).

| Motyw | Opis |
|---|---|
| **Pulpit (domyślny)** | `#0D1117`, cyjanowa siatka |
| **Terminal** | Czarne tło, zielona siatka jak w konsoli, po tle spływają rzędy znaków, kafelki z zielonymi konturami |
| **Synthwave** | Fioletowo-różowy zachód słońca na horyzoncie dolnej części, siatka perspektywiczna w ruchu, palmy-piksele po bokach |
| **Płyta główna** | Tło z obwodów drukowanych, po ścieżkach płyną świetlne impulsy, kafelki jak układy scalone |
| **Głęboki ocean danych** | Granatowo-turkusowe tło, bąbelki-bity płynące w górę, falujące światło kaustyczne |
| **Pęknięty ekran** (zabawny) | Domyślny pulpit, ale z delikatnymi „pęknięciami” szkła w rogu, które czasem migoczą |

---

## 10. Dźwięk i muzyka

### 10.1 Muzyka

- **Styl:** chiptune + synthwave + lekki glitch-hop, ok. **118–128 BPM**, pozytywny, zadziorny.
- **Muzyka adaptacyjna (warstwowa):**
  - Warstwa 1 (zawsze): bas + prosty beat.
  - Warstwa 2 (combo ≥ ×3): arpeggio syntezatora.
  - Warstwa 3 (combo ≥ ×5 lub efekt Muzyki): mocniejsza perkusja, hi-haty.
  - Warstwa alarmowa (pasek skanu w fazie czerwonej): niski, pulsujący dron i filtr dolnoprzepustowy „zamykający” resztę miksu — muzyka staje się przytłumiona i napięta, a po wiązce **otwiera się z powrotem** (catharsis).
  - Spowolnienie (Kosz): cała muzyka zwalnia i obniża ton (efekt „tape stop”), powrót przy końcu efektu.
- **Menu:** spokojniejsza, lo-fi wersja tematu głównego.
- **Koniec gry:** krótki, opadający jingle z glitchem i „wyłączeniem” (dźwięk gaśnięcia CRT).

### 10.2 Efekty dźwiękowe (SFX)

| Zdarzenie | Charakter dźwięku |
|---|---|
| Skok Wirusika | Krótki, sprężysty „bloop” (wysokość losowo ±1 półton, by nie nużył) |
| Lądowanie | Miękkie „plop” + delikatny „squish” |
| Infekcja zwykłego kafelka | Krótki „glitch-klik” + dźwięk ikony (każda zwykła aplikacja ma własny mikro-ton) |
| Zebranie bajtu | „Pling” rosnący w skali przy serii (C-D-E-G-A…) |
| Złoty bajt | „Pling” + dzwoneczki |
| Bateria | Elektryczne „bzzzt-WHUMM” (ładowanie i aktywacja tarczy) |
| Blok tarczy | Pękające szkło + trzask iskry |
| Aparat | Migawka „klik-szszk” + wysoki „ping” flesza; dron: przeciągłe, ogłupiałe „wuuuu↓” |
| Muzyka | Akord + pulsujący „wub” fali |
| Powiadomienie | Klasyczne, przyjemne „ding-dong” systemowe + „pop” wyrzucanych bajtów |
| Wi-Fi | Rosnące „wiu-wiu-wiu” trzech fal, potem ciche „szum” magnesu |
| Aktualizacja | Systemowe „tududum” startu instalacji; przy ucieczce — „swoosh” + kasa „ka-ching” |
| Kosz | Zgniecenie papieru + „bloop” w zwolnionym tempie |
| Zablokowany kafelek | Metaliczne „klak” kłódki |
| Okno „Błąd systemu” | Klasyczny, nieprzyjemny „błąd” systemowy (oryginalny, nie kopiowany z żadnego OS) |
| Namierzanie drona | Rosnący „wiiiu” |
| Linia ostrzegawcza | „Bip-bip-bip” przyspieszające |
| Wiązka | Ostre „ZZZAP!” z pogłosem |
| Trafienie gracza | Glitchowy „krrzk” + krótki pisk Wirusika („ała!”) |
| Unik o włos | Szybki „whoosh” + krótkie „heh” Wirusika |
| Zmiana fazy | Syntetyczny głos drona: „Aktualizacja definicji wirusów… zakończona.” |
| Combo ×5 / ×10 | Wznoszący się arpeggio-riser / chór syntezatorów |
| UI tap | Miękkie „tik” |

**Głos Wirusika:** brak słów — tylko pikselowe „chichoty”, „hehe”, „ojej”, „juhu!” (krótkie, zniekształcone, urocze próbki).

---

## 11. Haptyka (wibracje)

| Zdarzenie | Wzór |
|---|---|
| Skok | Bardzo lekki tick (10 ms) |
| Zebranie bajtu | Brak (zbyt częste) — tylko złoty bajt: lekki tick |
| Bonus (kafelek specjalny) | Podwójny lekki impuls |
| Linia ostrzegawcza | 2 krótkie ticki zsynchronizowane z „bip” |
| Wiązka (bez trafienia) | Średni impuls |
| Trafienie | Silny, dłuższy impuls (ok. 120 ms) + drugi słabszy |
| Blok tarczy | Ostry, krótki „klik” |
| Nowy rekord | Rytmiczna sekwencja „ta-da-dam” |

Haptykę można wyłączyć w ustawieniach.

---

## 12. Ustawienia i dostępność

- **Dźwięk:** osobne suwaki muzyki, efektów, głosu drona.
- **Haptyka:** wł./wył.
- **Sterowanie:** tap / swipe / oba; tryb leworęczny (lustrzane przyciski HUD).
- **Redukcja błysków:** zmniejsza intensywność flesza (zamiast bieli — 40% jasnoniebieskiej nakładki), ogranicza drżenie ekranu i glitche tła.
- **Wyłącz drżenie ekranu** (oddzielnie).
- **Tryb dla daltonistów:** poza kolorem każdy typ kafelka ma **unikalny kształt symbolu i unikalny wzór ramki** (np. Kosz — ramka przerywana, Aktualizacja — paski ukośne, bonusy — ramka ciągła). Linie ostrzegawcze zawsze mają dodatkowo **wzór przerywany i znaczniki ▶◀**, a nie tylko kolor. W trybie daltonistycznym czerwień alarmu można zmienić na **magentę z białym obrysem**.
- **Wolniejsze tempo (tryb „Relaks”):** zapowiedzi skanów dłuższe o 30%, wyniki zapisywane w osobnej tabeli.
- **Rozmiar tekstu HUD:** standard / duży.
- **Scanline CRT:** wł./wył.
- **Język:** PL / EN (wszystkie napisy wyskakujące mają krótkie odpowiedniki).

---

## 13. Przykładowa minuta rozgrywki

> **0:00** — Wirusik wypełza z portalu na środek dolnego rzędu i rozgląda się. Pasek skanu jest szary i pusty. Muzyka: sam bas i beat.
>
> **0:03** — Gracz tapuje sąsiedni **Kalendarz** — „bloop”, lot z cyjanowym śladem, „plop”, kafelek ciemnieje, pojawia się naklejka-buźka. `+10`. Potem **Pogoda**, **Notatki** — seria. Pierścień combo się napełnia.
>
> **0:06** — Na ukos świeci żółty **dzwonek**. Skok — baner „Wirusik polubił Twoje zdjęcie”, fontanna 5 bajtów rozsypuje się wokół. `PING!`, combo ×2. Gracz zbiera bajty — „pling-pling-pling” w rosnącej skali.
>
> **0:10** — Pasek skanu robi się pomarańczowy, słychać tykanie. Oczy Wirusika zaczynają zerkać w górę — dron wychyla się zza krawędzi.
>
> **0:12** — Na krawędziach 3. rzędu pulsują czerwone znaczniki ▶◀, pojawia się przerywana linia. Wirusik stoi właśnie w 3. rzędzie — oczy mu się rozszerzają. Gracz skacze na ukos w górę. **ZZZAP!** — wiązka przecina rząd tuż pod nim. `UNIK!` `+20`. Dwa bajty, które zostały w 3. rzędzie, rozsypują się na czerwone piksele.
>
> **0:15** — Gracz widzi fioletową **nutę**. Skok — fala dźwiękowa rozrzuca bajty, które dzielą się na mniejsze, Wirusik zakłada słuchawki, muzyka dostaje perkusję. Ślad robi się fioletowy, skoki są błyskawiczne. Combo ×3, ×4…
>
> **0:22** — Pomarańczowy kafelek **Aktualizacji** w zasięgu. Ryzyko! Skok — pasek skanu skacze do czerwieni, na kafelku „Instalowanie… 34%… 61%…”. Gracz zeskakuje w ostatniej chwili — `+250 RYZYKO!` ×5 combo, `COMBO ×5!`, fioletowy pierścień przez ekran.
>
> **0:24** — Ale skan jest już czerwony i pulsuje — linia ostrzegawcza pojawia się w kolumnie gracza. Obok miga jasnoniebieski **Aparat**. Skok — „klik-szszk!” — biały błysk, dron kręci się z gwiazdkami w oku, linia gaśnie z „pffft”. `FLESZ!` `+50`.
>
> **0:30** — W pośpiechu gracz ląduje na **Koszu**. Pokrywa się otwiera, Wirusik wpada do połowy, nad głową kręci się kółko ładowania. `SPOWOLNIENIE!` Muzyka zwalnia jak zacinająca się taśma. Zbliża się kolejny skan… Gracz z trudem dobija do **Baterii** — `TARCZA!`, zielona bańka.
>
> **0:34** — Wiązka trafia w rząd, w którym stoi Wirusik — `BLOK!`, tarcza pęka w sześciokątne odłamki. Combo przetrwało.
>
> **0:45** — Wynik przekracza 1 500 B. Dron wznosi się na środek, oko zmienia kształt: „ANTYWIRUS v2.0”. Pierwsze okienko „Błąd systemu” wyskakuje na środku planszy, zasłaniając 4 kafelki…

---

## 14. Tabele balansu (wartości startowe)

> Wartości do strojenia w playtestach. Cel: przeciętny nowy gracz przeżywa **60–90 s** w pierwszych grach, doświadczony **3–4 min**.

| Parametr | Wartość |
|---|---|
| Siatka | 4 × 6 (7 rzędów na wysokich ekranach) |
| Zasięg skoku | 1 pole, 8 kierunków |
| Czas skoku (normalny / szybki / wolny) | 200 / 130 / 340 ms |
| Bufor ruchów | 1 |
| Czas infekcji kafelka (do odnowienia) | 2.5 s |
| Czas życia bajtu | 6 s (miga ostatnie 1.5 s) |
| Częstotliwość spawnu bajtów | 1 co 1.2 s (max 8 na planszy) |
| Szansa na złoty bajt | ~8% |
| Okno combo | 1.6 s |
| Infekcji na +1 mnożnika | 5 |
| Maks. mnożnik | ×10 |
| Rdzenie startowe | 3 |
| Nietykalność po trafieniu | 1.5 s |
| Hit-stop przy trafieniu | 80 ms |
| Hitbox bohatera | 70% grafiki |
| Minimalna zapowiedź wiązki | 0.35 s (linia) |
| Promień „uniku o włos” | ½ kafelka |
| Pełny skan systemu | co ~60 s od fazy 4, 3–4 bezpieczne pola |
| Okno ucieczki z Aktualizacji | 1.5 s |
| Przyrost paska przez Aktualizację / Skaner | +20% / +30% |
| Drugie życie | 1× na rundę, 1 rdzeń + tarcza 3 s, pasek skanu → 30% |

---

*Koniec dokumentu. Kolejne kroki: prototyp szarej skrzynki (ruch + wiązki), playtest czytelności zapowiedzi, następnie warstwa „juice” (animacje, glitch, audio) i ekonomia sklepu.*
