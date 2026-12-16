# Entscheidungen

- Eigenständige Low-Poly-Stadt, warme Abendfarben, freie Verfolgungskamera und österreichische IT-Satire. Geometrie, Benutzeroberfläche und Klang entstehen im Projekt.
- Ein npm-Lockfile, ES-Module, striktes TypeScript, Vite ab Projektwurzel. Three WebGPURenderer wählt die Grafik-API. Playwright prüft die tatsächliche Canvas-Initialisierung.
- Entwicklungsrechner macOS. Nutzerbefehle für PowerShell, keine Shell-Verkettungen in der Datenaufbereitung.
- Nur abgeleitete Daten und eigener Code im öffentlichen Repository. Rohdaten, private Vorlagen und Zugangsdaten bleiben lokal.
- M2 nutzt Python für GDAL, PROJ und Osmium. Die Browser-App bleibt rein statisch. Der OSM-Extrakt von BBBike liefert lokal zusammensetzbare Multipolygone. WMTS verwendet die offizielle Matrixbezeichnung für EPSG 3857. Es gibt keine Google-Daten.
- Dezimeterkoordinaten, 250-m-Kacheln mit Gzip und Worker. Brücken aus dem Straßennetz, weil einige CityGML-Brücken als sehr große Gebäude geliefert werden. Das Höhenraster ist zugleich Boden für die Spielfigur.
- M3 hält die Kamera relativ zum Spieler, verschiebt den Szenenursprung pro Bild und lädt Gebäude um die aktuelle Position. Rapier simuliert horizontale Kollisionen gegen nahe Gebäudeumrisse. Vertikal folgen Fahrzeuge der gleichen Dreiecksinterpolation wie das Terrain. Sprünge nutzen Schwerkraft. Das Fahrmodell ist auf direkte Arcade-Steuerung ausgelegt.
- M4 ersetzt die beiden generischen Hüllen über lokale Koordinatenrahmen. Start auf dem Bürovorplatz mit den drei Fahrzeugen in Reichweite. Durch den offenen Durchgang erreicht man Foyer und Büro. Für die Tribüne ist der breite blaue Aufgang vorgesehen.
- M5 trennt das Zod-Schema und den Zustandsautomaten vom deutschen Stadtdrehbuch. Neue Aufträge kombinieren vorhandene Mechaniken. Ein Wechsel im Log setzt den begonnenen Abschnitt zurück. Testpositionen sind nur über das Entwicklungsmodul steuerbar.
- M6 nutzt lokal synthetisierte Klänge per Web Audio nach der ersten Eingabe. Das Tageslicht wechselt in etwa 15 Minuten durch einen Tag. Autos und Spaziergänger pendeln auf nahen OSM-Wegen. Security reagiert ab 55 Stresspunkten. Die Minikarte ist nordorientiert, die Linie zeigt die Luftlinie. Die Kontrollansicht zeichnet die aktuell geladenen Gebäudeumrisse.
- Speichern automatisch alle zehn Sekunden, nach Dialogen und beim Verlassen der Seite. Spielstände sind nach Region getrennt.
- M7 verwendet Meshopt auf quantisierten Wand- und Dachpunkten, Gzip für die äußere Struktur, KTX2 für die prozedurale Fenstertextur und WebP für die Karte. Eine Canvas-Textur überbrückt das Laden des Transcoders. Terrain und Verkehrsnetz bleiben für das Gebiet im Speicher. Gebäudekacheln laden bis 605 m, wechseln ab 430 m zur vereinfachten Hülle und werden nach 750 m freigegeben.
- Die zweite Region ist ein eigener, 400 × 400 m großer Ausschnitt in Urfahr. Dieselben Datenformate und dieselbe Projektion reichen hier aus. Das Stadtpaket wird über die URL gewählt. Andere nationale Bezugssysteme und Datenformate brauchen zusätzliche Konverter.
- Vercel ist über die GitHub-Integration verbunden. Nur die erste Produktion wurde direkt mit der CLI angestoßen. Weitere Stände entstehen durch Push auf main. Der aktuelle Umfang braucht keinen externen Speicher.

## Grafik nach dem Spielstart

- Das erste spielbare Bild verwendet die bisherigen einfachen Modelle. Erst danach lädt ein dynamischer Import das Detailmodul und rund 5,5 MB lokal gehostete Fototexturen. Ein kurzer Vorlauf von 750 ms gibt dem Browser Zeit für erste Eingaben.
- Materialdaten laden vor dem Umbau. Fehlt eine Datei, bleibt die Basisansicht spielbar. Mit `?quality=base` lässt sich diese Ansicht beibehalten. Die Tests verzögern oder blockieren die Asphalttextur gezielt.
- GPU-Uploads und Modellwechsel verteilen sich auf mehrere Bilder. Three.js bereitet den Bodenshader asynchron vor. Beim ersten Übersetzen weiterer Shader sind kurze Ruckler möglich. Die Grafik wechselt ohne Neuladen des Spielstands, der Steuerung oder der Kollisionen.
- Straßen, Gehwege, Grün und Wasser teilen eine aus den Kartendaten erzeugte Maske. PBR-Materialien nutzen fotografierte Oberflächen, Normalen und Rauheit. Sonnenlicht wirft dynamische Schatten im unmittelbaren Umfeld. Glanz auf Lack und Glas nutzt ein Himmelsbild. Die Fenster, Rucksäcke, Kleidung, Autos und Baumkronen entstehen im Spiel.
- Keine Bilder aus Google Maps, Earth oder Street View. Die überprüfte Bildreferenz aus dem Stadtmodell zeigte eine Dachaufsicht. Für die Straßensicht verwenden wir [freie Materialaufnahmen](../DATA_LICENSES.md#fototexturen). Sie erhöhen die Oberflächendetails. Die tatsächliche Farbe, Ausstattung und Alterung jeder Linzer Fassade lässt sich daraus nicht ableiten.

## Abendlicht und nasse Straßen

- Als Motiv dient ein Sommerabend nach einem Schauer. Der Himmel wechselt zwischen Blau, Koralle und Violett. Fenster, Straßenlampen und Rücklichter leuchten bei Dämmerung. Der Nässefilm bleibt auch tagsüber sichtbar.
- Eigene Shader kombinieren die vorhandenen CC0-Materialien mit Rissen, Reifenabrieb, Flecken und variabler Rauheit. Eine lokale Straßenmaske folgt Alex in 24-m-Schritten. Grashalme entstehen als Instanzen auf einem festen Weltgitter. Die detaillierte Grafik braucht keine weiteren Bilddownloads.
- Die zweite Kamera rendert für Wasser, Pfützen und den Bürovorplatz ein gemeinsames Spiegelbild mit 512 × 288 Pixeln. Bei wiederholt über 70 ms pro Bild pausiert diese Kamera vier Sekunden. Die Oberfläche bleibt dann über die Umgebungsbeleuchtung sichtbar.
- In der Detailansicht liegen die Wasserflächen auf einer eigenen Ebene. Die Ufer folgen den OSM-Polygonen und schließen zum Höhenraster hin ab. Siehe [Genauigkeit](ACCURACY.md).

## Häuser und Stiegen

- Die Stadtgeometrie liefert Wandbreite, Lage und Traufhöhe. Pro Fassade teilen sich Fenstertextur und 3D-Details dasselbe Raster. Alle Teilflächen des Grundrisses bestimmen, wohin die Fassade zeigt. Der Gebäudestandort bestimmt die wiederkehrende Gestaltung. Kleine rechteckige OSM-Ergänzungen können ein Walmdach innerhalb ihrer vorgegebenen Höhe erhalten.
- Erst nach dem Laden der Detailstufe entstehen Erker, Balkone, Fensterläden, Portale und Geschäftsauslagen. Drei wiederverwendbare Instanzpuffer begrenzen die Geometrie im Umkreis von 127 m. Die nächsten Fassaden haben Vorrang. Nach 11 m oder nach einem Wechsel der Kacheln wird die Auswahl aktualisiert.
- Ein gemeinsamer Stufenplan bestimmt Auftritt, Höhe und Gehfläche. Die Kamera gleicht die Höhensprünge teilweise aus. Alex hebt beim Gehen die Knie. Die äußere Stadionstiege ist für Fußgänger reserviert. Die Sitzreihen verwenden eine gemeinsame Sitzschale mit Rückenlehne.
- Die Umgebungsrouten für Verkehr und Passanten werden beim Laden auf Überschneidungen mit der Außenstiege geprüft. Eine großzügige Sperrfläche schließt auch Routen in unmittelbarer Nähe aus. Die Daten für Straßen und Wege bleiben unverändert.
- Dauern nach dem ersten Bild beim Laden drei sichtbare Frames hintereinander je über 175 ms, halbiert das Spiel die interne Auflösung pro Achse für diesen Seitenaufruf. Bei bereits reduzierter Auflösung entfallen beim Aufbau der Detailansicht die dynamischen Schatten und der zusätzliche Spiegelungsdurchlauf. Die neuen Fassaden und Stiegen bleiben sichtbar.

## Fahrzeuge und Schäden

- Der Fahrzeugtyp bestimmt Steuerung und Questbedingungen. Eine eigene Platznummer unterscheidet jedes Auto. Verkehrsautos halten bei Alex zu Fuß an. Nach dem Einsteigen bleibt das Auto unter seiner Kontrolle und anschließend am Abstellort. Der Spielstand enthält Positionen und Schäden. Vorhandene Spielstände starten mit unbeschädigten Fahrzeugen.
- Auf einer freien Fläche kann Alex zu Fuß eines der drei eigenen Fahrzeuge rufen. Die Platzsuche prüft Fahrzeuggestalt, Wege zu den Ecken, Gelände, andere Fahrzeuge und Stiegen. Der Ruf versetzt das Fahrzeug samt vorhandenen Schäden. Bei zu wenig Platz bleibt es stehen.
- Die feste Stadtgeometrie kollidiert über Rapier mit einem abgerundeten Fahrzeugkörper. Beim Aufprall bestimmen Bewegungsrichtung und Geschwindigkeitsverlust den Schaden. Bei Kontakten mit anderen Fahrzeugen zählt die Annäherungsgeschwindigkeit. Eine Sperre von 0,7 s verhindert Mehrfachschäden durch denselben Aufprall.
- Front, Heck, linke und rechte Seite speichern getrennte Schadenspunkte. Die Summe ist auf 100 begrenzt. Das Spiel reduziert Beschleunigung und Höchstgeschwindigkeit, bei Seitenschäden zusätzlich die Lenkreaktion. Eigene Fahrzeuggeometrien entstehen erst beim ersten Schaden. Dadurch verformt ein Treffer keine Kopien desselben Modells im Verkehr.
- Reparaturen sind kostenlos, auch bei einer Panne. Dafür muss Alex 1,65 Sekunden lang im oder neben dem stehenden Fahrzeug bleiben und die Reparaturtaste halten. Der Notebook-Schaden einer Mission bleibt davon unabhängig.

## Linzer Stadtmodell 2026

- Die beiden im Stadtviewer sichtbaren Ebenen liefern triangulierte Flächen mit Bildkoordinaten. Die Pipeline verwendet die feinsten Kacheln der Ebenen für texturierte Gebäude und Dachbilder. Sie liest weder Adressfelder noch Objektmetadaten aus. Eingaben bleiben unter `raw/`.
- Im Spiel startet weiterhin die CityGML-Hülle von 2025. Die nächste Ansicht ersetzt passende einzelne Flächen durch die vermessenen Dreiecke mit lokalen WebP-Bildausschnitten. Freistehende Dekorationen entfallen vor diesen Fassaden. Grundrisse, Kollisionen und die vereinfachte Fernansicht bleiben gleich.
- Maximal zwei Kacheln laden gleichzeitig nach, bis 380 m Abstand zur Kachelmitte. Ab 510 m werden Fotos und zusätzliche Geometrie freigegeben. Die Bilder sind auf höchstens 3072 Pixel Kantenlänge pro Kachel begrenzt. Wandbilder erhalten mehr Platz als Dächer.
- Die beiden begehbaren Modelle bleiben ausgespart. Die neue Dachkontur am Stadion und die gestaffelten Büroflügel folgen den lokalen Koordinaten der Linzer Modellflächen. Die eigenen Materialien vermeiden Stadionwerbung. Der Aufgang und das Foyer bleiben zugänglich.

## Höhenkarte

- Die [Vergleichskarte für Linz](https://de-at.topographic-map.com/map-ktwt6/Linz/) nennt [TessaDEM](https://tessadem.com/) als Höhenquelle. Das 30-m-Modell verwendet EGM96. Der Anbieter verlangt einen Schlüssel für die [API](https://tessadem.com/elevation-api/) oder eine gesonderte Anfrage für Rohdaten. Ohne Zugang bleibt die Karte als externer Vergleich verlinkt. Es werden keine fremden Kartenbilder ausgeliefert.
- Das Spiel verwendet das 0,5-m-Geländemodell des Landes OÖ. Je 5 m wird ein gemittelter Wert gespeichert. Das Geländegitter und die Höhe für die Bewegung haben dieselbe Diagonale in jeder Zelle. Für die Abfrage auf der Karte liegt eine separate Datei mit den Werten vor den Spielanpassungen bereit. Sie lädt erst beim Öffnen.
- Der Testfahrer nutzt bei einer Panne die reguläre Reparaturtaste am Gamepad. Der vorherige Lauf blieb nach einem Verkehrsunfall stehen. Weder Kollisionsprüfung noch Schaden werden für die Fahrt abgeschaltet.
