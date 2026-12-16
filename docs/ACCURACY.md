# Geometrie und Grenzen

Die Karte nutzt MGI / Austria GK Central (EPSG 31255), X nach Osten, Z nach Süden, Y in Metern über 250 m Gebrauchshöhe. Ursprung bei Rechtswert 71 500 und Hochwert 353 000. Die metrischen Grenzen sind gegenüber dem WGS84-Wunschrechteck gerundet. Die Umrechnung erfolgt mit PROJ. Keine unabhängige Vermessung im Gelände.

- OSM-Stützpunkte der Straßen und CityGML-Polygone behalten beim Runden auf Dezimeter rechnerisch höchstens 7,1 cm horizontalen Rundungsfehler. Projektion, Aktualität, Aufnahmefehler und abweichende Datensätze sind darin nicht enthalten. Die 2-m-Grenze ist für die gesamte Szene nicht nachgewiesen.
- Das 2025 als LoD2 angebotene Modell enthält auch lod3MultiSurface. Außenringe von Wänden und Dächern werden trianguliert. Löcher, Glasdetails und Materialien werden vereinfacht. Die Grundansicht enthält keine Originalfotos. OSM-Lückenfüller nutzen gemeldete Höhe, Geschosszahl oder einen Vorgabewert.
- Höhen aus geglättetem 5-m-Raster. Gewässer und Brückenauffahrten modelliert, gemeinsame Fahrfläche ohne Unterführungen. Brückenhöhen, Straßenbreiten, Markierung und Fassaden sind Näherungen. Die Kartentextur liefert keine zusätzlichen Höhenmessungen.
- Die Orthofotoebene wird über die vier projizierten Ecken entzerrt. Unterschiede zwischen Bebauungsständen, Vegetation, Bildversatz auf Dächern und Rasterung sind zu erwarten.

## Straßerau

Die Achsen und Größen wurden aus Blatt 5336501 abgeleitet. Das Büro (Strasserau_6) liegt bei etwa (235, −686), die Unterkante bei 254,4 m und der höchste Aufbau bei 280,8 m. Beim Stadion (Donau_ACAD_3) hat das große Grundpolygon rund 111 × 77 m, Mittelpunkt (194, −562). Die Bauhöhen im Modell reichen von 253,5 bis 284,4 m. Die vereinfachten Hüllen weichen an Vorsprüngen und Ecken um mehr als zwei Meter ab.

Die [Projektbeschreibung der ILG](https://ilg-linz.at/projekt/donauparkstadion/), die [Eingangsansicht](https://www.ostadium.com/stadium/3175/hofmann-personal-stadion) und der [Rechnungshofbericht](https://rechnungshof.gv.at/rh/home/home/2026_3_OOe_Donauparkstadion.pdf) stützen die erhöhte Spielfläche, Lamellen und Dachkonstruktion. Die [Objektbeschreibung](https://auftragone.com/notices/planerleistungen-neugestaltung-telekom-gebaeude-1121347) und die 3D-Daten ordnen das Büro zu. Keine privaten Referenzen vorhanden. Fassadenfarben, Fenstertakt, Tribünenreihen, Flutlicht, Eingang, Treppe, Möblierung und Zugänge sind gestalterische Annahmen. Kein Anspruch auf originalgetreue Innenräume.

## Umfang der Prüfung

Der große Ausschnitt umfasst 2 800 × 2 900 m. Der Import ergibt 10 968 CityGML-Objekte, 567 OSM-Ergänzungen, 10 333 Straßen- und Wegabschnitte und 127 Gleisabschnitte. Objekte können Teile eines Bauwerks sein. Die Stadt wurde nicht Haus für Haus kontrolliert. Nahgeometrie und vereinfachte Fernansicht unterscheiden sich. Ein Teil der Häuser kann schweben oder ins Gelände ragen. Die Fahrbahnen sind auf dem Höhenraster gezeichnet, Brücken teils als Damm. Das Stadion hat ein verkleinertes Feld. Bewegungen und Innenraumgrenzen sind vereinfacht.

Die Testfahrt in Chrome steuerte vom Bürovorplatz am Stadion zum Hauptplatz, wendete dort und erreichte über die Nibelungenbrücke Urfahr. Der Test sendet Gamepad-Eingaben und kontrolliert die Bodenhöhe. Er prüft einen Weg. Die Dialogprüfung versetzt Alex jeweils ans Ziel. Sie prüft nicht alle Anfahrtswege, keine vollständige Kampagne in Echtzeit und keinen physischen Controller.

Die frühere Wiederholung mit dem 10-m-Raster durchlief 46 Wegpunkte inklusive Start. Die beobachteten Y-Werte lagen zwischen 3,91 und 11,62 m über dem lokalen Nullniveau. Das prüft die Spielphysik auf dieser Strecke und ist keine Höhenvermessung.

## Nachgeladene Oberflächen

Die Detailstufe behält Straßenachsen, Höhen für die Bewegung und Kollisionsflächen bei. Eine 96 × 96 m große Textur um Alex bildet die Straßen mit 6,25 cm pro Pixel ab. Der Übergang beginnt 32 m vom Mittelpunkt dieser Textur und führt zur Übersicht mit 1 m pro Pixel. Die höhere Auflösung bezieht sich auf die Darstellung. Die Genauigkeit der Quelldaten bleibt gleich.

Risse, Reifenabrieb, Kanaldeckel, Pfützen, Fensterteilungen, Raumbeleuchtung, Bewuchs, Brückenstützen und Straßenlampen sind gestalterische Annahmen. Die Detailansicht schneidet die Wasserflächen aus dem Gelände aus. Die Wasserhöhe entspricht dem niedrigsten Rasterpunkt der Region plus 9 cm. Das ist eine Näherung. Die vereinfachte Höhenphysik bleibt auch bei Brücken aktiv. An Ufern sind deshalb sichtbare Abweichungen zur begehbaren Fläche möglich.

Die Spiegelung rechnet mit einer Ebene auf Fahrbahnhöhe unter der Figur. An Steigungen, am Fluss und bei verdeckten Objekten können sich Spiegelbilder verschieben. Der Sonnenstand und die Farben folgen einem stilisierten Tagesverlauf.

## Fassaden und Aufgänge

Geschossteilung, Erker, Balkone, Schaufenster, Vordächer, Farben und Fensterläden sind prozedural gestaltet. Türen und kleine Eingangsstufen an gewöhnlichen Häusern sind Kulissen. Die Kollisionsgrenze bleibt am Grundriss. An stark geneigten Straßen oder bei verschachtelten Gebäudeteilen können sich Aufbauten überlagern. Kleine oder hoch liegende Wandstücke behalten die einfachere Darstellung.

Am Stadion sind sechs Läufe mit je 14 Stufen, 17,25 cm Steigung und 27,5 cm Auftritt sowie fünf Podeste von je 1,28 m modelliert. Durch die Sitzreihen führen 27 weitere Stufen zum Spielfeld. Maße, Geländer, Sitzschalen und die Nummer des Eingangs sind Entwurfsentscheidungen. Die Animation nähert die Beinbewegung an. Die Füße werden nicht einzeln auf jeder Stufe fixiert.

## Fahrverhalten

Die Schadenswerte sind für das Spiel abgestimmt. Das Modell vereinfacht Kollisionen mit anderen Fahrzeugen über Abstände und Annäherungsgeschwindigkeit. Es simuliert weder einzelne Fahrwerksteile noch eine physikalisch exakte Verformung. Die Kollisionshülle behält auch bei Dellen ihre ursprüngliche Größe. Fahrende Verkehrsautos folgen weiter ihren Straßenlinien, bis Alex einsteigt. Straßenbahnen bleiben Kulisse.

## Gebäudeebenen 2026

Die Pipeline transformiert die erdfesten Koordinaten (EPSG 4978) nach EPSG 31255. Bei der Zuordnung muss jeder Eckpunkt höchstens 10,5 cm von einer quantisierten Ecke entfernt liegen. Alle drei Ecken müssen dieselbe einzelne Fläche identifizieren. Die Summe der Dreiecksflächen darf höchstens 1,5 % von der Polygonfläche abweichen. Die exportierten Dreiecke rasten an den CityGML-Ecken ein. Diese Toleranzen beschreiben den Datenabgleich, keine Genauigkeit gegenüber dem Bauwerk.

Im großen Ausschnitt liegen 70 638 zugeordnete Flächen in 142 Kacheln vor. Davon sind 17 281 Wandflächen und 53 357 Dachflächen. Von 8 956 Modellobjekten mit Bildmaterial haben 764 mindestens ein Wandbild und 8 745 mindestens ein Dachbild. Die Gruppen überschneiden sich. Ein Haus kann aus mehreren Modellobjekten bestehen. Ein Bild kann auch ein im Stadtmodell verwendetes Material sein. Aufnahmejahr, Farbe und aktueller Geschäftsbesatz sind ungesichert. Einzelne Schilder sind im Bildmaterial erkennbar. An schwierigen Ecken, auf unterschnittenen Flächen und an der Grenze zu künstlich gestalteten Wänden sind Nähte möglich.

Am Stadion ist der äußere Dachring rund 140 × 101 m groß. Die innere Kante steigt von rund 26 auf 27,4 m über dem lokalen Nullniveau an. Die äußeren Büroflügel reichen in Gebäudelängsrichtung von etwa −43 bis +45 m. Beide Modelle verwenden vereinfachte Konturen aus Blatt 5336501. Tragwerk, Lamellen und Fensteraufteilung sind gestaltet.

## Gelände und Höhenanzeige

Das Linzer Raster hat 561 × 581 Stützpunkte, Urfahr 81 × 81. Ein zusätzliches DGM-Blatt G-T5236-72 schließt im Südwesten eine Lücke von 100 × 300 m. Dort lag vorher der Vorgabewert von 250 m. Nach der Korrektur steigt die Spielfläche lokal um bis zu 64,71 m. Bei unvollständiger Abdeckung bricht der Import ab.

Die Höhenkarte zeigt die gemittelten Geländehöhen von rund 243 bis 317 m im Spielgebiet. Die Anzeige interpoliert zwischen den Stützpunkten und rundet auf Meter. Das Relief verwendet Farben, Schummerung und Höhenlinien im Abstand von 5 m. Die Farblegende wird je Region berechnet. An Brücken, Wasserflächen und unter Gebäuden ist die Anzeige kein verlässliches Maß für die Fahrbahn, die Wassertiefe oder den Stockwerksboden.

Die Spieloberfläche ist geglättet. Tief liegende Landflächen werden vor der Uferglättung auf mindestens 250 m begrenzt, Gewässer auf 248 m gesetzt und Brückenkorridore auf mindestens 261 m angehoben. Die Modelle für Büro und Stadion ändern die Gehfläche zusätzlich. Bei der Testfahrt mit dem neuen Raster in Chrome wurden alle 46 Wegpunkte vom Stadion über Hauptplatz und Nibelungenbrücke nach Urfahr erreicht. Die Höhe lag zwischen 3,93 und 12,10 m über dem lokalen Nullniveau.
