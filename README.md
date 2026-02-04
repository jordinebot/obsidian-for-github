# Obsidian Links for GitHub

A browser extension that converts Obsidian wikilinks into clickable links when viewing GitHub repositories containing Obsidian vaults.

## Features

- **Auto-detection**: Automatically detects Obsidian vaults by looking for `.obsidian` folders
- **Wikilink support**: Converts various wikilink formats into clickable GitHub URLs
  - `[[Note]]` - basic links
  - `[[Note|Alias]]` - links with custom display text
  - `[[Note#Heading]]` - links to specific headings
  - `[[Folder/Note]]` - nested notes in subfolders
  - `[[Note#Heading|Alias]]` - combinations of the above
- **Works everywhere**: Processes both rendered markdown views and raw code views
- **Dynamic updates**: Handles GitHub's dynamic content loading
- **Cross-browser**: Compatible with Chrome, Edge, and Firefox

## Installation

### Chrome / Edge

1. Download or clone this repository
2. Open Chrome/Edge and navigate to `chrome://extensions` (or `edge://extensions`)
3. Enable "Developer mode" using the toggle in the top right
4. Click "Load unpacked"
5. Select the `obsidian-links-for-github` folder
6. The extension is now installed!

### Firefox

1. Download or clone this repository
2. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on"
4. Navigate to the `obsidian-links-for-github` folder and select the `manifest.json` file
5. The extension is now installed!

**Note**: In Firefox, temporary add-ons are removed when you close the browser. For permanent installation, you would need to sign the extension through Mozilla.

## Usage

1. Navigate to any GitHub repository that contains an Obsidian vault (must have a `.obsidian` folder)
2. Open any markdown file or view rendered markdown
3. Wikilinks will automatically be converted to clickable links
4. Click on any wikilink to navigate to the referenced file

### Example

If you have a markdown file with content like:

```markdown
Check out [[My Other Note]] for more information.
You can also read about [[Concepts/Important Topic|this topic]].
See the section on [[Guide#Installation]] for setup instructions.
```

The extension will convert these into clickable links that navigate to:
- `My Other Note.md`
- `Concepts/Important Topic.md`
- `Guide.md#installation`

## How It Works

1. **Vault Detection**: The extension scans the repository's file tree for a `.obsidian` folder
2. **Content Processing**: When a vault is detected, it processes both:
   - Rendered markdown in GitHub's preview (`.markdown-body`)
   - Raw markdown in code view (`.blob-code-inner`)
3. **Wikilink Parsing**: Finds all wikilinks using regex and parses their components
4. **URL Building**: Converts wikilinks to proper GitHub blob URLs
5. **DOM Injection**: Replaces wikilink text with clickable `<a>` elements

## Development

### Project Structure

```
obsidian-links-for-github/
├── manifest.json                 # Extension manifest
├── src/
│   ├── content-script.js        # Main content script
│   └── utils/
│       ├── wikilink-parser.js   # Wikilink parsing logic
│       ├── url-builder.js       # GitHub URL construction
│       └── vault-detector.js    # Obsidian vault detection
├── icons/                        # Extension icons
└── README.md
```

### Adding Icons

The extension requires icons in PNG format:
- `icons/icon16.png` - 16x16 pixels
- `icons/icon48.png` - 48x48 pixels
- `icons/icon128.png` - 128x128 pixels

You can create simple placeholder icons or design custom ones for your Obsidian vault.

### Testing

To test the extension:

1. Create a test GitHub repository with an Obsidian vault:
   ```bash
   mkdir test-vault
   cd test-vault
   mkdir .obsidian
   echo '# Test\nCheck out [[Another Note]]' > Test.md
   echo '# Another Note\nThis is another note' > 'Another Note.md'
   git init && git add . && git commit -m "Initial commit"
   ```

2. Push to GitHub and view the files

3. The wikilink `[[Another Note]]` should be converted to a clickable link

### Debugging

- Open the browser console (F12) to see debug logs
- Look for messages starting with `[Obsidian Links]`
- Check if vault detection is working: "Obsidian vault detected at: ..."
- Check if processing is running: "Observer set up for dynamic content"

## Known Limitations

- Only works on public GitHub repositories (or ones you have access to)
- Requires the `.obsidian` folder to be committed to the repository
- Link resolution assumes all links are relative to the vault root
- Heading slugs follow GitHub's heading anchor format
- Images (`![[image.png]]`) are not yet supported

## Future Enhancements

- Support for embedded images `![[image.png]]`
- Link validation (check if target file exists)
- Visual indicators for broken links
- Support for block references `[[note^block-id]]`
- Custom styling options
- Settings page for configuration

## License

MIT License - feel free to use and modify as needed!

## Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## Acknowledgments

Built for Obsidian users who want seamless integration between their vaults and GitHub repositories.
