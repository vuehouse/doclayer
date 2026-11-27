/**
 * Updates the dependencies of the docs app when a new commit is pushed to the repository.
 */
function readPackage(pkg) {
  // Check if the package is a docs app
  if (pkg.name?.includes('docs') && process.env.COMMIT_HASH) {
    // Replace the version of @vuehouse/dl-* with a specific URL (pkg.pr.new)
    pkg.dependencies = Object.entries(pkg.dependencies || {}).reduce((acc, [key, value]) => {
      if (/^@vuehouse\/dl(?!-search)/.test(key) && value === 'workspace:*') {
        acc[key] = `https://pkg.pr.new/vuehouse/doclayer/${key}@${process.env.COMMIT_HASH}`;
      }
      return acc;
    }, pkg.dependencies || {});
    // Log the final packages object
    console.log('Updated dependencies for docs app:', pkg.dependencies);
  }
  // Return final package object
  return pkg;
}

// Export pnpm edit module
module.exports = {
  hooks: {
    readPackage,
  },
};
