/**
 * Detects if a GitHub repository contains an Obsidian vault
 */

const vaultCache = new Map();

/**
 * Gets a cache key for the current repository
 * @returns {string|null} - Cache key in format "owner/repo" or null
 */
function getCacheKey() {
  const repoInfo = window.UrlBuilder?.extractRepoInfo();
  if (!repoInfo) {
    return null;
  }
  return `${repoInfo.owner}/${repoInfo.repo}`;
}

/**
 * Checks if the current repository contains an Obsidian vault by looking for .obsidian folder
 * @returns {Promise<Object|null>} - { hasVault: boolean, obsidianPath: string } or null
 */
async function detectVault() {
  const cacheKey = getCacheKey();
  if (!cacheKey) {
    return { hasVault: false, obsidianPath: null };
  }

  if (vaultCache.has(cacheKey)) {
    return vaultCache.get(cacheKey);
  }

  const result = await detectVaultInDom();

  vaultCache.set(cacheKey, result);

  return result;
}

/**
 * Looks for .obsidian folder in the GitHub page DOM
 * @returns {Promise<Object>} - { hasVault: boolean, obsidianPath: string }
 */
async function detectVaultInDom() {
  const fileLinks = document.querySelectorAll('a[href*=".obsidian"]');
  if (fileLinks.length > 0) {
    const href = fileLinks[0].getAttribute('href');
    const match = href.match(/\/blob\/[^\/]+\/(.+\.obsidian)/);
    if (match) {
      return { hasVault: true, obsidianPath: match[1] };
    }
    return { hasVault: true, obsidianPath: '.obsidian' };
  }

  const fileRows = document.querySelectorAll('[role="row"]');
  for (const row of fileRows) {
    const text = row.textContent;
    if (text && text.includes('.obsidian')) {
      const link = row.querySelector('a[href*=".obsidian"]');
      if (link) {
        const href = link.getAttribute('href');
        const match = href.match(/\/tree\/[^\/]+\/(.+\.obsidian)/);
        if (match) {
          return { hasVault: true, obsidianPath: match[1] };
        }
      }
      return { hasVault: true, obsidianPath: '.obsidian' };
    }
  }

  const repoInfo = window.UrlBuilder?.extractRepoInfo();
  if (repoInfo) {
    const result = await checkObsidianPathExists(repoInfo);
    if (result.hasVault) {
      return result;
    }
  }

  return { hasVault: false, obsidianPath: null };
}

/**
 * Attempts to verify if .obsidian folder exists by checking the URL
 * @param {Object} repoInfo - Repository info from extractRepoInfo()
 * @returns {Promise<Object>} - { hasVault: boolean, obsidianPath: string }
 */
async function checkObsidianPathExists(repoInfo) {
  const { owner, repo, branch } = repoInfo;

  const pathsToTry = [
    '.obsidian',
    'docs/.obsidian',
    'vault/.obsidian',
    'notes/.obsidian'
  ];

  for (const path of pathsToTry) {
    const url = `https://github.com/${owner}/${repo}/tree/${branch}/${path}`;

    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (response.ok) {
        return { hasVault: true, obsidianPath: path };
      }
    } catch (err) {
      continue;
    }
  }

  return { hasVault: false, obsidianPath: null };
}

/**
 * Clears the vault detection cache
 */
function clearCache() {
  vaultCache.clear();
}

if (typeof window !== 'undefined') {
  window.VaultDetector = {
    detectVault,
    clearCache
  };
}
