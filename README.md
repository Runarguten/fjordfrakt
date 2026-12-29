# Fjordfrakt · 0.1.2 tidleg alfa

Parker alle køyretøya i kørekkjefølgje. Trykk på feltet som skal ta imot den første bilen. Talet på knappen viser ledige plassar. Grå bilar er allereie om bord. Spar eit langt felt til bussen. Angre er gratis, og Vis hint finn eit lovleg val eller viser kor langt tilbake du må gå.

Opne index.html direkte med dei andre filene i same mappe. For ei frittståande utgåve, køyr `node build.cjs` og opne Fjordfrakt.html. Køyr `node --test test.cjs` for å sjekke alle turane.

## Vidare arbeid

Les AGENTS.md og PLAN.md først. rules.js inneheld dei 48 turane og løysaren. app.js styrer grensesnitt og lokal lagring. Motivet er teikna i index.html og style.css. Den nye speleforma har eigen lagringsnøkkel. Poeng og kai frå kasseprototypen blir verande i den gamle lagringa. Originalen ligg i Git ved f0736d8.

## Utfordringar

Tur 25 kan startast direkte. Tur 25–30 krev at bilar med bokstav kjem til rett felt. Tur 31–36 legg til felt med maks lengd 2. Tur 37–42 lærer deg å veksle felt. Tur 43–48 kombinerer alle reglane og har éi løysing kvar. Fullfør utan hint og angre for stjerne. Tidlegare turar og lagringar er bevarte.

Køyr `node generate.cjs` for å gjenskape kandidatane for tur 25–48. Generatoren samanliknar vinnande sekvensar med alle avslutta sekvensar innanfor kvar regelgruppe. Denne sorteringa er ikkje ei måling av kor vanskeleg det er for menneske.
