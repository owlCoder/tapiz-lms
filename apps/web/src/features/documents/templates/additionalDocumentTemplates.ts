import type { TiptapDoc } from "../models/DocumentContent";
import type {
  DocumentTemplate,
  DocumentTemplateCategory,
  DocumentTemplateIcon,
} from "./documentTemplates";

type SectionSpec =
  | { title: string; kind: "paragraph" }
  | { title: string; kind: "bullets" | "numbered"; count?: number }
  | { title: string; kind: "table"; columns: string[]; rows?: number };

interface TemplateSpec {
  id: string;
  name: string;
  description: string;
  category: DocumentTemplateCategory;
  icon: DocumentTemplateIcon;
  title: string;
  fields?: string[];
  sections: SectionSpec[];
}

const paragraph = (text?: string) => ({
  type: "paragraph",
  attrs: { textAlign: null },
  ...(text ? { content: [{ type: "text", text }] } : {}),
});

const heading = (level: number, text: string) => ({
  type: "heading",
  attrs: { level, textAlign: null },
  content: [{ type: "text", text }],
});

const list = (ordered: boolean, count = 3) => ({
  type: ordered ? "orderedList" : "bulletList",
  ...(ordered ? { attrs: { start: 1 } } : {}),
  content: Array.from({ length: count }, () => ({
    type: "listItem",
    content: [paragraph()],
  })),
});

const cell = (text: string, header = false) => ({
  type: header ? "tableHeader" : "tableCell",
  attrs: { colspan: 1, rowspan: 1, colwidth: null },
  content: [paragraph(text)],
});

const table = (columns: string[], rows = 4) => ({
  type: "table",
  content: [
    { type: "tableRow", content: columns.map((column) => cell(column, true)) },
    ...Array.from({ length: rows }, () => ({
      type: "tableRow",
      content: columns.map(() => cell("")),
    })),
  ],
});

const fieldBlock = (fields: string[]) => ({
  type: "bulletList",
  content: fields.map((field) => ({
    type: "listItem",
    content: [paragraph(field)],
  })),
});

function build(spec: TemplateSpec): TiptapDoc {
  const content: unknown[] = [heading(1, spec.title)];
  if (spec.fields?.length) content.push(fieldBlock(spec.fields));
  for (const section of spec.sections) {
    content.push(heading(2, section.title));
    if (section.kind === "paragraph") content.push(paragraph());
    else if (section.kind === "table") content.push(table(section.columns, section.rows));
    else if (section.kind === "bullets") content.push(list(false, section.count));
    else content.push(list(true, section.count));
  }
  return { type: "doc", content };
}

const SPECS: TemplateSpec[] = [
  // Featured
  {
    id: "one-page-brief", name: "Brif na jednoj strani", category: "featured", icon: "FileText",
    description: "Sažeta odluka, ključni kontekst, preporuka i sledeći koraci.", title: "Brif na jednoj strani",
    fields: ["Tema:", "Autor:", "Datum:"], sections: [
      { title: "Kontekst", kind: "paragraph" }, { title: "Preporuka", kind: "paragraph" },
      { title: "Sledeći koraci", kind: "numbered" },
    ],
  },
  {
    id: "action-plan", name: "Akcioni plan", category: "featured", icon: "ClipboardCheck",
    description: "Ciljevi, aktivnosti, vlasnici, rokovi i pokazatelji uspeha.", title: "Akcioni plan",
    fields: ["Oblast:", "Period:", "Odgovorno lice:"], sections: [
      { title: "Ciljevi", kind: "bullets" },
      { title: "Plan aktivnosti", kind: "table", columns: ["Aktivnost", "Vlasnik", "Rok", "Status"], rows: 6 },
      { title: "Pokazatelji uspeha", kind: "bullets" },
    ],
  },
  {
    id: "team-retrospective", name: "Timska retrospektiva", category: "featured", icon: "Users",
    description: "Struktura za osvrt na uspehe, prepreke i dogovorene promene.", title: "Timska retrospektiva",
    fields: ["Tim:", "Period:", "Moderator:"], sections: [
      { title: "Šta je bilo dobro", kind: "bullets" }, { title: "Šta nas je usporilo", kind: "bullets" },
      { title: "Eksperimenti za sledeći ciklus", kind: "table", columns: ["Promena", "Vlasnik", "Provera"], rows: 4 },
    ],
  },
  {
    id: "faq-handbook", name: "FAQ priručnik", category: "featured", icon: "BookOpen",
    description: "Polazna struktura za često postavljana pitanja i kratke odgovore.", title: "Često postavljana pitanja",
    fields: ["Tema:", "Vlasnik sadržaja:", "Poslednja izmena:"], sections: [
      { title: "Osnovne informacije", kind: "paragraph" },
      { title: "Pitanja i odgovori", kind: "table", columns: ["Pitanje", "Odgovor"], rows: 8 },
      { title: "Korisni linkovi", kind: "bullets" },
    ],
  },
  {
    id: "onboarding-guide", name: "Vodič za uvođenje", category: "featured", icon: "BookOpen",
    description: "Prvi dani, pristupi, ljudi i očekivanja za novog člana tima.", title: "Vodič za uvođenje",
    fields: ["Uloga:", "Mentor:", "Datum početka:"], sections: [
      { title: "Prva nedelja", kind: "numbered", count: 5 },
      { title: "Ključni kontakti", kind: "table", columns: ["Osoba", "Oblast", "Kontakt"], rows: 5 },
      { title: "Pristupi i alati", kind: "bullets", count: 5 },
    ],
  },

  // Teaching
  {
    id: "workshop-plan", name: "Plan radionice", category: "teaching", icon: "Users",
    description: "Cilj radionice, agenda, aktivnosti i potrebni materijali.", title: "Plan radionice",
    fields: ["Tema:", "Trajanje:", "Facilitator:"], sections: [
      { title: "Ishodi", kind: "bullets" }, { title: "Agenda", kind: "table", columns: ["Vreme", "Aktivnost", "Metod"], rows: 6 },
      { title: "Materijali", kind: "bullets" },
    ],
  },
  {
    id: "flipped-classroom", name: "Obrnuta učionica", category: "teaching", icon: "BookOpen",
    description: "Priprema pre časa, aktivnosti uživo i naknadna provera znanja.", title: "Plan obrnute učionice",
    fields: ["Predmet:", "Nastavna jedinica:", "Datum:"], sections: [
      { title: "Pre časa", kind: "numbered" }, { title: "Tok časa", kind: "table", columns: ["Faza", "Aktivnost", "Trajanje"], rows: 5 },
      { title: "Posle časa", kind: "bullets" },
    ],
  },
  {
    id: "weekly-module", name: "Nedeljni modul", category: "teaching", icon: "Calendar",
    description: "Jednonedeljni paket ciljeva, materijala, aktivnosti i provere.", title: "Nedeljni nastavni modul",
    fields: ["Predmet:", "Nedelja:", "Tema:"], sections: [
      { title: "Ciljevi učenja", kind: "bullets" }, { title: "Materijali i aktivnosti", kind: "table", columns: ["Dan", "Materijal", "Aktivnost"], rows: 5 },
      { title: "Provera napretka", kind: "paragraph" },
    ],
  },
  {
    id: "guest-lecture-brief", name: "Brif za gostujuće predavanje", category: "teaching", icon: "Presentation",
    description: "Tema, publika, logistika i smernice za gostujućeg predavača.", title: "Brif za gostujuće predavanje",
    fields: ["Gost:", "Predmet:", "Termin:", "Lokacija:"], sections: [
      { title: "Cilj i publika", kind: "paragraph" }, { title: "Predložene teme", kind: "bullets" },
      { title: "Logistička provera", kind: "table", columns: ["Stavka", "Odgovorno lice", "Status"], rows: 5 },
    ],
  },
  {
    id: "learning-outcomes-map", name: "Mapa ishoda učenja", category: "teaching", icon: "BarChart",
    description: "Povezuje ishode, nastavne aktivnosti i načine provere.", title: "Mapa ishoda učenja",
    fields: ["Predmet:", "Program:", "Školska godina:"], sections: [
      { title: "Mapa usklađenosti", kind: "table", columns: ["Ishod", "Aktivnost", "Provera", "Nivo"], rows: 8 },
      { title: "Uočene praznine", kind: "bullets" }, { title: "Plan unapređenja", kind: "numbered" },
    ],
  },

  // Assessment
  {
    id: "oral-exam-guide", name: "Vodič za usmeni ispit", category: "assessment", icon: "ClipboardCheck",
    description: "Pitanja, potpitanja, kriterijumi i beleške komisije.", title: "Vodič za usmeni ispit",
    fields: ["Predmet:", "Termin:", "Komisija:"], sections: [
      { title: "Banka pitanja", kind: "numbered", count: 6 },
      { title: "Kriterijumi", kind: "table", columns: ["Kriterijum", "Opis", "Poeni"], rows: 5 },
      { title: "Beleške komisije", kind: "paragraph" },
    ],
  },
  {
    id: "peer-review-sheet", name: "List za vršnjačku recenziju", category: "assessment", icon: "Users",
    description: "Strukturisana recenzija rada kolege sa dokazima i predlozima.", title: "Vršnjačka recenzija",
    fields: ["Rad:", "Autor:", "Recenzent:"], sections: [
      { title: "Snage rada", kind: "bullets" }, { title: "Predlozi za poboljšanje", kind: "bullets" },
      { title: "Procena", kind: "table", columns: ["Kriterijum", "Ocena", "Obrazloženje"], rows: 5 },
    ],
  },
  {
    id: "portfolio-assessment", name: "Ocena portfolija", category: "assessment", icon: "Trophy",
    description: "Pregled artefakata, refleksije, razvoja i završne procene.", title: "Ocena portfolija",
    fields: ["Student:", "Predmet:", "Period:"], sections: [
      { title: "Pregled artefakata", kind: "table", columns: ["Artefakt", "Ishod", "Komentar"], rows: 6 },
      { title: "Razvoj kroz vreme", kind: "paragraph" }, { title: "Završna procena", kind: "paragraph" },
    ],
  },
  {
    id: "practical-exam", name: "Praktični ispit", category: "assessment", icon: "FlaskConical",
    description: "Zadatak, okruženje, kontrolne tačke i tabela bodovanja.", title: "Praktični ispit",
    fields: ["Predmet:", "Datum:", "Trajanje:"], sections: [
      { title: "Opis zadatka", kind: "paragraph" }, { title: "Kontrolne tačke", kind: "numbered", count: 5 },
      { title: "Bodovanje", kind: "table", columns: ["Stavka", "Maksimum", "Ostvareno"], rows: 6 },
    ],
  },
  {
    id: "question-bank", name: "Banka pitanja", category: "assessment", icon: "CheckSquare",
    description: "Katalog pitanja po oblasti, nivou težine i ishodu učenja.", title: "Banka pitanja",
    fields: ["Predmet:", "Obuhvat gradiva:", "Autor:"], sections: [
      { title: "Pitanja", kind: "table", columns: ["Pitanje", "Oblast", "Težina", "Ishod"], rows: 10 },
      { title: "Pravila izbora", kind: "bullets" }, { title: "Napomene za ocenjivanje", kind: "paragraph" },
    ],
  },

  // Administration
  {
    id: "department-agenda", name: "Sednica katedre", category: "administration", icon: "Calendar",
    description: "Dnevni red, predlozi odluka, zaduženja i rokovi.", title: "Sednica katedre",
    fields: ["Datum:", "Vreme:", "Mesto:", "Predsedavajući:"], sections: [
      { title: "Dnevni red", kind: "numbered", count: 6 },
      { title: "Odluke i zaduženja", kind: "table", columns: ["Tačka", "Odluka", "Nosilac", "Rok"], rows: 6 },
      { title: "Napomene", kind: "paragraph" },
    ],
  },
  {
    id: "accreditation-evidence", name: "Dokazi za akreditaciju", category: "administration", icon: "ClipboardCheck",
    description: "Evidencija standarda, dokaza, odgovornih osoba i statusa.", title: "Dokazi za akreditaciju",
    fields: ["Program:", "Ciklus:", "Koordinator:"], sections: [
      { title: "Matrica dokaza", kind: "table", columns: ["Standard", "Dokaz", "Vlasnik", "Status"], rows: 8 },
      { title: "Nedostajući dokazi", kind: "bullets" }, { title: "Plan zatvaranja", kind: "numbered" },
    ],
  },
  {
    id: "procurement-request", name: "Zahtev za nabavku", category: "administration", icon: "FileText",
    description: "Obrazloženje nabavke, specifikacija, procena troška i odobrenja.", title: "Zahtev za nabavku",
    fields: ["Podnosilac:", "Organizaciona jedinica:", "Datum:"], sections: [
      { title: "Obrazloženje", kind: "paragraph" },
      { title: "Specifikacija", kind: "table", columns: ["Stavka", "Količina", "Procena", "Napomena"], rows: 6 },
      { title: "Odobrenja", kind: "table", columns: ["Uloga", "Ime", "Datum", "Potpis"], rows: 3 },
    ],
  },
  {
    id: "travel-report", name: "Izveštaj sa službenog puta", category: "administration", icon: "FileText",
    description: "Cilj puta, aktivnosti, troškovi, kontakti i zaključci.", title: "Izveštaj sa službenog puta",
    fields: ["Putnik:", "Destinacija:", "Period:"], sections: [
      { title: "Cilj i aktivnosti", kind: "paragraph" },
      { title: "Troškovi", kind: "table", columns: ["Stavka", "Iznos", "Dokaz"], rows: 5 },
      { title: "Zaključci i naredni koraci", kind: "bullets" },
    ],
  },
  {
    id: "risk-register", name: "Registar rizika", category: "administration", icon: "BarChart",
    description: "Procena verovatnoće, uticaja, odgovornosti i mera odgovora.", title: "Registar rizika",
    fields: ["Oblast:", "Vlasnik registra:", "Datum pregleda:"], sections: [
      { title: "Rizici", kind: "table", columns: ["Rizik", "Verovatnoća", "Uticaj", "Vlasnik", "Mera"], rows: 8 },
      { title: "Najvažnije promene", kind: "bullets" }, { title: "Plan sledećeg pregleda", kind: "paragraph" },
    ],
  },

  // Research
  {
    id: "data-management-plan", name: "Plan upravljanja podacima", category: "research", icon: "BarChart",
    description: "Prikupljanje, čuvanje, pristup, deljenje i arhiviranje podataka.", title: "Plan upravljanja istraživačkim podacima",
    fields: ["Projekat:", "Rukovodilac:", "Verzija:"], sections: [
      { title: "Vrste i izvori podataka", kind: "paragraph" },
      { title: "Životni ciklus", kind: "table", columns: ["Faza", "Format", "Lokacija", "Odgovornost"], rows: 6 },
      { title: "Pristup i zaštita", kind: "bullets" },
    ],
  },
  {
    id: "ethics-application", name: "Prijava etičkoj komisiji", category: "research", icon: "ClipboardCheck",
    description: "Cilj studije, učesnici, saglasnost, rizici i zaštita podataka.", title: "Prijava etičkoj komisiji",
    fields: ["Istraživanje:", "Glavni istraživač:", "Institucija:"], sections: [
      { title: "Opis istraživanja", kind: "paragraph" }, { title: "Učesnici i saglasnost", kind: "paragraph" },
      { title: "Rizici i mere zaštite", kind: "table", columns: ["Rizik", "Mera", "Odgovorno lice"], rows: 5 },
    ],
  },
  {
    id: "experiment-protocol", name: "Protokol eksperimenta", category: "research", icon: "FlaskConical",
    description: "Hipoteza, varijable, postupak, merenja i kriterijumi prekida.", title: "Protokol eksperimenta",
    fields: ["Naziv:", "Istraživač:", "Datum:"], sections: [
      { title: "Hipoteza i varijable", kind: "paragraph" }, { title: "Postupak", kind: "numbered", count: 6 },
      { title: "Plan merenja", kind: "table", columns: ["Mera", "Instrument", "Učestalost"], rows: 5 },
    ],
  },
  {
    id: "grant-concept", name: "Koncept projektnog poziva", category: "research", icon: "Trophy",
    description: "Problem, inovacija, partneri, uticaj i okvirni resursi.", title: "Koncept projektnog predloga",
    fields: ["Poziv:", "Koordinator:", "Rok:"], sections: [
      { title: "Problem i inovacija", kind: "paragraph" },
      { title: "Partneri i uloge", kind: "table", columns: ["Partner", "Ekspertiza", "Uloga"], rows: 5 },
      { title: "Očekivani uticaj", kind: "bullets" },
    ],
  },
  {
    id: "peer-review-report", name: "Izveštaj recenzenta", category: "research", icon: "Search",
    description: "Procena doprinosa, metodologije, rezultata i preporuka uredniku.", title: "Izveštaj recenzenta",
    fields: ["Rukopis:", "Časopis ili konferencija:", "Datum:"], sections: [
      { title: "Sažetak doprinosa", kind: "paragraph" }, { title: "Glavne primedbe", kind: "numbered" },
      { title: "Manje primedbe", kind: "bullets" }, { title: "Preporuka", kind: "paragraph" },
    ],
  },

  // Student
  {
    id: "capstone-proposal", name: "Predlog završnog projekta", category: "student", icon: "Presentation",
    description: "Problem, cilj, obim, tehnologije, plan rada i očekivani rezultat.", title: "Predlog završnog projekta",
    fields: ["Student:", "Mentor:", "Tema:"], sections: [
      { title: "Problem i cilj", kind: "paragraph" }, { title: "Obim i tehnologije", kind: "bullets" },
      { title: "Plan rada", kind: "table", columns: ["Faza", "Rezultat", "Rok"], rows: 6 },
    ],
  },
  {
    id: "project-diary", name: "Dnevnik projekta", category: "student", icon: "Calendar",
    description: "Hronološka evidencija urađenog, odluka, prepreka i sledećih koraka.", title: "Dnevnik projekta",
    fields: ["Projekat:", "Student ili tim:", "Mentor:"], sections: [
      { title: "Nedeljni zapisi", kind: "table", columns: ["Datum", "Urađeno", "Prepreke", "Sledeće"], rows: 10 },
      { title: "Važne odluke", kind: "bullets" }, { title: "Otvorena pitanja", kind: "numbered" },
    ],
  },
  {
    id: "reading-journal", name: "Dnevnik čitanja", category: "student", icon: "BookOpen",
    description: "Izvori, ključne ideje, citati, pitanja i lična refleksija.", title: "Dnevnik čitanja",
    fields: ["Predmet:", "Tema:", "Period:"], sections: [
      { title: "Pročitani izvori", kind: "table", columns: ["Izvor", "Ključna ideja", "Pitanje"], rows: 8 },
      { title: "Veze između izvora", kind: "paragraph" }, { title: "Lična refleksija", kind: "paragraph" },
    ],
  },
  {
    id: "scholarship-letter", name: "Motivaciono pismo za stipendiju", category: "student", icon: "Mail",
    description: "Jasna struktura motivacije, iskustva, ciljeva i očekivanog doprinosa.", title: "Motivaciono pismo",
    fields: ["Program ili stipendija:", "Kandidat:", "Rok:"], sections: [
      { title: "Motivacija", kind: "paragraph" }, { title: "Relevantno iskustvo", kind: "paragraph" },
      { title: "Ciljevi i doprinos", kind: "paragraph" },
    ],
  },
  {
    id: "learning-portfolio", name: "Portfolio učenja", category: "student", icon: "Trophy",
    description: "Dokazi učenja, ostvareni ishodi, refleksija i plan daljeg razvoja.", title: "Portfolio učenja",
    fields: ["Student:", "Program:", "Period:"], sections: [
      { title: "Dokazi učenja", kind: "table", columns: ["Artefakt", "Ishod", "Dokaz"], rows: 7 },
      { title: "Refleksija", kind: "paragraph" }, { title: "Plan razvoja", kind: "numbered" },
    ],
  },
];

export const ADDITIONAL_DOCUMENT_TEMPLATES: DocumentTemplate[] = SPECS.map((spec) => ({
  id: spec.id,
  name: spec.name,
  description: spec.description,
  category: spec.category,
  icon: spec.icon,
  build: () => build(spec),
}));
