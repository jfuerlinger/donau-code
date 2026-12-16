# Geodaten

Die MIT-Lizenz gilt für den Programmcode. Die aufbereiteten Geodaten unter public/ behalten eigene Bedingungen. Die erzeugten Datenbanken mit OSM-Anteilen werden hier vollständig unter [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) angeboten. Die Einzelinhalte der österreichischen Anbieter unterliegen [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

| Quelle | Ausgabe und Bearbeitung |
|---|---|
| © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), ODbL | [BBBike Linz](https://download.bbbike.org/osm/bbbike/Linz/), PBF-Zeitstempel 05.12.2026 UTC. Ausschnitt, Projektion, Klassifizierung, Rundung, Breiten und Ergänzungsbauten |
| Datenquelle: [3d.linz.at](https://3d.linz.at/), Stadt Linz, CC BY 4.0 | [Stadtmodell 2025](https://data.linz.gv.at/katalog/geodata/3d_geo_daten/2025/), [Lizenz](https://www.linz.at/stadtentwicklung/linz3d.php). CityGML-Flächen umgerechnet, quantisiert und gekachelt, eigene Materialien |
| Datenquelle: [3d.linz.at](https://3d.linz.at/), Stadt Linz, CC BY 4.0 | [Nutzungsbedingungen](https://www.linz.at/stadtentwicklung/linz3d.php). Gebäude 2026 einschließlich Dachbilder, abgerufen am 16.12.2026. Dreiecke reprojiziert, zugeordnet und quantisiert. Bildausschnitte neu gepackt und komprimiert in `public/*/photos/`. Quellpfade in den Stadtmanifesten, Prüfsummen in `tools/pipeline/models.lock.json`. |
| Datenquelle: Land Oberösterreich, [doris.at](https://www.doris.at/), CC BY 4.0 | [DGM](https://www.data.gv.at/datasets/68cfe491-7cdf-4781-a1f1-603cd0738abd), Gemeinde 40101, Katalog 21.08.2026, 0,5 m auf 5 m gemittelt. Relief separat gespeichert, Spieloberfläche geglättet und für Brücken und Wasser angepasst |
| Datenquelle: [basemap.at](https://basemap.at/), CC BY 4.0 | [Orthofoto](https://basemap.at/orthofoto/), WMTS Stufe 16 am 13.12.2026, reprojiziert, beschnitten und komprimiert. Lokales Flugdatum ungeklärt |

Katalogdaten und Abruf nennen keine einheitlichen Aufnahmezeitpunkte. Ansichten in der Dokumentation enthalten dieselben bearbeiteten Daten. Die österreichischen Quellen sind unabhängig vom OSM-Datensatz über die Links zugänglich.

Die Schriften Barlow Condensed und Inter stehen unter SIL OFL 1.1. Die Lizenztexte für die ausgelieferten Bibliotheken und Schriften liegen in [public/licenses](public/licenses/). Der KTX2-Transcoder von [Basis Universal](https://github.com/BinomialLLC/basis_universal) steht unter der Apache-Lizenz 2.0 wie Rapier.

## Fototexturen

Die Dateien in `public/detail/` stammen aus dem [CC0-Bestand von Poly Haven](https://polyhaven.com/license). Die Materialsets enthalten jeweils Farbe, OpenGL-Normalen (`-n`) und Rauheit (`-r`) in 1K, für die Auslieferung in WebP umgewandelt. Die Texturen bilden typische Materialien ab. Sie dokumentieren keine konkreten Orte in Linz.

| Dateiname | Quelle |
|---|---|
| road | [Asphalt 04](https://polyhaven.com/a/asphalt_04) |
| paving | [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) |
| grass | [Leafy Grass](https://polyhaven.com/a/leafy_grass) |
| wall | [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004) |
| metal | [Metal Plate](https://polyhaven.com/a/metal_plate) |
| brick | [Brick Wall 001](https://polyhaven.com/a/brick_wall_001) |
| fabric | [Denim Fabric 03](https://polyhaven.com/a/denim_fabric_03) |
| sunset, reflection | [Belfast Sunset Pure Sky](https://polyhaven.com/a/belfast_sunset_puresky), tonwertangepasste Himmelsaufnahme in zwei Auflösungen |
| leaves.jpg, alpha.jpg | [Tree Small 02](https://polyhaven.com/a/tree_small_02), Blattfarbe und Transparenzmaske |


Die [topografische Karte Linz](https://de-at.topographic-map.com/map-ktwt6/Linz/) ist als Vergleich verlinkt. Ihre [TessaDEM-Daten](https://tessadem.com/) und Kartenbilder sind in dieser Ausgabe nicht enthalten.
