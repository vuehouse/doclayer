import type { LooseAutocomplete } from '@vuehouse/dl/types';

/** Sets 'unknown' string value for unresolved properties. */
type UnknownString = 'Unknown';
/** Represents a parsed name from an email address. */
type ParsedNameRecord = {
  /** First name or inferred name from email */
  first: LooseAutocomplete<UnknownString>;
  /** Last name or inferred last name from email (optional) */
  last?: LooseAutocomplete<UnknownString>;
  /** Full reconstructed name in "First Last" format */
  full: LooseAutocomplete<UnknownString>;
  /** Weather passed email is valid */
  valid: boolean;
};

/**
 * `utilEmailParser` utility function
 *
 * Attempts to extract a person's name from an email address.
 *
 * Parses the local part of an email to guess a first and last name.
 * It ignores addresses likely to be organizational roles such as support@ or info@.
 * It strips tags (e.g. "+whatever"), splits on separators, and handles common name patterns.
 * It also validates the email address.
 *
 * @param email - Email address to parse.
 * @param placeholder - Placeholder string to use for unknown values.
 * @returns `ParsedNameRecord` `{ first, last, full, email, valid }` object,
 *          or unknown-filled if unable to parse a name.
 * @example
 * ```ts
 * const { first, last, full, valid } = utilEmailParser(john.doe@email.com)
 * // results in: John, Doe, John Doe, true/false
 * ```
 */
export default function utilEmailParser(email: string, placeholder: string = 'Unknown'): ParsedNameRecord {
  const buildResultObject = buildResultObjectInit(email, placeholder);
  // Initially destructure email
  const [initialLocal] = email.split('@', 1);
  if (!initialLocal) return buildResultObject();
  // Strip tag by splitting at '+'
  const [rawLocal] = initialLocal.split('+', 1); // strip `+tag`
  if (!rawLocal) return buildResultObject();
  // Split on common separators and camelCase
  const cleanedLocal = rawLocal
    .replace(/([a-z])([A-Z])/g, '$1 $2') // johnDoe -> john Doe
    .split(/[._/-\s]+/); // split on common separators ('.', '-', '_', ' ', '/', '+')
  // Keep only letter-ish tokens (unicode letters), allow hyphens inside
  let tokens: string[] = cleanedLocal
    .map((token) => token.replace(/[^-\p{L}]+/gu, ''))
    .filter(Boolean)
    .map((token) => token.toLowerCase());
  if (!tokens?.length) return buildResultObject();
  // if it’s clearly a role-based address, fail
  if (tokens.every((token) => dict['ROLE'].includes(token))) return buildResultObject();
  // Search for titles and suffixes, cut them if found.
  const [potentialTitle] = tokens;
  while (tokens.length && dict['TITLE'].includes(potentialTitle!)) tokens = tokens.slice(1);
  while (tokens.length && dict['SUFFIX'].includes(tokens.at(-1)!)) tokens = tokens.slice(0, -1);
  if (!tokens.length) return buildResultObject();
  // Get a single token, first name guess
  const [actor] = tokens as [string];
  if (tokens.length === 1) {
    const first = capitalize(actor!);
    return buildResultObject(first);
  }
  // 2-token special cases like "j.doe" or "doe.j"
  if (tokens.length === 2) {
    const [_first, _last] = tokens as [string, string];
    // Converts items like: john.s -> John S
    if (_first.length > 1 && _last.length === 1) {
      const first = capitalize(_first);
      const last = _last.toUpperCase();
      return buildResultObject(first, last, `${first} ${last}`);
    }
    // Converts items like: doe.j -> J Doe
    if (_first.length === 1 && _last.length > 1) {
      const first = _first.toUpperCase();
      const last = capitalize(_last);
      return buildResultObject(first, last, `${first} ${last}`);
    }
  }
  // Build the final object
  const first = capitalize(actor);
  const last = capitalize(tokens.at(-1)!);
  return buildResultObject(first, last, `${first} ${last}`);
}
/**
 * Builds a ParsedNameRecord object with provided name parts, falling back to 'unknown' if not specified.
 *
 * @param first - Optional first name.
 * @param last - Optional last name.
 * @param full - Optional full name; if not provided, defaults to first name or 'unknown'.
 * @returns `ParsedNameRecord` object containing first, last, and full name entries.
 */
function buildResultObjectInit(
  email: string,
  placeholder: string = 'Unknown',
): (first?: string, last?: string, full?: string) => ParsedNameRecord {
  return function (first, last, full) {
    return {
      email,
      first: first || placeholder,
      last: last || placeholder,
      full: full ?? first ?? placeholder,
      valid: isEmailValid(email),
    };
  };
}
/**
 * Uppercase/capitalize the first letter of the string.
 *
 * @param str String to be capitalized.
 * @returns Capitalized string.
 */
// TODO [next]: make it global, coming from core package
function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}
/**
 * validate an email address.
 *
 * @param email - Email address to validate.
 * @returns Boolean value indicating if the email address is valid.
 */
export function isEmailValid(email: string): boolean {
  const resolvedEmail = email.startsWith('mailto:') ? email.split('mailto:').at(1) : email;
  const cleanEmail = typeof resolvedEmail === 'string' ? resolvedEmail : email;
  if (!cleanEmail) return false;
  // Validate email address format
  if (!/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+@[a-z0-9.-]+$/i.test(cleanEmail)) return false;
  // Split email into local and domain parts, validate each part
  const [local, domain] = cleanEmail.split('@');
  if (!local || !domain) return false;
  if (
    local.startsWith('.') ||
    local.endsWith('.') ||
    local.includes('..') ||
    domain.startsWith('-') ||
    domain.endsWith('-') ||
    domain.includes('..') ||
    domain.includes('--') ||
    !/^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/i.test(local) ||
    !/^[a-z0-9][a-z0-9-]*(?:\.[a-z0-9][a-z0-9-]*)+$/i.test(domain)
  ) {
    return false;
  }
  // Reject if local contains slashes ("/" not a valid email char outside quoted string, which we don't handle).
  if (local.includes('/')) return false;
  return true;
}
// Set dictionaries for recognizing role-based, title, and suffix tokens from email addresses.
const dict = {
  ROLE: [
    'admin',
    'billing',
    'contact',
    'hello',
    'hi',
    'info',
    'newsletter',
    'no-reply',
    'noreply',
    'office',
    'sales',
    'subscribe',
    'support',
    'team',
  ],
  TITLE: [
    'mr',
    'mrs',
    'ms',
    'miss',
    'dr',
    'prof',
    'sir',
    'madam',
    'madame',
    'rev',
    'reverend',
    'fr',
    'father',
    'lady',
    'lord',
    'dame',
    'judge',
    'pres',
    'president',
    'gov',
    'governor',
    'hon',
    'honorable',
    'capt',
    'captain',
    'cmdr',
    'commander',
    'lt',
    'lieutenant',
    'sgt',
    'sergeant',
    'col',
    'colonel',
    'gen',
    'general',
    'adm',
    'admiral',
    'chief',
    'officer',
    'principal',
    'rabbi',
    'bishop',
    'archbishop',
    'cardinal',
    'professor',
  ],
  SUFFIX: [
    'jr',
    'sr',
    'ii',
    'iii',
    'iv',
    'phd',
    'md',
    'dds',
    'dvm',
    'esq',
    'esquire',
    'ret',
    'retired',
    'cpa',
    'jd',
    'mba',
    'msc',
    'ms',
    'ma',
    'ba',
    'bsc',
    'pe',
    'rn',
    'md',
    'dmd',
    'od',
    'do',
    'dc',
    'dpt',
    'psy',
    'pharmd',
    'clu',
    'chfc',
    'cfa',
    'cfp',
    'esq',
    'ltd',
  ],
};
