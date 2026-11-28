import { stdin } from 'node:process';
import { consola } from 'consola';

/** Changelogen contributor line: `- Name (@user)` or `- Name <email>`. */
const CONTRIBUTOR_LINE = /^- (.+?)(?: \(@([\w-]+)\)| <([^>]+)>)$/;

/**
 * Reads all bytes from standard input.
 *
 * @example
 * changelogen ... | node format-changelog-contributors.js
 */
async function readStdin() {
  const chunks = [];
  for await (const chunk of stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}
/**
 * Resolves a commit author email to a GitHub username (same ungh lookup as changelogen).
 *
 * @param email - The email to resolve to a GitHub username.
 */
async function emailToHandle(email) {
  const noreply = email.match(/^(?:\d+\+)?([\w-]+)@users\.noreply\.github\.com$/i);
  if (noreply) return noreply.at(1);
  const { user } = await fetch(`https://ungh.cc/users/find/${encodeURIComponent(email)}`)
    .then((response) => response.json())
    .catch(() => ({ user: null }));
  return user?.username ?? null;
}

/**
 * Rewrites contributor emails / `(@user)` suffixes to linked `@user` mentions for PR bodies.
 */
async function run() {
  const input = await readStdin();
  const lines = await Promise.all(
    input.split('\n').map(async (line) => {
      const match = line.match(CONTRIBUTOR_LINE);
      if (!match) return line;
      const [, name, handleFromParens, email] = match;
      const handle = handleFromParens || (email ? await emailToHandle(email) : null);
      if (!handle) return `- ${name}`;
      return `- ${name} [@${handle}](https://github.com/${handle})`;
    }),
  );
  process.stdout.write(lines.join('\n'));
}
run().catch((error) => {
  consola.error(error);
  process.exit(1);
});
