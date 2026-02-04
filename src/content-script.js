/**
 * Main content script for Obsidian Links for GitHub extension
 * Detects Obsidian vaults on GitHub and converts wikilinks to clickable links
 */

(async function() {
  'use strict';

  // State
  let vaultInfo = null;
  let repoInfo = null;
  let isProcessing = false;
  let processTimeout = null;

  /**
   * Initialize the extension
   */
  async function initialize() {
    console.log('[Obsidian Links] Initializing extension');

    // Check if we're on a GitHub repository page
    repoInfo = UrlBuilder.extractRepoInfo();
    if (!repoInfo) {
      console.log('[Obsidian Links] Not on a GitHub repository page');
      return;
    }

    console.log('[Obsidian Links] Detected repository:', repoInfo);

    // Detect if this repository contains an Obsidian vault
    vaultInfo = await VaultDetector.detectVault();

    if (!vaultInfo || !vaultInfo.hasVault) {
      console.log('[Obsidian Links] No Obsidian vault detected in this repository');
      return;
    }

    console.log('[Obsidian Links] Obsidian vault detected at:', vaultInfo.obsidianPath);

    // Process existing content
    processPage();

    // Set up observer for dynamic content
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
      // Process rendered markdown
      processRenderedMarkdown();

      // Process code views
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
      // Skip if already processed
      if (container.hasAttribute('data-obsidian-processed')) {
        return;
      }

      processTextNodes(container);

      // Mark as processed
      container.setAttribute('data-obsidian-processed', 'true');
    });
  }

  /**
   * Process wikilinks in code view
   */
  function processCodeView() {
    // Check if we're viewing a markdown file in code view
    const fileName = getFileNameFromUrl();
    if (!fileName || !fileName.endsWith('.md')) {
      return;
    }

    const codeLines = document.querySelectorAll('.blob-code-inner, .js-file-line');

    codeLines.forEach(line => {
      // Skip if already processed
      if (line.hasAttribute('data-obsidian-processed')) {
        return;
      }

      processTextNodes(line);

      // Mark as processed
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
          // Skip if parent is already a link
          if (node.parentElement.tagName === 'A') {
            return NodeFilter.FILTER_REJECT;
          }
          // Only process if contains [[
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

    // Process nodes (we collect them first to avoid walker issues)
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

    // Build replacement HTML
    const fragment = document.createDocumentFragment();
    let lastIndex = 0;

    wikilinks.forEach(wikilink => {
      // Add text before the wikilink
      if (wikilink.startIndex > lastIndex) {
        const beforeText = text.substring(lastIndex, wikilink.startIndex);
        fragment.appendChild(document.createTextNode(beforeText));
      }

      // Create link element
      const link = createLinkElement(wikilink);
      fragment.appendChild(link);

      lastIndex = wikilink.endIndex;
    });

    // Add remaining text after last wikilink
    if (lastIndex < text.length) {
      const afterText = text.substring(lastIndex);
      fragment.appendChild(document.createTextNode(afterText));
    }

    // Replace the text node with the fragment
    textNode.parentNode.replaceChild(fragment, textNode);
  }

  /**
   * Create a clickable link element for a wikilink
   * @param {Object} wikilink - Parsed wikilink object
   * @returns {HTMLAnchorElement} - The link element
   */
  function createLinkElement(wikilink) {
    const link = document.createElement('a');

    // Build GitHub URL
    const vaultPath = UrlBuilder.getVaultPath(vaultInfo.obsidianPath);
    const url = UrlBuilder.buildGitHubUrl(wikilink, repoInfo, vaultPath);

    if (url) {
      link.href = url;
    } else {
      // Fallback if URL building fails
      link.href = '#';
    }

    // Set link text
    const displayText = WikilinkParser.getDisplayText(wikilink);
    link.textContent = displayText;

    // Add styling to make it look like a wikilink
    link.style.color = '#7c3aed'; // Purple color
    link.style.textDecoration = 'none';
    link.title = `Open ${wikilink.target}`;

    // Add class for easy identification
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
      // Debounce processing to avoid excessive calls
      clearTimeout(processTimeout);
      processTimeout = setTimeout(() => {
        processPage();
      }, 300);
    });

    // Observe the main content area for changes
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
    // Clear processed flags when navigating
    document.querySelectorAll('[data-obsidian-processed]').forEach(el => {
      el.removeAttribute('data-obsidian-processed');
    });

    // Re-initialize
    initialize();
  }

  // Listen for GitHub's soft navigation (SPA-style navigation)
  document.addEventListener('pjax:end', handleNavigation);
  document.addEventListener('turbo:load', handleNavigation);

  // Initialize on load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }

})();
