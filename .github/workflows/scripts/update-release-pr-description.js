import * as github from '@actions/github';
import { consola } from 'consola';

/**
 * Updates the changelog comment in a pull request.
 */
async function run() {
  // Get envs
  const token = process.env.GITHUB_TOKEN;
  const changelog = process.env.CHANGELOG;
  const prNumber = process.env.PR_NUMBER;
  const prTitle = process.env.PR_TITLE;
  // Initialize GH instance
  const kit = github.getOctokit(token);
  const context = github.context;
  // Update PR description with changelog
  await kit.rest.pulls.update({
    owner: context.repo.owner,
    repo: context.repo.repo,
    pull_number: prNumber,
    title: prTitle,
    body: `${changelog}`,
  });
}

run().catch((error) => {
  consola.error(error);
  process.exit(1);
});
