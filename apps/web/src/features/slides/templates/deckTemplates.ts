import type {
  DeckConfig,
  LineElement,
  ShapeElement,
  Slide,
  SlideElement,
  TextElement,
} from "../models";
import { newId } from "../models/geometry";

export type DeckTemplateCategory =
  | "Istaknuto"
  | "Obrazovanje"
  | "Minimalno"
  | "Kreativno"
  | "Poslovno"
  | "Tehnologija";

export interface DeckTemplate {
  id: string;
  name: string;
  category: DeckTemplateCategory;
  description: string;
  fontFamily: "Arial" | "Georgia" | "Times New Roman" | "Courier New" | "DejaVu Sans";
  palette: {
    background: string;
    surface: string;
    soft: string;
    ink: string;
    muted: string;
    accent: string;
    secondary: string;
  };
  featured?: boolean;
}

export interface TemplateDeck {
  slides: Slide[];
  deckConfig: DeckConfig;
}

export const DECK_TEMPLATE_CATEGORIES: Array<"Sve" | DeckTemplateCategory> = [
  "Sve",
  "Istaknuto",
  "Obrazovanje",
  "Minimalno",
  "Kreativno",
  "Poslovno",
  "Tehnologija",
];

export const DECK_TEMPLATES: DeckTemplate[] = [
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
    fontFamily: "DejaVu Sans",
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
    fontFamily: "DejaVu Sans",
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
    rotation: 0,
    z: options.z ?? 10,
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
    cornerRadius: options.cornerRadius,
    shadow: options.shadow,
    locked: options.locked ?? true,
  };
}

function lineElement(
  stroke: string,
  x: number,
  y: number,
  w: number,
  options: { width?: number; arrow?: boolean; z?: number } = {},
): LineElement {
  return {
    id: newId("e"),
    type: "line",
    x,
    y,
    w,
    h: 20,
    rotation: 0,
    z: options.z ?? 4,
    stroke,
    strokeWidth: options.width ?? 3,
    endArrow: options.arrow,
    locked: true,
  };
}

function slide(background: string, elements: SlideElement[], notes?: string): Slide {
  return {
    id: newId("s"),
    background: { type: "color", color: background },
    elements,
    notes,
  };
}

function frame(theme: DeckTemplate, background: string, number: string, section: string): SlideElement[] {
  const { palette, fontFamily } = theme;
  return [
    shapeElement("rect", background, 24, 24, 1872, 1032, {
      stroke: palette.ink,
      strokeWidth: 2,
      cornerRadius: 26,
      z: 0,
    }),
    shapeElement("ellipse", "transparent", 1670, 128, 420, 420, {
      stroke: "#ffffff", strokeWidth: 54, opacity: 0.34, z: 1,
    }),
    shapeElement("ellipse", "transparent", -124, 934, 316, 316, {
      stroke: "#ffffff", strokeWidth: 48, opacity: 0.3, z: 1,
    }),
    textElement(section.toUpperCase(), 72, 54, 960, 46, {
      color: palette.ink, size: 28, font: fontFamily, bold: true, letterSpacing: 3.4, locked: true, z: 20,
    }),
    shapeElement("ellipse", background, 1780, 44, 58, 58, {
      stroke: palette.ink, strokeWidth: 2, z: 19,
    }),
    textElement(number, 1780, 56, 58, 32, {
      color: palette.ink, size: 17, font: fontFamily, bold: true, align: "center", locked: true, z: 20,
    }),
  ];
}

const CYRILLIC_TECH_TOKENS = [
  "ApexPay Security Lab",
  "Information disclosure",
  "Elevation of privilege",
  "Denial of service",
  "Threat modeling",
  "threat modeling",
  "role header",
  "session cookie",
  "audit trail",
  "stack trace",
  "token theft",
  "passwordHash",
  "black-box",
  "requireAuth",
  "findFirst",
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
  "ApexPay",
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
  "IDOR",
  "DDoS",
  "DoS",
  "CORS",
  "CVE",
  "JSON",
  "JWT",
  "RBAC",
  "API",
  "CIA",
  "UI",
  "web",
  ".env",
] as const;

const CYRILLIC_EXACT_LATIN = new Set([
  "A", "C", "D", "E", "I", "R", "S", "T",
  "C · I · A", "S · T · R", "I · D · E",
]);

function toSerbianCyrillic(value: string): string {
  if (CYRILLIC_EXACT_LATIN.has(value.trim())) return value;

  const protectedValues: string[] = [];
  let converted = value;
  for (const token of CYRILLIC_TECH_TOKENS) {
    if (!converted.includes(token)) continue;
    const marker = `\uE000${protectedValues.length}\uE001`;
    protectedValues.push(token);
    converted = converted.split(token).join(marker);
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
  };
  converted = [...converted].map((letter) => letters[letter] ?? letter).join("");

  return converted.replace(/\uE000(\d+)\uE001/g, (_match, index: string) => (
    protectedValues[Number(index)] ?? ""
  ));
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
        const isCode = typed.marks?.some((mark) => mark.attrs?.fontFamily === "Courier New");
        if (typed.text && !isCode) typed.text = toSerbianCyrillic(typed.text);
        for (const child of typed.content ?? []) walk(child);
      };
      walk(content);
      return { ...element, content };
    }),
  };
}

function lessonHeading(
  theme: DeckTemplate,
  kicker: string,
  title: string,
  compact = false,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  return [
    textElement(kicker.toUpperCase(), 92, 166, 920, 48, {
      color: p.accent, size: 34, font: f, bold: true, letterSpacing: 3.2,
    }),
    textElement(title, 90, 226, 1660, 210, {
      color: p.ink, size: compact ? 78 : 94, font: f, bold: true, lineHeight: 0.96, letterSpacing: -3.6,
    }),
  ];
}

function lessonCards(
  theme: DeckTemplate,
  items: Array<[string, string, string]>,
  y = 438,
  height = 330,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const gap = items.length >= 5 ? 24 : 34;
  const width = (1736 - gap * (items.length - 1)) / items.length;
  return items.flatMap(([number, title, detail], index) => {
    const x = 92 + index * (width + gap);
    return [
      shapeElement("rect", index % 2 ? p.background : p.surface, x, y, width, height, {
        stroke: p.ink, strokeWidth: 2, cornerRadius: 18, z: 2,
      }),
      textElement(number, x + 26, y + 28, width - 52, 42, {
        color: p.accent, size: 32, font: f, bold: true, z: 4,
      }),
      textElement(title, x + 26, y + 98, width - 52, 86, {
        color: p.ink, size: items.length >= 5 ? 34 : 42, font: f, bold: true, lineHeight: 1.02, z: 4,
      }),
      textElement(detail, x + 26, y + 192, width - 52, height - 214, {
        color: p.muted, size: items.length >= 5 ? 26 : 30, font: f, lineHeight: 1.12, z: 4,
      }),
    ];
  });
}

function flowSteps(
  theme: DeckTemplate,
  items: Array<[string, string, string]>,
  y = 470,
): SlideElement[] {
  const { palette: p, fontFamily: f } = theme;
  const gap = 50;
  const width = (1736 - gap * (items.length - 1)) / items.length;
  return items.flatMap(([number, title, detail], index) => {
    const x = 92 + index * (width + gap);
    return [
      shapeElement("ellipse", index % 2 ? p.soft : p.secondary, x, y, width, 260, {
        stroke: p.ink, strokeWidth: 2, z: 2,
      }),
      textElement(number, x + 28, y + 34, width - 56, 42, {
        color: p.accent, size: 19, font: f, bold: true, align: "center", z: 4,
      }),
      textElement(title, x + 28, y + 92, width - 56, 58, {
        color: p.ink, size: 23, font: f, bold: true, align: "center", z: 4,
      }),
      textElement(detail, x + 30, y + 158, width - 60, 62, {
        color: p.muted, size: 16, font: f, align: "center", z: 4,
      }),
      ...(index < items.length - 1 ? [
        textElement("→", x + width + 5, y + 104, gap - 10, 54, {
          color: p.ink, size: 30, font: f, bold: true, align: "center", z: 5,
        }),
      ] : []),
    ];
  });
}

function genericSlides(theme: DeckTemplate): Slide[] {
  const p = theme.palette;
  const f = theme.fontFamily;
  const backgrounds = [p.background, p.surface, p.soft, p.background, p.accent];

  return [
    slide(backgrounds[0], [
      ...frame(theme, backgrounds[0], "01", "Naslov prezentacije"),
      shapeElement("rect", p.accent, 94, 240, 26, 570, { z: 2 }),
      textElement(theme.name.toUpperCase(), 172, 246, 900, 52, {
        color: p.accent, size: 18, font: f, bold: true,
      }),
      textElement("Naslov koji jasno\npostavlja veliku ideju", 168, 340, 1160, 260, {
        color: p.ink, size: 48, font: f, bold: true,
      }),
      textElement("Kratak podnaslov, autor i kontekst prezentacije", 172, 702, 980, 64, {
        color: p.muted, size: 22, font: f,
      }),
      shapeElement("ellipse", p.secondary, 1430, 350, 330, 330, { z: 1 }),
      shapeElement("ellipse", p.accent, 1510, 430, 250, 250, { z: 2, opacity: 0.88 }),
    ]),
    slide(backgrounds[1], [
      ...frame(theme, backgrounds[1], "02", "Mapa"),
      textElement("DANAS PROLAZIMO KROZ", 92, 190, 720, 52, {
        color: p.accent, size: 18, font: f, bold: true,
      }),
      textElement("Četiri jasne celine", 90, 256, 1000, 100, {
        color: p.ink, size: 46, font: f, bold: true,
      }),
      ...["Kontekst", "Problem", "Rešenje", "Sledeći korak"].flatMap((label, i) => {
        const x = 94 + i * 432;
        return [
          shapeElement("rect", i % 2 === 0 ? p.background : p.soft, x, 474, 378, 280, {
            stroke: p.ink, strokeWidth: 2, z: 2,
          }),
          textElement(`0${i + 1}`, x + 30, 504, 100, 50, {
            color: p.accent, size: 22, font: f, bold: true, z: 4,
          }),
          textElement(label, x + 30, 594, 300, 70, {
            color: p.ink, size: 28, font: f, bold: true, z: 4,
          }),
          textElement("Jedna rečenica koja objašnjava ovu celinu.", x + 30, 674, 306, 56, {
            color: p.muted, size: 15, font: f, z: 4,
          }),
        ];
      }),
    ]),
    slide(backgrounds[2], [
      ...frame(theme, backgrounds[2], "03", "Ključna poruka"),
      textElement("“", 114, 222, 180, 160, {
        color: p.accent, size: 48, font: "Georgia", bold: true,
      }),
      textElement("Dobra prezentacija ne prikazuje samo podatke — ona vodi publiku do odluke.", 260, 318, 1390, 270, {
        color: p.ink, size: 46, font: f, bold: true, vAlign: "middle",
      }),
      lineElement(p.accent, 264, 704, 520, { width: 5 }),
      textElement("Izdvojite jednu poruku koju publika treba da zapamti.", 260, 752, 1040, 60, {
        color: p.muted, size: 21, font: f,
      }),
    ]),
    slide(backgrounds[3], [
      ...frame(theme, backgrounds[3], "04", "Tri tačke"),
      textElement("TRI STUBA PRIČE", 92, 190, 720, 52, {
        color: p.accent, size: 18, font: f, bold: true,
      }),
      textElement("Pokažite strukturu, ne zid teksta", 90, 256, 1260, 100, {
        color: p.ink, size: 44, font: f, bold: true,
      }),
      ...[
        ["01", "Jasan signal", "Čitalac odmah vidi šta je najvažnije."],
        ["02", "Dobar ritam", "Jedna ideja po slajdu, dovoljno prostora."],
        ["03", "Sledeći korak", "Svaka celina vodi ka konkretnoj odluci."],
      ].flatMap(([n, title, detail], i) => {
        const x = 92 + i * 580;
        return [
          shapeElement("rect", i === 1 ? p.surface : p.soft, x, 478, 520, 330, {
            stroke: p.ink, strokeWidth: 2, z: 2,
          }),
          textElement(n, x + 34, 514, 80, 50, {
            color: p.accent, size: 22, font: f, bold: true, z: 4,
          }),
          textElement(title, x + 34, 600, 450, 70, {
            color: p.ink, size: 28, font: f, bold: true, z: 4,
          }),
          textElement(detail, x + 34, 684, 440, 84, {
            color: p.muted, size: 17, font: f, z: 4,
          }),
        ];
      }),
    ]),
    slide(backgrounds[4], [
      ...frame(theme, backgrounds[4], "05", "Kraj"),
      textElement("PITANJA?", 130, 322, 1200, 160, {
        color: p.background, size: 48, font: f, bold: true,
      }),
      textElement("Dodajte zaključak, kontakt ili sledeći korak.", 136, 534, 1100, 72, {
        color: p.background, size: 24, font: f,
      }),
      shapeElement("ellipse", p.secondary, 1432, 350, 300, 300, {
        stroke: p.background, strokeWidth: 3, z: 2,
      }),
      textElement("→", 1432, 436, 300, 90, {
        color: p.ink, size: 48, font: f, bold: true, align: "center", z: 4,
      }),
    ]),
  ];
}

export function getDeckTemplate(templateId: string): DeckTemplate {
  return DECK_TEMPLATES.find((template) => template.id === templateId) ?? DECK_TEMPLATES[0];
}

export function createTemplateDeck(templateId: string): TemplateDeck {
  const theme = getDeckTemplate(templateId);
  return {
    slides: theme.id === "mint-signal" ? oibSlides(theme) : genericSlides(theme),
    deckConfig: {
      background: { type: "color", color: theme.palette.background },
      fontFamily: theme.fontFamily,
      accentColor: theme.palette.accent,
      themeId: theme.id,
    },
  };
}

export function getTemplateSlideCount(templateId: string): number {
  return templateId === "mint-signal" ? 29 : 5;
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
