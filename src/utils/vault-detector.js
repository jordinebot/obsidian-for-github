/**
 * Detects if a GitHub repository contains an Obsidian vault
 */

// Cache for vault detection results (per repo)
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

  // Check cache first
  if (vaultCache.has(cacheKey)) {
    return vaultCache.get(cacheKey);
  }

  // Try to detect .obsidian folder in the DOM
  const result = await detectVaultInDom();

  // Cache the result
  vaultCache.set(cacheKey, result);

  return result;
}

/**
 * Looks for .obsidian folder in the GitHub page DOM
 * @returns {Promise<Object>} - { hasVault: boolean, obsidianPath: string }
 */
async function detectVaultInDom() {
  // Method 1: Check file tree on the left sidebar
  const fileLinks = document.querySelectorAll('a[href*=".obsidian"]');
  if (fileLinks.length > 0) {
    // Extract the path to .obsidian from the first link
    const href = fileLinks[0].getAttribute('href');
    const match = href.match(/\/blob\/[^\/]+\/(.+\.obsidian)/);
    if (match) {
      return { hasVault: true, obsidianPath: match[1] };
    }
    return { hasVault: true, obsidianPath: '.obsidian' };
  }

  // Method 2: Check the file list in the main content area
  const fileRows = document.querySelectorAll('[role="row"]');
  for (const row of fileRows) {
    const text = row.textContent;
    if (text && text.includes('.obsidian')) {
      // Found .obsidian folder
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

  // Method 3: Try to find any directory links and check if .obsidian exists
  // This is a fallback method - we'll try to fetch the .obsidian path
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

  // Try common locations for .obsidian folder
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
      // Fetch might fail due to CORS or other reasons, continue trying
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

// Export for use in content script
if (typeof window !== 'undefined') {
  window.VaultDetector = {
    detectVault,
    clearCache
  };
}
