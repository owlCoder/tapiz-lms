import type {
  DeckConfig,
  ShapeElement,
  Slide,
  SlideElement,
  TextElement,
} from "../models";
import { newId } from "../models/geometry";
import type { DeckFontId } from "./deckFonts";
import { ensureLessonContrast } from "./lessonContrast";
import { ADDITIONAL_DECK_THEMES } from "./additionalDeckThemes";

export type DeckTemplateCategory =
  | "Istaknuto"
  | "Obrazovanje"
  | "Minimalno"
  | "Kreativno"
  | "Poslovno"
  | "Tehnologija"
  | "Urađeno";

export interface DeckTemplate {
  id: string;
  name: string;
  category: DeckTemplateCategory;
  description: string;
  /** Theme font. Values come from the shared catalogue in `deckFonts.ts`. */
  fontFamily: DeckFontId;
  palette: {
    background: string;
    surface: string;
    soft: string;
    ink: string;
    muted: string;
    accent: string;
    secondary: string;
  };
  /** Optional art direction for a complete lesson deck. */
  lessonStyle?: "blueprint";
  featured?: boolean;
}

export interface TemplateDeck {
  slides: Slide[];
  deckConfig: DeckConfig;
}

/* Export the live catalogue binding up front. This keeps the named export
   stable for Vite's hot-module graph while the list itself is assembled below. */
export let DECK_TEMPLATES: DeckTemplate[] = [];

/*
 * Corner radii, in deck units on the 1920x1080 canvas. These are ~3x the CSS
 * values they correspond to: at the scale a slide is actually viewed, a 20u
 * radius reads as a square corner, which is why templates looked sharp.
 */
const RADIUS_FRAME = 28;
const RADIUS_CARD = 24;
const RADIUS_PILL = 18;

/*
 * Content inset. The prototype's `.slide-body` pads 6cqw at the sides, which on
 * its ~1657px stage is 99px, i.e. 115 deck units; 92 is the established inset
 * here and stays, since the outer frame already sits at x=24.
 */
const M = 92;
const CONTENT_W = 1736;
const CONTENT_RIGHT = M + CONTENT_W;

/**
 * Shared type scale, in deck units.
 *
 * Derived from the reference prototype rather than chosen freehand: its stage
 * renders ~1657px wide on a 1080p screen, so every `clamp()` maximum converts
 * at 1920/1657 = 1.159 deck units per CSS pixel. The template previously ran
 * 25-40% larger than these values across the board (a 58px `.big-title` had
 * become 94u instead of 67u), which is what made slides read cramped and heavy
 * next to the prototype: oversized type left no breathing room, forced tight
 * line-heights, and pushed body copy into its container edges.
 */
const T = {
  /** `.question-slide h2` — the one deliberately enormous size. */
  mega: 202,
  /** `.project-title h2` */
  display: 130,
  /** `.title-copy h1` */
  hero: 88,
  /** `.manifesto-slide h2` */
  statement: 78,
  /** `blockquote` */
  quote: 74,
  /** `.big-title` */
  title: 60,
  /** `.big-title.compact` */
  titleCompact: 60,
  /** `.cia-node b`, `.stride-list b` — the big letter/number glyphs. */
  glyph: 66,
  /** `.bridge-source strong` */
  headline: 42,
  /** `.flow-arrow` */
  arrow: 42,
  /** `.role-spectrum span` */
  numberLg: 38,
  /*
   * Everything below `numberLg` was ported straight from a CSS prototype whose
   * container was ~1200px wide, then dropped onto this 1920-unit canvas without
   * rescaling. Body copy therefore landed at 19–22u, which is ~11–13px once a
   * slide is projected at 1080p — legible on a laptop while authoring, too small
   * from the back of a lecture hall. The reading sizes below are scaled up by
   * roughly a third; headings keep their original values, so the hierarchy is
   * unchanged and only the small end of the scale moves.
   */
  /** `.definition`, `.lead`, `.question-slide p` */
  lead: 36,
  /** `.report-spine strong` */
  subhead: 35,
  /** `.cia-node strong`, `.attacker-compare strong`, `.exercise-grid strong` */
  cardTitle: 34,
  /** `.terms-ribbon strong`, `.stride-list strong`, `.agenda-path strong` */
  itemTitle: 33,
  /** `.takeaway-line`, `.journey strong`, `.role-spectrum strong` */
  emphasis: 32,
  /** `.question-stamp` */
  stamp: 30,
  /** `.summary-list li`, `.question-loop` */
  listItem: 29,
  /** `.kicker`, `.signal`, `.journey span` */
  kicker: 27,
  /** `.stride-list p` */
  body: 28,
  /** `.agenda-path span`, `.example-note`, `.attacker-compare p` */
  bodySm: 27,
  /** `.terms-ribbon p`, `.agenda-path small`, `.report-spine p` */
  detail: 26,
  /** `.flow-part small`, `.terms-ribbon span`, `.code-block` */
  micro: 22,
  /** `.solution-bar`, `.rules-layout span`, `.report-spine small` */
  nano: 21,
} as const;

export const DECK_TEMPLATE_CATEGORIES: Array<"Sve" | DeckTemplateCategory> = [
  "Sve",
  "Istaknuto",
  "Obrazovanje",
  "Minimalno",
  "Kreativno",
  "Poslovno",
  "Tehnologija",
  "Urađeno",
];

const UNSORTED_DECK_TEMPLATES: DeckTemplate[] = [
  /*
   * OIB_01 … OIB_09 are the full lesson decks, kept as their own entries so the
   * themes they are drawn on stay ordinary 8-slide starters. They are working
   * completed examples, deliberately kept after the ordinary themes.
   */
  /*
   * ERS_01A mirrors the course's own intro deck (FTN, Примењено софтверско
   * инжењерство): flat white, black headings, grey information cards with pale
   * blue for "take note" and pale red for hard rules. It builds its own chrome
   * in `ersLesson01.ts` rather than using `frame()`, so this palette is only
   * consulted for the theme chip and for `genericSlides` if the deck is ever
   * started from the theme alone.
   */
  {
    id: "mint-signal",
    name: "Mint Signal",
    category: "Istaknuto",
    description: "Pastelna, razigrana tema sa jasnom hijerarhijom i snažnim signalima.",
    fontFamily: "Arial",
    palette: {
      background: "#fffdf8", surface: "#dff7eb", soft: "#ebe6ff", ink: "#17162f",
      muted: "#625f78", accent: "#6757d9", secondary: "#ffe47a",
    },
    featured: true,
  },
  {
    id: "cobalt-cipher",
    name: "Cobalt Cipher",
    category: "Istaknuto",
    description: "Hladna plavo-ljubičasta tema sa jakim kontrastom za tehnička predavanja.",
    fontFamily: "Arial",
    palette: {
      background: "#f6f8ff", surface: "#dfe8ff", soft: "#e7e1ff", ink: "#141a33",
      muted: "#5b6484", accent: "#3b5bdb", secondary: "#ffd76a",
    },
    featured: true,
  },
  {
    id: "chalk-academy",
    name: "Chalk Academy",
    category: "Obrazovanje",
    description: "Topla akademska tema za predavanja, radionice i vežbe.",
    fontFamily: "Georgia",
    palette: {
      background: "#f7f1e3", surface: "#fffaf0", soft: "#e7dcc3", ink: "#24342f",
      muted: "#68736e", accent: "#247a61", secondary: "#e8a23a",
    },
  },
  {
    id: "lecture-blue",
    name: "Lecture Blue",
    category: "Obrazovanje",
    description: "Jasna univerzitetska tema sa snažnom plavom hijerarhijom.",
    fontFamily: "Arial",
    palette: {
      background: "#f7f9fc", surface: "#e5eefb", soft: "#d8e5f7", ink: "#17243c",
      muted: "#60708c", accent: "#2c61b7", secondary: "#f2bd49",
    },
  },
  {
    id: "lab-notes",
    name: "Lab Notes",
    category: "Obrazovanje",
    description: "Praktična tema za laboratorijske vežbe i korak-po-korak objašnjenja.",
    fontFamily: "Verdana",
    palette: {
      background: "#fbfcf7", surface: "#eef4df", soft: "#e3ead4", ink: "#263124",
      muted: "#6d776a", accent: "#5f8f3f", secondary: "#ffc857",
    },
  },
  {
    id: "seminar-coral",
    name: "Seminar Coral",
    category: "Obrazovanje",
    description: "Pristupačna i energična tema za seminare i studentske projekte.",
    fontFamily: "Arial",
    palette: {
      background: "#fff9f5", surface: "#ffe5dc", soft: "#fceee8", ink: "#38201e",
      muted: "#836662", accent: "#d9584b", secondary: "#ffc760",
    },
  },
  {
    id: "thesis-ink",
    name: "Thesis Ink",
    category: "Obrazovanje",
    description: "Ozbiljna tema za odbrane, istraživanja i metodologiju.",
    fontFamily: "Times New Roman",
    palette: {
      background: "#f8f7f4", surface: "#e9e7e1", soft: "#dedbd3", ink: "#171717",
      muted: "#66635d", accent: "#5f2238", secondary: "#c7a66b",
    },
  },
  {
    id: "paper-white",
    name: "Paper White",
    category: "Minimalno",
    description: "Čista bela podloga sa preciznim tipografskim odnosima.",
    fontFamily: "Arial",
    palette: {
      background: "#ffffff", surface: "#f3f4f6", soft: "#e5e7eb", ink: "#111827",
      muted: "#6b7280", accent: "#111827", secondary: "#9ca3af",
    },
  },
  {
    id: "quiet-sage",
    name: "Quiet Sage",
    category: "Minimalno",
    description: "Smirena zelena tema sa dosta prostora i suptilnim akcentima.",
    fontFamily: "Georgia",
    palette: {
      background: "#f7faf7", surface: "#e8f0e9", soft: "#dce7de", ink: "#1f2d24",
      muted: "#68766c", accent: "#4f755b", secondary: "#d5a85a",
    },
  },
  {
    id: "sandstone",
    name: "Sandstone",
    category: "Minimalno",
    description: "Neutralna urednička tema inspirisana papirom i kamenom.",
    fontFamily: "Georgia",
    palette: {
      background: "#f6f1e9", surface: "#ebe1d2", soft: "#dfd2c1", ink: "#2d2926",
      muted: "#776f68", accent: "#9a5b3f", secondary: "#d7b46a",
    },
  },
  {
    id: "mono-grid",
    name: "Mono Grid",
    category: "Minimalno",
    description: "Crno-bela modularna tema za snažne, disciplinovane poruke.",
    fontFamily: "Arial",
    palette: {
      background: "#f4f4f2", surface: "#ffffff", soft: "#deded9", ink: "#121212",
      muted: "#666663", accent: "#121212", secondary: "#d9ff43",
    },
  },
  {
    id: "soft-lilac",
    name: "Soft Lilac",
    category: "Minimalno",
    description: "Meka ljubičasta tema za nenametljive, savremene prezentacije.",
    fontFamily: "Arial",
    palette: {
      background: "#fbfaff", surface: "#eeeaff", soft: "#e5defb", ink: "#29233f",
      muted: "#746d8c", accent: "#7563d3", secondary: "#f0b7d3",
    },
  },
  {
    id: "editorial-red",
    name: "Editorial Red",
    category: "Kreativno",
    description: "Smela magazinska tema sa crvenim naslovima i oštrim kontrastom.",
    fontFamily: "Georgia",
    palette: {
      background: "#fffaf6", surface: "#f4e8df", soft: "#eadbd0", ink: "#201918",
      muted: "#76635f", accent: "#c53131", secondary: "#f0aa44",
    },
  },
  {
    id: "bauhaus-play",
    name: "Bauhaus Play",
    category: "Kreativno",
    description: "Geometrijski oblici i primarne boje za upečatljivu priču.",
    fontFamily: "Arial",
    palette: {
      background: "#f5f1e7", surface: "#f7d64a", soft: "#dce3ef", ink: "#171717",
      muted: "#65615a", accent: "#e24a35", secondary: "#285aa8",
    },
  },
  {
    id: "peach-studio",
    name: "Peach Studio",
    category: "Kreativno",
    description: "Topla kreativna tema za portfolije, koncepte i kampanje.",
    fontFamily: "Arial",
    palette: {
      background: "#fff7f1", surface: "#ffd9c8", soft: "#f8e7df", ink: "#3a2223",
      muted: "#806467", accent: "#d95d67", secondary: "#ffb84c",
    },
  },
  {
    id: "ultraviolet",
    name: "Ultraviolet",
    category: "Kreativno",
    description: "Duboka ljubičasta tema sa neonskim detaljima.",
    fontFamily: "Arial",
    palette: {
      background: "#211938", surface: "#32254f", soft: "#473365", ink: "#fff9ff",
      muted: "#c8bdd9", accent: "#b896ff", secondary: "#ffda6b",
    },
  },
  {
    id: "pop-mint",
    name: "Pop Mint",
    category: "Kreativno",
    description: "Sveža mint paleta sa jasnim crnim konturama.",
    fontFamily: "Arial",
    palette: {
      background: "#e6fff3", surface: "#bdf5dd", soft: "#d4f6e7", ink: "#16231e",
      muted: "#577068", accent: "#087f5b", secondary: "#ff7d66",
    },
  },
  {
    id: "midnight-board",
    name: "Midnight Board",
    category: "Poslovno",
    description: "Tamna upravljačka tema za strategiju, rezultate i odluke.",
    fontFamily: "Arial",
    palette: {
      background: "#111827", surface: "#1f2937", soft: "#303b4c", ink: "#f9fafb",
      muted: "#b9c1ce", accent: "#60a5fa", secondary: "#fbbf24",
    },
  },
  {
    id: "executive-navy",
    name: "Executive Navy",
    category: "Poslovno",
    description: "Klasična poslovna tema sa pouzdanim mornarsko-plavim akcentom.",
    fontFamily: "Arial",
    palette: {
      background: "#f7f9fb", surface: "#e9eef5", soft: "#dce4ee", ink: "#142033",
      muted: "#68758a", accent: "#1f4d7a", secondary: "#c99a45",
    },
  },
  {
    id: "annual-report",
    name: "Annual Report",
    category: "Poslovno",
    description: "Uredna analitička tema za izveštaje, metrike i preglede.",
    fontFamily: "Georgia",
    palette: {
      background: "#fafafa", surface: "#edf1f0", soft: "#dfe7e5", ink: "#1d2927",
      muted: "#657370", accent: "#2c7065", secondary: "#d8914d",
    },
  },
  {
    id: "pitch-orange",
    name: "Pitch Orange",
    category: "Poslovno",
    description: "Dinamična pitch tema sa narandžastim fokusnim tačkama.",
    fontFamily: "Arial",
    palette: {
      background: "#fffaf5", surface: "#ffead7", soft: "#f6dfcc", ink: "#31241b",
      muted: "#7c6b5d", accent: "#e86f28", secondary: "#315b7d",
    },
  },
  {
    id: "green-growth",
    name: "Green Growth",
    category: "Poslovno",
    description: "Optimizovana za roadmap, rast i održive poslovne teme.",
    fontFamily: "Arial",
    palette: {
      background: "#f4f9f4", surface: "#dcebdc", soft: "#cfe1cf", ink: "#1a3121",
      muted: "#637668", accent: "#348451", secondary: "#d5a63f",
    },
  },
  {
    id: "fintech-clean",
    name: "Fintech Clean",
    category: "Poslovno",
    description: "Precizna plavo-zelena tema za proizvode, finansije i SaaS.",
    fontFamily: "Arial",
    palette: {
      background: "#f5fbfc", surface: "#dff1f2", soft: "#d2e7ea", ink: "#163036",
      muted: "#617a80", accent: "#16889a", secondary: "#8bc34a",
    },
  },
  {
    id: "cyber-terminal",
    name: "Cyber Terminal",
    category: "Tehnologija",
    description: "Tamna terminalska tema za bezbednost, kod i tehničke demonstracije.",
    fontFamily: "Courier New",
    palette: {
      background: "#09110f", surface: "#13201d", soft: "#1d2d28", ink: "#eafff7",
      muted: "#9bb7ad", accent: "#39d98a", secondary: "#f7c843",
    },
  },
  {
    id: "cloud-blue",
    name: "Cloud Blue",
    category: "Tehnologija",
    description: "Lagana cloud tema za arhitekturu, platforme i infrastrukturu.",
    fontFamily: "Arial",
    palette: {
      background: "#f5f9ff", surface: "#e0edff", soft: "#d4e3f6", ink: "#182a45",
      muted: "#687b96", accent: "#3777c8", secondary: "#6bc7ca",
    },
  },
  {
    id: "developer-dark",
    name: "Developer Dark",
    category: "Tehnologija",
    description: "Savremena tamna tema sa hladnim plavim i ljubičastim akcentima.",
    fontFamily: "Verdana",
    palette: {
      background: "#10131a", surface: "#1b202b", soft: "#272d3b", ink: "#f3f5f8",
      muted: "#a5afc1", accent: "#7c9cff", secondary: "#a879ff",
    },
  },
  {
    id: "data-violet",
    name: "Data Violet",
    category: "Tehnologija",
    description: "Vizuelno bogata tema za podatke, AI i analitičke priče.",
    fontFamily: "Arial",
    palette: {
      background: "#f8f6ff", surface: "#e9e3ff", soft: "#ddd4fa", ink: "#27203e",
      muted: "#716986", accent: "#7456d8", secondary: "#32a6a8",
    },
  },
  {
    id: "circuit-lime",
    name: "Circuit Lime",
    category: "Tehnologija",
    description: "Visokokontrastna tehnološka tema sa limeta zelenim signalom.",
    fontFamily: "Courier New",
    palette: {
      background: "#171a16", surface: "#242922", soft: "#343b30", ink: "#f4f8ef",
      muted: "#b0b9aa", accent: "#b8ef52", secondary: "#5bd6c7",
    },
  },
  {
    id: "product-sky",
    name: "Product Sky",
    category: "Tehnologija",
    description: "Vedra proizvodna tema za funkcionalnosti, tokove i roadmap.",
    fontFamily: "Arial",
    palette: {
      background: "#f5fbff", surface: "#dff3ff", soft: "#d2eaf6", ink: "#183240",
      muted: "#66808d", accent: "#1597c1", secondary: "#ff9c66",
    },
  },
  {
    id: "research-plum",
    name: "Research Plum",
    category: "Obrazovanje",
    description: "Duboka i fokusirana tema za istraživačke rezultate.",
    fontFamily: "Georgia",
    palette: {
      background: "#fbf8fb", surface: "#eee2ec", soft: "#e4d5e0", ink: "#30202e",
      muted: "#796a77", accent: "#844e77", secondary: "#c9a34a",
    },
  },
  {
    id: "sunny-workshop",
    name: "Sunny Workshop",
    category: "Obrazovanje",
    description: "Optimistična tema za interaktivnu nastavu i grupni rad.",
    fontFamily: "Arial",
    palette: {
      background: "#fffdf4", surface: "#fff0a8", soft: "#f8e7a0", ink: "#332e1d",
      muted: "#7e7554", accent: "#bf7722", secondary: "#4b8f8c",
    },
  },
  ...ADDITIONAL_DECK_THEMES,
];

const fontMark = (
  color: string,
  fontSize: number,
  fontFamily: DeckTemplate["fontFamily"],
  bold = false,
) => [
  ...(bold ? [{ type: "bold" }] : []),
  {
    type: "textStyle",
    attrs: { color, fontSize: `${fontSize}px`, fontFamily },
  },
];

function textElement(
  text: string,
  x: number,
  y: number,
  w: number,
  h: number,
  options: {
    color: string;
    size: number;
    font: DeckTemplate["fontFamily"];
    bold?: boolean;
    align?: "left" | "center" | "right";
    vAlign?: TextElement["vAlign"];
    lineHeight?: number;
    letterSpacing?: number;
    rotation?: number;
    opacity?: number;
    z?: number;
    locked?: boolean;
  },
): TextElement {
  return {
    id: newId("e"),
    type: "text",
    x,
    y,
    w,
    h,
    rotation: options.rotation ?? 0,
    z: options.z ?? 10,
    opacity: options.opacity,
    locked: options.locked,
    vAlign: options.vAlign,
    lineHeight: options.lineHeight,
    letterSpacing: options.letterSpacing,
    content: {
      type: "doc",
      content: text.split("\n").map((line) => ({
        type: "paragraph",
        attrs: options.align ? { textAlign: options.align } : undefined,
        content: line
          ? [{ type: "text", text: line, marks: fontMark(options.color, options.size, options.font, options.bold) }]
          : [],
      })),
    },
  };
}

function shapeElement(
  shape: ShapeElement["shape"],
  fill: string,
  x: number,
  y: number,
  w: number,
  h: number,
  options: {
    stroke?: string;
    strokeWidth?: number;
    z?: number;
    opacity?: number;
    rotation?: number;
    cornerRadius?: number;
    locked?: boolean;
    shadow?: ShapeElement["shadow"];
  } = {},
): ShapeElement {
  return {
    id: newId("e"),
    type: "shape",
    shape,
    fill,
    stroke: options.stroke,
    strokeWidth: options.strokeWidth,
    x,
    y,
    w,
    h,
    rotation: options.rotation ?? 0,
    z: options.z ?? 1,
    opacity: options.opacity,
    cornerRadius: shape === "rect" ? options.cornerRadius ?? defaultRadius(w, h) : options.cornerRadius,
    shadow: options.shadow,
    /*
     * Template shapes are movable by default. They used to default to locked,
     * which made ordinary content — a card behind a heading, the circle in a
     * diagram — impossible to nudge, with no way to unlock it. Only the pieces
     * that are genuinely backdrop (full-bleed cards, decorative orbs) pass
     * `locked: true` explicitly, and the canvas right-click menu can now toggle
     * that on any element.
     */
    locked: options.locked,
  };
}

/**
 * No rect in a template may render with sharp corners. Radius scales with the
 * box so a thin rule or a small chip stays proportionate instead of turning
 * into a stadium: capped at half the shorter side, and at the card radius.
 * Deck units, so 1920 wide — a 20u radius that reads as "rounded" in CSS is
 * nearly invisible here, hence the larger scale.
 */
function defaultRadius(w: number, h: number): number {
  const shorter = Math.min(w, h);
  if (shorter <= 8) return Math.max(2, shorter / 2);
  return Math.min(RADIUS_CARD, Math.round(shorter * 0.22));
}

function slide(background: string, elements: SlideElement[], notes?: string): Slide {
  return {
    id: newId("s"),
    background: { type: "color", color: background },
    elements,
    notes,
  };
}

/**
 * Slide chrome: hairline inner frame, two decorative orbs and the
 * section/number header.
 *
 * Matches the prototype's `.slide::after` (a 1px inset border, not a heavy
 * outline) and `.slide-chrome` (`inset: 30px 38px`, `1.25cqw` uppercase label,
 * 42px numbered circle). The orbs deliberately bleed off-canvas exactly as
 * `.orb-a` / `.orb-b` do; they are locked and sit at z<=1 so nothing they touch
 * is ever obscured.
 */
function frame(theme: DeckTemplate, background: string, number: string, section: string): SlideElement[] {
  const { palette, fontFamily } = theme;
  const isOibLesson = theme.id.startsWith("oib-");
  /* Every slide opens with its frame, so this is where the heading measurement
     from the previous slide is cleared. Without it a slide that centres content
     without calling `lessonHeading` would inherit the last slide's heading
     bottom and place its band against a heading that is not there. */
  lastHeadingBottom = BODY_TOP;
  return [
    /* Slide chrome stays locked: it is the backdrop every other element sits on,
       and dragging it is never what the author meant. Unlock from the canvas
       right-click menu if a deck really needs it moved. */
    shapeElement("rect", background, 16, 16, 1888, 1048, {
      stroke: palette.ink,
      strokeWidth: 2,
      cornerRadius: isOibLesson ? 8 : RADIUS_FRAME,
      z: 0,
      opacity: 0.9,
      locked: true,
    }),
    ...(isOibLesson
      ? [
          ...Array.from({ length: 19 }, (_, index) => shapeElement("rect", palette.ink, 64 + index * 96, 0, 1, 1080, {
            opacity: 0.055, z: 1, locked: true,
          })),
          ...Array.from({ length: 11 }, (_, index) => shapeElement("rect", palette.ink, 0, 64 + index * 96, 1920, 1, {
            opacity: 0.055, z: 1, locked: true,
          })),
        ]
      : [
          shapeElement("ellipse", "transparent", 1670, 128, 420, 420, {
            stroke: "#ffffff", strokeWidth: 54, opacity: 0.34, z: 1, locked: true,
          }),
          shapeElement("ellipse", "transparent", -124, 934, 316, 316, {
            stroke: "#ffffff", strokeWidth: 48, opacity: 0.3, z: 1, locked: true,
          }),
        ]),
    textElement(section.toUpperCase(), 44, 40, 1080, lineBox(T.kicker), {
      color: palette.ink, size: T.kicker, font: fontFamily, bold: true,
      letterSpacing: 3, vAlign: "middle", locked: true, z: 20,
    }),
    shapeElement("rect", palette.accent, 44, 92, 132, 8, {
      cornerRadius: 4, z: 20, locked: true,
    }),
    shapeElement("ellipse", "transparent", 1827, 36, 49, 49, {
      stroke: palette.ink, strokeWidth: 2, z: 19, locked: true,
    }),
    textElement(number, 1827, 36, 49, 49, {
      color: palette.ink, size: T.micro, font: fontFamily, bold: true,
      align: "center", vAlign: "middle", locked: true, z: 20,
    }),
  ];
}

const CYRILLIC_TECH_TOKENS = [
  "CORS wildcard",
  "Secure defaults",
  "Secure Defaults",
  "Fail-safe",
  "fail-safe",
  "Cookie",
  "cookie",
  "Tapiz Security Lab",
  "Information disclosure",
  "Elevation of privilege",
  "Denial of service",
  "Threat modeling",
  "threat modeling",
  /*
   * Lesson 03/04 vocabulary. Ordered before the shorter tokens below for the
   * same reason "HTTPS" precedes "HTTP": the matcher takes the first token that
   * fits, so "credential stuffing" has to be offered before "Credential", and
   * "mass assignment" before "assignment", or the tail is letter-mapped and the
   * phrase comes out half Latin, half Cyrillic.
   */
  "Insecure Direct Object Reference",
  /*
   * "TypeScript", "DevTools", "phishing" and "hashing" were being letter-mapped
   * into "ТипеСцрипт", "ДевТоолс", "пхисхинг" and "хасхинг". The first two are
   * product names and the second two are terms the field uses in Latin; the
   * transliterated forms are not words in Serbian. "hashing" must follow
   * "password hashing" so the two-word form still wins.
   */
  "TypeScript",
  "JavaScript",
  "DevTools",
  "Host header",
  "Host",
  "phishing",
  "Phishing",
  "hashing",
  "Hashing",
  "separation of duties",
  "credential stuffing",
  "Credential stuffing",
  "prototype pollution",
  "Prototype pollution",
  "mass assignment",
  "Mass assignment",
  "least privilege",
  "Least privilege",
  "rate limiting",
  "Rate limiting",
  "rate limita",
  "rate limit",
  "brute-force",
  "Brute-force",
  "user enumeration",
  "User enumeration",
  "backup kodovi",
  "Backup kodovi",
  "hardware token",
  "updateSchema",
  "displayName",
  "passphrase",
  "middleware",
  "allowlist",
  "Allowlist",
  "lockout",
  "monitoring",
  "Monitoring",
  "alerting",
  "fingerprint",
  "endpoint",
  "Endpoint",
  "bypass",
  "Bypass",
  "Default",
  "default",
  "resourceId",
  "tenantId",
  "userId",
  "isAdmin",
  "ownerId",
  "balance",
  "status",
  "scope",
  "Scope",
  "sendStatus",
  "findUnique",
  "req.body",
  "TOTP",
  "MFA",
  "2FA",
  "SMS",
  "PIN",
  "DAC",
  "MAC",
  "ABAC",
  "ORM",
  "role header",
  "session cookie",
  "audit trail",
  "stack trace",
  "token theft",
  "password hashing",
  "Password hashing",
  "Algorithm confusion",
  "algorithm confusion",
  "passwordHash",
  "black-box",
  "hard-coded",
  "requireAuth",
  "session ključ",
  "Checklist",
  "checklist",
  "findFirst",
  "bcrypt",
  "argon2",
  "Plaintext",
  "plaintext",
  "Confusion",
  "secret",
  "Secret",
  "vault",
  "token",
  "Token",
  "salt",
  "Salt",
  "pepper",
  "Pepper",
  "hash",
  "Hash",
  "Spoofing",
  "Tampering",
  "Repudiation",
  "Payload",
  "payload",
  "Exploit",
  "exploit",
  "Network",
  "JS bundle",
  "Security Lab",
  "Tapiz",
  "impact",
  "owner",
  "tenant",
  "headers",
  "cookie",
  "login",
  "reset",
  "upload",
  "debug",
  "flag",
  "admin",
  "user",
  "STRIDE",
  "takeover",
  "IDOR",
  "DDoS",
  "DoS",
  "CORS",
  "CVE",
  "JSON",
  "JWT",
  "RBAC",
  "XSS",
  "CSRF",
  "SQL",
  "HTTPS",
  "HTTP",
  "MD5",
  "SHA-1",
  "AES",
  "RSA",
  "ECC",
  "TLS",
  "PKI",
  "URL",
  "API",
  "CIA",
  "UI",
  ".env",
] as const;

const CYRILLIC_EXACT_LATIN = new Set([
  "A", "C", "D", "E", "I", "R", "S", "T",
  "C · I · A", "S · T · R", "I · D · E",
]);

/** Tokens like ".env" and "black-box" carry regex metacharacters, so escape before matching. */
function escapeForRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toSerbianCyrillic(value: string): string {
  if (CYRILLIC_EXACT_LATIN.has(value.trim())) return value;

  const protectedValues: string[] = [];
  let converted = value;
  // Protect compound terms before their short pieces: e.g. "CORS wildcard"
  // must be handled before the standalone "CORS" token.
  for (const token of [...CYRILLIC_TECH_TOKENS].sort((left, right) => right.length - left.length)) {
    // Case-insensitive on purpose: section labels and kickers are rendered through
    // `.toUpperCase()` before they reach the transliterator, so a case-sensitive match
    // would miss "THREAT MODELING" and letter-map it into "\u0422\u0425\u0420\u0415\u0410\u0422 \u041C\u041E\u0414\u0415\u041B\u0418\u041D\u0413". The
    // original casing is preserved by restoring the matched slice, not the token.
    //
    // Boundaries are mandatory alongside the `i` flag: without them short acronyms
    // match inside ordinary Serbian words ("DoS" in "dosta", "API" in "papirom"),
    // leaving Latin fragments stranded mid-Cyrillic. `\b` is unreliable here because
    // tokens may start or end with a non-word character (".env"), so guard on the
    // neighbouring character being a letter/digit instead.
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeForRegExp(token)}(?![\\p{L}\\p{N}])`,
      "giu",
    );
    if (!pattern.test(converted)) continue;
    pattern.lastIndex = 0;
    converted = converted.replace(pattern, (match) => {
      const marker = `\uE000${protectedValues.length}\uE001`;
      protectedValues.push(match);
      return marker;
    });
  }

  converted = converted
    .split("DŽ").join("Џ").split("Dž").join("Џ").split("dž").join("џ")
    .split("LJ").join("Љ").split("Lj").join("Љ").split("lj").join("љ")
    .split("NJ").join("Њ").split("Nj").join("Њ").split("nj").join("њ");

  const letters: Record<string, string> = {
    A: "А", B: "Б", V: "В", G: "Г", D: "Д", Đ: "Ђ", E: "Е", Ž: "Ж",
    Z: "З", I: "И", J: "Ј", K: "К", L: "Л", M: "М", N: "Н", O: "О",
    P: "П", R: "Р", S: "С", T: "Т", Ć: "Ћ", U: "У", F: "Ф", H: "Х",
    C: "Ц", Č: "Ч", Š: "Ш",
    a: "а", b: "б", v: "в", g: "г", d: "д", đ: "ђ", e: "е", ž: "ж",
    z: "з", i: "и", j: "ј", k: "к", l: "л", m: "м", n: "н", o: "о",
    p: "п", r: "р", s: "с", t: "т", ć: "ћ", u: "у", f: "ф", h: "х",
    c: "ц", č: "ч", š: "ш",
    // Letters absent from the Serbian Latin alphabet. Without them a loanword such as
    // "web" half-converts into "wеб" (Latin w, Cyrillic е/б), which reads as broken
    // mixed script. Mapped to their Serbian phonetic equivalents instead.
    W: "В", w: "в", Q: "К", q: "к", X: "Кс", x: "кс", Y: "И", y: "и",
  };
  converted = [...converted].map((letter) => letters[letter] ?? letter).join("");

  return converted.replace(/\uE000(\d+)\uE001/g, (_match, index: string) => (
    protectedValues[Number(index)] ?? ""
  ));
}

function looksLikeCode(value: string): boolean {
  // A semicolon is also ordinary punctuation in teaching prose. Code keywords,
  // braces, JSX and arrows still keep genuine snippets out of transliteration.
  return /(?:^\s*(?:const|let|var|function|type|interface|class|return|if|for|while|await|export|import|GET|POST|PUT|DELETE|curl|npm)\b|<\/?[A-Za-z][^>]*>|=>|[{}]|`)/m.test(value);
}

function cyrillicizeLessonSlide(item: Slide): Slide {
  return {
    ...item,
    notes: item.notes ? toSerbianCyrillic(item.notes) : item.notes,
    elements: item.elements.map((element) => {
      if (element.type !== "text") return element;
      const content = structuredClone(element.content) as TextElement["content"];
      const walk = (node: unknown): void => {
        if (!node || typeof node !== "object") return;
        const typed = node as {
          text?: string;
          marks?: Array<{ attrs?: { fontFamily?: string } }>;
          content?: unknown[];
        };
        const isCode = typed.marks?.some((mark) => (
          mark.attrs?.fontFamily === "Courier New" || mark.attrs?.fontFamily === "Consolas"
        ));
        if (typed.text && !isCode && !looksLikeCode(typed.text)) {
          typed.text = toSerbianCyrillic(typed.text);
        }
        for (const child of typed.content ?? []) walk(child);
      };
      walk(content);
      return { ...element, content };
    }),
  };
}

/**
 * Kicker + big title block, the prototype's `.kicker` / `.big-title` pair.
 *
 * The title box is measured from its own text instead of a fixed 210u: the
 * headings vary from one to three wrapped lines, and text renders with
 * overflow:hidden, so a fixed box either clips the long ones or leaves a gap
 * under the short ones.
 */
const HEADING_KICKER_Y = 150;
const HEADING_TITLE_Y = 196;

/**
 * Vertical band a lesson slide's body may occupy, below the heading and above
 * the foot margin.
 *
 * The content helpers used to be pinned to a hardcoded `y` (452 or 470), chosen
 * when the type was small. Once the reading sizes grew, short slides kept that
 * anchor and left 250–470u of dead space under the last row, so the deck read
 * as top-heavy. `centreBand` places a band of known height in the middle of the
 * space that is actually free, which keeps a two-row slide and a five-row slide
 * looking equally deliberate.
 */
const BODY_TOP = 366;
const BODY_BOTTOM = 1010;

/*
 * Centring alone is not enough on a projector. A one-line heading ends around
 * 300u, so a band centred in [400, 1010] opened a 150-300u hole between the
 * title and the content while the slide still ended short of the foot: the eye
 * read a gap in the middle rather than a margin. Rendering all 55 lesson slides
 * showed it on 43 of them.
 *
 * The band is therefore capped as well as centred. `MAX_HEAD_GAP` keeps the
 * content visually attached to the heading it belongs to, and the floor drops
 * to 366 so a short-heading slide can start higher instead of being held down
 * by a constant chosen for the tallest title.
 */
const MAX_HEAD_GAP = 130;

/**
 * Bottom edge of the heading on the slide currently being built.
 *
 * `lessonHeading` measures its own title, so only it knows where the heading
 * actually ends: a one-line title finishes near 284u and a three-line one past
 * 430u. `centreBand` previously capped the gap against the constant `BODY_TOP`
 * instead, which is why a short heading still left a 200u+ hole. The builders
 * call `lessonHeading` immediately before the body helper on every slide, so
 * recording the measurement as it is produced keeps the two in step without
 * threading an extra argument through six helpers.
 */
let lastHeadingBottom = BODY_TOP;

function centreBand(height: number, top = BODY_TOP, bottom = BODY_BOTTOM): number {
  const floor = Math.max(top, lastHeadingBottom + 56);
  const centred = Math.max(floor, Math.round(floor + (bottom - floor - height) / 2));
  return Math.min(centred, lastHeadingBottom + MAX_HEAD_GAP);
}

/**
 * Top of a body block that is laid out inline rather than through one of the
 * band helpers (the checklist, rezime and pravila lists, and the two-column
 * card slides).
 *
 * These all used a literal `470`, chosen before the type scale grew. Because
 * they never went through `centreBand`, they kept a ~190u gap under a one-line
 * heading no matter what the heading measured. `bodyTop` gives them the same
 * heading-relative anchor without changing how they stack their own rows.
 */
function bodyTop(): number {
  return Math.max(BODY_TOP, lastHeadingBottom + 56);
}

/**
 * Agenda rail (prototype: `.agenda-path`) — a rule with a dot, number, title
 * and caption per column.
 *
 * Both lesson decks open with this layout and each had its own copy, with the
 * rows pinned at fixed offsets (546 for the title, 636 for the caption). At the
 * reading sizes a two-line title closed that gap, so the two copies are now one
 * helper whose rows follow the measured height above them.
 */
function agendaRail(
  theme: DeckTemplate,
  items: Array<[string, string, string]>,
  dot: string,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const width = CONTENT_W / items.length;
  const inner = width - 40;
  const numberH = lineBox(T.bodySm);
  const titleH = Math.max(...items.map(([, title]) => textHeight(title, T.itemTitle, inner, 1.1, f)));
  const detailH = Math.max(...items.map(([, , d]) => textHeight(d, T.detail, inner, 1.25, f, false)));
  const numberTop = 36;
  const titleTop = numberTop + numberH + 14;
  const detailTop = titleTop + titleH + 16;
  const railY = centreBand(detailTop + detailH);
  return [
    shapeElement("rect", p.ink, M, railY, CONTENT_W, 3, { z: 2, cornerRadius: 2 }),
    ...items.flatMap(([n, title, detail], i) => {
      const x = M + i * width;
      return [
        shapeElement("ellipse", dot, x, railY - 8, 18, 18, { stroke: p.ink, strokeWidth: 2, z: 5 }),
        ...(i > 0
          ? [shapeElement("rect", p.ink, x - 20, railY + 16, 2, detailTop + detailH - 40,
              { z: 2, opacity: 0.22, cornerRadius: 2 })]
          : []),
        textElement(n, x, railY + numberTop, inner, numberH, {
          color: p.accent, size: T.bodySm, font: f, bold: true, letterSpacing: 1.4, z: 4,
        }),
        textElement(title, x, railY + titleTop, inner, titleH, {
          color: p.ink, size: T.itemTitle, font: f, bold: true, lineHeight: 1.1, z: 4,
        }),
        textElement(detail, x, railY + detailTop, inner, detailH, {
          color: p.muted, size: T.detail, font: f, lineHeight: 1.25, z: 4,
        }),
      ];
    }),
  ];
}

function lessonHeading(
  theme: DeckTemplate,
  kicker: string,
  title: string,
  compact = false,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const size = compact ? T.titleCompact : T.title;
  const width = compact ? 1660 : 1500;
  const height = textHeight(title, size, width, 1.0);
  lastHeadingBottom = HEADING_TITLE_Y + height;
  return [
    textElement(kicker.toUpperCase(), M, HEADING_KICKER_Y, 1300, lineBox(T.kicker), {
      color: p.accent, size: T.kicker, font: f, bold: true, letterSpacing: 3, vAlign: "middle",
    }),
    textElement(title, M, HEADING_TITLE_Y, width, height, {
      color: p.ink, size, font: f, bold: true, lineHeight: 1.0, letterSpacing: -2.4,
    }),
  ];
}

/**
 * Average glyph advance per font, as a fraction of the em. Used only to
 * predict wrapping; erring high costs a little slack, erring low clips text.
 */
function advance(font: DeckTemplate["fontFamily"], bold: boolean): number {
  const base = font === "Courier New" || font === "Consolas" ? 0.64
    : font === "Times New Roman" ? 0.5
      : font === "Georgia" ? 0.55
        : font === "Verdana" ? 0.6
          : font === "Tahoma" || font === "Trebuchet MS" ? 0.56
            : font === "Palatino Linotype" ? 0.53
              : font === "Impact" ? 0.46
                : 0.55;
  return bold ? base * 1.06 : base;
}

/**
 * Wrapped-line count for `text` at `size` in a `width`-wide box.
 *
 * Word-aware on purpose: the canvas wraps on word boundaries
 * (`overflow-wrap: anywhere` only splits a word that cannot fit alone), so the
 * old character-count estimate systematically undercounted — a word that does
 * not fit moves to the next line whole and wastes the tail of the current one.
 * Explicit `\n` always starts a new line.
 */
function estimateLines(
  text: string,
  size: number,
  width: number,
  font: DeckTemplate["fontFamily"] = "Arial",
  bold = true,
): number {
  const per = size * advance(font, bold);
  return text.split("\n").reduce((total, segment) => {
    const words = segment.split(/\s+/).filter(Boolean);
    if (!words.length) return total + 1;
    let lines = 1;
    let used = 0;
    for (const word of words) {
      const wordWidth = word.length * per;
      if (wordWidth > width) {
        if (used > 0) { lines += 1; }
        const need = Math.ceil(wordWidth / width);
        lines += need - 1;
        used = wordWidth - (need - 1) * width;
        continue;
      }
      const add = used === 0 ? wordWidth : per + wordWidth;
      if (used + add > width) { lines += 1; used = wordWidth; } else { used += add; }
    }
    return total + lines;
  }, 0);
}

/**
 * Script-widening allowance used when measuring.
 *
 * The OIB deck is laid out from Latin source text but rendered only after
 * `cyrillicizeLessonSlide` transliterates it, and Serbian Cyrillic sets wider
 * than the Latin it replaces. Measuring the Latin string alone therefore
 * under-reserves height and the final line is shaved off. Every box is
 * measured as if its copy were ~8% longer, which costs a little slack on the
 * Latin templates and prevents clipping on the Cyrillic one.
 */
const SCRIPT_WIDTH_FACTOR = 1.08;

/**
 * Height a text box needs so nothing is clipped, including the 0.38em gap the
 * canvas puts between consecutive paragraphs (each `\n` starts one).
 */
function textHeight(
  text: string,
  size: number,
  width: number,
  lineHeight = 1.16,
  font: DeckTemplate["fontFamily"] = "Arial",
  bold = true,
): number {
  const lines = estimateLines(text, size, width / SCRIPT_WIDTH_FACTOR, font, bold);
  const paragraphGaps = text.split("\n").length - 1;
  /*
   * A descender-and-rounding allowance on top of the measured block. Without
   * it a box lands exactly on the computed height and the last line's tail is
   * shaved by the element's overflow:hidden.
   */
  return Math.ceil(lines * size * lineHeight + paragraphGaps * size * 0.38 + size * 0.3);
}

/** Box height for a run of text known to stay on one line. */
function lineBox(size: number, lineHeight = 1.16): number {
  return Math.ceil(size * lineHeight + size * 0.3);
}

/**
 * Row of numbered cards (prototype: `.terms-ribbon`, `.role-spectrum`,
 * `.method-track`). Sizes follow the prototype scale: on the 1920-unit canvas
 * 1cqw = 19.2u, so its 1.8cqw body text lands at ~35u.
 */
function lessonCards(
  theme: DeckTemplate,
  items: Array<[string, string, string]>,
  /* `null` (the default) centres the ribbon in the free band; an explicit y
     still pins it, for the few slides that compose around something else. */
  y: number | null = null,
  height = 300,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  /*
   * One continuous band, edge to edge: the columns share the ribbon rather than
   * sitting apart, so there is no inter-column gap and the tint tiles cleanly.
   */
  const width = CONTENT_W / items.length;
  const padX = 26;
  const inner = width - padX * 2;
  const titleSize = T.itemTitle;
  const detailSize = T.detail;
  /*
   * Every band is measured from the text it actually holds: text renders with
   * overflow:hidden, so a title that wraps to two lines inside a one-line box
   * is visibly cut.
   */
  const numberH = lineBox(T.micro);
  const titleH = Math.max(...items.map(([, title]) => textHeight(title, titleSize, inner, 1.1, f)));
  const titleTop = 30 + numberH + 14;
  const detailTop = titleTop + titleH + 12;
  const detailH = Math.max(...items.map(([, , detail]) => textHeight(detail, detailSize, inner, 1.3, f, false)));
  /*
   * `height` is a minimum, but the callers' 300u default was taller than the
   * copy needs, so every ribbon carried ~90u of empty tint under its last line
   * and read as a half-filled box on a projector. The content height wins
   * whenever it is larger; the floor only keeps a one-line ribbon from looking
   * cramped.
   */
  const bandHeight = Math.max(Math.min(height, 232), detailTop + detailH + 30);
  const bandY = y ?? centreBand(bandHeight);
  /*
   * The prototype's `.terms-ribbon` is one continuous band, not a row of
   * separate cards: rules along the top and bottom, hairline dividers between
   * columns, and a tint that deepens left to right
   * (`color-mix(... calc((var(--i) + 1) * 7%))`). Drawing outlined boxes
   * instead is what made these slides look heavier than the prototype.
   */
  return [
    shapeElement("rect", p.ink, M, bandY - 3, CONTENT_W, 3, { z: 2, cornerRadius: 2 }),
    shapeElement("rect", p.ink, M, bandY + bandHeight, CONTENT_W, 3, { z: 2, cornerRadius: 2 }),
    ...items.flatMap(([number, title, detail], index) => {
      const x = M + index * width;
      return [
        shapeElement("rect", p.soft, x, bandY, width, bandHeight, {
          opacity: 0.14 + index * 0.09, z: 1, cornerRadius: 4,
        }),
        // Hairline between columns, matching the prototype's 1px border-right.
        ...(index < items.length - 1
          ? [shapeElement("rect", p.ink, x + width - 1, bandY + 12, 2, bandHeight - 24, {
              opacity: 0.22, z: 2, cornerRadius: 2,
            })]
          : []),
        textElement(number, x + padX, bandY + 30, inner, numberH, {
          color: p.accent, size: T.micro, font: f, bold: true, letterSpacing: 1.4, z: 4,
        }),
        textElement(title, x + padX, bandY + titleTop, inner, titleH, {
          color: p.ink, size: titleSize, font: f, bold: true, lineHeight: 1.1, z: 4,
        }),
        textElement(detail, x + padX, bandY + detailTop, inner, detailH, {
          color: p.muted, size: detailSize, font: f, lineHeight: 1.3, z: 4,
        }),
      ];
    }),
  ];
}

/**
 * Steps joined by arrows (prototype: `.flow`, `.journey`).
 *
 * Rounded rectangles, not ellipses: the prototype uses `border-radius: 14px`
 * boxes, and an ellipse wastes its corners, which forced the step copy down to
 * a size that no longer matched the rest of the deck.
 */
function flowSteps(
  theme: DeckTemplate,
  items: Array<[string, string, string]>,
  y: number | null = null,
  height = 210,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const arrow = 54;
  const width = (CONTENT_W - arrow * (items.length - 1)) / items.length;
  const inner = width - 52;
  const titleH = Math.max(...items.map(([, title]) => textHeight(title, T.itemTitle, inner, 1.1, f)));
  const detailH = Math.max(...items.map(([, , d]) => textHeight(d, T.micro, inner, 1.25, f, false)));
  const bodyHeight = Math.max(height, 34 + T.micro + 16 + titleH + 10 + detailH + 30);
  const bandY = y ?? centreBand(bodyHeight);
  return items.flatMap(([number, title, detail], index) => {
    const x = M + index * (width + arrow);
    return [
      shapeElement("rect", index % 2 ? p.background : p.surface, x, bandY, width, bodyHeight, {
        stroke: p.ink, strokeWidth: 2, cornerRadius: RADIUS_CARD, z: 2,
      }),
      textElement(number, x + 26, bandY + 30, inner, lineBox(T.micro), {
        color: p.accent, size: T.micro, font: f, bold: true, letterSpacing: 1.4, z: 4,
      }),
      textElement(title, x + 26, bandY + 34 + T.micro + 16, inner, titleH, {
        color: p.ink, size: T.itemTitle, font: f, bold: true, lineHeight: 1.1, z: 4,
      }),
      textElement(detail, x + 26, bandY + 34 + T.micro + 16 + titleH + 10, inner, detailH, {
        color: p.muted, size: T.micro, font: f, lineHeight: 1.25, z: 4,
      }),
      ...(index < items.length - 1 ? [
        textElement("→", x + width, bandY, arrow, bodyHeight, {
          color: p.accent, size: T.arrow, font: f, bold: true,
          align: "center", vAlign: "middle", z: 5,
        }),
      ] : []),
    ];
  });
}

/**
 * Stacked full-width rows with a leading letter/number badge (prototype:
 * `.scenario-lines`, `.stride-list`, `.report-spine`).
 */
function lessonRows(
  theme: DeckTemplate,
  items: Array<[string, string, string, string?]>,
  y: number | null = null,
  rowHeight = 132,
  gap = 20,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  /*
   * A rule and a coloured badge, not a filled outlined card: the prototype's
   * `.stride-list` / `.scenario-lines` rows are separated by a single
   * `border-top` over the page tone. Boxing each row is what made these slides
   * read as a stack of heavy chips instead of a list.
   */
  const badgeSize = Math.min(78, rowHeight - 34);
  const titleW = 460;
  const tailW = 430;
  const bodyX = M + badgeSize + 46 + titleW + 40;
  /*
   * `rowHeight` is a floor, not the row's height. Each row is centred on its
   * own band, so copy taller than the band spilled past the rule below it
   * instead of being clipped — the text box was never too small, the band was.
   * Measuring the tallest column here keeps every row exactly as tall as its
   * content needs, and keeps all rows on a slide uniform.
   */
  const measured = items.map(([, title, body, tail]) => {
    const bw = (tail ? CONTENT_RIGHT - tailW - 40 : CONTENT_RIGHT) - bodyX;
    return Math.max(
      textHeight(body, T.body, bw, 1.3, f, false),
      textHeight(title, T.itemTitle, titleW, 1.1, f),
    );
  });
  const band = Math.max(rowHeight, Math.max(...measured) + 44);
  const stackH = items.length * band + (items.length - 1) * gap;
  const bandY = y ?? centreBand(stackH);
  return items.flatMap(([badge, title, body, tail], index) => {
    const top = bandY + index * (band + gap);
    const mid = top + band / 2;
    // A tail label competes with the body for width, so the body stops short.
    const bodyWidth = (tail ? CONTENT_RIGHT - tailW - 40 : CONTENT_RIGHT) - bodyX;
    const bodyH = textHeight(body, T.body, bodyWidth, 1.3, f, false);
    const titleH = textHeight(title, T.itemTitle, titleW, 1.1, f);
    return [
      shapeElement("rect", p.ink, M, top, CONTENT_W, 2, { z: 2, cornerRadius: 2, opacity: 0.55 }),
      shapeElement("ellipse", index % 3 === 0 ? p.accent : index % 3 === 1 ? p.secondary : p.soft,
        M, mid - badgeSize / 2, badgeSize, badgeSize, { stroke: p.ink, strokeWidth: 2, z: 3 }),
      textElement(badge, M, mid - badgeSize / 2, badgeSize, badgeSize, {
        color: p.ink, size: Math.round(badgeSize * 0.46), font: f, bold: true,
        align: "center", vAlign: "middle", z: 5,
      }),
      textElement(title, M + badgeSize + 46, mid - titleH / 2, titleW, titleH, {
        color: p.ink, size: T.itemTitle, font: f, bold: true, lineHeight: 1.1, z: 4,
      }),
      textElement(body, bodyX, mid - bodyH / 2, bodyWidth, bodyH, {
        color: p.muted, size: T.body, font: f, lineHeight: 1.3, z: 4,
      }),
      ...(tail ? [
        // Deliberately NOT uppercased: these carry technical tokens ("session
        // cookie", "stack trace") that the Cyrillic converter only recognises
        // in their original casing.
        textElement(tail, CONTENT_RIGHT - tailW, mid - 30, tailW, 60, {
          color: p.accent, size: T.detail, font: f, bold: true,
          align: "right", vAlign: "middle", lineHeight: 1.2, z: 4,
        }),
      ] : []),
    ];
  });
}

/**
 * Rule above a short bold statement (prototype: `.takeaway-line`).
 *
 * Left-aligned and only as wide as it needs to be: the prototype renders it as
 * an `inline-block` with a `border-top`, so a centred full-width strip read as
 * a different component entirely.
 */
function takeawayLine(theme: DeckTemplate, text: string, y = 900, width = 1300): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const height = textHeight(text, T.emphasis, width, 1.2, f);
  return [
    shapeElement("rect", p.ink, M, y, Math.min(width, CONTENT_W), 3, { z: 3, cornerRadius: 2 }),
    textElement(text, M, y + 22, width, height, {
      color: p.ink, size: T.emphasis, font: f, bold: true, lineHeight: 1.2, z: 4,
    }),
  ];
}

/**
 * Rounded "stamp" callout (prototype: `.question-stamp`) — sun fill, hairline
 * border, hard offset shadow. Height derives from the copy so it never clips.
 */
function questionStamp(
  theme: DeckTemplate,
  text: string,
  x: number,
  y: number,
  w: number,
  h?: number,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const padX = 30;
  const padY = 24;
  const inner = w - padX * 2;
  const textH = textHeight(text, T.stamp, inner, 1.25, f);
  const height = h ?? textH + padY * 2;
  return [
    shapeElement("rect", p.secondary, x, y, w, height, {
      stroke: p.ink, strokeWidth: 2, cornerRadius: 28, z: 3,
      shadow: { color: p.ink, offsetX: 9, offsetY: 10, blur: 0 },
    }),
    textElement(text, x + padX, y + padY, inner, height - padY * 2, {
      color: p.ink, size: T.stamp, font: f, bold: true, lineHeight: 1.25, vAlign: "middle", z: 4,
    }),
  ];
}

/**
 * Monospace code panel with a corner label (prototype: `.code-block`).
 *
 * The label sits flush inside the panel's top-left corner, as
 * `.code-label { position:absolute; top:0; left:0 }` does. It used to float
 * above the panel edge, where it collided with the slide heading.
 */
function codePanel(
  theme: DeckTemplate,
  label: string,
  code: string,
  x: number,
  y: number,
  w: number,
  h: number,
  labelFill: string,
  tone: "bad" | "good" = "bad",
): SlideElement[] {
  const { palette: p } = theme;
  const labelH = 50;
  const labelW = 238;
  const codeLines = code.split("\n").length;
  const codeSize = codeLines > 8 ? 25 : 27;
  return [
    shapeElement("rect", tone === "good" ? "#143a31" : "#1d1b35", x, y, w, h, {
      stroke: p.ink, strokeWidth: 2, cornerRadius: 8, z: 2,
    }),
    shapeElement("rect", labelFill, x + 26, y + 24, labelW, labelH, {
      cornerRadius: 6, z: 4,
    }),
    textElement(label.toUpperCase(), x + 26, y + 24, labelW, labelH, {
      color: "#17162f", size: T.nano, font: theme.fontFamily, bold: true,
      align: "center", vAlign: "middle", letterSpacing: 1.6, z: 5,
    }),
    textElement(code, x + 32, y + 100, w - 64, h - 130, {
      color: "#f8f6ff", size: codeSize, font: "Courier New", lineHeight: 1.22, z: 4,
    }),
  ];
}

/**
 * The eight-slide starter deck every non-OIB template builds.
 *
 * Uses the same `T` scale and the same helpers as the lecture deck, so a
 * template is a restyle of one layout system rather than its own set of
 * one-off sizes. Previously these five slides carried arbitrary values (18u
 * kickers, 15u body copy) that read as unstyled next to the featured deck.
 */
function genericSlides(theme: DeckTemplate): Slide[] {
  const p = theme.palette;
  const f = theme.fontFamily;
  const tones = [p.background, p.surface, p.soft, p.background, p.surface, p.soft, p.background, p.accent];
  const GENERIC_TITLE = "Naslov koji jasno\npostavlja veliku ideju";
  const GENERIC_TITLE_H = textHeight(GENERIC_TITLE, T.title, 1120, 1.0, f);
  const GENERIC_SUBTITLE = "Kratak podnaslov, autor i kontekst prezentacije";

  return [
    // 01 — naslovna
    slide(tones[0], [
      ...frame(theme, tones[0], "01", "Naslov prezentacije"),
      shapeElement("rect", p.accent, M, 372, 14, 264, { z: 2, cornerRadius: 7 }),
      textElement(theme.name.toUpperCase(), 150, 372, 900, lineBox(T.kicker), {
        color: p.accent, size: T.kicker, font: f, bold: true, letterSpacing: 3,
      }),
      textElement(GENERIC_TITLE, 146, 424, 1120, GENERIC_TITLE_H, {
        color: p.ink, size: T.title, font: f, bold: true, lineHeight: 1.0, letterSpacing: -2.4,
      }),
      /* Follows the measured title instead of a fixed 596: the two-line title
         measures 180u from y=424, so the old constant put this subtitle 8u
         inside it on every one of the 29 generic themes. Measured rather than
         `lineBox`, because in the wider display fonts this wraps to two lines. */
      textElement(GENERIC_SUBTITLE, 150, 424 + GENERIC_TITLE_H + 16, 1000,
        textHeight(GENERIC_SUBTITLE, T.lead, 1000, 1.16, f, false), {
          color: p.muted, size: T.lead, font: f,
        }),
      shapeElement("ellipse", p.secondary, 1430, 350, 330, 330, { z: 1 }),
      shapeElement("ellipse", p.accent, 1510, 430, 250, 250, { z: 2, opacity: 0.88 }),
    ], "Predstavite temu i zašto je važna za publiku."),

    // 02 — mapa
    slide(tones[1], [
      ...frame(theme, tones[1], "02", "Mapa"),
      ...lessonHeading(theme, "Danas prolazimo kroz", "Četiri jasne celine"),
      ...lessonCards(theme, [
        ["01", "Kontekst", "Odakle krećemo i zašto je tema važna."],
        ["02", "Problem", "Šta danas ne funkcioniše dovoljno dobro."],
        ["03", "Rešenje", "Predlog i kako se razlikuje od postojećeg."],
        ["04", "Sledeći korak", "Konkretna odluka koju tražimo od publike."],
      ], null, 300),
    ], "Najavite strukturu izlaganja u četiri koraka."),

    // 03 — ključna poruka
    slide(tones[2], [
      ...frame(theme, tones[2], "03", "Ključna poruka"),
      textElement("“", 120, 220, 260, 260, {
        color: p.accent, size: 260, font: "Georgia", bold: true, lineHeight: 0.8, z: 1, opacity: 0.5,
      }),
      textElement("Dobra prezentacija ne prikazuje samo podatke,\nona vodi publiku do odluke.", M, 420, 1500,
        textHeight("Dobra prezentacija ne prikazuje samo podatke,\nona vodi publiku do odluke.", T.quote, 1500, 1.07, f), {
          color: p.ink, size: T.quote, font: f, bold: true, lineHeight: 1.07, letterSpacing: -3, z: 4,
        }),
      ...takeawayLine(theme, "Izdvojite jednu poruku koju publika treba da zapamti.", 700, 1200),
    ], "Zadržite se na jednoj poruci koju publika treba da ponese."),

    // 04 — tri stuba
    slide(tones[3], [
      ...frame(theme, tones[3], "04", "Tri tačke"),
      ...lessonHeading(theme, "Tri stuba priče", "Pokažite strukturu, ne zid teksta"),
      ...lessonRows(theme, [
        ["1", "Jasan signal", "Čitalac odmah vidi šta je najvažnije na slajdu."],
        ["2", "Dobar ritam", "Jedna ideja po slajdu i dovoljno praznog prostora."],
        ["3", "Sledeći korak", "Svaka celina vodi ka konkretnoj odluci."],
      ], null, 138, 22),
    ], "Objasnite kako struktura pomaže publici da prati izlaganje."),

    // 05 — proces
    slide(tones[4], [
      ...frame(theme, tones[4], "05", "Proces"),
      ...lessonHeading(theme, "Kako dolazimo do rezultata", "Put od ideje do primene"),
      ...flowSteps(theme, [
        ["01", "Istraživanje", "šta već znamo"],
        ["02", "Analiza", "šta podaci govore"],
        ["03", "Predlog", "šta menjamo"],
        ["04", "Primena", "kako uvodimo"],
      ], 500, 220),
    ], "Prođite kroz faze rada i naglasite gde je publika uključena."),

    // 06 — brojevi
    slide(tones[5], [
      ...frame(theme, tones[5], "06", "Rezultati"),
      ...lessonHeading(theme, "Rezultati u brojkama", "Tri podatka koja nose priču"),
      ...[
        ["01", "Ključni pokazatelj", "Zamenite svojom najvažnijom metrikom."],
        ["02", "Promena", "Koliko se stanje pomerilo u odnosu na start."],
        ["03", "Cilj", "Gde želimo da budemo na kraju perioda."],
      ].flatMap(([n, title, detail], i) => {
        const width = 548;
        const x = M + i * (width + 46);
        return [
          shapeElement("rect", p.surface, x, 500, width, 320, {
            stroke: p.ink, strokeWidth: 2, cornerRadius: RADIUS_CARD, z: 2,
          }),
          textElement(n, x + 36, 542, width - 72, lineBox(T.glyph), {
            color: p.accent, size: T.glyph, font: f, bold: true, z: 4,
          }),
          textElement(title, x + 36, 640, width - 72, textHeight(title, T.cardTitle, width - 72, 1.15, f), {
            color: p.ink, size: T.cardTitle, font: f, bold: true, lineHeight: 1.15, z: 4,
          }),
          textElement(detail, x + 36, 706, width - 72, textHeight(detail, T.detail, width - 72, 1.3, f, false), {
            color: p.muted, size: T.detail, font: f, lineHeight: 1.3, z: 4,
          }),
        ];
      }),
    ], "Zamenite brojeve svojim podacima i objasnite šta znače."),

    // 07 — sledeći koraci
    slide(tones[6], [
      ...frame(theme, tones[6], "07", "Sledeći koraci"),
      ...lessonHeading(theme, "Šta predlažemo", "Tri koraka za naredni period"),
      ...[
        ["Odluka", "Šta tražimo da se potvrdi danas."],
        ["Nosilac", "Ko preuzima odgovornost za sprovođenje."],
        ["Rok", "Do kada očekujemo prve rezultate."],
      ].flatMap(([title, detail], i) => {
        const y = 500 + i * 140;
        return [
          shapeElement("rect", p.ink, M, y, CONTENT_W, 2, { z: 2, cornerRadius: 2, opacity: 0.5 }),
          shapeElement("ellipse", p.secondary, M, y + 30, 64, 64, {
            stroke: p.ink, strokeWidth: 2, z: 3,
          }),
          textElement(String(i + 1), M, y + 30, 64, 64, {
            color: p.ink, size: T.detail, font: f, bold: true,
            align: "center", vAlign: "middle", z: 5,
          }),
          textElement(title, M + 110, y + 34, 420, lineBox(T.cardTitle), {
            color: p.ink, size: T.cardTitle, font: f, bold: true, z: 4,
          }),
          textElement(detail, M + 560, y + 36, CONTENT_W - 560, textHeight(detail, T.body, CONTENT_W - 560, 1.3, f, false), {
            color: p.muted, size: T.body, font: f, lineHeight: 1.3, z: 4,
          }),
        ];
      }),
    ], "Zaključite konkretnim dogovorom: odluka, nosilac i rok."),

    // 08 — kraj
    slide(tones[7], [
      ...frame(theme, tones[7], "08", "Kraj"),
      textElement("HVALA NA PAŽNJI", M, 356, 900, lineBox(T.kicker), {
        color: p.background, size: T.kicker, font: f, bold: true, letterSpacing: 3,
      }),
      textElement("Pitanja?", M, 406, 1200, lineBox(T.mega, 0.85), {
        color: p.background, size: T.mega, font: f, bold: true, lineHeight: 0.85, letterSpacing: -12,
      }),
      textElement("Dodajte zaključak, kontakt ili sledeći korak.", M, 640, 1100, lineBox(T.lead), {
        color: p.background, size: T.lead, font: f,
      }),
      shapeElement("ellipse", p.secondary, 1432, 428, 300, 300, {
        stroke: p.background, strokeWidth: 3, z: 2,
      }),
      textElement("→", 1432, 428, 300, 300, {
        color: p.ink, size: 86, font: f, bold: true, align: "center", vAlign: "middle", z: 4,
      }),
    ], "Ostavite prostor za pitanja i navedite kontakt."),
  ];
}

/** Slides in the starter deck every ordinary theme builds. */
const GENERIC_SLIDE_COUNT = 8;

/**
 * Templates that build a full lesson instead of the generic starter.
 *
 * A map rather than a ternary chain: the count and the builder for a lesson are
 * declared once, side by side, so adding the next lecture cannot leave
 * `getTemplateSlideCount` disagreeing with what `createTemplateDeck` returns.
 */
/**
 * Ordinary starter themes are listed first; complete OIB/ERS examples form a
 * clearly separated final group in the gallery and theme picker.
 */
DECK_TEMPLATES = [
  ...UNSORTED_DECK_TEMPLATES.filter((template) => template.category !== "Urađeno"),
  ...UNSORTED_DECK_TEMPLATES.filter((template) => template.category === "Urađeno"),
];

const LESSON_DECKS: Record<string, { slideCount: number; build: (theme: DeckTemplate) => Slide[] }> = {
};

export function getDeckTemplate(templateId: string): DeckTemplate {
  return DECK_TEMPLATES.find((template) => template.id === templateId) ?? DECK_TEMPLATES[0];
}

export function createTemplateDeck(templateId: string): TemplateDeck {
  const theme = getDeckTemplate(templateId);
  return {
    slides: LESSON_DECKS[theme.id]?.build(theme) ?? genericSlides(theme),
    deckConfig: {
      background: { type: "color", color: theme.palette.background },
      fontFamily: theme.fontFamily,
      accentColor: theme.palette.accent,
      themeId: theme.id,
    },
  };
}

export function getTemplateSlideCount(templateId: string): number {
  return LESSON_DECKS[templateId]?.slideCount ?? GENERIC_SLIDE_COUNT;
}

function recolorTextElement(element: TextElement, theme: DeckTemplate): TextElement {
  const content = structuredClone(element.content) as TextElement["content"];
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const typed = node as {
      marks?: Array<{ type?: string; attrs?: Record<string, unknown> }>;
      content?: unknown[];
    };
    for (const mark of typed.marks ?? []) {
      if (mark.type !== "textStyle") continue;
      mark.attrs = {
        ...mark.attrs,
        color: theme.palette.ink,
        fontFamily: theme.fontFamily,
      };
    }
    for (const child of typed.content ?? []) walk(child);
  };
  walk(content);
  return { ...element, content };
}

export function applyThemeToSlides(slides: Slide[], templateId: string): TemplateDeck {
  const theme = getDeckTemplate(templateId);
  const p = theme.palette;
  const tones = [p.background, p.surface, p.soft];

  return {
    slides: slides.map((item, index) => ({
      ...item,
      background: { type: "color", color: tones[index % tones.length] },
      elements: item.elements.map((element) => {
        if (element.type === "text") return recolorTextElement(element, theme);
        if (element.type === "shape") {
          return {
            ...element,
            fill: element.z <= 1 ? tones[index % tones.length] : p.accent,
            stroke: element.stroke ? p.ink : undefined,
          };
        }
        if (element.type === "line") return { ...element, stroke: p.ink };
        return element;
      }),
    })),
    deckConfig: {
      background: { type: "color", color: p.background },
      fontFamily: theme.fontFamily,
      accentColor: p.accent,
      themeId: theme.id,
    },
  };
}
