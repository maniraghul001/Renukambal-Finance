import { LoanRecord } from '../types/ledger';

const INDEPENDENT_VOWELS: Record<string, string> = {
  'அ': 'a',
  'ஆ': 'aa',
  'இ': 'i',
  'ஈ': 'ee',
  'உ': 'u',
  'ஊ': 'oo',
  'எ': 'e',
  'ஏ': 'ae',
  'ஐ': 'ai',
  'ஒ': 'o',
  'ஓ': 'oo',
  'ஔ': 'au',
  'ஃ': 'h',
};

const CONSONANTS: Record<string, string> = {
  'க': 'k',
  'ங': 'ng',
  'ச': 's',
  'ஞ': 'nj',
  'ட': 't',
  'ண': 'n',
  'த': 'th',
  'ந': 'n',
  'ப': 'p',
  'ம': 'm',
  'ய': 'y',
  'ர': 'r',
  'ல': 'l',
  'வ': 'v',
  'ழ': 'zh',
  'ள': 'l',
  'ற': 'r',
  'ன': 'n',
  'ஜ': 'j',
  'ஷ': 'sh',
  'ஸ': 's',
  'ஹ': 'h',
  'ஶ': 'sh',
};

const VOWEL_SIGNS: Record<string, string> = {
  'ா': 'aa',
  'ி': 'i',
  'ீ': 'ee',
  'ு': 'u',
  'ூ': 'oo',
  'ெ': 'e',
  'ே': 'ae',
  'ை': 'ai',
  'ொ': 'o',
  'ோ': 'oo',
  'ௌ': 'au',
  '்': '', // pulli removes inherent 'a'
};

/**
 * Transliterates Tamil Unicode script into a Latin/Tanglish representation
 * so Latin queries like "murugan", "madurai", "selvam", "theru" match Tamil records.
 */
export function transliterateTamilToLatin(input: string): string {
  const chars = Array.from(input);
  let out = '';

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (INDEPENDENT_VOWELS[ch]) {
      out += INDEPENDENT_VOWELS[ch];
      continue;
    }

    if (CONSONANTS[ch]) {
      const base = CONSONANTS[ch];
      if (next && Object.prototype.hasOwnProperty.call(VOWEL_SIGNS, next)) {
        out += base + VOWEL_SIGNS[next];
        i += 1; // consume vowel sign / pulli
      } else {
        out += base + 'a';
      }
      continue;
    }

    // Handle standalone Tamil vowel signs if encountered
    if (Object.prototype.hasOwnProperty.call(VOWEL_SIGNS, ch)) {
      out += VOWEL_SIGNS[ch];
      continue;
    }

    out += ch;
  }

  return out;
}

/**
 * Normalizes Latin & Tanglish phonetic equivalents so fuzzy spelling variations match:
 * e.g. "k"/"g", "t"/"d", "th"/"dh", "p"/"b", "s"/"ch", "zh"/"l", "aa"/"a", "ee"/"i", "oo"/"u"
 */
export function normalizePhoneticLatin(input: string): string {
  return input
    .toLowerCase()
    .replace(/ksh/g, 'ts')
    .replace(/zh/g, 'l')
    .replace(/th/g, 't')
    .replace(/dh/g, 't')
    .replace(/sh/g, 's')
    .replace(/ch/g, 's')
    .replace(/ph/g, 'p')
    .replace(/bh/g, 'p')
    .replace(/kh/g, 'k')
    .replace(/gh/g, 'k')
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'i')
    .replace(/ii/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/uu/g, 'u')
    .replace(/ae/g, 'e')
    .replace(/ei/g, 'ai')
    .replace(/g/g, 'k')
    .replace(/d/g, 't')
    .replace(/b/g, 'p')
    .replace(/c/g, 's')
    .replace(/z/g, 'l')
    .replace(/[^a-z0-9]/g, '');
}

export function matchesLoanQuery(loan: LoanRecord, rawQuery: string): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  const digitsQuery = query.replace(/\D/g, '');
  const phoneDigits = loan.phone.replace(/\D/g, '');

  // 1. Direct Tamil / Latin substring match across all primary searchable fields
  const directHaystack = [
    loan.borrowerName,
    loan.loanNumber,
    loan.areaStreet,
    loan.phone,
    loan.occupation,
    loan.searchTags ?? '',
  ]
    .join(' ')
    .toLowerCase();

  if (directHaystack.includes(query)) return true;

  // 2. Digit-only phone / loan number match (ignoring spaces & dashes)
  if (digitsQuery.length >= 3 && phoneDigits.includes(digitsQuery)) {
    return true;
  }

  // 3. Tanglish / Phonetic matching against transliterated Tamil fields
  const tokens = query.split(/\s+/).filter(Boolean);
  const latinHaystack = [
    transliterateTamilToLatin(loan.borrowerName),
    transliterateTamilToLatin(loan.areaStreet),
    transliterateTamilToLatin(loan.occupation),
    loan.loanNumber,
    loan.searchTags ?? '',
  ]
    .join(' ')
    .toLowerCase();

  const normalizedHaystack = normalizePhoneticLatin(latinHaystack);

  return tokens.every((token) => {
    if (directHaystack.includes(token)) return true;
    const normToken = normalizePhoneticLatin(transliterateTamilToLatin(token));
    if (!normToken) return true;
    return latinHaystack.includes(token) || normalizedHaystack.includes(normToken);
  });
}
