# Donau Code

[In Linz spielen](https://donau-code.vercel.app/) · [Testregion Urfahr](https://donau-code.vercel.app/?city=urfahr) · [CI](https://github.com/jfuerlinger/donau-code/actions)

Freitag, kurz vor Dienstschluss. Die Produktion steht und Alex Gruber von Byteufer IT hat den Schlüssel zum Serverraum. Der liegt am Hauptplatz. Das Auto steht in der Straßerau. Viel Glück.

![Alex auf dem Vorplatz neben dem Stadion, im Hintergrund die Neue Donaubrücke](docs/images/spawn.jpg)

Die erste Ansicht ist sofort steuerbar. Danach lädt das Spiel rund 5,5 MB Fototexturen, detailliertere Modelle, Spiegelungen und Schatten nach. Dazu kommen lokale Gebäudeaufnahmen aus dem Stadtmodell 2026. Datenquelle: [3d.linz.at](https://3d.linz.at/). Auf schwächeren Geräten kannst du die [einfache Grafik behalten](https://donau-code.vercel.app/?quality=base).

Die Detailansicht zeigt Linz nach einem Schauer. Pfützen spiegeln die Umgebung. Auf dem Asphalt siehst du Risse und Reifenspuren. Mit der Dämmerung leuchten Fenster und Straßenlampen auf.

![Fahrt auf nasser Straße mit beleuchteten Fenstern](docs/images/strasse.jpg)

[Am Hauptplatz starten](https://donau-code.vercel.app/?view=platz) oder [direkt zur Stadionstiege](https://donau-code.vercel.app/?view=entry). Beide Ansichten lassen den bisherigen Spielstand beim Öffnen unverändert und schalten die automatische Speicherung aus.

![Hauptplatz mit Aufnahmen der Linzer Fassaden](docs/images/hauptplatz.jpg)

[Höhenkarte öffnen](https://donau-code.vercel.app/?view=relief) oder im Spiel **T** drücken. Die Maus zeigt die Geländehöhe. Mit dem Mausrad zoomst du, ein Klick setzt einen Wegpunkt. Die verlinkte [Vergleichskarte](https://de-at.topographic-map.com/map-ktwt6/Linz/) verwendet TessaDEM. Das Spiel berechnet Gelände und Höhenlinien aus dem Landesmodell von Oberösterreich.

![Höhenkarte von Linz mit Donau und Höhenlinien](docs/images/hoehenkarte.jpg)

## Spielen

Du startest auf dem Bürovorplatz. Drücke **E**, fahre mit **W** los und lenke mit **A/D**. Die türkise Linie zeigt die Richtung zum Ziel. Beim ersten Auftrag bleiben vier Minuten. Drücke am Ziel **F**. Nach einem Fehlschlag beginnt ein neuer Versuch.

Acht Hauptaufträge und drei Nebenaufträge führen durch die Stadt. Das Finale fragt nach deiner früheren Entscheidung. Im Log kannst du zum aktuellen Hauptauftrag zurückkehren. Ein Auftragswechsel setzt den verlassenen Auftrag zurück. Auto, E-Scooter und Fahrrad stehen am Vorplatz. Der blaue Aufgang beim Stadion führt bis zur Tribüne. Beim Büro geht es unter dem Vordach durch das Foyer zu den Schreibtischen.

## Fahrzeuge

Auch Autos im Verkehr halten an, wenn du zu Fuß nahe genug kommst. Drücke **E**, klicke auf **Einsteigen** oder direkt auf ein Fahrzeug in Reichweite. Mit **G** kannst du dir an einer freien Stelle ein eigenes Fahrzeug rufen. Wähle **1** für Auto, **2** für E-Scooter oder **3** für Fahrrad.

| Verkehrsauto übernehmen | Frontschaden nach einem Aufprall |
|---|---|
| ![Einsteigen am Straßenrand](docs/images/einstieg.jpg) | ![Zustand und getroffene Zone im Cockpit](docs/images/schaden.jpg) |

Der Zustand sinkt bei stärkeren Kollisionen. Mit Schäden wirst du langsamer, Seitentreffer beeinträchtigen die Lenkung. Bei 0 % Zustand bleibst du liegen. Halte im Stand im Fahrzeug oder daneben **R** für eine kostenlose Reparatur. Fahrzeugruf und Neuladen behalten Schäden bei. Über die Rückkehr zum Vorplatz im Pausemenü setzt du die Fahrzeuge zurück.

| Eingabe | Funktion |
|---|---|
| W / S, A / D oder Pfeile | Vorwärts, rückwärts, drehen und lenken |
| Shift, Leertaste | Laufen, springen oder Fahrzeug abbremsen |
| Klick und Mausbewegung | Kamera führen, mit Esc Maus freigeben |
| E / F | Ein- und aussteigen / am Ziel interagieren |
| G, dann 1–3 | Fahrzeug rufen und direkt losfahren |
| H / R halten | Hupe bzw. Klingel / im Stand reparieren |
| 1–4 oder Klick | Antworten, Schalter umlegen und prüfen |
| J | Auftragslog |
| M | Karte, Klick setzt Wegpunkt, Mausrad zoomt |
| T | Höhenkarte und Geländehöhe am Mauszeiger |
| B | Orthofoto, Straßenachsen gelb und nahe Gebäudeumrisse türkis |
| P / Esc | Pause, speichern, Credits oder zum Vorplatz zurückkehren |
| V | Musik und Geräusche schalten |
| Gamepad | Links bewegen und lenken, rechts schauen, RT/LT Gas und Retour, A springen oder bremsen, Steuerkreuz rechts Fahrzeug rufen, links halten zum Reparieren, RB laufen, Y einsteigen, X reden, LB Log, Ansicht Karte, Menü Pause. Im Dialog A/B/X/Y für 1–4 |

Ton startet nach einer Eingabe. Der Browser speichert lokal je Region. Die Karte zeigt die Luftlinie. Security reagiert auf Stress. Die Welt ist stilisiert, die Firmen und Personen im Spiel sind erfunden.

| Stadion | Straßerau 6 |
|---|---|
| ![Stadion mit Lamellen, Aufgang und Flutlicht](docs/images/stadion.jpg) | ![Bürogebäude mit Fensterbändern](docs/images/buero.jpg) |

| Aufgang mit fünf Zwischenpodesten | Blick zum Spielfeld |
|---|---|
| ![Stadionstiege mit Handläufen und Stufenleuchten](docs/images/stiege.jpg) | ![Tritte zwischen den Sitzreihen](docs/images/feld.jpg) |

## Lokaler Start

Node.js 24 mit npm. Die vorverarbeiteten Daten sind enthalten.

~~~powershell
npm ci
npm run dev
~~~

Öffne die von Vite angezeigte Adresse. Für den Produktionsbuild und die Standardtests genügen diese Befehle.

~~~powershell
npm run build
npm test
npx playwright install chromium
npm run smoke
~~~

Drei zusätzliche Prüfungen verwenden installiertes Chrome und einen laufenden Vite-Server auf Port 5173. Die erste setzt Alex an die Dialogziele. Die zweite fährt mit virtuellen Steuereingaben vom Stadion über den Hauptplatz nach Urfahr. Die dritte testet alle drei Fahrzeugtypen, Aufprall, Speichern und Reparieren in einem isolierten Browserprofil. Timing und Rechnerleistung können die Fahrt beeinflussen.

~~~powershell
node tests/dialogs.mjs
node tests/route.mjs
node tests/drive.mjs
~~~

## Daten-Pipeline

Nur für einen neuen Import. Python 3.12, npm-Abhängigkeiten und mehrere GB freier Speicher erforderlich. Im Projektstamm mit PowerShell unter Windows ausführen.

~~~powershell
py -3.12 -m venv raw/env
raw/env/Scripts/python.exe -m pip install -r tools/pipeline/requirements.txt
raw/env/Scripts/python.exe tools/pipeline/run.py linz
raw/env/Scripts/python.exe tools/pipeline/run.py urfahr
~~~

Unter macOS und Linux funktioniert derselbe Ablauf mit python3.12 und raw/env/bin/python. Die Pipeline lädt offene Quellen in raw, liest CityGML, GeoTIFF, OSM-PBF und WMTS, projiziert nach EPSG 31255 und legt die Ergebnisse in public je Stadt ab. Node komprimiert die Vertexdaten mit Meshopt und Basis Universal erzeugt die Fenstertextur. Die Pipeline benötigt keinen API-Schlüssel.

Für die Gebäude lädt sie zusätzlich rund 610 MB 3D Tiles in den lokalen Cache. Die Zuordnung läuft nach der Meshopt-Kompression. Bei vorhandenen Grundkacheln genügt `raw/env/bin/python tools/pipeline/photos.py` (Windows `raw/env/Scripts/python.exe`). Die Variable `CITY` wählt die Region, Standard ist linz. Die Datei `photos/index.json` nennt pro Kachel Objektzahl, Flächenzahl und Anzahl der Wandflächen. `STRICT_SOURCES` prüft auch `models.lock.json`.

Für ein eigenes, lizenziertes Höhenraster kann das Stadtmanifest optional `"elevation": {"file":"linz.tif"}` enthalten. Die Pipeline liest dann `raw/linz.tif` mit Höhen in Metern und Georeferenzierung. Das Raster muss alle Spielgrenzen abdecken. Vor der Veröffentlichung sind Höhenbezug, Lizenz und Attribution der Ersatzquelle zu prüfen. Die Projektion korrigiert keinen vertikalen Bezugsunterschied.

Die URLs des OSM-Extrakts, des Geländes und des Orthofotos können neuere Daten liefern. Die SHA-256-Liste in tools/pipeline/sources.lock.json erkennt Abweichungen. Für einen strikten Abgleich vor dem Import `$env:STRICT_SOURCES = "1"` setzen. Eine identische Neugenerierung erfordert dieselben Eingabedateien. Die Rohdaten gehören nicht ins Repository.

## Neue Stadt hinzufügen

1. Kopiere cities/urfahr nach cities/meine-stadt. Trage ID, Namen, Bounding Box in WGS84, metrischen Ursprung, Grenzen in Zehnmeterschritten, Datenquellen, lokale Dateinamen, Blattnummern und Lizenzen in manifest.json ein.
2. Entferne das optionale Feld `modelLayers` für Regionen ohne kompatible 3D Tiles. Setze Start, Fahrzeugpositionen, Ortsmarken und Ziele in lokalen Metern. X zeigt ostwärts, Z südwärts. Für eine Region ohne Sondermodelle bleibt heroes leer.
3. Definiere die Aufträge in de.json. Die Validierung in packages/gameplay/quests.ts prüft Ziele, Texte, Belohnung und Optionen. Mit den vorhandenen Mechaniken lassen sich Aufträge ohne Engine-Änderung kombinieren.
4. Starte die Pipeline mit der neuen ID und öffne /?city=meine-stadt. Überprüfe die Lage mit B. Für neue Datenformate oder Projektionen muss tools/pipeline erweitert werden. Ein individuell begehbares Modell erfordert eigene Geometrie im Stadtpaket.
5. Ergänze Quellenangaben, Kontrollpunkte und Tests. npm run build erzeugt die statische Ausgabe in dist. Die GitHub-Anbindung von Vercel veröffentlicht main und erstellt Vorschauen für Pull Requests.

## Aufbau und Lizenzen

- packages/engine enthält Rendering, Physik, Geometrie, Streaming und Verkehrsbewegung.
- packages/gameplay enthält Quests und Klangerzeugung. apps/web verbindet Eingaben, Karte, Spielstand und Oberfläche.
- cities enthält die Stadtpakete. tools/pipeline erzeugt die Daten.
- [Plan](docs/PLAN.md) · [Entscheidungen](docs/DECISIONS.md) · [Genauigkeit und Grenzen](docs/ACCURACY.md)
- [MIT für eigenen Code](LICENSE) · [Datenlizenzen](DATA_LICENSES.md) · [Bibliotheken und Schriften](public/licenses/)

Kartendaten und Screenshots enthalten bearbeitete Daten von © [OpenStreetMap-Mitwirkenden](https://www.openstreetmap.org/copyright) unter ODbL sowie [3d.linz.at](https://3d.linz.at/), [Land OÖ](https://www.doris.at/) und [basemap.at](https://basemap.at/) unter CC BY 4.0.
