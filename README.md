# Klimaeinkommen Schweiz

Statische Webseite. Keine Abhängigkeiten, kein Build-Schritt, kein Framework.

## Dieses Paket

Es ist ein **vollständiger Satz**, zusammengestellt aus den Dateien, die am 17. Dezember
2026 auf klima-einkommen.ch liefen, plus dem neuen Anmeldeformular. Enthalten und
unverändert übernommen sind dabei auch der Work-in-Progress-Banner und die Kontaktadresse
`schulihuli@gmail.com`.

| Datei | Inhalt |
|---|---|
| `index.html` | Gerüst der Seite, neu mit Anmeldeformular |
| `i18n.js` | Alle Texte der Seite, Deutsch und Englisch |
| `model.js` | Annahmen und Emissionsfaktoren, mit Quellenangaben |
| `app.js` | Rechner, Diagramme, Sprachumschalter |
| `form.js` | Anmeldeformular samt eigenen Texten |
| `style.css` | Gestaltung |
| `favicon.svg` | Icon |

Den ganzen Ordner hochladen, dann ist alles auf demselben Stand.

Das Formular ist bewusst eigenständig: Es bringt seine Texte selbst mit und liest die
Sprache aus dem `lang`-Attribut der Seite. Darum lässt es sich später ändern, ohne
`i18n.js` oder `app.js` anzufassen.

## Aufschalten

Das Vercel-Projekt `klimaeinkommen` hängt an diesem Repository. Jeder Push auf `main`
schaltet automatisch auf klima-einkommen.ch auf. Es braucht kein Hochladen von Hand mehr.

Zwei Dinge, die dabei gern übersehen werden:

- Vercel baut **nicht rückwirkend**. Commits, die vor dem Verbinden entstanden sind,
  lösen nichts aus — erst der nächste Push nach dem Verbinden.
- Wer weiterhin einen Ordner ins Dashboard zieht, erzeugt eine Aufschaltung an diesem
  Repository vorbei. Danach stimmen Live-Stand und `main` nicht mehr überein. Besser
  alles über Commits laufen lassen.

Zurückrollen geht in Vercel unter Deployments mit «Promote to Production» auf einer
älteren Aufschaltung.

## Anmeldeformular einrichten

Das Formular im Schluss-Abschnitt schickt jede Anmeldung als E-Mail weiter. Es gibt keine
Datenbank: Die Anmeldungen sammeln sich im Postfach.

**Einmalig, vor dem Aufschalten:**

1. In `form.js` ganz oben bei `ENDPOINT` die eigene Adresse eintragen:
   `https://formsubmit.co/ajax/schulihuli@gmail.com` (bereits eingetragen)
2. Seite aufschalten, Formular einmal selbst ausfüllen und abschicken.
3. FormSubmit schickt eine Mail mit einem Bestätigungslink. **Den anklicken** — vorher
   kommt keine einzige Anmeldung an. Das ist der häufigste Fehler.
4. In derselben Mail steht ein Alias wie `a1b2c3d4e5`. Diesen statt der Adresse eintragen:
   `https://formsubmit.co/ajax/a1b2c3d4e5`. Danach steht die Mailadresse nicht mehr im
   Quelltext, wo Spam-Roboter sie einsammeln.

**Anderer Dienst:** Jeder Dienst, der JSON entgegennimmt, funktioniert gleich — Formspark,
Getform, Web3Forms, Formspree. Nur `ENDPOINT` ersetzen.

**Grenzen:** FormSubmit ist gratis und ohne Verfügbarkeitsgarantie. Für eine laufende
Kampagne mit vielen Anmeldungen lohnt sich ein bezahlter Dienst oder eine eigene Datenbank
— dann landen die Anmeldungen auch in einer Liste statt nur im Postfach.

**Datenschutz:** Name, E-Mail und ein Kommentar zu einem politischen Vorhaben gelten in der
Schweiz als besonders schützenswerte Personendaten, weil sie auf eine politische Haltung
schliessen lassen. Das Formular hat darum ein Einwilligungs-Häkchen, das angekreuzt werden
muss, und einen Hinweis darauf, wer die Daten bearbeitet und wie man die Löschung verlangt.
Das Datum der Einwilligung wird mitgeschickt. Vor einem echten Kampagnenstart gehört dazu
eine vollständige Datenschutzerklärung; das hier ist das Minimum, keine Rechtsberatung.

## Texte ändern

Alle Texte der Seite stehen in `i18n.js`, je einmal unter `de:` und unter `en:`. Die
Schlüssel sind in beiden Sprachen gleich, im HTML steht nur `data-i18n="schlüssel"`.
Deutsch ist die Vorgabe, `?lang=en` schaltet um.

Die Texte des Anmeldeformulars stehen **nicht** dort, sondern zuoberst in `form.js` im
Objekt `TEXT`, ebenfalls zweisprachig.

## Zahlen ändern

Alles steht in `model.js`, mit Quellenangabe im Kommentar.

**`MODEL`** — die Auszahlung: `avgT` (10,2 t pro Person und Jahr, Schweizer Verbrauch,
Landis 2025), `residents` (9 Mio.), `units` (8,46 Mio. Auszahleinheiten: Erwachsene 1,0,
Kinder 0,5, Alleinlebende 1,5), `deduction` (2 % für Verwaltung und Härtefallfonds),
`minPrice`/`maxPrice`/`startYear`/`endYear` (Preispfad 100 Franken 2028 bis 400 Franken
2050) und `sources` (die Aufteilung der 10,2 t auf Auto, fossile Heizung und Übriges).

**`PAID`** — was eine Quelle heute schon trägt: Benzin und Diesel rund 330 Franken pro
Tonne über Mineralölsteuer und Zuschlag, Heizöl und Gas 120 über die CO₂-Abgabe, alles
andere nichts.

**`DETAIL`** — die Emissionsfaktoren jeder Kategorie, mit Quellen im Kommentar.
**`PRESETS`** — die groben Reglerstufen, jede eine fertige Detaileinstellung.
**`ITEMS`** — die Beispiele in der Liste «was wird teurer».
**`PATH_INDEX`** — der gesetzliche Absenkpfad (1990 = 100).

## Wie der Rechner rechnet

**Auffüll-Logik.** Erhoben wird nur die Differenz zwischen dem einheitlichen Preis und
dem, was eine Quelle heute schon trägt. Die bestehenden Abgaben bleiben, wo sie sind — die
Mineralölsteuer also beim Strassenfonds. In den Topf des Klimaeinkommens fliesst nur der
Aufschlag, und der geht vollständig zurück. Was alle einzahlen, ist genau das, was
ausbezahlt wird. Bei 100 Franken pro Tonne sind das rund 780 Franken pro Erwachsenem und
Jahr.

Folge davon, und das ist die zentrale Botschaft der Seite: Bei 100 Franken ändert sich an
der Zapfsäule und auf der Heizrechnung gar nichts. Teurer wird nur, was heute gratis
davonkommt — Fliegen, Rindfleisch, Crevetten, eingeführte Waren.

**Zwei Abgabewerte pro Bereich, mit Absicht.** `sectorPaid` ist das Preisniveau, auf dem
der Aufschlag erhoben wird, und gilt für den ganzen Bereich. `paidBy` ist der ehrliche
Wert dafür, was eine einzelne Wahl heute tatsächlich kostet. Ohne diese Trennung würde die
saubere Wahl bestraft: Ein Benziner zahlt dank Mineralölsteuer keinen Aufschlag, der
Ladestrom eines Elektroautos aber den vollen Preis — Umsteigen käme teurer. Mit der
Trennung kostet das Elektroauto in der Kategorienanzeige 0 Franken und der Benziner 792,
und das Nettoergebnis wird durch einen Umstieg nie schlechter.

**Perimeter.** Erfasst werden alle Emissionen des Schweizer Verbrauchs, auch die
importierten — rund 10,2 t pro Person und Jahr. Die reine Inlandbetrachtung (37,5 Mio. t)
wird bewusst nicht verwendet: Drei Viertel der Schweizer Klimabelastung entstehen im
Ausland, ein System ohne sie würde höchstens ein Viertel des Problems lösen und Produktion
über die Grenze verdrängen. Achtung: Das Pricing Model in der Cleantech21-Präsentation
rechnet territorial und kommt deshalb auf deutlich andere Auszahlungsbeträge. Die beiden
Perimeter sollten nicht nebeneinander kommuniziert werden.

**Kalibrierung.** Ein genau durchschnittlicher Haushalt landet bei 10,2 t pro Person und
kommt bei jedem Preis knapp über null heraus. Familien und Wohngemeinschaften gewinnen,
Vielflieger mit Ölheizung verlieren bei jedem Preis. Eine Abweichung zum Modell von
Cleantech21 bleibt: Wegen des Zuschlags von 150 % für Alleinlebende gewinnen diese hier
etwas häufiger als dort.

**Offener Punkt.** Die Gewinnerzahl «7 von 10 Haushalten» stammt aus dem Auszahlungsmodell
von Cleantech21, gerechnet auf territorialen Emissionen bei 200 Franken pro Tonne. Unter
Auffüll-Logik dürfte der Anteil eher steigen, weil dann nur noch Fliegen, Fleisch und
Importe bepreist werden und diese stärker einkommensabhängig sind als Heizen und Tanken.

## Hinweis

Alle Beträge sind Modellrechnungen, keine Prognosen. Der Rechner nimmt an, dass niemand
sein Verhalten ändert.
