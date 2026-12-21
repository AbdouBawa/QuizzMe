# Material 3 Expressive mit MUI: Recherche

Stand: 2026-12-21. Alle Token-Werte stehen mit der URL, von der sie gelesen wurden. Nichts aus dem Gedächtnis.

## 0. Methodik und Einschränkungen

- m3.material.io ist JS-gerendert. Die Seiten (z. B. `/styles/shape/overview-principles`, `/styles/motion/overview/specs`) liefern per `curl` nur ein leeres Gerüst (ca. 63 KB, nur `<title>`). WebFetch auf `https://m3.material.io/blog/building-with-m3-expressive` ergab nur den Titel. **Die Werte unten stammen deshalb aus den generierten Token-Dateien von androidx Compose Material3** (Token-Version 41.1.19, im Header von `ShapeTokens.kt`). Das sind die von Google aus der M3-Spezifikation generierten Werte.
- Quellbasis (Raw-GitHub, Branch `androidx-main`, gelesen am 2026-12-21). Abkürzung `R`:
  `R = https://raw.githubusercontent.com/androidx/androidx/androidx-main/compose/material3/material3/src/commonMain/kotlin/androidx/compose/material3`
- Nicht verifiziert, weil m3.material.io nicht lesbar war: Texte der Designrichtlinien (wann welche Form/Motion einzusetzen ist), genaue Spezifikation von Shape-Morphing-Verläufen, Komponenten-Maße außer den unten genannten Button-Höhen. Die Namen der neuen Komponenten (ButtonGroup, SplitButton, FloatingActionButtonMenu, LoadingIndicator, FloatingToolbar, WavyProgressIndicator) sind nur durch Existenz der Quelldateien belegt, nicht durch Designtext.

## 1. Token-Werte für das Theme

### 1.1 Corner-Radien-Skala
Quelle: `R/tokens/ShapeTokens.kt`

| Token | Wert | MUI-Mapping (Vorschlag) |
|---|---|---|
| CornerNone | 0 | `shape.none` |
| CornerExtraSmall | 4 dp | `shape.xs` |
| CornerSmall | 8 dp | `shape.sm` |
| CornerMedium | 12 dp | `shape.md` |
| CornerLarge | 16 dp | `shape.lg` |
| CornerLargeIncreased | 20 dp | `shape.lgIncreased` |
| CornerExtraLarge | 28 dp | `shape.xl` |
| CornerExtraLargeIncreased | 32 dp | `shape.xlIncreased` |
| CornerExtraExtraLarge | 48 dp | `shape.xxl` |
| CornerFull | Kreis/Pille (volle Rundung) | `9999px` |

Zusatzformen im selben File: ExtraSmallTop (4/4/0/0), LargeTop (16/16/0/0), LargeStart (16/0/0/16), LargeEnd (0/16/16/0), ExtraLargeTop (28/28/0/0) (asymmetrische Ecken).
Bestätigung der Skalenreihenfolge (Small bis Extra-Extra-Large inkl. "Increased"): `R/Shapes.kt` (Doku-Kommentar listet "Large, Large Increased" und "Extra Large, Extra Large Increased").

### 1.2 Shape-Library (35 Formen)
Quelle: `R/MaterialShapes.kt` (öffentliche `val`-Einträge, genau 35):
Circle, Square, Slanted, Arch, Fan, Arrow, SemiCircle, Oval, Pill, Triangle, Diamond, ClamShell, Pentagon, Gem, Sunny, VerySunny, Cookie4Sided, Cookie6Sided, Cookie7Sided, Cookie9Sided, Cookie12Sided, Ghostish, Clover4Leaf, Clover8Leaf, Burst, SoftBurst, Boom, SoftBoom, Flower, Puffy, PuffyDiamond, PixelCircle, PixelTriangle, Bun, Heart.

Die Formen sind in Compose `RoundedPolygon`s (androidx.graphics.shapes), Morphing läuft dort über Polygon-Interpolation. Für das Web gibt es dafür keinen Token, wir müssen die Pfade selbst als `clip-path: path()`/SVG-Pfad liefern (siehe Abschnitt 4, Wrapper).

### 1.3 Motion: Spring-Tokens
Quellen: `R/tokens/ExpressiveMotionTokens.kt` und `R/tokens/StandardMotionTokens.kt`. Die Zuordnung der Schemata: `R/MotionScheme.kt` (`standard()` für "utilitarian UI elements", `expressive()` für "prominent UI elements and hero interactions"). Alle Werte sind Compose-Spring-Parameter (Dämpfungsverhältnis ζ, Steifigkeit k bei Masse 1).

Expressive:

| Token | Dämpfung ζ | Steifigkeit k | abgeleitete Dämpfung c = 2ζ√k (für framer-motion/`motion`) |
|---|---|---|---|
| spatial default | 0.8 | 380 | 31.2 |
| spatial fast | 0.6 | 800 | 33.9 |
| spatial slow | 0.8 | 200 | 22.6 |
| effects default | 1.0 | 1600 | 80.0 |
| effects fast | 1.0 | 3800 | 123.3 |
| effects slow | 1.0 | 800 | 56.6 |

Standard:

| Token | ζ | k | c |
|---|---|---|---|
| spatial default | 0.9 | 700 | 47.6 |
| spatial fast | 0.9 | 1400 | 67.3 |
| spatial slow | 0.9 | 300 | 31.2 |
| effects default / fast / slow | 1.0 | 1600 / 3800 / 800 | wie oben |

Die Spalte c ist von mir berechnet (Formel c = 2ζ√k), nicht aus der Quelle.

Klassische Dauer- und Easing-Tokens (für Übergänge ohne Feder), Quelle `R/tokens/MotionTokens.kt`:
- Dauer in ms: short1..4 = 50/100/150/200, medium1..4 = 250/300/350/400, long1..4 = 450/500/550/600, extraLong1..4 = 700/800/900/1000.
- Easing (cubic-bezier): emphasized = (0.2, 0, 0, 1), emphasizedAccelerate = (0.3, 0, 0.8, 0.15), emphasizedDecelerate = (0.05, 0.7, 0.1, 1), standard = (0.2, 0, 0, 1), standardAccelerate = (0.3, 0, 1, 1), standardDecelerate = (0, 0, 0, 1), legacy = (0.4, 0, 0.2, 1), legacyAccelerate = (0.4, 0, 1, 1), legacyDecelerate = (0, 0, 0.2, 1), linear = (0, 0, 1, 1).

Regel aus den Tokennamen: "spatial" (Position, Größe, Form, Morphing) darf überschwingen (ζ < 1), "effects" (Farbe, Opacity) ist kritisch gedämpft (ζ = 1).

### 1.4 Typografie
Quelle: `R/tokens/TypeScaleTokens.kt` (Größe/Zeilenhöhe in sp/px, Tracking in sp, Weight-Name), Gewichtswerte aus `R/tokens/TypefaceTokens.kt` (Regular/Medium/Bold via `FontWeight`; konkrete Zahlen 400/500/700 sind die Compose-Standardwerte dieser Konstanten). Variable Schrift: "Roboto Flex" (`VariableBrand`/`VariablePlain` im selben File).

| Rolle | Größe / Zeilenhöhe / Tracking | Weight baseline | Weight emphasized |
|---|---|---|---|
| displayLarge | 57 / 64 / -0.25 | Regular | Medium |
| displayMedium | 45 / 52 / 0 | Regular | Medium |
| displaySmall | 36 / 44 / 0 | Regular | Medium |
| headlineLarge | 32 / 40 / 0 | Regular | Medium |
| headlineMedium | 28 / 36 / 0 | Regular | Medium |
| headlineSmall | 24 / 32 / 0 | Regular | Medium |
| titleLarge | 22 / 28 / 0 | Regular | Medium |
| titleMedium | 16 / 24 / 0.15 | Medium | Bold |
| titleSmall | 14 / 20 / 0.1 | Medium | Bold |
| bodyLarge | 16 / 24 / 0.5 | Regular | Medium |
| bodyMedium | 14 / 20 / 0.25 | Regular | Medium |
| bodySmall | 12 / 16 / 0.4 | Regular | Medium |
| labelLarge | 14 / 20 / 0.1 | Medium | Bold |
| labelMedium | 12 / 16 / 0.5 | Medium | Bold |
| labelSmall | 11 / 16 / 0.5 | Medium | Bold |

Größe/Zeilenhöhe/Tracking sind für baseline und emphasized identisch, nur das Gewicht ändert sich.

### 1.5 Farbrollen und Button-Maße
- Farbrollen: `R/tokens/ColorSchemeKeyTokens.kt` listet u. a. Primary/Secondary/Tertiary mit je Container, OnContainer, Fixed, FixedDim, FixedVariant, dazu Surface, SurfaceBright, SurfaceContainer, SurfaceContainerHigh, SurfaceContainerHighest, Outline, OutlineVariant, InverseSurface, InversePrimary, Scrim, Error(+Container). Vollständige Liste gelesen bis SurfaceContainerHighest, danach nicht weiter geprüft (SurfaceContainerLow/Lowest, SurfaceDim, SurfaceTint, SurfaceVariant nicht verifiziert).
- Button-Container-Höhen (Expressive-Größen), Quellen `R/tokens/ButtonXSmallTokens.kt`, `ButtonSmallTokens.kt`, `ButtonMediumTokens.kt`, `ButtonLargeTokens.kt`, `ButtonXLargeTokens.kt`: XS 32, S 40, M 56, L 96, XL 136 dp.
- Button-Formen (Quelle `ButtonSmallTokens.kt`): Form "round" = CornerFull, Form "square" = CornerMedium (12), gedrückt = CornerSmall (8). Das ist das Expressive-Muster: Pille im Ruhezustand, beim Drücken schrumpfen die Ecken.

## 2. MUI-Stand

### 2.1 Versionen (npm view, 2026-12-21)
- `@mui/material`: latest **9.6.0** (modified 2026-11-23), next 10.0.0-alpha.0, latest-v7 7.3.11.
- `@mui/material-next`: **deprecated**, letzte Version 6.0.0-alpha.126 vom 2024-03-13. Deprecation-Hinweis: "The work on this npm package has stopped. See https://github.com/mui/material-ui/pull/41544". Das PR begründet das mit fehlender Kapazität, zwei Major-Versionen parallel zu pflegen (https://github.com/mui/material-ui/pull/41544). Die MD3-Demos wurden aus der Doku entfernt.
- `@mui/material-pigment-css`: 9.6.0 (Peer-Dependency in `@mui/material`; Pigment ist optional und für uns nicht nötig).
- `@mui/lab`: 9.0.0-beta.11.

### 2.2 Offizielle M3-/Expressive-Unterstützung
- **Keine.** Das Tracking-Issue "Adopt Material Design 3 / Material You" (#29345) ist weiterhin offen, letztes Update 2026-11-17, letzter Kommentar verweist auf ein Drittanbieter-Theme (`gh issue view 29345 -R mui/material-ui`, https://github.com/mui/material-ui/issues/29345).
- "Support the Material 3 Expressive" (#46148) wurde 2025-05 als Duplikat von #29345 geschlossen (https://github.com/mui/material-ui/issues/46148). Eine `gh search issues "expressive"` fand kein MUI-Issue/Roadmap-Item zu Expressive.
- RFC zur Material-You-Strategie: https://github.com/mui/material-ui/discussions/34738.
- Die MUI-Doku ordnet Komponenten gegen Material Design 2 ein (https://mui.com/getting-started/supported-components/, aus Suchergebnis, nicht tiefer gelesen).

### 2.3 Was MUI technisch mitbringt (v9.6.0)
- **CSS-Variablen-Theme**: `createTheme({ colorSchemes: { light: true, dark: true }, cssVariables: { colorSchemeSelector: 'class' } })`, Umschalten per `useColorScheme()`, Flackerfreiheit über `InitColorSchemeScript` und `theme.applyStyles('dark', …)` statt `palette.mode`-Abfragen (https://mui.com/material-ui/customization/css-theme-variables/configuration/). Die Übersichtsseite (https://mui.com/material-ui/customization/css-theme-variables/overview/) markiert den Bereich als "New"; ob `cssVariables` Default ist, konnte ich dort nicht bestätigen.
- **Palette**: eigene Schlüssel mit `main/light/dark/contrastText`, per Module Augmentation erweiterbar, `augmentColor` erzeugt Varianten (https://mui.com/material-ui/customization/palette/). M3-Rollen (container, surfaceContainer*, outlineVariant, inverse*) gibt es dort nicht; wir müssen sie selbst als Palette-Erweiterung anlegen.
- **Transitions**: nur cubic-bezier-Easings (easeInOut `0.4,0,0.2,1`, easeOut, easeIn, sharp) und Dauern 150..375 ms (https://mui.com/material-ui/customization/transitions/). Keine Federn.
- **Komponenten**: ButtonGroup mit Varianten, Orientation, Split-Button-Demo, `loading`-Prop am Button (https://mui.com/material-ui/react-button-group/). Progress: CircularProgress und LinearProgress (indeterminate, determinate, query, buffer), kein Wellen- oder Morph-Loading-Indikator (https://mui.com/material-ui/react-progress/).
- Farbgenerierung (Material You/dynamische Farben) kommt nicht von MUI: dafür `@material/material-color-utilities`, npm 0.4.0 (modified 2026-01-21).

## 3. Alternative: @material/web (Material Web Components)
- Version 2.5.0, Release 2026-07-15 (`npm view`, `gh api …/releases`). Repo nicht archiviert.
- **Maintenance-Modus**: README-Hinweis "MWC is in maintenance mode pending new maintainers" (https://github.com/material-components/material-web, https://github.com/material-components/material-web/discussions/5642). Die Roadmap sagt: "There is no current work planned for new features or components" (https://raw.githubusercontent.com/material-components/material-web/main/docs/roadmap.md). Letzte Commits zwar 2026-12-17, aber in `labs` (z. B. AriaProgress).
- Die README beschreibt es als Material 3 (nicht Expressive). Dass Expressive-Komponenten fehlen, folgt aus "keine neuen Komponenten geplant"; ein Beleg per Komponentenliste steht aus.
- React: Web Components; eigenes React-Wrapper-Paket habe ich nicht geprüft. Erfahrungsgemäß Event-/Prop-Mapping nötig (nicht verifiziert).
- Bewertung: als Basis für eine Expressive-App ungeeignet (Maintenance-Modus, kein Expressive, Wrapper-Aufwand).

## 4. Mapping: M3-Expressive-Element → MUI-Abdeckung

| Element | Abdeckung | Anmerkung |
|---|---|---|
| Farbrollen (primaryContainer, surfaceContainer* ...) | über Theme | Palette per Module Augmentation, Farbgenerierung mit material-color-utilities; Mapping auf CSS-Variablen via `colorSchemes` |
| Light/Dark, CSS-Variablen | fertig | `cssVariables` + `colorSchemes` |
| Corner-Radien-Skala (inkl. Increased, 48) | über Theme | `shape.borderRadius` ist nur ein Wert; weitere Stufen als Custom-Keys oder CSS-Variablen |
| Asymmetrische Ecken | über Theme | `styleOverrides` / `sx` |
| Shape-Library (35 Formen, clip-path) | über Wrapper | `clip-path: path()`/SVG, kein MUI-Pendant |
| Shape-Morphing | über Wrapper | Pfad-Interpolation (z. B. flubber/SVG-Morph), selbst bauen |
| Spring-Motion (spatial/effects) | über Wrapper | MUI-Transitions sind nur Bezier; Federn per CSS `linear()` oder `motion`-Bibliothek, Tokens aus 1.3 |
| Dauer-/Easing-Tokens (emphasized usw.) | über Theme | `theme.transitions.easing/duration` überschreiben |
| Typo-Skala inkl. emphasized | über Theme | `typography` plus Varianten `…Emphasized` per Augmentation; Roboto Flex |
| Pillen-Button, Größen XS..XL | über Theme | `components.MuiButton` Overrides (Höhen 32/40/56/96/136) |
| Button-Form-Wechsel beim Drücken | über Theme | `:active`-Radius 8 statt Pille |
| Button group (connected) | über Theme | `MuiButtonGroup` Overrides; Verbindungs-Radien selbst |
| Split button | fertig (Demo) | ButtonGroup + Menu/Popper, Optik über Theme |
| Icon-Buttons, FAB | fertig | Form per Theme |
| FAB menu | über Wrapper | SpeedDial ist verwandt, aber andere Optik/Verhalten |
| Loading indicator (Shape-Morph) | fehlt | eigene Komponente, Wrapper |
| Progress mit Welle (wavy) | fehlt | eigene SVG-Komponente |
| Standard Progress | fertig | CircularProgress, LinearProgress |
| Floating toolbar | über Wrapper | Paper/Toolbar plus Layout |
| App bars, Navigation bar, Dialoge, Chips, Cards, Menus | fertig | Optik über Theme |

## 5. Empfehlung
1. **Bei MUI bleiben** (aktuell 9.6.0) und `@mui/material-next` nicht verwenden (deprecated). Kein Warten auf offizielle M3/Expressive-Unterstützung: #29345 ist seit Jahren offen, kein Expressive-Plan sichtbar.
2. **Theme als einzige Quelle der Tokens**: `cssVariables` + `colorSchemes`, M3-Farbrollen als Palette-Erweiterung (aus `@material/material-color-utilities` erzeugt), Shape-Skala aus 1.1, Typo-Skala aus 1.4 (inkl. emphasized), Easing/Dauer aus 1.3.
3. **Eine Wrapper-Schicht** (`src/ui/expressive/`) für Dinge, die MUI nicht hat: Formen/clip-path und Morphing, Spring-Animation (Spring-Tokens aus 1.3), FAB-Menu, Loading-Indikator, wavy Progress, Floating Toolbar. Alle Farben nur aus Theme-Variablen.
4. **@material/web nicht einsetzen** (Maintenance-Modus, kein Expressive).
5. Vor der Umsetzung klären: Spring-Implementierung (`motion` vs. CSS `linear()`; Bundle-Größe für die PWA), Schriftlizenz/Hosting Roboto Flex, und die in Abschnitt 0 genannten nicht verifizierten Punkte (Designrichtlinien auf m3.material.io im Browser gegenprüfen).
