# Geometrie und Grenzen

Die Karte nutzt MGI / Austria GK Central (EPSG 31255), X nach Osten, Z nach Süden, Y in Metern über 250 m Gebrauchshöhe. Ursprung bei Rechtswert 71 500 und Hochwert 353 000. Die metrischen Grenzen sind gegenüber dem WGS84-Wunschrechteck gerundet. Die Umrechnung erfolgt mit PROJ. Keine unabhängige Vermessung im Gelände.

- OSM-Stützpunkte der Straßen und CityGML-Polygone behalten beim Runden auf Dezimeter rechnerisch höchstens 7,1 cm horizontalen Rundungsfehler. Projektion, Aktualität, Aufnahmefehler und abweichende Datensätze sind darin nicht enthalten. Die 2-m-Grenze ist für die gesamte Szene nicht nachgewiesen.
- Das 2025 als LoD2 angebotene Modell enthält auch lod3MultiSurface. Außenringe von Wänden und Dächern werden trianguliert. Löcher, Glasdetails und Materialien werden vereinfacht. Adressen und Originalfotos sind nicht Teil der Ausgabe. OSM-Lückenfüller nutzen gemeldete Höhe, Geschosszahl oder einen Vorgabewert.
- Höhen aus geglättetem 10-m-Raster. Gewässer und Brückenauffahrten modelliert, gemeinsame Fahrfläche ohne Unterführungen. Brückenhöhen, Straßenbreiten, Markierung und Fassaden sind Näherungen. Die Kartentextur liefert keine zusätzlichen Höhenmessungen.
- Die Orthofotoebene wird über die vier projizierten Ecken entzerrt. Unterschiede zwischen Bebauungsständen, Vegetation, Bildversatz auf Dächern und Rasterung sind zu erwarten.

## Straßerau

Die Achsen und Größen wurden aus Blatt 5336501 abgeleitet. Das Büro (Strasserau_6) liegt bei etwa (235, −686), die Unterkante bei 254,4 m und der höchste Aufbau bei 280,8 m. Beim Stadion (Donau_ACAD_3) hat das große Grundpolygon rund 111 × 77 m, Mittelpunkt (194, −562). Die Bauhöhen im Modell reichen von 253,5 bis 284,4 m. Die vereinfachten Hüllen weichen an Vorsprüngen und Ecken um mehr als zwei Meter ab.

Die [Projektbeschreibung der ILG](https://ilg-linz.at/projekt/donauparkstadion/), die [Eingangsansicht](https://www.ostadium.com/stadium/3175/hofmann-personal-stadion) und der [Rechnungshofbericht](https://rechnungshof.gv.at/rh/home/home/2026_3_OOe_Donauparkstadion.pdf) stützen die erhöhte Spielfläche, Lamellen und Dachkonstruktion. Die [Objektbeschreibung](https://auftragone.com/notices/planerleistungen-neugestaltung-telekom-gebaeude-1121347) und die 3D-Daten ordnen das Büro zu. Keine privaten Referenzen vorhanden. Fassadenfarben, Fenstertakt, Tribünenreihen, Flutlicht, Eingang, Treppe, Möblierung und Zugänge sind gestalterische Annahmen. Kein Anspruch auf originalgetreue Innenräume.
