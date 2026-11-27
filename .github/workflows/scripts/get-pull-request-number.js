import * as core from '@actions/core';
import * as github from '@actions/github';
import { consola } from 'consola';

/**
 * Gets the pull request number and title for/from the current branch.
 */
async function run() {
  // Get envs
  const token = process.env.GITHUB_TOKEN;
  // Initialize GH instance
  const kit = github.getOctokit(token);
  const context = github.context;
  // Get pull requests
  const { data: pulls } = await kit.rest.pulls.list({
    owner: context.repo.owner,
    repo: context.repo.repo,
    head: `${context.repo.owner}:${context.ref.replace('refs/heads/', '')}`,
    state: 'open',
  });
  // If there are pull requests, set the output with PR number and title
  if (pulls.length > 0) {
    const [pr] = pulls;
    core.setOutput('pr', pr.number);
    core.setOutput('prTitle', pr.title);
  }
}

run().catch((error) => {
  consola.error(error);
  process.exit(1);
});
