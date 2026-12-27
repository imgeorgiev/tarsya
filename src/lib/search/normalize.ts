// Text normalisation shared by indexing and querying.
//
// Every word is reduced to a script-independent "key": Cyrillic is
// transliterated to Latin, Latin "shlyokavitsa" quirks are folded onto the
// same skeleton, and a light Bulgarian/English suffix stemmer is applied.
// That makes "фаровете", "farove", "far" and "фар" all share the key "far",
// and "алтернатор" / "alternator" share "alternator".

const CYR_TO_LAT: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z", и: "i", й: "y",
  к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "h", ц: "ts", ч: "ch", ш: "sh", щ: "sht", ъ: "a", ь: "", ю: "yu", я: "ya",
  ё: "yo", э: "e", ы: "i", ѝ: "i",
};

/** Lowercase and strip Latin diacritics (keeping Cyrillic й intact). */
export function fold(s: string): string {
  return s
    .toLowerCase()
    .replace(/й/g, "\u0001")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\u0001/g, "й")
    .normalize("NFC");
}

/** Split into word tokens; keeps alphanumeric codes such as "e46" or "1k0941005". */
export function tokenize(s: string): string[] {
  return fold(s)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
}

export function cyrToLat(s: string): string {
  let out = "";
  for (const ch of s) out += CYR_TO_LAT[ch] ?? ch;
  return out;
}

/** Folds Latin spellings (incl. shlyokavitsa) onto one skeleton. */
function skeleton(lat: string): string {
  let s = lat;
  // digits used as letters inside words: "4asti" -> "chasti", "6anti" -> "shanti"
  if (/[a-z]/.test(s)) {
    s = s.replace(/^4(?=[a-z]{2})/, "ch").replace(/^6(?=[a-z]{2})/, "sh");
    s = s.replace(/(?<=[a-z])4(?=[a-z])/g, "ch").replace(/(?<=[a-z])6(?=[a-z])/g, "sh");
  }
  s = s
    .replace(/ch/g, "\u0002")
    .replace(/c/g, "ts")
    .replace(/\u0002/g, "ch")
    .replace(/w/g, "v")
    .replace(/q/g, "ya")
    .replace(/x/g, "ks")
    .replace(/j/g, "zh")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1"); // collapse doubled letters: "korolla" == "korola"
  return s;
}

// Longest first. Stripping happens only if at least 3 characters remain.
const SUFFIXES = [
  "ovete", "evete", "iiata", "iite", "iata", "iiat", "ite", "ove", "eve", "ata", "ato", "iia",
  "ies", "es", "ta", "to", "at", "ia", "ii", "te", "s", "i", "a", "e", "o", "u",
];

export function stem(sk: string): string {
  if (/\d/.test(sk)) return sk; // codes are never stemmed
  for (const suf of SUFFIXES) {
    if (sk.endsWith(suf) && sk.length - suf.length >= 3) return sk.slice(0, -suf.length);
  }
  return sk;
}

/** Key for one already-folded token. */
export function keyOf(token: string): string {
  return stem(skeleton(cyrToLat(fold(token))));
}

/** Keys for a whole string. */
export function keys(s: string): string[] {
  return tokenize(s).map(keyOf).filter(Boolean);
}

/** Compact form for part / OEM numbers: "1K0-941-005 B" -> "1k0941005b". */
export function compactCode(s: string): string {
  return cyrToLat(fold(s)).replace(/[^a-z0-9]/g, "");
}

export function looksLikeCode(token: string): boolean {
  const c = compactCode(token);
  return c.length >= 5 && /\d/.test(c) && /[a-z]/.test(c) || /^\d{6,}$/.test(c);
}

/** Damerau-free Levenshtein distance capped at `max` (returns max+1 when exceeded). */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev = new Array(b.length + 1);
  const cur = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > max) return max + 1;
    for (let j = 0; j <= b.length; j++) prev[j] = cur[j];
  }
  return prev[b.length];
}
