import type { DeckTemplate } from "./templateTypes";

/**
 * Second curated theme collection. Kept separate from the original catalogue so
 * palette-only additions stay easy to review and do not obscure the authored
 * lesson deck builders in `deckTemplates.ts`.
 */
export const ADDITIONAL_DECK_THEMES: DeckTemplate[] = [
  {
    id: "ocean-signal", name: "Ocean Signal", category: "Istaknuto",
    description: "Sveža okeanska tema za jasne priče, proizvode i rezultate.", fontFamily: "Inter Variable", featured: true,
    palette: { background: "#f3fbfc", surface: "#d9f1f3", soft: "#c9e7eb", ink: "#12343b", muted: "#526f75", accent: "#087f8c", secondary: "#f3bd55" },
  },
  {
    id: "ember-focus", name: "Ember Focus", category: "Istaknuto",
    description: "Topla i samouverena tema sa snažnim koralnim fokusom.", fontFamily: "Segoe UI", featured: true,
    palette: { background: "#fff8f4", surface: "#ffe4d8", soft: "#f6d4c6", ink: "#38231d", muted: "#765e55", accent: "#cf4f32", secondary: "#f4c95d" },
  },
  {
    id: "forest-studio", name: "Forest Studio", category: "Istaknuto",
    description: "Duboka zelena tema za održivost, strategiju i istraživanje.", fontFamily: "Georgia", featured: true,
    palette: { background: "#f5faf6", surface: "#dcecdf", soft: "#cfe2d4", ink: "#193126", muted: "#5c7165", accent: "#2d7952", secondary: "#d8a94f" },
  },
  {
    id: "solar-ink", name: "Solar Ink", category: "Istaknuto",
    description: "Precizna tamna tema sa toplim žutim signalom.", fontFamily: "Inter Variable",
    palette: { background: "#15171c", surface: "#23262d", soft: "#31353e", ink: "#f7f7f4", muted: "#b8bdc8", accent: "#f1bd3f", secondary: "#355d8c" },
  },
  {
    id: "lavender-pulse", name: "Lavender Pulse", category: "Istaknuto",
    description: "Meka savremena tema sa ljubičastim ritmom i čistim karticama.", fontFamily: "Calibri",
    palette: { background: "#fbf8ff", surface: "#ede4fa", soft: "#e2d7f3", ink: "#302443", muted: "#716680", accent: "#7750b7", secondary: "#efb7cf" },
  },

  {
    id: "aurora-lecture", name: "Aurora Lecture", category: "Obrazovanje",
    description: "Vedra tema za predavanja sa jasnom plavo-zelenom hijerarhijom.", fontFamily: "Arial",
    palette: { background: "#f7fbff", surface: "#dceef9", soft: "#d7e8f2", ink: "#183044", muted: "#607589", accent: "#2878a7", secondary: "#78c7a3" },
  },
  {
    id: "atlas-classroom", name: "Atlas Classroom", category: "Obrazovanje",
    description: "Pouzdana akademska tema za mape pojmova i složene lekcije.", fontFamily: "Cambria",
    palette: { background: "#f8f5ed", surface: "#ece4d3", soft: "#e1d7c2", ink: "#27303b", muted: "#6b706f", accent: "#355f83", secondary: "#d49b49" },
  },
  {
    id: "cedar-seminar", name: "Cedar Seminar", category: "Obrazovanje",
    description: "Topla zemljana tema za seminare, diskusije i studije slučaja.", fontFamily: "Georgia",
    palette: { background: "#fbf7f1", surface: "#eadfce", soft: "#dfd1bd", ink: "#342920", muted: "#76695e", accent: "#93613f", secondary: "#b8cfba" },
  },
  {
    id: "formula-blue", name: "Formula Blue", category: "Obrazovanje",
    description: "Tehnička nastavna tema za formule, dijagrame i postupke.", fontFamily: "Verdana",
    palette: { background: "#f4f8fd", surface: "#dbe8f7", soft: "#ceddee", ink: "#182b45", muted: "#5d718c", accent: "#2b63ad", secondary: "#efb94f" },
  },
  {
    id: "library-burgundy", name: "Library Burgundy", category: "Obrazovanje",
    description: "Klasična univerzitetska tema za humanističke i istraživačke sadržaje.", fontFamily: "Palatino Linotype",
    palette: { background: "#faf7f3", surface: "#eee4dc", soft: "#e3d7ce", ink: "#312326", muted: "#746367", accent: "#7d3348", secondary: "#c7a15a" },
  },

  {
    id: "nordic-fog", name: "Nordic Fog", category: "Minimalno",
    description: "Hladna neutralna tema sa mnogo praznog prostora.", fontFamily: "Inter Variable",
    palette: { background: "#f7f9fa", surface: "#e8edef", soft: "#dce3e6", ink: "#202b30", muted: "#627178", accent: "#4d7483", secondary: "#b6c5ca" },
  },
  {
    id: "linen-note", name: "Linen Note", category: "Minimalno",
    description: "Topla papirna tema za mirne i sadržajne prezentacije.", fontFamily: "Georgia",
    palette: { background: "#fbf8f0", surface: "#eee7d8", soft: "#e5dccb", ink: "#302d27", muted: "#736f65", accent: "#7c6b4e", secondary: "#c8a86a" },
  },
  {
    id: "graphite-air", name: "Graphite Air", category: "Minimalno",
    description: "Monohromatska tema sa grafitnim naslovima i diskretnim plavim akcentom.", fontFamily: "Segoe UI",
    palette: { background: "#fafafa", surface: "#eeeeef", soft: "#e1e2e4", ink: "#22252a", muted: "#6d7178", accent: "#3f627f", secondary: "#bfc9d1" },
  },
  {
    id: "pearl-grid", name: "Pearl Grid", category: "Minimalno",
    description: "Čista biserna tema za uredne module i precizne podatke.", fontFamily: "Arial",
    palette: { background: "#fdfdfc", surface: "#f0f1ef", soft: "#e5e7e3", ink: "#1f2421", muted: "#68706b", accent: "#486a5b", secondary: "#d5c7a0" },
  },
  {
    id: "olive-margin", name: "Olive Margin", category: "Minimalno",
    description: "Suptilna maslinasta tema inspirisana beleškama na margini.", fontFamily: "Cambria",
    palette: { background: "#fafaf3", surface: "#ebecd8", soft: "#dfe1c9", ink: "#2d3022", muted: "#6d715b", accent: "#68743e", secondary: "#c8a55b" },
  },

  {
    id: "memphis-bloom", name: "Memphis Bloom", category: "Kreativno",
    description: "Razigrana geometrijska tema sa ružičastim i plavim akcentima.", fontFamily: "Trebuchet MS",
    palette: { background: "#fff8fb", surface: "#ffdce9", soft: "#e2e8ff", ink: "#30233a", muted: "#74647d", accent: "#cf4d83", secondary: "#a8bce8" },
  },
  {
    id: "neon-papaya", name: "Neon Papaya", category: "Kreativno",
    description: "Energična tamna tema za događaje, ideje i hrabre najave.", fontFamily: "Impact",
    palette: { background: "#1b1721", surface: "#2d2636", soft: "#3d3248", ink: "#fff7ec", muted: "#cabdce", accent: "#ff7a45", secondary: "#31546a" },
  },
  {
    id: "indigo-collage", name: "Indigo Collage", category: "Kreativno",
    description: "Slojevita urednička tema za portfolije i vizuelne priče.", fontFamily: "Georgia",
    palette: { background: "#f8f7ff", surface: "#e2def7", soft: "#d8d3ee", ink: "#25233d", muted: "#68657d", accent: "#514a9b", secondary: "#e7a85b" },
  },
  {
    id: "retro-citrus", name: "Retro Citrus", category: "Kreativno",
    description: "Vedra retro tema sa citrusnim akcentima i toplom tipografijom.", fontFamily: "Trebuchet MS",
    palette: { background: "#fff9e8", surface: "#ffe3a3", soft: "#f5d5b5", ink: "#39291f", muted: "#786558", accent: "#d95d2b", secondary: "#b7ceb8" },
  },
  {
    id: "rose-quartz", name: "Rose Quartz", category: "Kreativno",
    description: "Elegantna nežna tema za kulturu, dizajn i lične priče.", fontFamily: "Palatino Linotype",
    palette: { background: "#fff9fa", surface: "#f3dfe4", soft: "#ead2d9", ink: "#38252d", muted: "#78666d", accent: "#a64f6b", secondary: "#d6a75d" },
  },

  {
    id: "boardroom-teal", name: "Boardroom Teal", category: "Poslovno",
    description: "Ozbiljna poslovna tema za odluke, planove i upravljačke preglede.", fontFamily: "Calibri",
    palette: { background: "#f5f9f9", surface: "#dceaea", soft: "#cfdfdf", ink: "#173337", muted: "#5d7376", accent: "#176e75", secondary: "#c59a4b" },
  },
  {
    id: "copper-strategy", name: "Copper Strategy", category: "Poslovno",
    description: "Topla strateška tema za pozicioniranje, prioritete i rast.", fontFamily: "Cambria",
    palette: { background: "#fbf8f5", surface: "#eadfd6", soft: "#dfd2c7", ink: "#332922", muted: "#756960", accent: "#9b5b34", secondary: "#a9c7c9" },
  },
  {
    id: "slate-brief", name: "Slate Brief", category: "Poslovno",
    description: "Kompaktna izvršna tema za kratke brifinge i izveštaje.", fontFamily: "Segoe UI",
    palette: { background: "#f6f8fa", surface: "#e1e7ec", soft: "#d5dde4", ink: "#202d3a", muted: "#647383", accent: "#3b5f7c", secondary: "#d19a46" },
  },
  {
    id: "market-violet", name: "Market Violet", category: "Poslovno",
    description: "Savremena tema za tržišne uvide, kampanje i razvoj proizvoda.", fontFamily: "Inter Variable",
    palette: { background: "#faf8fd", surface: "#e9e1f2", soft: "#ded3ea", ink: "#2d2538", muted: "#70667b", accent: "#7250a0", secondary: "#d58b59" },
  },
  {
    id: "horizon-gold", name: "Horizon Gold", category: "Poslovno",
    description: "Premium tema za viziju, investicione predloge i godišnje rezultate.", fontFamily: "Times New Roman",
    palette: { background: "#fbfaf6", surface: "#ece8dc", soft: "#dfd9ca", ink: "#292821", muted: "#6e6a5e", accent: "#8b6b24", secondary: "#a9c0d1" },
  },

  {
    id: "quantum-lime", name: "Quantum Lime", category: "Tehnologija",
    description: "Visokokontrastna tehnološka tema za AI, automatizaciju i inovacije.", fontFamily: "Cascadia Code",
    palette: { background: "#111611", surface: "#1d261e", soft: "#29342a", ink: "#f3f8ef", muted: "#b4c0af", accent: "#9bd33f", secondary: "#285c67" },
  },
  {
    id: "circuit-amber", name: "Circuit Amber", category: "Tehnologija",
    description: "Tamna inženjerska tema sa jantarnim signalima i jasnim kodom.", fontFamily: "Consolas",
    palette: { background: "#171512", surface: "#27231d", soft: "#373127", ink: "#fff8e9", muted: "#c8bdab", accent: "#e6a83f", secondary: "#365f68" },
  },
  {
    id: "arctic-code", name: "Arctic Code", category: "Tehnologija",
    description: "Svetla tehnička tema za arhitekturu, API-je i razvoj softvera.", fontFamily: "Cascadia Code",
    palette: { background: "#f4faff", surface: "#dcecf7", soft: "#cee1ee", ink: "#163044", muted: "#5d7488", accent: "#2472a4", secondary: "#53a89b" },
  },
  {
    id: "infra-violet", name: "Infra Violet", category: "Tehnologija",
    description: "Duboka cloud tema za infrastrukturu, mreže i platforme.", fontFamily: "Verdana",
    palette: { background: "#171524", surface: "#28243a", soft: "#39334d", ink: "#f8f5ff", muted: "#beb8cf", accent: "#9a7be5", secondary: "#356e6c" },
  },
  {
    id: "data-coral", name: "Data Coral", category: "Tehnologija",
    description: "Pristupačna analitička tema za grafikone, metrike i podatke.", fontFamily: "Inter Variable",
    palette: { background: "#fff8f6", surface: "#f9ded8", soft: "#efd1ca", ink: "#372521", muted: "#765f5a", accent: "#c95847", secondary: "#a7cbd0" },
  },
];
