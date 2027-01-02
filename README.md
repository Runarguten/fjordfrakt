# Fjordfrakt · 0.1.7 tidleg alfa

Parker alle køyretøya i kørekkjefølgje. Trykk på feltet som skal ta imot den første bilen. Talet på knappen viser ledige plassar. Grå bilar er allereie om bord. Spar eit langt felt til bussen. «Ta tilbake» flyttar den siste bilen fremst i køen, og Vis hint finn eit lovleg val eller viser kor langt tilbake du må gå.

Opne index.html direkte med dei andre filene i same mappe. For ei frittståande utgåve, køyr `node build.cjs` og opne Fjordfrakt.html. Køyr `node --test test.cjs` for å sjekke alle turane.

## Vidare arbeid

Les AGENTS.md og PLAN.md først. rules.js inneheld dei 78 turane og løysaren. app.js styrer grensesnitt og lokal lagring. Motivet er teikna i index.html og style.css. Den nye speleforma har eigen lagringsnøkkel. Poeng og kai frå kasseprototypen blir verande i den gamle lagringa. Originalen ligg i Git ved f0736d8.

## Utfordringar

Tur 25 kan startast direkte. Tur 25–30 krev at bilar med bokstav kjem til rett felt. Tur 31–36 legg til felt med maks lengd 2. Tur 37–42 lærer deg å veksle felt. Tur 43–48 kombinerer alle reglane og har éi løysing kvar. Fullfør utan hint og angre for stjerne. Tidlegare turar og lagringar er bevarte.

Køyr `node generate.cjs` for å gjenskape kandidatane for tur 25–48. Generatoren samanliknar vinnande sekvensar med alle avslutta sekvensar innanfor kvar regelgruppe. Denne sorteringa er ikkje ei måling av kor vanskeleg det er for menneske.

## Kapteinsprøver og tid

Vel tur 49, 55, 61, 67 eller 73 direkte frå kartet. Kvart kapittel har seks turar. Dette er forenkla spelereglar.

- 49–54. Vekta på A+B og C+D kan skilje med høgst fem tonn under lasting. Siste bil må gi lik vekt.
- 55–60. To bilar med ! kan ikkje overlappe i lengderetninga i nabofelt.
- 61–66. Køyr av frå baugen. S1 til Husevågøy må stå før S2 til Oldeide i same felt.
- 67–72. Hald eit felt ledig til ambulansen (+) kan køyre heilt fram.
- 73–78. Kombiner reglane med reservert felt. Kvar tur har berre éi løysing.

Vel Tidsprøve på startkortet eller i kartet. Avgang etter 30 sekund på tur 1–48 og 60 sekund vidare. Klokka går i bakgrunnen. Du kan ta bilar tilbake, hint er av. Beste tid per tur blir lagra lokalt. Tidsprøver endrar ikkje vanlege forsøk, stjerner eller tilgang. Omlasting avbryt tidsprøva.

Køyr `node generate-special.cjs` for å gjenskape kandidatane. Køyr `node --test test.cjs` etter endringar. Plasseringa av tidlegare bilar er del av tilstanden på spesialturane. Same tal ledige plassar kan gi ulike lovlege trekk.

## Hint og kontroll av alle turane

Vis hint følgjer køen til du trykkjer Skjul hint eller byter tur. Etter eit feilval kan du angre akkurat dei trekka som må gjerast om. Du stadfestar sjølv med den gule knappen. Tidsprøva er utan hint.

Køyr `node verify.cjs` for å samanlikne alle lovlege trekkrekkjer med ein eigen modell av dekket. Testen krev at kvart hint fører til ei løysing med færrast mogleg angringar.

Køyr `python verify-ui.py` med Playwright og Chromium installert for å teste eit feilval på tur 73 og spele gjennom alle 78 turane med hint.

## Lagra forsøk

Grå bilar merkte «Låst» står fast. Den gule ramma viser siste parkering. Når eit hint krev fleire bilar tilbake, får alle desse gul ramme. Den gule knappen tek dei tilbake samla. «Ta tilbake» flyttar berre den siste. Grøn markering viser feltet du skal parkere i.

Vel «Start turen på nytt» på startkortet for lagra forsøk eller under «?» på ein vanleg tur. Stadfest for å leggje alle dine bilar tilbake i køen. Stjerner, rekordar og fullførte turar blir verande.

## Heim

Spelet opnar på ei eiga framside. Trykk «Heim» på startkortet eller øvst til venstre på dekk for å kome dit. «Spel frå tur 1» beheld fullførte turar og stjerner. Du kan halde fram med same kø, velje tur eller starte på nytt. I tidsprøva må du stadfeste før du går heim. Klokka går fram til du stadfestar.
