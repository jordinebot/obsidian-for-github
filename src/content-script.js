/**
 * Main content script for Obsidian Links for GitHub extension
 * Detects Obsidian vaults on GitHub and converts wikilinks to clickable links
 */

(async function() {
  'use strict';

  let vaultInfo = null;
  let repoInfo = null;
  let fileIndex = null;
  let isProcessing = false;
  let processTimeout = null;

  /**
   * Initialize the extension
   */
  async function initialize() {
    console.info('[Obsidian Links] Initializing extension');

    repoInfo = UrlBuilder.extractRepoInfo();
    if (!repoInfo) {
      console.info('[Obsidian Links] Not on a GitHub repository page');
      return;
    }

    console.info('[Obsidian Links] Detected repository:', repoInfo);

    vaultInfo = await VaultDetector.detectVault();

    if (!vaultInfo || !vaultInfo.hasVault) {
      console.info('[Obsidian Links] No Obsidian vault detected in this repository');
      return;
    }

    console.info('[Obsidian Links] Obsidian vault detected at:', vaultInfo.obsidianPath);

    const vaultPath = UrlBuilder.getVaultPath(vaultInfo.obsidianPath);
    fileIndex = await FileIndexer.buildFileIndex(repoInfo, vaultPath);
    console.info('[Obsidian Links] Built file index with', fileIndex.size, 'unique filenames');

    processPage();

    setupObserver();
  }

  /**
   * Process all wikilinks on the current page
   */
  function processPage() {
    if (isProcessing) {
      return;
    }

    isProcessing = true;

    try {
      processRenderedMarkdown();

      processCodeView();
    } finally {
      isProcessing = false;
    }
  }

  /**
   * Process wikilinks in rendered markdown views
   */
  function processRenderedMarkdown() {
    const markdownBodies = document.querySelectorAll('.markdown-body');

    markdownBodies.forEach(container => {
      if (container.hasAttribute('data-obsidian-processed')) {
        return;
      }

      processTextNodes(container);

      container.setAttribute('data-obsidian-processed', 'true');
    });
  }

  /**
   * Process wikilinks in code view
   */
  function processCodeView() {
    const fileName = getFileNameFromUrl();
    if (!fileName || !fileName.endsWith('.md')) {
      return;
    }

    const codeLines = document.querySelectorAll('.blob-code-inner, .js-file-line');

    codeLines.forEach(line => {
      if (line.hasAttribute('data-obsidian-processed')) {
        return;
      }

      processTextNodes(line);

      line.setAttribute('data-obsidian-processed', 'true');
    });
  }

  /**
   * Process text nodes in a container to find and replace wikilinks
   * @param {Element} container - The container element to process
   */
  function processTextNodes(container) {
    const walker = document.createTreeWalker(
      container,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: function(node) {
          if (node.parentElement.tagName === 'A') {
            return NodeFilter.FILTER_REJECT;
          }
          if (node.textContent.includes('[[')) {
            return NodeFilter.FILTER_ACCEPT;
          }
          return NodeFilter.FILTER_REJECT;
        }
      }
    );

    const nodesToProcess = [];
    let node;
    while (node = walker.nextNode()) {
      nodesToProcess.push(node);
    }

    nodesToProcess.forEach(textNode => {
      replaceWikilinksInTextNode(textNode);
    });
  }

  /**
   * Replace wikilinks in a text node with clickable links
   * @param {Text} textNode - The text node to process
   */
  function replaceWikilinksInTextNode(textNode) {
    const text = textNode.textContent;
    const wikilinks = WikilinkParser.findWikilinks(text);

    if (wikilinks.length === 0) {
      return;
    }

    const fragment = document.createDocumentFragment();
    let lastIndex = 0;

    wikilinks.forEach(wikilink => {
      if (wikilink.startIndex > lastIndex) {
        const beforeText = text.substring(lastIndex, wikilink.startIndex);
        fragment.appendChild(document.createTextNode(beforeText));
      }

      const link = createLinkElement(wikilink);
      fragment.appendChild(link);

      lastIndex = wikilink.endIndex;
    });

    if (lastIndex < text.length) {
      const afterText = text.substring(lastIndex);
      fragment.appendChild(document.createTextNode(afterText));
    }

    textNode.parentNode.replaceChild(fragment, textNode);
  }

  /**
   * Create a clickable link element for a wikilink
   * @param {Object} wikilink - Parsed wikilink object
   * @returns {HTMLAnchorElement} - The link element
   */
  function createLinkElement(wikilink) {
    const link = document.createElement('a');

    const vaultPath = UrlBuilder.getVaultPath(vaultInfo.obsidianPath);
    const url = UrlBuilder.buildGitHubUrl(wikilink, repoInfo, vaultPath, fileIndex);

    if (url) {
      link.href = url;
    } else {
      link.href = '#';
    }

    const displayText = WikilinkParser.getDisplayText(wikilink);
    link.textContent = displayText;

    link.style.color = '#7c3aed';
    link.style.textDecoration = 'none';
    link.title = `Open ${wikilink.target}`;

    link.classList.add('obsidian-wikilink');

    return link;
  }

  /**
   * Get the current file name from the URL
   * @returns {string|null} - The file name or null
   */
  function getFileNameFromUrl() {
    const url = window.location.pathname;
    const match = url.match(/\/blob\/[^\/]+\/(.+)/);
    if (match) {
      const path = match[1];
      const parts = path.split('/');
      return parts[parts.length - 1];
    }
    return null;
  }

  /**
   * Set up MutationObserver to handle dynamic content loading
   */
  function setupObserver() {
    const observer = new MutationObserver(mutations => {
      clearTimeout(processTimeout);
      processTimeout = setTimeout(() => {
        processPage();
      }, 300);
    });

    const targetNode = document.body;
    observer.observe(targetNode, {
      childList: true,
      subtree: true
    });

    console.log('[Obsidian Links] Observer set up for dynamic content');
  }

  /**
   * Handle navigation changes (for GitHub's SPA behavior)
   */
  function handleNavigation() {
    document.querySelectorAll('[data-obsidian-processed]').forEach(el => {
      el.removeAttribute('data-obsidian-processed');
    });

    initialize();
  }

  document.addEventListener('pjax:end', handleNavigation);
  document.addEventListener('turbo:load', handleNavigation);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

})();
