# Pekkas Pokal · genomgång av gränssnittet

Granskningen omfattade översikten, medaljligan, historiken, utmärkelserna,
statistiken, sångboken och arkaden. Årssidor, personprofiler, spelens
informationspaneler samt navigering med tangentbord och pekskärm ingick också.
Resultat, medaljregler och tidigare adresser finns kvar.

## Från första besök till spelstart

| Område | Vad vi såg | Förändring |
| --- | --- | --- |
| Översikt | På telefon hamnade vägen till årets tävling långt ned. | Mästarens namn öppnar profilen. Resultat och spel sitter direkt vid pokalen. Medaljligans tre första syns bredvid nedräkningen på större skärmar. |
| Identitet | Startsidan, spelens affischer och länkbilder hade olika bildspråk. | Ett kustlandskap, det befintliga älgmärket och en palett i grönt, guld och elfenben går igen i båda temana. Varje huvudvy har en egen illustration. |
| Sökning | För att hitta en viss person eller tävling behövde man veta var man skulle börja. | Gemensam sökning leder till deltagare, år, spel, sånger och utmärkelser. Alla träffar har en egen adress. |
| Medaljer | En filtrerad lista kan lätt förväxlas med en ny rangordning. | Platssiffran följer den totala medaljligan när man söker och sorterar. Rubrikerna visar aktuell ordning även för skärmläsare. |
| Krönika och karta | Många kartnålar låg nära varandra. Den senaste tävlingsplatsen kunde också visas som nästa destination. | Välj ort och år direkt, gå till resultatet eller starta en rundtur. Arrangörer och namn på pallen går att söka i krönikan. |
| Utmärkelser | Poängligan och alla märken gjorde sidan lång, särskilt på telefon. | Poängligan har en egen flik. Galleriet visar tolv i taget. Sökning och filter omfattar alla märken, även låsta. Tryck på ett personligt märke för att läsa om det. |
| Statistik | Att jämföra flera deltagare krävde att man svepte mellan kort. | En sorterbar tabell öppnas först på telefon. Snabbvalen räknar genomförda tävlingar. Urval utan kända resultat har ett eget meddelande. |
| Profiler och år | Det var svårt att snabbt skilja sidorna åt. | Profilen har en egen namnrubrik mot landskapet. Årets gren har ett emblem och pallen följer medaljligans form. |
| Sångbok | En lång lista och fast textstorlek försvårade läsning på håll. | Filtrera efter titel, författare eller år och välj textstorlek med A− eller A+. |
| Spel | Det senaste spelets stora affisch sköt startknappen nedåt. Ljusa himlar gjorde vissa poäng svåra att läsa. | Arkaden har en bred förstaplats, kategorier och slumpval inom urvalet. Varje spel har ett laddkort och möjlighet att försöka igen. Poäng har en mörk bakgrund i ljusa scener. |

Vid 390 pixlars bredd sjönk den uppmätta höjden för utmärkelsernas första vy
från 11 903 till cirka 3 200 CSS-pixlar. Måttet avser befintliga resultat och
kan ändras när fler år läggs till.

## Teknik och underhåll

- Sökningen körs lokalt. Stavningen i arkivet bevaras även när sökordet saknar svenska tecken.
- Vite tar med typsnitt, Chart.js, Leaflet och licenser i bygget. Three.js och de tillägg som spelen importerar får egna moduler i `dist/vendor/three`. Vite bygger om dem vid publicering.
- Kartplattorna hämtas från externa karttjänster när kartan närmar sig skärmen. Väljaren och länkarna till årssidor fungerar även om kartplattorna saknas.
- Bilderna i `public/brand` omfattar älgmärket, två AI-genererade illustrationer, en stillbild av den egna 3D-modellen och en lagerkrans i SVG. Med utvecklingsservern igång skapar `node scripts/render-brand.mjs` nya startikoner och en länkbild av sidans grafik.
- Den animerade pokalen använder tävlingsresultaten. Stillbilden behöver uppdateras efter en ny gravyr om även datasparläget ska visa de senaste vinnarna.

## Kontroller inför publicering

Kör `npm ci`, `npm test -- --run`, `npm run lint`, `npm run build` och
`npm run share-pages`. Starta därefter `npm run dev` i ett separat fönster.
Webbläsartesterna använder Playwright med Chromium. `GAME_URL` kan ange
en annan server eller ett färdigt bygge med avslutande snedstreck.

| Kontroll | Omfattning |
| --- | --- |
| `npm run test:site` | 320, 390, 768 och 1280 pixlar, båda temana, sökning, länkar, filter, tomma urval, sortering, textstorlek och återställning |
| `npm run test:games` | Alla 15 spel i datorläge, stående och liggande telefon, inklusive start, bild, paus, fortsättning och avslut |
| `node scripts/check-arcade-shell.mjs` med `GAME_URL` | Fokus, tangentbord och paus i det delade spelgränssnittet |

Kontrollera också att en spelstart med avbruten modulhämtning visar
**Försök igen**, att kartans rundtur stannar när man lämnar sidan och
att pokalen går att vrida med tangentbord när minskad rörelse är aktiverad.
Webbläsarens telefonlägen täcker inte skillnader mellan fysiska enheter.
