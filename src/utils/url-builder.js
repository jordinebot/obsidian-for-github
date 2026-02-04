/**
 * Builds GitHub URLs from wikilinks
 */

/**
 * Extracts repository information from the current GitHub URL
 * @returns {Object|null} - { owner, repo, branch, currentPath } or null if not on a GitHub repo page
 */
function extractRepoInfo() {
  const url = window.location.pathname;

  const match = url.match(/^\/([^\/]+)\/([^\/]+)(?:\/(?:blob|tree)\/([^\/]+)(?:\/(.*))?)?/);

  if (!match) {
    return null;
  }

  const owner = match[1];
  const repo = match[2];
  const branch = match[3] || 'main';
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
 * @returns {string} - The file path with appropriate extension
 */
function targetToFilePath(target) {
  let filePath = target;

  const hasExtension = /\.\w+$/.test(filePath);

  if (!hasExtension) {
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
 * @param {Map} fileIndex - Optional file index for resolving file paths
 * @returns {string|null} - The GitHub URL or null if repo info is missing
 */
function buildGitHubUrl(wikilink, repoInfo, vaultPath = '', fileIndex = null) {
  if (!repoInfo) {
    return null;
  }

  const { owner, repo, branch } = repoInfo;

  let filePath;

  if (fileIndex && window.FileIndexer) {
    filePath = window.FileIndexer.resolveFilePath(wikilink.target, fileIndex, vaultPath);
  } else {
    filePath = targetToFilePath(wikilink.target);
    if (vaultPath && !filePath.startsWith(vaultPath)) {
      filePath = vaultPath + filePath;
    }
  }

  let url = `https://github.com/${owner}/${repo}/blob/${branch}/${filePath}`;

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

  const vaultPath = obsidianPath.replace(/\.obsidian\/?$/, '');
  return vaultPath;
}

if (typeof window !== 'undefined') {
  window.UrlBuilder = {
    extractRepoInfo,
    targetToFilePath,
    headingToSlug,
    buildGitHubUrl,
    getVaultPath
  };
}
