const MAP: [string, string][] = [
  ["lj", "љ"], ["nj", "њ"], ["dž", "џ"], ["dj", "ђ"], ["đ", "ђ"],
  ["Lj", "Љ"], ["Nj", "Њ"], ["Dž", "Џ"], ["Dj", "Ђ"], ["Đ", "Ђ"],
  ["LJ", "ЉЈ"], ["NJ", "Њ"], ["DŽ", "Џ"], ["DJ", "Ђ"],
  ["a", "а"], ["b", "б"], ["c", "ц"], ["č", "ч"], ["ć", "ћ"],
  ["d", "д"], ["e", "е"], ["f", "ф"], ["g", "г"], ["h", "х"],
  ["i", "и"], ["j", "ј"], ["k", "к"], ["l", "л"], ["m", "м"],
  ["n", "н"], ["o", "о"], ["p", "п"], ["r", "р"], ["s", "с"],
  ["š", "ш"], ["t", "т"], ["u", "у"], ["v", "в"], ["z", "з"], ["ž", "ж"],
  ["A", "А"], ["B", "Б"], ["C", "Ц"], ["Č", "Ч"], ["Ć", "Ћ"],
  ["D", "Д"], ["E", "Е"], ["F", "Ф"], ["G", "Г"], ["H", "Х"],
  ["I", "И"], ["J", "Ј"], ["K", "К"], ["L", "Л"], ["M", "М"],
  ["N", "Н"], ["O", "О"], ["P", "П"], ["R", "Р"], ["S", "С"],
  ["Š", "Ш"], ["T", "Т"], ["U", "У"], ["V", "В"], ["Z", "З"], ["Ž", "Ж"],
];

export function nameInitials(text: string): string {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join("");
}

export function latinToCyrillic(text: string): string {
  let result = text;
  for (const [lat, cyr] of MAP) {
    result = result.split(lat).join(cyr);
  }
  return result;
}
