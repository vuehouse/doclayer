import * as github from '@actions/github';
import { consola } from 'consola';

/**
 * Adds deployment preview URL.
 */
async function run() {
  // Get envs
  const token = process.env.GITHUB_TOKEN;
  const prNumber = process.env.PR_NUMBER;
  const deploymentUrl = process.env.DEPLOYMENT_URL;
  // Initialize GH instance
  const kit = github.getOctokit(token);
  const context = github.context;
  // Add deployment comment
  await kit.rest.issues.createComment({
    owner: context.repo.owner,
    repo: context.repo.repo,
    issue_number: prNumber,
    body: `### Vercel CLI 🚀\n\n---\n\n🧱 Module: \`@vuehouse/dl-vercel\`\n\n🔍 Commit: \`${context.sha}\`\n\n🌍 Preview URL: ${deploymentUrl}`,
  });
}

run().catch((error) => {
  consola.error(error);
  process.exit(1);
});
