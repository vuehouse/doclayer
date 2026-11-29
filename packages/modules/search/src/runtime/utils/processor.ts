import { dictionary } from '../static';

/** Matches flattened `[meta:...]` index markers (optional space after colon). */
const META_TAG_PATTERN =
  /\[meta:(?:\s*(?:[a-zA-Z0-9_-]+="(?:\\.|[^"\\])*"(?:\s*[:,]\s*[a-zA-Z0-9_-]+="(?:\\.|[^"\\])*")*)?|\s*)\]\s*/gi;

/** --------- PROCESSORS --------- */
/**
 * Processes/cleans content for better search indexing and querying, before tokenization.
 *
 * @param data - Data to preprocess.
 */
export function preProcessor(data: string): string {
  let output = data
    // replace in-content custom tags from {/[tag]} = {[tag]}
    // e.g. {/[tag]} = {[tag]} (custom components)
    .replace(/\{\//g, '{')
    // remove immediate duplicate words
    // e.g. "word word" = "word"
    .replace(/\b(\w+)\s+\1\b/g, '$1')
    // collapse repeated single quotes
    // e.g. "don''t" = "don't"
    .replace(/'{2,}/g, "'")
    // normalize escaped control sequences
    // e.g. \n, \r, \t, etc. = spaces
    .replace(/\\[rntvfb]/g, ' ')
    // remove actual line separators and common unicode line breaks
    // e.g. \r\n\u2028\u2029\u0085 = spaces
    .replace(/[\r\n\u2028\u2029\u0085]+/g, ' ');
  // unescape JSON/SQL `\"` early so whitespace tidies do not treat escaped quotes as openers
  output = output
    .split(/(`[^`]*`)/g)
    .map((part) => (part.startsWith('`') ? part : part.replace(/\\"/g, '"')))
    .join('');
  // remove punctuation/closer + n + letter = add space
  // e.g. catalog:nuxt / lint:eslint `:n` glue = catalog:nuxt / lint:eslint `:n` glue
  output = output.replace(/([,;:!?…)\]}»”’])n(?=[a-z])/gi, (match, punctuation, offset, expression) => {
    // Check if the punctuation is a colon and the previous part is a valid word
    if (punctuation === ':' && /[a-z0-9_-]$/.test(expression.slice(0, offset))) return match;
    // Otherwise, add a space after the punctuation
    return `${punctuation} `;
  });
  // remove dash/bullet + n + letter = drop stray newline "n"
  // e.g. " - not" = " - not"
  // lookbehind keeps hyphenated identifiers intact
  // e.g. `dl-state-name` = `dl-state-name`, not `dl-state-ame`
  output = output.replace(/(?<![A-Za-z0-9_])([-–—*•])n(?=[a-z])/gi, '$1');
  // ensure a space after sentence punctuation when followed by a letter/quote
  output = output.replace(/([.!?])(["'’”)]?)(?=[A-Za-z])/g, '$1$2 ');
  // remove standalone 'n' before slash or bracket (very likely "\n")
  // word boundary keeps word-internal n intact (built-in /, builtin /, prebuilt)
  output = output.replace(/\bn(?=\s*\/)/gi, ' ');
  output = output.replace(/\bn(?=\s*[([{])/gi, ' ');
  // remove “in-” families reconstruction
  // e.g. "i cluding" = "including"
  for (const re of dictionary['STEMS']) output = output.replace(re, 'in$1');
  // normalize Tailwind row-span utilities so they stay searchable
  // e.g. lg:row-span-4-1 = lg row span 4-1
  output = output.replace(/\blg:row-span-([0-9]+-[0-9]+)\b/gi, 'lg row span $1');
  // collapse doubled fragments introduced by passes
  // e.g. "ternalternal" = "ternal"
  output = output.replace(/\b(\w+)\1\b/gi, '$1');
  // preserve "$" inside inline code spans only
  // e.g. `$doc['key']` = "$doc['key']"
  output = output.replace(/`[^`]*`/g, (match: string) => match.replace(/\$/g, dictionary['PLACEHOLDERS'][0]!));
  // remove dl-link slot values
  // e.g. $github-repo-issues, $nuxt, $vue = leave only labels
  output = output.replace(/\b\$[a-zA-Z][a-zA-Z0-9]*(?:-[a-zA-Z0-9]+)*\b/g, '');
  // convert glued tokens
  // e.g. $nuxt-layer-api = "nuxt layer api", single-token $doc / $vite / $typescript
  output = output
    .replace(/\$([a-z]+(?:-[a-z]+)+)\b/gi, (_m, marker: string) => marker.replace(/-/g, ' '))
    .replace(/\$([a-z][a-z0-9]*)\b/gi, (_m, t: string) => t);
  // restore "$" inside inline code spans
  output = output.replace(new RegExp(dictionary['PLACEHOLDERS'][0]!, 'g'), '$');
  // remove colon used as accidental splitter (avoid URLs & times)
  output = output.replace(
    /\b(?![a-z]+:\/\/)([a-z][a-z0-9@/._-]{1,})[\s\u00A0]*:[\s\u00A0]+(?=[a-z]{2,}\b)/gi,
    (_match, word: string) => {
      // Check if the word is a valid CODEBLING
      if (new RegExp(`^(${dictionary['CODEBLINGS']})$`, 'i').test(word)) return `${word}: `;
      // Otherwise, add a space after the word
      return `${word} `;
    },
  );
  // remove tidy whitespace & punctuation
  output = output
    .replace(/\s+/, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+([.,;)\]])(?!\s*`)/g, '$1')
    .replace(/`\s+([,;])/g, '`$1')
    .replace(/`,(\s*)`/g, '`, `')
    // collapse padding after open brackets/quotes
    // e.g. "(" = "("
    .replace(/([(\[«'\u201c\u2018])\s+/g, '$1')
    .replace(/(?<![a-zA-Z0-9,;:!?])"\s+/g, '"')
    // collapse spaces around dot, but keep space after sentence-ending dot
    // e.g. " . " = "."
    // e.g. " . word" = ". word"
    .replace(/\s*([.])\s*/g, (match, dot, offset, expression) => {
      // Check if the next character is uppercase, a hyphen, or a colon
      const after = expression.slice(offset + match.length);
      // Check if the next character is uppercase, a hyphen, or a colon
      if (/^[A-Z`]/.test(after) || /^[-–—]\s+[A-Za-z]/.test(after) || /^[a-z][\w-]*:/.test(after)) return '. ';
      // Check if this is part of a command (e.g. `nuxt.config.ts`)
      if (/\.\s+/.test(match)) {
        const command = after.match(/^([a-z]+(?::[\w-]+)?)/)?.[1];
        // Check if the command is a valid command and the next character is uppercase
        if (command && isCommand(command) && new RegExp(`^${command}\`?\\s*(?=[A-Z])`).test(after)) return '. ';
      }
      // Otherwise, return the dot
      return dot;
    })
    // collapse spaces around single quotes
    // e.g. " 'word' " = " 'word' "
    .replace(/\s*(['])\s*/g, '$1')
    // collapse spaces around h1-h6 tags
    // e.g. "h1 word" = "h1 word"
    .replace(/^(h[1-6])\b/g, '')
    // strip bare undefined AST leaks
    // e.g. `` `undefined` `` = `` `undefined` ``
    .replace(/(?<!`)\bundefined\b(?!`)/g, '')
    .replace(/^[\s\n]+/, '')
    // separate inline `code` blocks from sentences without adding spaces inside backticks
    // e.g. current instance.`config` = current instance. `config`
    .replace(/(?<=`)\.([A-Z])/g, '. $1')
    // e.g. commit.`commit-msg` – commit.`commit-msg`
    .replace(/\.(`[^`]+`)/g, (match, code: string) => (code.startsWith('.') ? match : `. ${code}`))
    // remove empty `` quotes (only orphan pairs, not `` ` code` openers)
    .replace(/`\s*`(?!\s*[a-zA-Z{('"\[])/g, '')
    .trim();
  // collapse AST duplicate commas (`,,,` / `, , ,` = `, `), not inside opening `(`
  output = output.replace(/(?<!\()(?:,\s*){2,}/g, ', ');
  // drop empty prose parentheses `()` while preserving calls/definitions (`foo()`, `() =>`)
  output = removeEmptyParentheses(output);
  // ensure sentence boundary: letter + .!? + uppercase = add space (fix glued sentence endings)
  output = output.replace(/([a-z])([.!?])([A-Z])/g, '$1$2 $3');
  // remove space before CSS variables like --app-*
  output = output.replace(/([a-z0-9])--([a-z0-9]+)/gi, '$1 --$2');
  // fix "you'l" = "you’ll" (straight or curly apostrophe), for common contractions
  output = output.replace(/\b([a-z]+)('|’|‘)l\b/gi, (_, expression) => `${expression}’ll`);
  // remove space after a dot between alphanumerics, resolve file extensions and URLs
  output = output.replace(/([a-z0-9])\.([a-z0-9])/gi, (match, firstSentence, secondSentence, offset, expression) => {
    // Check if this is part of a dotted identifier (e.g. property.somethingNew) - no space after dot.
    const previousToken = offset > 0 ? expression[offset - 1] : ' ';
    const nextToken = offset + 3 < expression.length ? expression[offset + 3] : ' ';
    // Check if the previous or next token is a valid word
    if (/[a-z0-9._-]/i.test(previousToken) || /[a-z0-9._-]/i.test(nextToken)) return match;
    // Check if this is part of a URL (has :// before or matches domain pattern)
    const tokensBefore = expression.slice(0, offset);
    const tokensAfter = expression.slice(offset);
    // Check for URL protocol pattern (://) - preserve dots in URLs after protocol.
    if (/:\/\/[^\s]*$/.test(tokensBefore)) return match;
    // Check for domain pattern: look backwards and forwards to detect domain.com/path.
    const contextBefore = tokensBefore.slice(Math.max(0, offset - 50), offset);
    const contextAfter = tokensAfter.slice(offset);
    // Check if in domain pattern (word.tld or word.tld/path),
    // look for word before dot and TLD (top-level domain) after dot.
    const domainPattern = contextBefore.match(/([a-z0-9][a-z0-9-]*)$/i);
    const tldPattern = contextAfter.match(/^([a-z]{2,})(\/|$|\s|[^a-z0-9])/i);
    if (domainPattern && tldPattern) {
      const tld = tldPattern.at(1)?.toLowerCase();
      // Preserve if it looks like a domain (3+ char(s) of TLD)
      if (
        dictionary['DOMAINS'].includes(tld) ||
        (tld.length >= 3 && !dictionary['EXTENSIONS'].split('|').includes(tld))
      ) {
        return match;
      }
    }
    // Look at the rest of the string starting at this dot,
    // try to match: filename.ext (up to 100 chars for name, up to 6 for extension).
    const fileMatch = tokensAfter.match(/^([a-z0-9._-]{1,100})\.([a-z0-9]{1,6})\b/i);
    if (fileMatch) {
      const ext = fileMatch.at(2)?.toLowerCase();
      if (dictionary['EXTENSIONS'].split('|').includes(ext)) return match;
    }
    // Otherwise, treat it as sentence punctuation = add space
    return `${firstSentence}. ${secondSentence}`;
  });
  // rejoin spaced dot-notated tokens: "content . config . ts" -> "content.config.ts"
  // Two guards keep this from collapsing real sentence boundaries:
  //   1) the negative lookbehind skips matches whose left-hand side starts with a capital
  //      letter ("Assistant. type", "Hello. world" must NOT become "Assistant.type" / "Hello.world");
  //   2) the right-hand side is lowercase only (no `i` flag), so a capitalized next word
  //      ("this. Type", ". Then", ...) is never glued to the previous token either.
  // Identifier-like chains stay intact: "dl . ui . colorMode", "nuxt . config . ts", "assistant . enabled".
  output = output.replace(
    /(?<!\b[A-Z][a-z]*)([a-z0-9_-])\s*\.\s*(?![a-z][\w-]*:)([a-z0-9_])/g,
    (match, firstPart, secondPart, offset, expression) => {
      const rest = expression.slice(offset + match.length);
      const word = secondPart + (rest.match(/^[a-z0-9_]*/)?.[0] ?? '');
      // Check if the word is a valid command and the next character is uppercase
      if (isCommand(word) && new RegExp(`^${word}\`?\\s*(?=[A-Z])`).test(secondPart + rest)) return match;
      const wordBefore = expression.slice(0, offset + match.indexOf('.')).match(/([a-z0-9_-]+)\s*$/i)?.[1] ?? '';
      // Check if the word before is a valid CODEBLING
      if (new RegExp(`^(${dictionary['CODEBLINGS']})$`, 'i').test(wordBefore)) return match;
      // Otherwise, return the dotted sentence
      return `${firstPart}.${secondPart}`;
    },
  );
  // rescue capitalized name + known file extension that rule above intentionally leaves apart,
  // e.g. "Vue. js" -> "Vue.js", "Nuxt. js" -> "Nuxt.js", "App. json" -> "App.json".
  output = output.replace(
    new RegExp(`\\b([A-Z][A-Za-z0-9_-]*)\\s*\\.\\s*(${dictionary['EXTENSIONS']})\\b`, 'g'),
    '$1.$2',
  );
  // break content-pipeline artifact where a sentence-ending dot is glued directly to the
  // first column-header of a Markdown table (e.g. "Assistant.type default required ...")
  output = output.replace(
    new RegExp(
      `(\\w)\\.(${(dictionary['TABLE_HEADERS'] as string[]).map((h) => h.trim().split(/\s+/).join('\\s+')).join('|')})\\b`,
      'gi',
    ),
    '$1. $2',
  );
  // CREF's
  // remove space(s) inside the <cref:...> tag
  output = output.replace(/<cref:\s*([^>]+)\s*>/gi, '<cref:$1>');
  // fix cref if it's wrongly formatted (space instead of colon)
  output = output.replace(/<cref ([^>]+)/gi, '<cref:$1>');
  // fix spaces and punctuation around the <cref:...> tag
  output = output.replace(/.<cref:([^>]+)>/gi, '. <cref:$1>');
  output = output.replace(/:. <cref:([^>]+)>/gi, ': <cref:$1>');
  output = output.replace(/ : <cref:([^>]+)>/gi, ': <cref:$1>');
  output = output.replace(/>. <cref:([^>]+)>/gi, '> <cref:$1>');
  output = output.replace(/<cref:([^>]+)>>/gi, '<cref:$1>');
  // drop stray single punctuation between cref tags (e.g. `<cref:a> <cref:b> . <cref:c>`)
  output = output.replace(/(<cref:[^>]+>)(?:\s*[.,;:!?])+\s*(?=<cref:)/gi, '$1 ');
  // remove all crefs that have invalid UUIDs, less than 5 characters after the prefix
  output = output.replace(/<cref:[^>]{1,4}>/gi, '');
  // Run final normalization pass
  output = normalizeOutput(output, (data) => {
    let next = normalizeInlineCode(data);
    next = normalizeScripts(next);
    return next;
  });
  output = output
    .replace(/`\s*=\s*`/g, '` = `')
    .replace(/`\s*=\s+(?=`)/g, '` = ')
    .replace(/(?<![\s])=(?=`)/g, ' = ')
    .replace(/[ \t]{2,}/g, ' ');
  // Run late pass; inline-code normalization can reintroduce duplicate commas from stripped AST cells.
  output = normalizeProps(output);
  output = removeEmptyParentheses(output);
  output = removeNewlineArtifacts(output);
  output = splitSentences(output);
  output = normalizeBackticks(output);
  output = stripBracketsArtifacts(output);
  // drop orphan `"` left after `[meta:...]` when quote-repair rules misfire on the attribute closer
  output = output.replace(/\]"\s*/g, '] ');
  return output.replace(/\s{2,}/g, ' ');
}

/**
 * Processes/cleans content after model generation to fix common tokenization issues.
 *
 * Since the generator's output might be infected by the wrong tokens, formatting the final result should be recovered.
 * Fixing has been moved to the client side to unburden pre-tokenization process on the server side.
 *
 * @param data - Data to preprocess.
 * @param config - Configuration.
 * @param config.cref - Whether to remove `<cref:...>` tags; if `false`, the tags will be preserved.
 * @param config.code - Whether to remove `<code>` tags; if `false`, the tags will be preserved.
 * @param config.meta - Whether to remove [meta:*="..."] tags; if `false`, the tags will be preserved.
 */
export function postProcessor(data: string, config?: { cref?: boolean; code?: boolean; meta?: boolean }): string {
  let output = stripUnpairedBackticks(normalizeBackticks(data.replace(/<code>/gi, '`').replace(/<\/code>/gi, '`')))
    // collapse accidental `label:.` leaks from the QA span pairing
    .replace(/:\.(?=\s|$)/g, ':')
    // convert backticks to code tags
    // e.g. `content` = <code>content</code>
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // normalize unicode dashes to simple hyphen
    .replace(/[–—]/g, '-')
    // normalize curly quotes to straight equivalents first for consistent processing
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    // join split at-sign tokens
    // e.g. "@ nuxt" = "@nuxt"
    .replace(/(^|\s)@\s+([a-z0-9._-]+)/gi, '$1@$2')
    // docs starter path: alone `app/` prefix on app.config is usually a dropped `s` from `apps/`
    // .replace(/\bapp\/app\.config\.(ts|js|mjs|cjs)\b/gi, 'apps/app.config.$1')
    // join split package-like tokens with slash
    // e.g. "@nuxt / fonts" = "@nuxt/fonts"
    .replace(/([@#][a-z0-9._-]+)\s*\/\s*([a-z0-9._-]+)/gi, '$1/$2')
    // join simple word separators around slash
    // e.g. "nuxt \ / \ fonts" = "nuxt/fonts"
    .replace(/([a-z0-9._-])\s*\/\s*([a-z0-9._-])/gi, '$1/$2');
  output = mapOutsideInlineCode(output, applyProseHyphenRules);
  output = output
    // trim spaces just inside paired double quotes
    // e.g. " framework " = "framework"
    .replace(/"\s+([^"\n]+?)\s+"/g, '"$1"')
    // fix possessives with stray spaces
    // e.g. nuxt ' s = nuxt's (now straight quote)
    .replace(/\b([A-Za-z0-9_.-]+)\s*'\s*s\b/g, "$1's");
  // sentence punctuation in prose only — dotted identifiers inside <code> stay intact
  // e.g. `property.somethingNew` must not become `property. somethingNew`
  output = mapOutsideInlineCode(output, (chunk) =>
    chunk
      // remove extra spaces before punctuation
      // e.g. " . " = ". "
      .replace(/\s+([.,;!?])/g, '$1')
      // undo model glue like `for.Markers` (period is not a sentence end here)
      .replace(new RegExp(`\\b(${dictionary['SHORTS']})\\.([A-Z][a-z])`, 'g'), '$1 $2')
      // ensure single space after `!`/`?`/`;` when followed by a word (not `.` — that breaks `file.ext`)
      .replace(/([!?;])(\w)/g, '$1 $2')
      // rejoin split stylesheet names (`style. css` from the QA model)
      .replace(/\b([a-z][\w-]*)\.\s+([a-z]{2,5})\b/gi, (match, base: string, ext: string) => {
        const extensions = dictionary['EXTENSIONS'].split('|');
        return extensions.includes(ext.toLowerCase()) ? `${base}.${ext.toLowerCase()}` : match;
      })
      // replace "<anyword>.<anyword>" with "<anyword>, <anyword>"
      // e.g. "property.someCode" = "property, someCode"
      // only when it looks like a sentence split, not an identifier
      // e.g. "property.someCode" or "nuxt.config.ts"
      .replace(/\b([a-z0-9_-]+)\.([a-z0-9_-]+)\b/gi, (match, firstPart, secondPart) => {
        // Preserve camelCase / identifier-like segments
        // e.g. property.someCode = property.someCode
        if (/[A-Z]/.test(secondPart)) return match;
        // List of known config files and extensions to preserve
        const fullExpression = `${firstPart}.${secondPart}`;
        if (dictionary['CONFIGS'].includes(fullExpression)) return match;
        // If second part is a common extension, don't replace
        const extensions = dictionary['EXTENSIONS'].split('|');
        if (extensions.includes(secondPart)) return match;
        return `${firstPart}, ${secondPart}`;
      }),
  );
  output = output
    // tighten spaces around parentheses/brackets
    // e.g. "( " = "("
    // e.g. " )" = ")"
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    // collapse multiple spaces
    // e.g. "  " = " "
    .replace(/\s{2,}/g, ' ')
    // remove leftover backticks
    // e.g. "`" = ""
    .replace(/`/g, '')
    // fix spaces within the function name
    // e.g. "function " = "function()"
    .replace(/(\b[A-Za-z_][A-Za-z0-9_]*)\s+\(\)/g, '$1()')
    // trim code tags and rejoin dotted identifiers if spaces leaked in
    // e.g. "<code> property. header. somethinNew </code>" = "<code>property.header.somethinNew</code>"
    .replace(/<code>([^<]*)<\/code>/g, (_match, inner: string) => `<code>${sanitizeInlineCodeBody(inner)}</code>`)
    // remove spaces around "’"
    .replace(/\s*’\s*/g, '’')
    // fix wrong config files definitions
    // e.g. "nuxt config ts" = "nuxt.config.ts"
    .replace(
      /\b([A-Za-z0-9_-]+)\s*[,.\s]\s*config\s*[,.\s]\s*(ts|js|mjs|cjs)\b/gi,
      (_, name, ext) => `${name.toLowerCase()}.config.${ext.toLowerCase()}`,
    )
    // remove spaces after config-type files
    // e.g. "config.ts" = "config.ts"
    .replace(/\s+([,.;:!?])/g, '$1')
    // clean up the output before finalizing
    .trim();
  // uppercase the first letter
  if (output.length > 0) output = output.charAt(0).toUpperCase() + output.slice(1);
  // add period at the end if sentence doesn't end with punctuation
  if (output.length > 0 && !/[.!?]$/.test(output.trim())) output = output.trim() + '.';
  // sentence breaks in prose only — never rewrite words inside <code>
  output = mapOutsideInlineCode(output, applySentenceBreaks);
  // recover a sentence boundary when a starter immediately follows a code span
  // e.g. </code> Controls = </code>. Controls
  output = output
    .replace(new RegExp(`(</code>)\\s+(${dictionary['STARTERS']})\\b`, 'g'), '$1. $2')
    .replace(new RegExp(`(</code>)\\s+(${dictionary['TERMS']})\\b`, 'g'), '$1. $2');
  // collapse any multiple spaces introduced by previous passes
  output = output.replace(/\s{2,}/g, ' ');
  output = output.replace(/(^|\s)@\s+([a-z0-9._-]+)/gi, '$1@$2');
  // Check-ups
  if (config?.cref || typeof config?.cref === 'undefined') {
    output = stripMetaTags(output, { orphanQuote: true });
    // remove all <cref:...> and < cref: ... > tags
    // including variants with spaces after/before angle brackets and colon
    // e.g. <cref:...> = <cref:...>
    // e.g. < cref: ... > = < cref: ... >
    output = output.replace(/<\s*cref\s*:\s*[^>]+?>/gi, '');
  }
  if (config?.code || typeof config?.code === 'undefined') {
    // remove <code> tags from output, then re-apply sentence breaks on the
    // adjacent prose that was previously separated by those tags
    output = applySentenceBreaks(output.replace(/<\/?code>/gi, ''));
  } else {
    output = splitBloatedInlineCode(output);
    output = normalizeMangledCSS(output);
    output = splitCodeSpans(output);
    output = output.replace(/<\/code>(?=[A-Za-z])/gi, '</code> ');
  }
  output = mapOutsideInlineCode(output, applyProseUnderscoreRules);
  output = stripBracketsArtifacts(output);
  // resolve sentences without dots (closing)
  if (/[.!?]$/.test(output) || /^\s*$/.test(output) || /^[A-Z][A-Za-z\s]{0,40}$/.test(output)) return output;
  // fix ending punctuation for the rest anomaly's
  output = output.replace(/\s*$/, '.');

  return output;
}
/**
 * Processes/cleans code-like content before tokenization to fix common code/syntax issues.
 *
 * @param code - Code to process.
 */
export function codeProcessor(code: string): string {
  return (
    code
      // operate over the syntax issues
      // e.g. ":''value''" = ":{'value'}"
      .replace(/":""([^,}\]]+)/g, '":{"')
      // e.g. ":{," = ":{,"
      // e.g. ":{," = ":{,"
      .replace(/":{","/g, '":{"')
      // e.g. "''" = "'"
      .replace(/""/g, '"')
      // e.g. "}n"," = "},{""
      .replace(/}n","/g, '},{"')
      // e.g. "{n" = "{"
      .replace(/{n/g, '{')
      // e.g. "}n" = "}"
      .replace(/}n/g, '}')
      // e.g. ",n" = ","
      .replace(/,n/g, ',')
      // e.g. "n" = ""
      .replace(/"n/g, '"')
      // e.g. "n" = ""
      .replace(/"n"/g, '')
      // e.g. ".nn" = ""
      .replace(/.nn/g, '')
      // e.g. "":"}," = "":"""},"
      .replace(/":"},/g, '":""},')
      // e.g. "":{",/g, "":""
      .replace(/":{",/g, '":""')
      // e.g. "":"}" = "":""}"
      .replace(/":"}/g, '":""}')
      // e.g. "":"," = "":""","
      .replace(/":","/g, '":"","')
      // e.g. "},]" = "}]"
      .replace(/},"]/g, '}]')
      // replace double quotes with single quotes, with code between backticks
      // e.g. "''code''" = "'code'"
      .replace(/''([^`]+)''/g, "'$1'")
      // remove spaces before and after keys
      // e.g. "{ key: value }" = "{key: value}"
      .replace(/([{,])\s*([\w"$]+)\s*:/g, '$1$2:')
      // remove spaces after colon
      // e.g. "key: value" = "key:value"
      .replace(/:\s*/g, ':')
      // remove spaces after semicolon
      // e.g. "key, value" = "key,value"
      .replace(/,\s*/g, ',')
      // remove spaces after quotes
      // e.g. "key" = "key"
      .replace(/"\s*/g, '"')
      // remove spaces after brackets
      // e.g. "{ key }" = "{key}"
      .replace(/{\s*/g, '{')
      .replace(/}\s*/g, '}')
      // remove comments
      // e.g. "// comment" = ""
      // e.g. "/* comment */" = ""
      .replace(/\/\/.*$/gm, '')
      // e.g. "/* comment */" = ""
      .replace(/\/\*[\s\S]*?\*\//g, '')
      // remove double single
      // e.g. "''" = "'"
      .replace(/''/g, "'")
      .trim()
  );
}
/**
 * Processes/cleans/removes custom tags from content before tokenization to avoid parsing issues.
 *
 * @param data - Data to process.
 */
export function tagProcessor(data: string): string {
  return (
    data
      // remove escaped content
      .replace(/\[\[(esc|ESC)\]\][\s\S]*?\[\[\/(esc|ESC)\]\]/gi, '')
  );
}
/** --------- NORMALIZERS --------- */
/**
 * Re-runs a single handler until its output stabilizes.
 *
 * @param data - Data to process.
 * @param handler - One normalization handler (must not call other handlers).
 * @param tries - Maximum number of passes.
 */
function normalizeOutput(data: string, handler: (data: string) => string, tries: number = 5): string {
  let currentEval = data;
  for (let pass = 0; pass < tries; pass++) {
    const nextEval = handler(currentEval);
    if (nextEval === currentEval) break;
    currentEval = nextEval;
  }
  return currentEval;
}
/**
 * Normalizes scripts and similar AST glued patterns.
 *
 * @param code - Code to normalize.
 *
 * @abstract
 * `running. \`lint:eslint\`` = `running. \`lint:eslint\``
 * `pipeline. \`cleanup\`` = `pipeline. \`cleanup\``
 * `pipeline. \`cleanup\`` = `pipeline. \`cleanup\``
 */
function normalizeScripts(code: string): string {
  return (
    code
      // fix period glued to the next span
      // e.g. running.`lint:eslint` / often.`module:stub`
      .replace(/\.(`[^`]+`)/g, (match, code: string) => (code.startsWith('.') ? match : `. ${code}`))
      // make "pipeline" dynamic by matching any known command word, not just "pipeline"
      .replace(
        new RegExp(
          // Try to match backticks followed by a command, then another known command after a period and backtick,
          // followed by a PascalCase word.
          // e.g. `lint:eslintSOMECOMMAND.`cleanup`Removes
          '`([a-z]+(?::[\\w-]+)?)(%COMMANDS%)\\.\\`([a-z][\\w:-]+)\\`([A-Z][a-z]{2,})',
          'g',
        ),
        (_match, command: string, commandSuffix: string, next: string, desc: string) =>
          splitCommand(command) && isCommand(commandSuffix) && isCommand(next)
            ? `\`${command}\` ${commandSuffix}. \`${next}\` ${desc}`
            : _match,
      )
      // fix word glued to the next span
      // e.g. `lint:eslintpipeline.` / `cleanuppipeline.`
      //
      // Note: %COMMANDS% will be replaced with the list of known commands joined as regex alternation,
      // like (pipeline|build|dev|...) fix word. glued to the next span.
      .replace(/`([a-z]+(?::[\w-]+)?)([a-z]+)\.`/g, (match, commandPrefix: string, commandSuffix: string) => {
        // Check if the suffix is an actual command (or any relevant keyword)
        if (splitCommand(commandPrefix) && isCommand(commandSuffix)) {
          // Backtick only commandPrefix and insert the suffix as a next word
          return `\`${commandPrefix}\` ${commandSuffix}.`;
        }
        return match;
      })
      // fix word glued to the next span
      // e.g. devpipeline. / buildpipeline. / module:preparepipeline
      .replace(
        /\b([a-z]+(?::[\w-]+)?)([a-z]+)(?=`|\.|\s|$)/g,
        (match, commandPrefix: string, commandSuffix: string) => {
          // Check if the command prefix suffix are valid
          if (splitCommand(commandPrefix) && isCommand(commandSuffix)) return `\`${commandPrefix}\` ${commandSuffix}`;
          return match;
        },
      )
      // fix "and/or word." glued to the next span
      // e.g. "and.turbodirectories." = "and `.turbo` directories."
      .replace(new RegExp(`\\b(and|or)\\s*\`?(\\.[a-z]+?)(${dictionary['CODEBLINGS']})\\.?`, 'gi'), '$1 `$2` $3.')
      .replace(/\b(and|or)`(\.[a-zA-Z][\w.]*?)`/g, '$1 `$2`')
      // fix "word. commandWord" glued to the next span
      // e.g. "`pipeline.cleanup`Removes" = "`pipeline.` cleanup Removes"
      .replace(new RegExp(`\`(\\.[a-z]+?)(${dictionary['CODEBLINGS']})\\.?\\s*\``, 'g'), '`$1` $2')
      // fix ".word. commandWord" glued to the next span
      // e.g. ".pipelinecleanup." = "`pipeline` cleanup"
      .replace(new RegExp(`(?<![\`/])(\\.[a-z]+?)(${dictionary['CODEBLINGS']})\\.?(?!\\w)`, 'g'), '`$1` $2')
      // fix "word. commandWord" glued to the next span
      // e.g. "`pipeline.`cleanup`Removes" = "pipeline. `cleanup` Removes"
      .replace(/`([a-z]+\.)`([a-z][\w:-]+)`([A-Z][a-z]{2,})/g, (_m, prose: string, command: string, desc: string) =>
        isCommand(command) ? `${prose} \`${command}\` ${desc}` : _m,
      )
      // fix ". commandWord" glued to the next span
      // e.g. ". cleanupRemoves" = ". `cleanup` Removes"
      .replace(/(\.\s+)([a-z][\w:-]+)`?(?=(?:`?\s*)?[A-Z])/g, (match, dot: string, command: string) =>
        isCommand(command) ? `${dot}\`${command}\` ` : match,
      )
      // fix "word`commandWord" glued to the next span
      // e.g. "pipeline`cleanup" = "pipeline `cleanup`"
      .replace(/(?<!`)\b([a-z][\w:-]+)`([A-Z][a-z]{2,})/g, normalizeCommand)
      // fix "word`commandWord" glued to the next span
      // e.g. "pipeline`cleanup" = "pipeline `cleanup`"
      .replace(/(?<!`)\b([a-z][\w]*(?:_[\w-]+)+)`([a-z][a-z]{2,})\b/g, normalizeCommand)
      // fix "word`commandWord" glued to the next span
      // e.g. "pipeline`cleanup" = "pipeline `cleanup`"
      .replace(/(?<!`)\b([a-z]{2,})`([a-z][\w]*(?:_[\w-]+)+)`/g, (match, word: string, code: string) => {
        // Check if the word is a valid short word
        if (new RegExp(`^(${dictionary['SHORTS']})$`, 'i').test(word)) return match;
        return `${word} \`${code}\``;
      })
      // fix "word`commandWord" glued to the next span
      // e.g. "pipeline`cleanup" = "pipeline `cleanup`"
      .replace(/(?<!`)\b([a-z][\w]*(?:_[\w-]+)+)`([a-z][a-z]{2,})\b/g, normalizeCommand)
      .replace(/(?<!`)\b([a-z]{2,})`([a-z][\w]*(?:_[\w-]+)+)`/g, (match, word: string, code: string) => {
        // Check if the word is a valid short word
        if (new RegExp(`^(${dictionary['SHORTS']})$`, 'i').test(word)) return match;
        // Check if the word is a valid CODEBLING
        if (new RegExp(`^(${dictionary['CODEBLINGS']})$`, 'i').test(word)) return match;
        // Otherwise, return the word and code
        return `${word} \`${code}\``;
      })
      .replace(/`,(\s*)`/g, '`, `')
      // fix `` `module:prepare` - orphan empty pair (triple backtick only, not adjacent spans)
      .replace(/`\s*`(\s*`)/g, '$1')
      // fix period glued to the next span
      // e.g. `. `module:prepare`
      .replace(/\.\s*`\s*`(\s*`)/g, '. $1')
      // fix "word-prose" glued to the next span
      // e.g. "pipeline-cleanup" = "pipeline `cleanup`"
      .replace(/`([^`]+)`-\s*([A-Za-z])/g, '`$1` - $2')
      // fix period glued to the next script name
      // e.g. pipeline.dl:predev / buildpipeline.
      .replace(/\bpipeline\.(`?)([a-z][\w:-]*(?::[\w-]+)?)/g, (match, tick: string, command: string) =>
        isCommand(command) ? `pipeline. ${tick}${command}` : match,
      )
  );
}
/**
 * Normalizes a command in a backtick span.
 *
 * @abstract
 * `required`Record<string, unknown>` = `required` Record<string, unknown>`
 */
function normalizeCommand(match: string, command: string, prose: string, offset: number, expression: string): string {
  if (expression[offset - 1] === ':') return match;
  if (!isCommand(command)) return match;
  // Check if the command is a valid short word
  if (new RegExp(`^(${dictionary['SHORTS']})$`, 'i').test(command)) return match;
  // Check if the command is a valid CODEBLING
  if (new RegExp(`^(${dictionary['CODEBLINGS']})$`, 'i').test(command)) return match;
  return `\`${command}\` ${prose}`;
}
/**
 * Normalizes inline code to ensure consistent spacing and formatting.
 *
 * @param code - Code to normalize.
 */
function normalizeInlineCode(code: string): string {
  return (
    code
      // repair file.ext + prose trapped in one span (`app.vue. If you have ...`)
      .replace(new RegExp(`\`([a-z0-9_-]+\\.(${dictionary['EXTENSIONS']}))(\\.\\s+[A-Z][^\`]{8,})\``, 'gi'), '`$1`$3')
      // repair primitive type/default glue without backticks (false.boolean`true`)
      .replace(/\b(false|true)\.(boolean|string|number)`(true|false|\d+)`/gi, '`$1`. `$2` `$3`')
      // fix table command column glue
      // e.g. packaging. publish:all`Publishes / pipeline. dl:predev`Runs
      .replace(/(\.\s+)([a-z][\w:-]+)`?(?=(?:`?\s*)?[A-Z])/g, (match, dot: string, command: string) => {
        if (!isCommand(command)) return match;
        return `${dot}\`${command}\` `;
      })
      // fix missing opening backtick
      // e.g. publish:all`Publishes / cleanup`Removes / node_modules`directories
      .replace(/(?<!`)\b([a-z][\w:-]+)`([A-Z][a-z]{2,})/g, normalizeCommand)
      .replace(/(?<!`)\b([a-z][\w]*(?:_[\w-]+)+)`([a-z][a-z]{2,})\b/g, normalizeCommand)
      // fix table header glued to type (not `docs:build` Builds)
      // e.g. required`Record / required` Record
      //
      // Note: `@` in the lookbehind keeps a header word that is itself span content (`@type`) from being re-split.
      .replace(new RegExp(`(?<![\`.\w:#@/-])\\b(${dictionary['CODEBLINGS']})\`(?:\\s+)?(?=[A-Z{('"\[])`, 'gi'), '$1 `')
      // fix orphan backtick + unwrapped generic type + numeric default
      // e.g. required` Generic<...>1`
      .replace(
        /(\b[a-z]{2,})`\s*([A-Z][\w]*(?:<[^>]+>)?)(\d+)`/gi,
        (_match, word: string, type: string, value: string) => `${word} \`${type}\` \`${value}\``,
      )
      // fix partial split left type unwrapped
      // e.g. required` Generic<...>` `1`
      .replace(
        /(\b[a-z]{2,})`\s+([A-Z][\w]*<[^>]+>)`\s*`(\d+)`/gi,
        (_match, word: string, type: string, value: string) => `${word} \`${type}\` \`${value}\``,
      )
      // fix backtick before numeric default only
      // e.g. required` Generic<...>`1`
      .replace(
        /(\b[a-z]{2,})`\s+([A-Z][\w]*<[^>]+>)`(\d+)`/gi,
        (_match, word: string, type: string, value: string) => `${word} \`${type}\` \`${value}\``,
      )
      // fix generic type and numeric default glued inside one span
      // e.g. `Generic<...>1`
      .replace(/`([A-Z][\w]*<[^>]+>)(\d+)`/gi, '`$1` `$2`')
      // fix orphan opener after prose (not adjacent table cells or env vars)
      // e.g. the` `total`
      //
      // Note: The lookbehind also excludes `.` and word chars so a span-content tail (`app.config.ts`  `meta`)
      // is not misread as a prose word owning the closing backtick, which would break parity downstream.
      .replace(
        /(?<![`.\w:/@-])(\b(?:[a-z]{2,}|[A-Z][a-z]+)\b)`\s+`([a-z][\w.]+)`/gi,
        (match, word: string, code: string) => {
          // Check if the word is a valid span
          if (new RegExp(`^(${dictionary['CONJUNCTIONS']})$`, 'i').test(word)) return match;
          return `${word} \`${code.trim()}\``;
        },
      )
      // fix adjacent table cells (4 backticks)
      // e.g. `code``code`
      .replace(/`([^`]+)``([^`]+)`/g, splitCodeSpan)
      // fix direct glue without whitespace (3 backticks); tail must not start with comma, period, closing paren, or arrow
      // e.g. `code`value`
      .replace(/`([^)\s`][^`]*?)`(?![.]|\))([^\s`,=][^`]*?)`/g, splitCodeSpan)
      // fix glued prose must follow closing backtick directly (space after ` is not a match)
      // e.g. `code`prose
      .replace(/`([^`\s,][^`]*?)`([a-z][a-z]*)\b/gi, splitProseTail)
      .replace(/`([^`\s,][^`]*?)`([A-Z][a-z]{2,})\b/g, splitProseTail)
      // fix prose before code (not script`Description table rows)
      // e.g. set` assistant.foo` / a`VERCEL_TOKEN` / in`DlCode`
      .replace(
        /(?<![`.\w:#@/$-])(\b(?:[a-z]+|[A-Z][a-z]+)\b)`([^`]+)`/g,
        (match, word: string, code: string, offset: number, expression: string) => {
          // Keep the second token of a multi-word span intact (`as const`, `pnpm build`, `script setup`):
          // there `word` follows ``firstToken ` inside an open span, so its trailing backtick is a closer,
          // not an opener, and splitting would mispair every later backtick.
          const tail = expression.slice(0, offset).split('`').pop() ?? '';
          const firstToken = tail.match(/^([\w:.@-]+)\s+$/)?.[1];
          // Check if the first token is a valid word and not a primitive type
          if (firstToken && !/^(boolean|string|number|true|false)$/i.test(firstToken)) return match;
          // Check if the code is a valid span
          if (new RegExp(`^(${dictionary['CONJUNCTIONS']})\\b`, 'i').test(code.trim())) return match;
          // Check if the word is a command and the code is a valid command
          if (isCommand(word) && /^[A-Z][a-z]/.test(code.trim())) return match;
          return `${word} \`${code.trim()}\``;
        },
      )
      // fix hyphenated prose after a span
      // e.g. `code`-word / `DL_SEARCH_ASSISTANT`-set, `catalog:nuxt`- Contains
      .replace(/`([^`]+)`-\s*([A-Za-z])/g, '`$1` - $2')
      // fix table "required" column glued without a trailing backtick
      // e.g. `code`no / `code`yes
      .replace(/`([^`]+)`(no|yes)\b/gi, '`$1` $2')
      // fix colon runs to a single ``: ` `` opener
      // e.g. `: ``` / `: `` / `  : ` `
      .replace(/:\s*(?:`\s*)+/g, ': `')
      // fix stray empty pair before a code word
      // e.g. ``word`
      .replace(/(?<=[a-z,.)])\s*``([^`]+)`/gi, ' `$1`')
      // re-apply after glue rules (middle preProcessor steps can re-break header/type cells)
      .replace(new RegExp(`(?<![\`.\w:#@/-])\\b(${dictionary['CODEBLINGS']})\`(?:\\s+)?(?=[A-Z{('"\[])`, 'gi'), '$1 `')
      // comma-separated inline code lists (multi-pass can re-glue spans)
      .replace(/`,(\s*)`/g, '`, `')
      // fix glued spans, rules must not false-match ` to `context`
      // e.g. `code`to`code` / `code`to` `code`
      .replace(
        new RegExp('`([^`]+)`\\s*(?:`)?(' + dictionary['CONJUNCTIONS'] + ')(?:`\\s*)?`([^`]+)`', 'gi'),
        (_match, beforeToken: string, middleToken: string, afterToken: string) =>
          `\`${beforeToken.trim()}\` ${middleToken} \`${afterToken.trim()}\``,
      )
      // fix table list glue
      // e.g. and`.turbo directories = and `.turbo` / `.turbo directories` = `.turbo` directories
      .replace(/\b(and|or)`(\.[a-zA-Z][\w.]*?)(\s+[a-z][a-z]+)/g, '$1 `$2`$3')
      // fix path + prose trapped inside span
      // e.g. `.turbo directories` = `.turbo` directories
      .replace(/`(\.[a-zA-Z][\w.]*?) ([a-z][a-z]+)`/g, '`$1` $2')
      // fix script + description in one span
      // e.g. `publish:all Publishes` = `publish:all` Publishes
      .replace(/`([a-z][\w:-]+) ([A-Z][a-z][a-z]+[^`]*)`/g, '`$1` $2')
      // fix prose wrapped as code after table row glue
      // e.g. `pipeline.` = pipeline.
      // trim stray padding inside backtick spans
      // e.g. ` code` / `code `
      .replace(/`([^`]+)`/g, (match, inner: string) => {
        const trimmed = inner.trim();
        if (!trimmed) return /^\s+$/.test(inner) ? ' ' : match;
        return trimmed === inner ? match : `\`${trimmed}\``;
      })
      // fix period glued to the next span
      // e.g. `pipeline.` = `pipeline`.
      .replace(/`([a-z]+\.)`/g, '$1')
      .replace(/`([a-z]+\.)\s*`(?!\s*`)/g, '$1')
      // collapse stray space after a leading dot inside a path span (`. nuxt` = `.nuxt`)
      .replace(/`\.\s+([a-z][\w-]*)`/g, '`.$1`')
  );
}
/**
 * Normalizes props to ensure consistent spacing and formatting.
 *
 * @param text - Text to normalize props in.
 */
function normalizeProps(text: string): string {
  return (
    text
      // fix padded prop names in props rows only
      // e.g. ` local ` = `local`
      .replace(/`\s+(local|label|lazy|hash|path|suffix|target|marker|iui)\s+`/gi, '`$1`')
      // fix prop name glued directly to primitive type
      // e.g. `local`boolean / `label`string
      .replace(/`(\w+)`(boolean|string|number)`/gi, '`$1` `$2`')
      .replace(/`(\w+)`(boolean|string|number)\b(?!`)/gi, '`$1` `$2`')
      // fix union type + quoted default glued
      // e.g. `'blank'|'self''self'` = `'blank'|'self'` `'self'`
      .replace(/`('(?:[^']|'[^|])*\|(?:'[^']+)*)''([^']+)'`/g, "`'$1'` `'$2'`")
      .replace(/'((?:[^']|'[^|])*\|(?:'[^']+)*)''([^']+)'/g, "'$1'` `'$2'")
      // fix partially collapsed union default
      // e.g. `'blank'|'self'self'` = `'blank'|'self'` `'self'`
      .replace(/(\|[^']*'[^']*)'([a-z][a-z0-9]+)'/g, (_m, union: string, def: string) => `${union}' \`'${def}'\``)
      .replace(
        /`([^`]*\|[^']*'[^']*)'([a-z][a-z0-9]+)'`/g,
        (_match, union: string, def: string) => `\`${union}' \`'${def}'\``,
      )
      // fix slot/path prop row glue
      // e.g. `.path`string`Optional = `.path` `string` Optional
      .replace(/(\.[a-z][\w]*|\[[^\]]+\])`string`([A-Z][a-z]*)/gi, '$1 `string` $2')
      // fix prop name + primitive type glued to description
      // e.g. `hash string`Optional = `hash` `string` Optional
      .replace(/`(\w+)\s+(boolean|string|number)`([A-Z][a-z]*)/gi, '`$1` `$2` $3')
      .replace(/(?<![`/])\b(\w+)\s+(boolean|string|number)`([A-Z][a-z]*)/gi, '`$1` `$2` $3')
      // fix prop name + primitive type glued inside one span
      // e.g. `hash string` = `hash` `string`
      .replace(/`(\w+)\s+(boolean|string|number)`(?!([A-Z]))/gi, '`$1` `$2`')
      // fix prop row with unwrapped primitive type
      // e.g. `lazy` boolean = `lazy` `boolean`
      .replace(/`(\w+)`\s+(boolean|string|number)\b(?!`)/gi, '`$1` `$2`')
      // fix type + default glued
      // e.g. `boolean false`Whether = `boolean` `false` Whether
      .replace(/\b(boolean|string|number)\s+(false|true|\d+)`(?=[A-Z])/gi, '`$1` `$2` ')
      .replace(/`(\w+)`\s+(boolean|string|number)\s+(false|true|\d+)`(?=[A-Z])/gi, '`$1` `$2` `$3` ')
      .replace(/`(boolean|string|number)`\s+(false|true|\d+)`(?=[A-Z])/gi, '`$1` `$2` ')
      // fix keyof / Record types glued to the next table cell or description
      .replace(/`(\w+)`\s+(keyof\s+\w+)`(?=[A-Z])/g, '`$1` `$2` ')
      .replace(/`(\w+)`\s+(keyof\s+\w+)\s+([A-Z])/g, '`$1` `$2` $3')
      .replace(/`(\w+)`\s+(Record<[^>]+>)`?\s*([A-Z])/g, '`$1` `$2` $3')
      // fix prop + unwrapped Record type + default cell
      // e.g. `iui` Record<string, string> `undefined`
      .replace(/`(\w+)`\s+(Record<[^>]+>)\s+`(undefined|false|true|\d+)`/gi, '`$1` `$2` `$3`')
      .replace(/`(\w+)`\s+(Record<[^>]+>)\s+(undefined|false|true|\d+)\b(?!`)/gi, '`$1` `$2` `$3`')
      // fix description column prose wrongly wrapped as code
      // e.g. `Whether to lazy…`
      .replace(new RegExp(`\`((?:${dictionary['STARTERS']})[^\\\`]{4,}\\.\\s*)\``, 'g'), '$1')
      // fix hash literal glued to prose
      // e.g. define without`# = (define without `#`)
      .replace(/(without)`(#[^`)\]]*)/g, '$1 `$2`')
      // trailing orphan backtick pairs from table cell splits
      .replace(/`\s*`(?=\s|[.!?,;]|$)/g, '')
  );
}
/**
 * Repairs opening `"` tokens glued to the next word (`"limitedto` = `"limited" to`).
 *
 * @param text - Text to normalize quote tokens in.
 * @abstract
 * `"componentsyou'll` = `"components" you'll`
 */
function normalizeQuoteTokens(text: string): string {
  return text.replace(/"([a-z][a-z0-9'\u2019-]+)(?=[\s,.;:!?)}\]]|$)/g, (match, glued, offset, expression) => {
    if (isInsideMetaTag(expression, offset)) return match;
    // Check if the next character is a quote
    if (expression[offset + match.length] === '"') return match;
    // Check if the word is a contraction
    const contraction = glued.match(/^([a-z]{3,})(you(?:[''\u2019]|)?ll)$/i);
    // Check if the contraction is valid
    if (contraction) return `"${contraction.at(1)!}" ${contraction.at(2)!}`;
    // Check for single quote tokens
    if (/[''\u2018\u2019]/.test(glued)) return match;
    const afterToken = expression.slice(offset + 1 + glued.length);
    const nextWord = afterToken
      .trimStart()
      .match(/^([a-z]+)/)
      ?.at(1)
      ?.toLowerCase();
    const wordSplit = splitQuoteWord(glued, nextWord);
    if (!wordSplit) {
      const suffix =
        glued.match(/^([a-z]{4,})(mode|flag)$/i) ??
        glued.match(new RegExp(`^([a-z]{4,})(${dictionary['CODEBLINGS']})$`, 'i'));
      if (suffix) return `"${suffix.at(1)!}" ${suffix.at(2)!}`;
      return match;
    }
    // Check for long words followed by CODEBLINGS
    if (wordSplit.last.length >= 8 && nextWord && nextWord !== wordSplit.next) return match;
    return `"${wordSplit.last}" ${wordSplit.next}`;
  });
}
/**
 * Inserts a missing closing quote before prose continues after a multi-word phrase.
 *
 * @param text - Text to normalize quotes in.
 * @abstract
 * `"running in developmentcould cause` = `"running in development" could cause`
 */
function normalizeQuotes(text: string): string {
  return text.replace(/"([^"]+)/g, (match, inner: string, offset: number, expression: string) => {
    // Skip meta tag attribute quotes — the closing `"` of `[meta:title="..."]` must not be
    // treated as an unclosed opener (e.g. `]" Here's` = `]" Here's` contraction false repair).
    if (isInsideMetaTag(expression, offset) || /^\]/.test(inner)) return match;
    // Check for closing quote
    // e.g. `"running in developmentcould cause` = `"running in development" could cause`
    if (expression[offset + match.length] === '"') return match;
    // Check for contractions
    // e.g. `"running in developmentcould cause` = `"running in development" could cause`
    const words = inner.trim().split(/\s+/);
    if (words.length >= 2 && /^[a-z]{1,10}[''\u2019][a-z]{1,3}$/i.test(words.at(1)!)) {
      return `"${words.at(0)!}" ${words.slice(1).join(' ')}`;
    }
    // Check for single quote tokens
    if (/[''\u2018\u2019]/.test(inner)) return match;
    // Check for short words
    if (words.length < 2) return match;
    // Check for long words
    for (let iterator = 0; iterator < words.length - 1; iterator++) {
      const word = words[iterator]!;
      if (word.length < 12) continue;
      const splitCompound = splitQuoteWord(word, words[iterator + 1]);
      // Check if the split compound is not valid
      if (
        !splitCompound ||
        splitCompound.next === words[iterator + 1] ||
        words[iterator + 1]?.toLowerCase().startsWith(splitCompound.next.toLowerCase())
      ) {
        continue;
      }
      const prefix = words.slice(0, iterator).join(' ');
      const prefixPart = prefix ? `${prefix} ` : '';
      const suffix = words.slice(iterator + 1).join(' ');
      return `"${prefixPart}${splitCompound.last}" ${splitCompound.next} ${suffix}`;
    }
    return match;
  });
}
/**
 * Normalizes backtick (code) notations.
 *
 * @param text - Text to normalize backticks in.
 */
function normalizeBackticks(text: string): string {
  const output = text
    // fix unescape \" from JSON/SQL AST serialization
    .replace(/\\"/g, '"')
    // fix AST/link-stripping artifact: orphan empty pair immediately before a real span, must run
    // before empty-pair removal or parity-sensitive rules mispair later backticks
    // e.g. `` `code` = `code`
    .replace(/``\s*`([^`]+)`/g, '`$1`')
    // fix lone opening quote before the next word with no closing "
    // e.g. "structure we’re) with no closing "
    .replace(/"([a-z][a-z0-9-]{1,})\s+(?=[a-z])/g, (match, word: string, offset: number, expression: string) => {
      // Check if the previous character is a valid word character
      if (offset > 0 && /[a-zA-Z0-9]/.test(expression.at(offset - 1)!)) return match;
      // Check if the next part is a valid word
      if (expression.slice(offset + match.length).includes('"')) return match;
      // Check if the next part is a valid word
      if (/^\S+\s+\S+\s/.test(expression.slice(offset + 1))) return match;
      return `${word} `;
    })
    // fix broken inline-code / attribute fragments: `cta-type="button` `]` `.`
    // e.g. `cta-type="button` `]` `.` / `cta-type="button` `]` `.`
    .replace(/`([^`]*?)\\?"([^"\]]*?)\s*`\s*\]\s*`\s*\./g, '`$1$2.`')
    .replace(/`([^`]*?)\\?"([^"\]]*?)\s*`\s*\]\s*`\s*/g, '`$1$2` ')
    // fix orphan AST `]` backtick pairs left after partial component stripping
    // e.g. `]` `.` / `]` `.`
    .replace(/\s*`\s*\]\s*`\s*\./g, '.')
    .replace(/\s*`\s*\]\s*`\s*/g, ' ')
    // fix join orphan `: ` `value` openers (not adjacent table cells like `a` `b`)
    // e.g. `: ` `value` / `: ` `value`
    .replace(/:\s*`\s+`([^`]+)`/g, ': `$1`')
    // fix heading token duplicated verbatim into the body, both spans intact
    // collapse the redundant repeat to a single span before parity-sensitive rules pair the wrong backticks
    // e.g. `app.config.ts` `app.config.ts` is
    .replace(/(`[A-Za-z][\w.:/-]*`)\s+\1(?=\s|[.,;:)]|$)/g, '$1')
    // fix heading token duplicated into the body, second copy missing its opener
    // collapse the redundant repeat to a single span before the orphan/parity rules run
    // e.g. `app.config.ts` app.config.ts`is
    .replace(/`([a-z][\w.:-]+)`\s+\1`(?=[a-z])/gi, '`$1` ')
    // fix snake_case identifier with only a closing backtick glued to prose
    // restores backtick parity before span-cleaning pairs the wrong backticks together
    // e.g. `node_modules`directories`)
    .replace(/(?<!`)\b([a-z][\w]*(?:_[\w-]+)+)`(?=[a-z])/g, '`$1` ')
    // fix command-like script that lost its opening backtick before a Capitalized description
    // e.g. `docs:build`Builds
    // restores parity so span-cleaning doesn't pair this closing backtick with a later one
    .replace(/(?<![`\w])([a-z][\w-]*:[\w-]+)`(?=[A-Z][a-z])/g, '`$1`')
    // fix orphan backtick after punctuation before a real code span
    // e.g. `(e.g.,` `shallowRef`)
    .replace(/([,;])`\s+`(?=[a-z{('"\[])/gi, '$1 `')
    // fix orphan backtick right after a sentence period before a code span
    // e.g. `monorepo.` `cleanup:cache`)
    .replace(/\.`\s+`(?=[a-z{('"\[])/g, '. `')
    // fix comma/semicolon glued directly to a code span
    // e.g. `,`shallowRef`` = `, `shallowRef``
    .replace(/([,;])(`[a-z][^`\s]*`)/gi, '$1 $2')
    // fix `...` or `...` alternatives
    // e.g. `value="true` `]` ` or ` `value=true`)
    .replace(/`([^`]+)`\s+or\s+`([^`]+)`/gi, (_, firstToken: string, secondToken: string) => {
      const clean = (string: string) =>
        string
          .replace(/\\"/g, '"')
          .replace(/="([^"]+)$/g, '=$1')
          .replace(/\\?"([^"\]]*?)\]/g, '$1')
          .trim();
      return `${clean(firstToken)} or ${clean(secondToken)}`;
    })
    // fix orphan `` ` . ` `` pairs only - not sentence periods between code spans
    // e.g. `false`. `boolean`)
    .replace(/(?<![a-z0-9_\-/:.])`\s*\.\s*`/g, '.')
    // fix orphan `}` ` pairs only - not `}` `{` table type/default glue
    // e.g. `}` `{` table type/default glue
    .replace(/`\s*}\s*`(?!\{)/g, ' ')
    // fix the` `code` - orphan opener (not stopwords like to/from used between code spans)
    // e.g. `code` - orphan opener
    .replace(/(?<!`)(\b(?:[a-z]{2,}|[A-Z][a-z]+)\b)`\s+`(?=[a-z{('"\[])/gi, (match, word: string) => {
      // Check if the word is a valid span
      if (new RegExp(`^(${dictionary['CONJUNCTIONS']})$`, 'i').test(word)) return match;
      return `${word} \``;
    })
    // clean remaining inline code spans (partial attrs, stray \", trailing ])
    .replace(/`([^`]+)`/g, (_, inner: string) => {
      if (/^\s+$/.test(inner)) return ' ';
      let cleaned = sanitizeInlineCodeBody(
        inner
          .replace(/\\"/g, '"')
          .replace(/\\?"([^"\]]*?)\]/g, '$1')
          .replace(/="([^"]+)$/g, '=$1'),
      );
      // repair malformed quoted literals from AST/MDC typos (`'left]` / `'left` = `'left'`)
      if (/^'/.test(cleaned) && !/'$/.test(cleaned)) {
        cleaned = cleaned.replace(/^'([^']*?)\]$/, "'$1'").replace(/^'([^'|]+)$/, "'$1'");
      }
      // fix orphan trailing ] only - preserve MDC slot brackets and array types
      // e.g. `string[]`, `() => string[]`
      if (!/\[[^\]]*\]/.test(cleaned)) cleaned = cleaned.replace(/\]+\s*$/g, '');
      return cleaned ? `\`${cleaned}\`` : '';
    })
    // repair unclosed MDC slot brackets before a closing backtick
    // e.g. `:dl-renderer[shared-component`)
    .replace(/(`:[a-zA-Z][\w-]*\[[^`\]]+)(`)/g, (_m, slot: string, tick: string) =>
      slot.endsWith(']') ? `${slot}${tick}` : `${slot}]${tick}`,
    )
    // preserve arrow chains between inline code spans
    // e.g. `script` = `template`)
    .replace(/`\s*=\s*`/g, '` = `')
    .replace(/`\.`/g, '.')
    // drop empty `` pairs only when not starting a code word (allow `` ` code` openers)
    // e.g. `` ` code` openers
    .replace(/`\s*`(?!\s*[a-zA-Z{('"\[])/g, '')
    .replace(/(`[^`]+`)\s*\.+/g, '$1.')
    .replace(/\.{2,}/g, '.')
    // re-separate punctuation glued to a code span after span-clean (`,`shallowRef`` = `, `shallowRef``)
    .replace(/([,;])(`[a-z][^`\s]*`)/gi, '$1 $2')
    // repair orphan open-paren before JSDoc tags
    // e.g. ( @remarks`) = (`@remarks`)
    .replace(/\(\s*(`@[\w.]+`)\)/g, '($1)')
    .replace(/\(\s+@([\w.]+)`\)/g, '(`@$1`)')
    .replace(/\(\s+(`@[\w.]+`)/g, '($1')
    // collapse padding after open paren before inline code
    // e.g. `( `Option` = (`Option`)
    .replace(/\(\s+(?=`)/g, '(')
    // fix orphan closing braces leaked when MDC/JSON attribute openers are stripped
    // e.g. :}\s+ = . \s+
    .replace(/:\s*}\s+/g, '. ')
    .replace(/\s}\s+(?=[A-Z])/g, ' ')
    .replace(/\s}(?=\s*`[A-Z])/g, '')
    .replace(/\s}\s*$/g, '')
    .replace(/(?<!\()(?:,\s*){2,}/g, ', ')
    // comma-glued cells with paren + opener backtick
    // e.g. `a`,`b (`ident` = `a`, `b` (`ident`)
    .replace(/`([^`]+)`,\s*`(\w+)\s+\(`(\w+)`/g, '`$1`, `$2` (`$3`')
    // comma-glued cells with spaced paren trap
    // e.g. `a`,`b ( ident` = `a`, `b` (`ident`)
    .replace(/`([^`]+)`,\s*`(\w+)\s+\(\s*([a-zA-Z_$@][\w.$:@/-]*)`/g, '`$1`, `$2` (`$3`')
    // fix single span paren + opener backtick
    // e.g. `label (`ident` = `label` (`ident`)
    .replace(/`(\w+)\s+\(`(\w+)`/g, '`$1` (`$2`')
    .replace(/`([^\s(`]+)\s+\(\s*([a-zA-Z_$@][\w.$:@/-]*)`/g, '`$1` (`$2`')
    .replace(/\(\s*([a-zA-Z_$@][\w.$:@/-]*?)`\)/g, '(`$1`)')
    .replace(/\b([a-z][\w-]*):(`[^`]+`)/g, '$1: $2')
    .replace(/\(\s+(?=`)/g, '(')
    // fix straight `"` inside contractions from AST
    // e.g. `we"re` = `we're`)
    .replace(/\b([a-z]{1,4})"([a-z]{2,4})\b/gi, "$1'$2")
    // fix AST split `"conventi" on` / `"soluti" on`
    // e.g. `"conventi" on` / `"soluti" on` = `"convention` / `"solution`
    .replace(/"([a-z]{4,})"\s+(on|in|at|of)\b/gi, (match, head, tail, offset, expression) => {
      if (/^[A-Z]{2,}$/.test(head) || head.length >= 9 || isInsideOpenQuote(expression, offset)) return match;
      return `"${head}${tail}`;
    })
    // stray `"` leaked inside a word
    // e.g. `inde" xed` / `rest" rict` = `indexed` / `restrict`)
    .replace(/\b([a-z]{3,})"\s+([a-z]{2,4})\b/gi, (match, head, tail, offset, expression) => {
      if (offset > 0 && expression[offset - 1] === '"') return match;
      if (isInsideOpenQuote(expression, offset)) return match;
      return `${head}${tail}`;
    })
    .replace(
      /\b([a-z]{3,})"([a-z]{2,4})\b/gi,
      (match, head: string, tail: string, offset: number, expression: string) => {
        if (offset > 0 && expression[offset - 1] === '"') return match;
        if (isInsideOpenQuote(expression, offset)) return match;
        if (tail.length > 4) return match;
        // Check if the next part is a valid short word
        if (new RegExp(`^(${dictionary['SHORTS']})$`, 'i').test(tail)) return match;
        // Check if the next part is not followed by another quote
        if (/^[\s\S]{0,96}"/.test(expression.slice(offset + match.length))) return match;
        return `${head}${tail}`;
      },
    )
    // fix opening `"` glued to the preceding word
    // e.g. `entioning"how to deploy"` = `entioning "how to deploy"`)
    .replace(/([a-z]{2,})"((?:[a-z]+\s+)+[a-z]+)"/g, '$1 "$2"')
    // fix missing opening `"` before a spaced closing quote
    // e.g. `richest" means` = `"richest" means`)
    .replace(/(?<![\("])\b([a-z]{4,})"(\s+[a-z])/gi, (match, word, space, offset, expression) => {
      if (isInsideMetaTag(expression, offset)) return match;
      const tokenBefore = expression.slice(0, offset);
      const lastQuoteOpening = tokenBefore.lastIndexOf('"');
      // Check if the last quote opening is not followed by another quote
      if (lastQuoteOpening !== -1 && !tokenBefore.slice(lastQuoteOpening + 1).includes('"')) return match;
      return `"${word}"${space}`;
    })
    // fix closing `"` glued to the next word
    // e.g. `deploy"inside` / `limited"to` = `deploy" inside` / `limited" to`)
    .replace(
      /([a-z]{3,})"([a-z]{2,})/gi,
      (match, beforeToken: string, afterToken: string, offset: number, expression: string) => {
        if (isInsideMetaTag(expression, offset)) return match;
        // Check if the next part is a valid short word
        if (new RegExp(`^(${dictionary['SHORTS']})$`, 'i').test(afterToken)) return `${beforeToken}" ${afterToken}`;
        // Check if the next part is a valid word
        if (afterToken.length >= 4) return `${beforeToken}" ${afterToken}`;
        return match;
      },
    );
  return normalizeQuotes(normalizeQuoteTokens(output));
}
/**
 * Finds QA leaks of mangled `--` custom properties in prose and rehydrates them as `<code>` spans.
 *
 * @param text - Text to normalize mangled CSS in.
 */
function normalizeMangledCSS(text: string): string {
  return text
    .split(/(<code>[\s\S]*?<\/code>)/gi)
    .map((chunk) => {
      if (/^<code>/i.test(chunk)) return chunk;
      return chunk.replace(
        new RegExp(
          `\\b([a-z][\\w-]*)\\s+((?:(?:-\\s*-\\s*|-\\s+)[a-z0-9][\\w-]+\\s*)+)(?=\\s+[a-z][\\w-]*\\s+-\\s*-\\s*|\\s+(?:${dictionary['INLINE_PROSE_LEAKS']}|define|override)\\b|\\s*[.!]|$)`,
          'gi',
        ),
        (match, label: string, tail: string) => {
          if ((tail.match(/-\s*-\s*/g) || []).length < 2) return match;
          const repaired = sanitizeInlineCodeBody(`${label} ${tail}`);
          const cssProps = extractCSSProperties(repaired);
          if (!cssProps?.length) return match;
          return `${label} ${cssProps.map((cssProp) => `<code>${cssProp}</code>`).join(' ')}`;
        },
      );
    })
    .join('');
}
/** --------- CHECKERS --------- */
/**
 * Checks if a command is valid.
 *
 * @abstract
 * `lint:eslint` = true
 * `lint:eslint` = false
 */
function isCommand(command: string): boolean {
  if (/[A-Z.]/.test(command)) return false;
  if (/[:_]/.test(command)) return true;
  return new RegExp(`^(${dictionary['COMMANDS']})$`, 'i').test(command);
}
/**
 * Checks if the offset sits inside an unclosed `"` pair.
 *
 * @param expression - Expression to check.
 * @param offset - Offset to check.
 */
function isInsideOpenQuote(expression: string, offset: number): boolean {
  let quotes = 0;
  for (let i = 0; i < offset; i++) if (expression[i] === '"') quotes++;
  return quotes % 2 === 1;
}
/**
 * Returns whether `offset` sits inside an unclosed `[meta:...` marker.
 *
 * @param meta - Meta to check.
 * @param offset - Offset to check.
 * @abstract
 * `[meta:title="..."]` -> true
 * `[meta:title="..."]` -> false
 */
function isInsideMetaTag(meta: string, offset: number): boolean {
  const openMeta = meta.lastIndexOf('[meta:', offset);
  if (openMeta === -1) return false;
  return !meta.slice(openMeta, offset).includes(']');
}
/**
 * Whether inline code is CSS custom properties (not CLI tokens like `doclayer --help`).
 *
 * @param text - Sanitized inline code body.
 */
function isCSSCustomProperties(text: string): boolean {
  const parts = text.replace(/\s+/g, ' ').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 && parts.every((part) => /^--[a-z0-9][\w-]*$/i.test(part));
}
/** --------- SPLITTERS (REGULAR EXPRESSION HANDLERS) --------- */
/**
 * Splits a glued compound word into quoted phrase tail + following prose word.
 *
 * Walks left-to-right so the first SHORTS suffix is the longest one (`tagsinto` = tags+into).
 * Closed-class words and short stems are left intact (`what` must not become `wh`+`at`).
 *
 * @abstract
 * developmentcould = { last: 'development', next: 'could' }
 */
function splitQuoteWord(word: string, nextWord?: string): { last: string; next: string } | null {
  const shortWords = new RegExp(`^(${dictionary['SHORTS']})$`, 'i');
  // Closed-class words are already complete (`"what is"` must not become `"wh" at`)
  if (shortWords.test(word)) return null;
  // Iterate over the word from left to right, stopping at the second-to-last character
  for (let iterator = 1; iterator <= word.length - 2; iterator++) {
    const lastPart = word.slice(0, iterator);
    const nextPart = word.slice(iterator);
    // Check if the last part is a valid word and the next part is a valid short word
    if (!/^[A-Za-z]+$/.test(lastPart) || !/^[a-z]/.test(nextPart)) continue;
    // Quoted phrase tails are content words, not 1–3 letter stems (`wh`+`at`, `th`+`at`)
    if (lastPart.length < 4) continue;
    // Check if the next part is a valid short word
    if (!shortWords.test(nextPart)) continue;
    // Check if the next word starts with the next part
    if (nextWord && nextWord.toLowerCase().startsWith(nextPart.toLowerCase())) continue;
    // 2-letter SHORTS (`at`, `on`, `to`, `in`) are also common English endings;
    // only treat them as glued prose when the prefix is a substantial word.
    if (nextPart.length <= 2 && lastPart.length < 6) continue;
    // Don't break -tion / -sion / -xion (`convention` = `conventi`+`on`)
    if (nextPart.toLowerCase() === 'on' && /[tsx]i$/i.test(lastPart)) continue;
    // Closed-class prefixes are not quoted phrase tails (`with`+`out`)
    if (shortWords.test(lastPart)) continue;
    return { last: lastPart, next: nextPart };
  }
  // If no valid split is found, return null
  return null;
}
/**
 * Splits table-glued inline code spans into separate backtick notation.
 *
 * @abstract
 * `NumberRange<1, 10>`5` = `NumberRange<1, 10>` `5`
 * `50rem` no` = `50rem` no
 */
function splitCodeSpan(match: string, firstPart: string, secondPart: string): string {
  const head = firstPart.trim();
  const tail = secondPart.trim();
  if (!head || !tail || firstPart !== firstPart.trim()) return match;
  // fix comma-led span from closing-backtick false match
  // e.g. `DlLink`, and `DlCode`)
  if (/^,/.test(head)) return match;
  // fix sentence-ending period between spans, not table cell glue
  // e.g. `false`. `boolean`, `app.vue`. If ...)
  if (secondPart.startsWith('.') || head.startsWith(')') || tail.startsWith('=')) return match;
  if (/\s/.test(head)) {
    const lead = head.split(/\s+/)[0] ?? '';
    if (new RegExp(`^(${dictionary['SHORTS']})$`, 'i').test(lead) && !/^[A-Z{([<'"$]/.test(head)) return match;
  }
  // fix table header + type glue
  // e.g. required`Record) - leave for header/type regex above
  if (new RegExp(`^(${dictionary['CODEBLINGS']})$`, 'i').test(head)) return match;
  // fix prose between spans
  // e.g. (to, and, ...) - not a separate table cell
  if (new RegExp(`^(${dictionary['CONJUNCTIONS']})$`, 'i').test(tail)) return match;
  // fix prose between spans - not a table cell
  // e.g. `answerCount` local ... required` type)
  if (/\s/.test(tail) && !/^[{'"[(<$]|^[\d.]+/.test(tail.trim())) return match;
  // fix `01`, `02` list glue
  // e.g. - comma-led tail, not a separate cell
  if (/^,\s/.test(secondPart)) return match;
  // fix table "required" column
  // e.g. - drop stray closing backtick after plain word
  if (/^(no|yes)$/i.test(tail)) return `\`${head}\` ${tail}`;
  // Otherwise, return the code span
  return `\`${head}\` \`${tail}\``;
}
/**
 * Separates plain prose glued after an inline code span.
 *
 * @abstract
 * `total`value = `total` value
 */
function splitProseTail(match: string, code: string, prose: string): string {
  const cleanCode = code.trim();
  if (!cleanCode) return match;
  // Check if the code is a valid period or space
  // fix sentence period + next span
  // e.g. `false`. `boolean`) - not code glued to prose
  if (/^\.(\s|$)/.test(code) || /^[\s.]+$/.test(cleanCode)) return match;
  // Check if the code a valid comma-led tail
  if (/^,/.test(cleanCode)) return match;
  // Check if the code is a valid closing bracket or parenthesis
  // fix closing bracket/paren between two spans
  // e.g. `a`) `script`) - punctuation, not a code cell
  if (/^[)\]}]/.test(cleanCode)) return match;
  // Check if the code is a valid conjunction
  if (new RegExp(`^(${dictionary['CONJUNCTIONS']})$`, 'i').test(cleanCode)) return match;
  // Check if the prose is a valid yes or no
  if (/^(no|yes)$/i.test(prose)) return match;
  // Check if the prose is a valid PascalCase component name
  // fix PascalCase component names
  // e.g. `DlLink`for) - not type glue like `required`Record<...>`
  if (/^[A-Z][\w<>, [\]{}|':]+$/.test(prose) && /[<[\]|]/.test(prose)) return match;

  return `\`${cleanCode}\` ${prose}`;
}
/**
 * Splits a command into a command and a prose.
 *
 * @abstract
 * `lint:eslint`pipeline = `lint:eslint` pipeline
 * `lint eslint` = `lint` eslint
 */
function splitCommand(command: string): boolean {
  if (/[A-Z.]/.test(command)) return false;
  return /[:_]/.test(command) || isCommand(command);
}
/**
 * Inserts a space after sentence punctuation glued to the next word outside inline code spans.
 *
 * @param text - Text to split sentences in.
 * @abstract
 * (check other variants below).how to use = (check other variants below). how to use
 */
function splitSentences(text: string): string {
  return text
    .split(/(`[^`]*`)/g)
    .map((part) => {
      if (part.startsWith('`')) return part;
      return part.replace(/([.!?][)"'»""'’]*?)(?=[A-Za-z])/g, (match, punctuation, offset, expression) => {
        if (offset > 0 && /[a-z0-9_-]/i.test(expression[offset - 1]!)) return match;
        return `${punctuation} `;
      });
    })
    .join('');
}
/**
 * Splits raw text into separate phrases (one per authored line).
 *
 * @param text - Text to split.
 * @example
 * ```ts
 * splitPhrases('line one\nline two')
 * // results in: ['line one', 'line two']
 * ```
 */
export function splitPhrases(text: string): string[] {
  return repairNewLineChar(text.replace(/\r\n/g, '\n'), '\n')
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}
/**
 * Splits inline code spans that accidentally include full sentences.
 *
 * @param text - Text that uses `<code>` markup.
 * @abstract
 * `<code>DlLink</code>and` -> `<code>DlLink</code> and`
 * `<code>DlLink</code>for the` -> `<code>DlLink</code> for the`
 */
function splitBloatedInlineCode(text: string): string {
  let output = text;
  for (let pass = 0; pass < 3; pass++) {
    const next = output.replace(/<code>([^<]+)<\/code>/gi, (match, inner: string) => {
      const trimmed = sanitizeInlineCodeBody(inner);
      if (/\b(?:Define|override)\b/i.test(trimmed) && !/^--/.test(trimmed)) return trimmed;
      if (trimmed.length < 56) return `<code>${trimmed}</code>`;
      const splitAt = trimmed.search(
        /\s+(?=[A-Z][a-z]{2,}\s|[.!?]\s|\b(?:is|are|was|were|the|and|for|such|Markers|Use|Define|override)\b)/,
      );
      if (splitAt < 8 || splitAt > trimmed.length - 12) return match;
      const codePart = trimmed.slice(0, splitAt).trim();
      const prosePart = trimmed.slice(splitAt).trim();
      return `<code>${codePart}</code> ${prosePart}`;
    });
    if (next === output) break;
    output = next;
  }
  return output;
}
/**
 * Splits each `<code>` span into one tag per `--` custom property; unwraps obvious prose leaks.
 *
 * @param text - Text using `<code>` markup.
 */
function splitCodeSpans(text: string): string {
  return text.replace(/<code>([^<]*)<\/code>/gi, (_match, inner: string) => {
    const text = sanitizeInlineCodeBody(inner);
    const cssProps = extractCSSProperties(text);
    if (cssProps.length && isCSSCustomProperties(text)) {
      return cssProps.map((cssProp) => `<code>${cssProp}</code>`).join(' ');
    }
    // Return of the code spans are properly handled; potentially defined as prose leaks.
    if (!/^--/.test(text) && new RegExp(`^(${dictionary['INLINE_PROSE_LEAKS']})$`, 'i').test(text)) return text;
    return `<code>${text}</code>`;
  });
}
/** --------- CLEANERS --------- */
/**
 * Strips flattened `[meta:...]` index markers from content.
 *
 * @param text - Text that may contain meta markers.
 * @param config - Optional cleanup flags.
 * @param options.orphanQuote - Drop a stray opening `"` left after meta removal (bold AST leak).
 * @returns Text without meta markers.
 *
 * @abstract
 * stripMetaTags('[meta:title="Intro"] Hello') -> 'Hello'
 * stripMetaTags('[meta:title="Code of Conduct"]" We\'re committed', { orphanQuote: true }) -> 'We\'re committed'
 */
export function stripMetaTags(text: string, config?: { orphanQuote?: boolean }): string {
  let meta = false;
  const stripped = text.replace(META_TAG_PATTERN, () => {
    meta = true;
    return '';
  });
  if (config?.orphanQuote && meta) return stripped.replace(/^\s*"\s*/, '');
  return stripped;
}
/**
 * Removes AST `:code[...]` bracket leaks after quoted literals.
 *
 * @param text - Text to strip brackets from.
 * @abstract
 * `"system" ]` -> `"system"`
 * `"]` -> ``
 */
function stripBracketsArtifacts(text: string): string {
  return text
    .replace(/"([^"]*)"\s*\]/g, (match, inner: string, offset: number, expression: string) =>
      isInsideMetaTag(expression, offset) ? match : `"${inner}"`,
    )
    .replace(/(?<![A-Za-z0-9])"([^"\]]{2,})\]/g, (match, inner: string, offset: number, expression: string) =>
      isInsideMetaTag(expression, offset) ? match : inner,
    )
    .replace(/"\s*\]/g, (match, offset: number, expression: string) =>
      isInsideMetaTag(expression, offset) ? match : '',
    );
}
/**
 * Drops backticks that have no closing pair so greedy pairing does not swallow prose in `<code>`.
 *
 * @param text - Markdown or plain text that may contain unpaired backticks.
 */
function stripUnpairedBackticks(text: string): string {
  let result = '';
  for (let index = 0; index < text.length; index++) {
    if (text[index] !== '`') {
      result += text[index];
      continue;
    }
    const closeIndex = text.indexOf('`', index + 1);
    if (closeIndex === -1) continue;
    result += text.slice(index, closeIndex + 1);
    index = closeIndex;
  }
  return result;
}
/**
 * Repairs stray `n` characters that replaced line breaks in prompter AST text.
 *
 * @param text - Text to repair.
 * @param replacement - Text inserted in place of each `n`.
 */
function repairNewLineChar(text: string, replacement: string = ' '): string {
  return text
    .replace(/(?<=[0-9])n(?=where\b)/gi, replacement)
    .replace(/(?<=[a-z0-9])n(?=pnpm\b)/gi, replacement)
    .replace(/(?<=[a-z])n(?=copy\b)/gi, replacement);
}
/**
 * Removes literal `n` leftovers from stripped newlines outside inline code spans.
 *
 * @param text - Text to remove newline artifacts from.
 * @abstract
 * rules.nAdditionally = rules. Additionally
 * source.nnIt's = source. It's
 */
function removeNewlineArtifacts(text: string): string {
  return text
    .split(/(`[^`]*`)/g)
    .map((part) => {
      if (part.startsWith('`')) return part;

      let chunk = part
        // fix `.n` / `.nn` before sentence continuations
        .replace(/\.n+(?=\s*[A-Z''"])/g, '. ')
        // fix trailing `.n` at end of chunk
        .replace(/\.n+(?=\s*[."]?\s*$)/g, '.')
        // fix list markers after colon
        // e.g. `standards:n maintain`)
        .replace(/:n(?=\s+)/gi, ': ')
        // fix stray `n` before uppercase after whitespace
        // e.g. `Note nThese`)
        .replace(/(?<=\s)n(?=[A-Z''"])/g, ' ');
      chunk = repairNewLineChar(chunk, ' ');
      return (
        chunk
          // fix duplicate sentence periods, preserve ellipsis
          // e.g. `...`)
          .replace(/(?<!\.)\.\.(?!\.)/g, '.')
      );
    })
    .join('');
}
/**
 * Removes empty prose parentheses outside inline code spans. Preserves call/definition forms like `foo()` and `() =>`.
 *
 * @param text - Text to remove empty parentheses from.
 * @abstract
 * several `og` () tags = several `og` tags
 * conventions (,,), avoid = conventions, avoid
 */
function removeEmptyParentheses(text: string): string {
  return text
    .split(/(`[^`]*`)/g)
    .map((part) => {
      if (part.startsWith('`')) return part;

      return (
        part
          // fix AST comma-only parens with trailing list separator
          // e.g. ` (,,),` = `,`
          .replace(/\s+\(\s*(?:,\s*)+\)\s*,/g, ',')
          // fix AST comma-only parens
          // e.g. `(,,)` = space
          .replace(/(?<!\w)\(\s*(?:,\s*)+\)(?!\s*=>)/g, ' ')
          // fix empty prose parentheses
          // e.g. `()` = space
          .replace(/(?<!\w)\(\s*\)(?!\s*=>)/g, ' ')
      );
    })
    .join('');
}
/**
 * Returns one token per CSS custom property; splits glued internals like `--var--var` without requiring spaces.
 *
 * @param text - Normalized inline-code body text.
 */
function extractCSSProperties(text: string): string[] {
  return text
    .split(/(?=--[a-z0-9])/i)
    .map((part) => part.trim())
    .flatMap((part) => {
      if (!/^--/.test(part)) return [];
      const token = part.match(/^--[a-z0-9][\w-]*/i)?.[0];
      return token ? [token] : [];
    });
}
/**
 * Trims and repairs inline code bodies shared by {@link normalizeBackticks} and {@link postProcessor}.
 *
 * @param text - Raw inline code text (with or without surrounding backticks).
 */
function sanitizeInlineCodeBody(text: string): string {
  let cleanText = text
    .trim()
    .replace(/`+/g, ' ')
    .replace(/\s-\s-\s+/g, '--');
  for (let pass = 0; pass < 8; pass++) {
    const next = cleanText.replace(/(--[a-z0-9][\w-]*)\s+-\s+([\w-]+)/gi, '$1-$2');
    if (next === cleanText) break;
    cleanText = next;
  }
  cleanText = cleanText
    // space between glued custom properties without splitting CLI flags (`doclayer--help` stays one token)
    // e.g. `--a--b` = `--a --b`
    .replace(/([a-z0-9])--(?=--[a-z0-9])/gi, '$1 --')
    // space before `--` when tokenized after a word (CLI and paths)
    // e.g. `doclayer--help` = `doclayer --help`
    .replace(/([a-z0-9])--/gi, '$1 --')
    // drop row labels leaked ahead of mangled CSS chains (not `doclayer --help`)
    // e.g. `note - - dl-badge` = ` - - dl-badge` after earlier passes
    .replace(/^[a-z][\w-]*\s+(?=(?:-\s+-\s+|--(?:dl|ui|app)-))/i, '')
    // collapse space after a leading dot in filenames
    // e.g. `. navigation.yml` = `.navigation.yml`
    .replace(/\.\s+(?=[A-Za-z0-9_])/g, '.')
    // rejoin dotted identifiers split by the model
    // e.g. `app . config . ts` = `app.config.ts`
    .replace(/([A-Za-z0-9_])\s*\.\s*(?=[A-Za-z0-9_])/g, '$1.')
    // rejoin snake_case split across spaces
    // e.g. `node _ modules` = `node_modules`
    .replace(/\b([a-zA-Z][a-z0-9]*)\s*_\s*([a-zA-Z][a-z0-9]*)\b/g, '$1_$2')
    // drop orphan `_` glued to sentence punctuation (markdown emphasis leak)
    // e.g. `content._` = `content.` (period then underscore)
    .replace(/([.!?])_+(?=\s|$)/g, '$1')
    // drop orphan `_` before punctuation when spaced
    // e.g. `content _` + `.` = `content.`
    .replace(/([a-zA-Z0-9]+)\s*_\s*([.!?])/g, '$1$2')
    // collapse padding from earlier repairs
    .replace(/\s{2,}/g, ' ')
    .trim();
  const cssProps = extractCSSProperties(cleanText);
  if (cssProps.length && isCSSCustomProperties(cleanText)) return cssProps.join(' ');
  return cleanText;
}
/** --------- OTHER --------- */
/**
 * Applies a handler to text outside `<code>...</code>` so sentence punctuation rules do not rewrite
 * dotted identifiers inside inline code spans.
 *
 * @param text - Text that may contain `<code>` spans.
 * @param handler - Transformer for non-code chunks.
 */
function mapOutsideInlineCode(text: string, handler: (text: string) => string): string {
  return text
    .split(/(<code>[\s\S]*?<\/code>)/gi)
    .map((chunk) => (/^<code>/i.test(chunk) ? chunk : handler(chunk)))
    .join('');
}
/**
 * Inserts a sentence break before known starters/terms in prose.
 *
 * @param text - Prose chunk (must not include `<code>` interiors).
 */
function applySentenceBreaks(text: string): string {
  return (
    text
      // add period before common sentence starters
      // e.g. "That's Since" = "That's. Since"
      .replace(new RegExp(`([a-z])\\s+(${dictionary['STARTERS']})\\b`, 'g'), '$1. $2')
      // add period before common terms
      // e.g. "On the other hand" = ". On the other hand"
      .replace(new RegExp(`([a-z])\\s+(${dictionary['TERMS']})\\b`, 'g'), '$1. $2')
  );
}
/**
 * Hyphen normalization for prose only; preserves `--` CSS custom-property syntax inside `<code>`.
 *
 * @param text - Prose chunk without `<code>` markup.
 */
function applyProseUnderscoreRules(text: string): string {
  let output = text;
  for (let pass = 0; pass < 8; pass++) {
    const next = output
      // rejoin snake_case tokens split by the model (e.g. "node _ modules" = "node_modules")
      .replace(/\b([a-zA-Z][a-z0-9]*)\s*_\s*([a-zA-Z][a-z0-9]*)\b/g, '$1_$2')
      // drop orphan underscore glued after sentence punctuation (e.g. "content._" = "content.")
      .replace(/([.!?])_+(?=\s|$)/g, '$1')
      // drop orphan underscore before sentence punctuation when spaced
      .replace(/([a-zA-Z0-9]+)\s*_\s*([.!?])/g, '$1$2');
    if (next === output) break;
    output = next;
  }
  return output;
}
function applyProseHyphenRules(text: string): string {
  return applyProseUnderscoreRules(
    text
      // rejoin spaced double hyphens into CLI flags; skip CSS leaks like `info - - dl-badge`
      .replace(/\b([a-z0-9][\w-]*)\s+-\s+-\s+([a-z][a-z0-9]+)\b(?!-)/gi, '$1--$2')
      .replace(/([a-z0-9])--([a-z][a-z0-9]+)\b(?!-)/gi, '$1 --$2')
      // rejoin hyphenated words split by spaces
      // e.g. "nuxt - layer" = "nuxt-layer"
      .replace(/\b([a-z][a-z0-9._]*)\s*-\s*([a-z][a-z0-9._]*)\b/gi, '$1-$2')
      // collapse em-dash leftovers without breaking CSS `--` pairs
      .replace(/-{3,}/g, '-')
      .replace(new RegExp(`\\b([A-Za-z0-9]+)-(${dictionary['SHORTS']})\\b(?=\\s)`, 'gi'), '$1 - $2')
      .replace(new RegExp(`\\b(${dictionary['SHORTS']})-(?=[A-Z])`, 'g'), '$1 - '),
  );
}
