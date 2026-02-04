/**
 * Parses Obsidian wikilink formats and extracts structured data
 */

/**
 * Parses a single wikilink and returns its components
 * @param {string} wikilinkText - The text inside [[ ]], e.g., "Note|Alias" or "Note#Heading"
 * @returns {Object} - { target, alias, heading }
 */
function parseWikilink(wikilinkText) {
  let target = wikilinkText;
  let alias = null;
  let heading = null;

  if (wikilinkText.includes('|')) {
    const parts = wikilinkText.split('|');
    target = parts[0].trim();
    alias = parts[1].trim();
  }

  if (target.includes('#')) {
    const parts = target.split('#');
    target = parts[0].trim();
    heading = parts[1].trim();
  }

  return {
    target: target,
    alias: alias,
    heading: heading
  };
}

/**
 * Finds all wikilinks in a text string
 * @param {string} text - The text to search for wikilinks
 * @returns {Array} - Array of { original, target, alias, heading, startIndex, endIndex }
 */
function findWikilinks(text) {
  const wikilinks = [];
  const regex = /\[\[([^\]]+)\]\]/g;
  let match;

  while ((match = regex.exec(text)) !== null) {
    const original = match[0];
    const innerText = match[1];
    const parsed = parseWikilink(innerText);

    wikilinks.push({
      original: original,
      target: parsed.target,
      alias: parsed.alias,
      heading: parsed.heading,
      startIndex: match.index,
      endIndex: match.index + original.length
    });
  }

  return wikilinks;
}

/**
 * Gets the display text for a wikilink
 * @param {Object} wikilink - Parsed wikilink object
 * @returns {string} - The text to display (alias if present, otherwise target)
 */
function getDisplayText(wikilink) {
  if (wikilink.alias) {
    return wikilink.alias;
  }

  let displayText = wikilink.target;
  if (wikilink.heading) {
    displayText += '#' + wikilink.heading;
  }

  return displayText;
}

if (typeof window !== 'undefined') {
  window.WikilinkParser = {
    parseWikilink,
    findWikilinks,
    getDisplayText
  };
}
