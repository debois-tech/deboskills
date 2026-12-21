/** Forgiving in-memory search for the admin students table: case and accent blind, words in any order (AND), one typo per word of 4+ characters. */

export type StudentRow = {
  id: string; name: string; email: string; phone: string; city: string; state: string; active: boolean;
  interests: string[]; access: string[];
};

export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** The city field is free text; some people type "Pune, Maharashtra, India" into it. */
export const cityOnly = (city: string) => city.split(",")[0].trim();

/** At most one insert, delete, substitution or swap of neighbours. */
function oneEditApart(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** Against the start of the token, so a typo is forgiven while the word is still being typed. */
const typoMatch = (word: string, token: string) => [-1, 0, 1].some((d) => oneEditApart(word, token.slice(0, word.length + d)));

/** The digits to look for in a phone number, without +91 or a leading 0; "" when the text is not a number. */
function phoneNeedle(s: string) {
  if (!/^\+?[\d\s()-]+$/.test(s)) return "";
  const d = s.replace(/\D/g, "");
  if (s.startsWith("+91") || (d.length === 12 && d.startsWith("91"))) return d.slice(2);
  return d.length === 11 && d.startsWith("0") ? d.slice(1) : d;
}

export function searchIndex(r: StudentRow) {
  const fuzzy = fold([r.name, r.email, r.phone, r.city, ...r.interests, ...r.access].join(" "));
  // State matches exactly only: it is not shown, and a typo match ("maya" ~ "Maharashtra") would list unrelated students.
  return { text: `${fuzzy} ${fold(r.state)}`, tokens: fuzzy.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean), digits: r.phone.replace(/\D/g, "") };
}

export function searcher(query: string) {
  const q = fold(query);
  const whole = phoneNeedle(q); // "+91 98765 43210" is one number, not three words
  const words = q.split(/\s+/).filter((w) => w && w !== "+91");
  return (e: ReturnType<typeof searchIndex>) =>
    (whole !== "" && e.digits.includes(whole)) ||
    words.every((w) => {
      const n = phoneNeedle(w);
      return e.text.includes(w) || (n !== "" && e.digits.includes(n)) || (w.length >= 4 && /\p{L}/u.test(w) && e.tokens.some((t) => typoMatch(w, t)));
    });
}
