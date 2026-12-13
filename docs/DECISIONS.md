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
