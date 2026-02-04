/**
 * Builds and maintains an index of markdown files in the repository
 */

const fileIndexCache = new Map();

/**
 * Builds an index of all markdown files in the repository
 * @param {Object} repoInfo - Repository info from extractRepoInfo()
 * @param {string} vaultPath - Path to the vault root
 * @returns {Promise<Map>} - Map of filename (without .md) to full path
 */
async function buildFileIndex(repoInfo, vaultPath) {
  const cacheKey = `${repoInfo.owner}/${repoInfo.repo}`;

  if (fileIndexCache.has(cacheKey)) {
    return fileIndexCache.get(cacheKey);
  }

  const fileIndex = new Map();

  const files = await findMarkdownFiles(repoInfo);

  files.forEach(filePath => {
    const fileName = extractFileName(filePath);
    if (fileName) {
      if (!fileIndex.has(fileName)) {
        fileIndex.set(fileName, []);
      }
      fileIndex.get(fileName).push(filePath);
    }
  });

  fileIndexCache.set(cacheKey, fileIndex);
  return fileIndex;
}

/**
 * Finds all files using GitHub's API (not just markdown)
 * @param {Object} repoInfo - Repository info
 * @returns {Promise<Array>} - Array of file paths
 */
async function findMarkdownFiles(repoInfo) {
  const { owner, repo, branch } = repoInfo;
  const apiUrl = `https://api.github.com/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`;

  try {
    const headers = {
      'Accept': 'application/vnd.github.v3+json'
    };

    const storage = typeof browser !== 'undefined' ? browser.storage : chrome.storage;
    const settings = await storage.sync.get(['githubToken']);
    if (settings.githubToken) {
      headers['Authorization'] = `Bearer ${settings.githubToken}`;
    }

    const response = await fetch(apiUrl, { headers });

    if (!response.ok) {
      if (response.status === 401) {
        console.warn('[Obsidian Links] GitHub API authentication failed. Check your token in settings.');
      } else if (response.status === 404) {
        console.warn('[Obsidian Links] Repository not found or no access. For private repos, add a token in settings.');
      } else {
        console.warn('[Obsidian Links] GitHub API request failed:', response.status);
      }
      return [];
    }

    const data = await response.json();
    const files = [];

    if (data.tree) {
      data.tree.forEach(item => {
        if (item.type === 'blob') {
          files.push(item.path);
        }
      });
    }

    return files;
  } catch (err) {
    console.error('[Obsidian Links] Error fetching repository tree:', err);
    return [];
  }
}


/**
 * Extracts the filename without extension from a file path
 * @param {string} filePath - The file path
 * @returns {string} - The filename without extension
 */
function extractFileName(filePath) {
  const parts = filePath.split('/');
  const fileName = parts[parts.length - 1];
  return fileName.replace(/\.\w+$/, '');
}

/**
 * Adds appropriate extension to a target if it doesn't have one
 * @param {string} target - The target filename
 * @returns {string} - The target with appropriate extension
 */
function addExtensionIfNeeded(target) {
  const hasExtension = /\.\w+$/.test(target);
  return hasExtension ? target : target + '.md';
}

/**
 * Resolves a wikilink target to its full file path
 * @param {string} target - The wikilink target (e.g., "My Note" or "Folder/My Note")
 * @param {Map} fileIndex - The file index map
 * @param {string} vaultPath - The vault root path
 * @returns {string|null} - The resolved file path or null if not found
 */
function resolveFilePath(target, fileIndex, vaultPath) {
  if (target.includes('/')) {
    return addExtensionIfNeeded(target);
  }

  const targetWithoutExt = target.replace(/\.\w+$/, '');
  const possiblePaths = fileIndex.get(targetWithoutExt);

  if (!possiblePaths || possiblePaths.length === 0) {
    return vaultPath + addExtensionIfNeeded(target);
  }

  if (possiblePaths.length === 1) {
    return possiblePaths[0];
  }

  const vaultPaths = possiblePaths.filter(path => {
    if (vaultPath) {
      return path.startsWith(vaultPath);
    }
    return true;
  });

  if (vaultPaths.length > 0) {
    return vaultPaths[0];
  }

  return possiblePaths[0];
}

/**
 * Clears the file index cache
 */
function clearCache() {
  fileIndexCache.clear();
}

if (typeof window !== 'undefined') {
  window.FileIndexer = {
    buildFileIndex,
    resolveFilePath,
    clearCache
  };
}
