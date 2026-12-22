# Städteliste für das Städte-Quiz (T11)

Stand: 2026-12-22. Grundlage für den Prototyp `docs/prototype/staedte-quiz.html`. In der App seit T11: `packages/quizzes/cities/src/data/cities.json`.

## Regeln

- Vorgaben des Nutzers: Wirtschaft, Tourismus, Einwohner, Fläche und besonders bekannte Städte, höchstens 5 Städte pro Land, höchstens 120 Städte. Israel ist nicht im Pool.
- Festgelegt von der KI: Jede Stadt bekommt je Bereich 0 bis 100 (logarithmisch, damit Riesenstädte nicht alles bestimmen). Gewichte: Wirtschaft 25 %, Bekanntheit 25 %, Tourismus 20 %, Einwohner 20 %, Fläche 10 %.
- 100 Plätze nach Gesamtnote, 20 Plätze nur nach Bekanntheit (ab 100.000 Einwohnern, höchstens 4 je Erdteil, sonst wären es fast nur kleine Hauptstädte in Europa). Ohne diese 20 fehlen berühmte kleinere Städte.
- Mindestens 80 km Abstand zwischen zwei Städten im Pool, sonst sind sie auf der Karte nicht zu unterscheiden. Dadurch fehlen zum Beispiel Shenzhen (neben Hongkong) und Kyoto (neben Osaka).
- Hongkong und Macau zählen bei der Grenze von 5 zu China.

## Quellen

| Bereich | Quelle | Schwäche |
|---|---|---|
| Wirtschaft (60 %) | [GaWC World Cities 2024](https://gawc.lboro.ac.uk/gawc-worlds/the-world-according-to-gawc/world-cities-2024/) | misst Vernetzung, nicht Größe |
| Wirtschaft (40 %) | [Wirtschaftsleistung der Städte](https://en.wikipedia.org/wiki/List_of_cities_by_GDP) (Wikipedia) | verschiedene Jahre und Stadtgrenzen, fehlt bei manchen Städten |
| Tourismus | Euromonitor und Mastercard über [Wikipedia](https://en.wikipedia.org/wiki/List_of_cities_by_international_visitors): Top 10 von 2025, sonst 2018, sonst 2016 | die ganze Liste von 2025 ist kostenpflichtig, nur Gäste aus dem Ausland |
| Einwohner | [UN World Urbanization Prospects 2025](https://en.wikipedia.org/wiki/List_of_largest_cities), sonst Demographia | Ballungsraum, nicht Stadtgrenze |
| Fläche | [Demographia World Urban Areas](http://www.demographia.com/db-worldua.pdf), 20. Ausgabe 2025 | bebaute Fläche, fasst Nachbarstädte zusammen |
| Bekanntheit | Wikipedia-Aufrufe (deutsch und englisch, 60 Tage) und Zahl der Wikipedia-Sprachen (Wikidata) | bevorzugt Hauptstädte |
| Koordinaten | [Natural Earth](https://www.naturalearthdata.com/), gemeinfrei | |

## Die 120 Städte

Die fünf Teilnoten stehen für Wirtschaft (W), Tourismus (T), Einwohner (E), Fläche (F), Bekanntheit (B).

| Nr. | Stadt | Land | Note | W | T | E | F | B |
|---|---|---|---|---|---|---|---|---|
| 1 | New York | Vereinigte Staaten | 87,8 | 100 | 79 | 72 | 99 | 91 |
| 2 | Tokio | Japan | 83,5 | 94 | 71 | 94 | 93 | 71 |
| 3 | London | Vereinigtes Königreich | 81,8 | 95 | 93 | 65 | 56 | 84 |
| 4 | Paris | Frankreich | 78,2 | 89 | 87 | 62 | 67 | 78 |
| 5 | Shanghai | China | 78,1 | 86 | 63 | 91 | 95 | 65 |
| 6 | Bangkok | Thailand | 77,1 | 72 | 100 | 79 | 70 | 65 |
| 7 | Los Angeles | Vereinigte Staaten | 76,9 | 87 | 63 | 70 | 87 | 79 |
| 8 | Singapur | Singapur | 73,8 | 85 | 87 | 50 | 29 | 90 |
| 9 | Hongkong | Hongkong (China) | 73,7 | 81 | 99 | 56 | 15 | 83 |
| 10 | Guangzhou | China | 73,6 | 76 | 68 | 89 | 97 | 54 |
| 11 | Istanbul | Türkei | 73,6 | 75 | 89 | 74 | 52 | 68 |
| 12 | Seoul | Südkorea | 72,8 | 84 | 66 | 84 | 67 | 61 |
| 13 | Delhi | Indien | 71,4 | 73 | 77 | 92 | 63 | 52 |
| 14 | Jakarta | Indonesien | 71,4 | 76 | 47 | 100 | 72 | 64 |
| 15 | Peking | China | 70,2 | 86 | 46 | 77 | 76 | 66 |
| 16 | Mumbai | Indien | 69,9 | 76 | 72 | 82 | 45 | 63 |
| 17 | Dubai | Vereinigte Arabische Emirate | 66,8 | 77 | 89 | 47 | 53 | 61 |
| 18 | Kuala Lumpur | Malaysia | 65,9 | 69 | 85 | 59 | 61 | 54 |
| 19 | Chicago | Vereinigte Staaten | 65,9 | 83 | 29 | 61 | 86 | 74 |
| 20 | Berlin | Deutschland | 65,9 | 68 | 57 | 43 | 51 | 96 |
| 21 | Mexiko-Stadt | Mexiko | 65,7 | 75 | 39 | 78 | 64 | 68 |
| 22 | Kairo | Ägypten | 63,9 | 57 | 56 | 87 | 66 | 58 |
| 23 | Miami | Vereinigte Staaten | 63,4 | 68 | 65 | 51 | 70 | 64 |
| 24 | Ho-Chi-Minh-Stadt | Vietnam | 63 | 55 | 62 | 72 | 62 | 65 |
| 25 | Washington, D.C. | Vereinigte Staaten | 62,8 | 77 | 30 | 47 | 83 | 80 |
| 26 | São Paulo | Brasilien | 62,7 | 73 | 32 | 80 | 73 | 59 |
| 27 | Taipeh | Taiwan | 62,1 | 70 | 70 | 61 | 45 | 56 |
| 28 | Madrid | Spanien | 61,4 | 75 | 55 | 53 | 50 | 65 |
| 29 | Toronto | Kanada | 61,4 | 77 | 50 | 51 | 63 | 63 |
| 30 | Sydney | Australien | 60,3 | 80 | 47 | 46 | 61 | 62 |
| 31 | Buenos Aires | Argentinien | 59,8 | 65 | 36 | 72 | 71 | 59 |
| 32 | Mailand | Italien | 59,7 | 71 | 59 | 49 | 62 | 56 |
| 33 | Rom | Italien | 59,3 | 61 | 71 | 36 | 46 | 73 |
| 34 | Moskau | Russland | 58,1 | 27 | 55 | 73 | 87 | 69 |
| 35 | Barcelona | Spanien | 56,5 | 60 | 60 | 49 | 45 | 61 |
| 36 | Amsterdam | Niederlande | 55,9 | 81 | 66 | 21 | 27 | 63 |
| 37 | Riad | Saudi-Arabien | 55,9 | 68 | 54 | 54 | 55 | 47 |
| 38 | Johannesburg | Südafrika | 55,1 | 61 | 47 | 55 | 75 | 48 |
| 39 | Melbourne | Australien | 54,9 | 69 | 38 | 47 | 67 | 56 |
| 40 | Osaka | Japan | 54,1 | 35 | 64 | 70 | 69 | 47 |
| 41 | Düsseldorf | Deutschland | 53,8 | 73 | 27 | 54 | 66 | 51 |
| 42 | Manila | Philippinen | 53,4 | 58 | 17 | 87 | 58 | 50 |
| 43 | Wien | Österreich | 52,7 | 64 | 59 | 24 | 18 | 73 |
| 44 | Bengaluru | Indien | 52,1 | 56 | 31 | 71 | 56 | 49 |
| 45 | Rio de Janeiro | Brasilien | 52 | 48 | 31 | 62 | 59 | 62 |
| 46 | München | Deutschland | 51 | 68 | 47 | 25 | 27 | 68 |
| 47 | Chennai | Indien | 50,9 | 38 | 59 | 67 | 48 | 46 |
| 48 | Frankfurt am Main | Deutschland | 50,7 | 81 | 35 | 24 | 34 | 61 |
| 49 | Lima | Peru | 50,3 | 58 | 34 | 65 | 41 | 47 |
| 50 | Lissabon | Portugal | 49,6 | 62 | 43 | 33 | 42 | 59 |
| 51 | Athen | Griechenland | 49,5 | 52 | 56 | 36 | 31 | 60 |
| 52 | Dhaka | Bangladesch | 48,5 | 46 | 0 | 97 | 45 | 53 |
| 53 | Montreal | Kanada | 48,2 | 60 | 31 | 41 | 51 | 56 |
| 54 | Dublin | Irland | 47,9 | 70 | 53 | 15 | 26 | 57 |
| 55 | Chengdu | China | 47,9 | 64 | 24 | 61 | 58 | 37 |
| 56 | Warschau | Polen | 47,6 | 68 | 36 | 25 | 29 | 62 |
| 57 | Prag | Tschechien | 47,4 | 54 | 68 | 11 | 16 | 66 |
| 58 | Stockholm | Schweden | 47,4 | 65 | 35 | 27 | 40 | 60 |
| 59 | Hanoi | Vietnam | 47,3 | 38 | 51 | 50 | 48 | 51 |
| 60 | Budapest | Ungarn | 47,3 | 51 | 45 | 29 | 43 | 62 |
| 61 | Bogotá | Kolumbien | 46,7 | 58 | 16 | 65 | 30 | 52 |
| 62 | Kolkata | Indien | 46,4 | 18 | 37 | 84 | 50 | 50 |
| 63 | Brüssel | Belgien | 45,4 | 66 | 46 | 27 | 40 | 41 |
| 64 | Hamburg | Deutschland | 45 | 61 | 19 | 26 | 38 | 68 |
| 65 | Lagos | Nigeria | 44,5 | 46 | 0 | 70 | 65 | 50 |
| 66 | Vancouver | Kanada | 44,4 | 48 | 41 | 32 | 41 | 55 |
| 67 | Sankt Petersburg | Russland | 44,2 | 14 | 46 | 48 | 53 | 66 |
| 68 | Santiago de Chile | Chile | 43,4 | 61 | 0 | 54 | 46 | 51 |
| 69 | Kopenhagen | Dänemark | 43 | 55 | 39 | 19 | 30 | 58 |
| 70 | Karatschi | Pakistan | 41,9 | 34 | 0 | 83 | 46 | 49 |
| 71 | Mekka | Saudi-Arabien | 40,1 | 3 | 87 | 27 | 25 | 56 |
| 72 | Abu Dhabi | Vereinigte Arabische Emirate | 39,7 | 52 | 33 | 14 | 45 | 52 |
| 73 | Nairobi | Kenia | 38,6 | 45 | 0 | 56 | 45 | 47 |
| 74 | Kapstadt | Südafrika | 38,4 | 32 | 18 | 45 | 39 | 56 |
| 75 | Auckland | Neuseeland | 38 | 53 | 37 | 18 | 29 | 43 |
| 76 | Brisbane | Australien | 37,6 | 53 | 0 | 34 | 66 | 44 |
| 77 | Lahore | Pakistan | 37,4 | 37 | 0 | 74 | 42 | 37 |
| 78 | Zürich | Schweiz | 37,1 | 64 | 31 | 4 | 11 | 52 |
| 79 | Perth | Australien | 36,2 | 56 | 0 | 25 | 56 | 47 |
| 80 | Teheran | Iran | 36 | 8 | 21 | 62 | 55 | 48 |
| 81 | Manchester | Vereinigtes Königreich | 34,3 | 49 | 0 | 31 | 33 | 50 |
| 82 | Bukarest | Rumänien | 34,3 | 50 | 11 | 25 | 23 | 50 |
| 83 | Casablanca | Marokko | 34,1 | 40 | 11 | 44 | 26 | 42 |
| 84 | Birmingham | Vereinigtes Königreich | 33,9 | 42 | 0 | 30 | 50 | 50 |
| 85 | Beirut | Libanon | 33,5 | 50 | 13 | 22 | 29 | 44 |
| 86 | Kyjiw | Ukraine | 33,1 | 36 | 0 | 32 | 37 | 56 |
| 87 | Nagoya | Japan | 32,7 | 26 | 0 | 55 | 73 | 31 |
| 88 | Amman | Jordanien | 31,7 | 26 | 8 | 54 | 40 | 36 |
| 89 | Baku | Aserbaidschan | 31,7 | 27 | 0 | 34 | 48 | 53 |
| 90 | Doha | Katar | 31,2 | 53 | 0 | 25 | 31 | 40 |
| 91 | Kampala | Uganda | 30,9 | 35 | 0 | 47 | 37 | 37 |
| 92 | Accra | Ghana | 30,5 | 24 | 2 | 52 | 48 | 36 |
| 93 | Fukuoka | Japan | 30,1 | 17 | 33 | 49 | 28 | 26 |
| 94 | Helsinki | Finnland | 30,1 | 44 | 0 | 10 | 28 | 57 |
| 95 | Medina | Saudi-Arabien | 29,3 | 2 | 67 | 19 | 29 | 35 |
| 96 | Oslo | Norwegen | 29,2 | 51 | 0 | 7 | 18 | 53 |
| 97 | Genf | Schweiz | 29,2 | 58 | 13 | 0 | 3 | 47 |
| 98 | Porto | Portugal | 29,1 | 29 | 32 | 14 | 38 | 35 |
| 99 | Lyon | Frankreich | 29,1 | 50 | 0 | 15 | 26 | 44 |
| 100 | Calgary | Kanada | 28,9 | 47 | 0 | 17 | 32 | 41 |
| 101 | Krakau (Bekanntheit) | Polen | 24,9 | 1 | 37 | 0 | 8 | 65 |
| 102 | Venedig (Bekanntheit) | Italien | 26 | 0 | 55 | 0 | 0 | 60 |
| 103 | Belgrad (Bekanntheit) | Serbien | 26,6 | 31 | 0 | 14 | 12 | 59 |
| 104 | Edinburgh (Bekanntheit) | Vereinigtes Königreich | 24,1 | 21 | 23 | 0 | 0 | 57 |
| 105 | Ottawa (Bekanntheit) | Kanada | 20,9 | 9 | 0 | 10 | 30 | 54 |
| 106 | Canberra (Bekanntheit) | Australien | 13,8 | 2 | 0 | 0 | 0 | 53 |
| 107 | Tiflis (Bekanntheit) | Georgien | 20,9 | 22 | 0 | 8 | 11 | 51 |
| 108 | Damaskus (Bekanntheit) | Syrien | 20,5 | 0 | 0 | 37 | 5 | 51 |
| 109 | Kinshasa (Bekanntheit) | Demokratische Republik Kongo | 28,3 | 0 | 0 | 66 | 28 | 49 |
| 110 | Bagdad (Bekanntheit) | Irak | 27,3 | 3 | 0 | 54 | 35 | 49 |
| 111 | Brasília (Bekanntheit) | Brasilien | 26,6 | 9 | 0 | 38 | 42 | 49 |
| 112 | Alexandria (Bekanntheit) | Ägypten | 25,7 | 3 | 0 | 56 | 15 | 49 |
| 113 | Ulaanbaatar (Bekanntheit) | Mongolei | 18 | 0 | 0 | 19 | 17 | 49 |
| 114 | Addis Abeba (Bekanntheit) | Äthiopien | 27,8 | 7 | 0 | 54 | 34 | 48 |
| 115 | Wellington (Bekanntheit) | Neuseeland | 15,2 | 17 | 0 | 0 | 0 | 44 |
| 116 | Montevideo (Bekanntheit) | Uruguay | 24,3 | 32 | 8 | 15 | 17 | 41 |
| 117 | Guadalajara (Bekanntheit) | Mexiko | 27,7 | 19 | 0 | 46 | 39 | 39 |
| 118 | Algier (Bekanntheit) | Algerien | 26,2 | 25 | 0 | 39 | 25 | 39 |
| 119 | Havanna (Bekanntheit) | Kuba | 14,9 | 0 | 0 | 20 | 17 | 37 |
| 120 | Caracas (Bekanntheit) | Venezuela | 25,6 | 39 | 0 | 30 | 15 | 34 |

## Knapp nicht dabei

| Stadt | Land | Note | Grund |
|---|---|---|---|
| Shenzhen | China | 71,5 | zu nah an Hongkong |
| San Francisco | Vereinigte Staaten | 60,7 | schon 5 Städte aus dem Land |
| Boston | Vereinigte Staaten | 59,7 | schon 5 Städte aus dem Land |
| Houston | Vereinigte Staaten | 55 | schon 5 Städte aus dem Land |
| Atlanta | Vereinigte Staaten | 53 | schon 5 Städte aus dem Land |
| Kyoto | Japan | 51,3 | zu nah an Osaka |
| Dallas | Vereinigte Staaten | 49,4 | schon 5 Städte aus dem Land |
| Philadelphia | Vereinigte Staaten | 48,2 | schon 5 Städte aus dem Land |
| Chongqing | China | 46 | schon 5 Städte aus dem Land |
| Seattle | Vereinigte Staaten | 45,1 | schon 5 Städte aus dem Land |
| San José | Vereinigte Staaten | 44,5 | schon 5 Städte aus dem Land |
| Hangzhou | China | 41,6 | schon 5 Städte aus dem Land |
| Baltimore | Vereinigte Staaten | 41,4 | schon 5 Städte aus dem Land |
| Tianjin | China | 41,4 | schon 5 Städte aus dem Land |
| Detroit | Vereinigte Staaten | 41 | schon 5 Städte aus dem Land |
| Xi’an | China | 40,9 | schon 5 Städte aus dem Land |
| Las Vegas | Vereinigte Staaten | 40,2 | schon 5 Städte aus dem Land |
| Nanjing | China | 40,1 | schon 5 Städte aus dem Land |
| Wuhan | China | 40 | schon 5 Städte aus dem Land |
| Macau | Macau (China) | 39,1 | schon 5 Städte aus dem Land |
| Orlando | Vereinigte Staaten | 39,1 | schon 5 Städte aus dem Land |
| Hyderabad | Indien | 38,9 | schon 5 Städte aus dem Land |
| Denver | Vereinigte Staaten | 38,1 | schon 5 Städte aus dem Land |
| Phoenix | Vereinigte Staaten | 37,9 | schon 5 Städte aus dem Land |
| Minneapolis | Vereinigte Staaten | 37,1 | schon 5 Städte aus dem Land |
| Yokohama | Japan | 37 | zu nah an Tokio |
| San Diego | Vereinigte Staaten | 36,3 | schon 5 Städte aus dem Land |
| Austin | Vereinigte Staaten | 35 | schon 5 Städte aus dem Land |
| Zhengzhou | China | 34,7 | schon 5 Städte aus dem Land |
| Changzhou | China | 34,5 | schon 5 Städte aus dem Land |
| Qingdao | China | 34,2 | schon 5 Städte aus dem Land |
| Pretoria | Südafrika | 34,1 | zu nah an Johannesburg |
| Shenyang | China | 34 | schon 5 Städte aus dem Land |
| Tampa | Vereinigte Staaten | 33 | schon 5 Städte aus dem Land |
| Charlotte | Vereinigte Staaten | 32,6 | schon 5 Städte aus dem Land |
| Providence | Vereinigte Staaten | 32,2 | schon 5 Städte aus dem Land |
| Stuttgart | Deutschland | 32 | schon 5 Städte aus dem Land |
| Cleveland | Vereinigte Staaten | 32 | schon 5 Städte aus dem Land |
| Dalian | China | 31,9 | schon 5 Städte aus dem Land |
| Jaipur | Indien | 31,4 | schon 5 Städte aus dem Land |
