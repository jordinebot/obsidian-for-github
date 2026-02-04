/**
 * Builds GitHub URLs from wikilinks
 */

/**
 * Extracts repository information from the current GitHub URL
 * @returns {Object|null} - { owner, repo, branch, currentPath } or null if not on a GitHub repo page
 */
function extractRepoInfo() {
  const url = window.location.pathname;

  // GitHub URL pattern: /owner/repo[/blob|tree/branch/path...]
  const match = url.match(/^\/([^\/]+)\/([^\/]+)(?:\/(?:blob|tree)\/([^\/]+)(?:\/(.*))?)?/);

  if (!match) {
    return null;
  }

  const owner = match[1];
  const repo = match[2];
  const branch = match[3] || 'main'; // Default to 'main' if not specified
  const currentPath = match[4] || '';

  return {
    owner,
    repo,
    branch,
    currentPath
  };
}

/**
 * Converts a wikilink target to a file path
 * @param {string} target - The wikilink target (e.g., "Note" or "Folder/Note")
 * @returns {string} - The file path with .md extension
 */
function targetToFilePath(target) {
  let filePath = target;

  // Add .md extension if not present
  if (!filePath.endsWith('.md')) {
    filePath += '.md';
  }

  return filePath;
}

/**
 * Converts a heading to a GitHub heading slug
 * @param {string} heading - The heading text
 * @returns {string} - The slugified heading for GitHub URLs
 */
function headingToSlug(heading) {
  return heading
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '');
}

/**
 * Builds a GitHub URL from a wikilink
 * @param {Object} wikilink - Parsed wikilink object { target, heading }
 * @param {Object} repoInfo - Repository info from extractRepoInfo()
 * @param {string} vaultPath - Path to the vault root (relative to repo root, e.g., "" or "vault/")
 * @returns {string|null} - The GitHub URL or null if repo info is missing
 */
function buildGitHubUrl(wikilink, repoInfo, vaultPath = '') {
  if (!repoInfo) {
    return null;
  }

  const { owner, repo, branch, currentPath } = repoInfo;

  // Convert target to file path
  let filePath = targetToFilePath(wikilink.target);

  // Handle relative paths
  // If the target contains a slash, it's a path relative to vault root
  // Otherwise, we might need to resolve it relative to current file
  if (!wikilink.target.includes('/') && currentPath) {
    // Check if current path is in a subdirectory
    const currentDir = currentPath.substring(0, currentPath.lastIndexOf('/'));
    if (currentDir && vaultPath) {
      // For now, assume all links are relative to vault root
      // More sophisticated resolution could search for the file
      filePath = vaultPath + filePath;
    } else if (vaultPath) {
      filePath = vaultPath + filePath;
    }
  } else if (vaultPath) {
    filePath = vaultPath + filePath;
  }

  // Build the base URL
  let url = `https://github.com/${owner}/${repo}/blob/${branch}/${filePath}`;

  // Add heading anchor if present
  if (wikilink.heading) {
    const slug = headingToSlug(wikilink.heading);
    url += '#' + slug;
  }

  return url;
}

/**
 * Resolves the vault path within the repository
 * This would typically be the directory containing the .obsidian folder
 * @param {string} obsidianPath - Path to .obsidian folder (e.g., "docs/.obsidian")
 * @returns {string} - The vault root path (e.g., "docs/")
 */
function getVaultPath(obsidianPath) {
  if (!obsidianPath) {
    return '';
  }

  // Remove .obsidian from the path to get the vault root
  const vaultPath = obsidianPath.replace(/\.obsidian\/?$/, '');
  return vaultPath;
}

// Export for use in content script
if (typeof window !== 'undefined') {
  window.UrlBuilder = {
    extractRepoInfo,
    targetToFilePath,
    headingToSlug,
    buildGitHubUrl,
    getVaultPath
  };
}
