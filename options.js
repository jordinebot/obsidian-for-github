/**
 * Options page script for managing GitHub token
 */

const storage = typeof browser !== 'undefined' ? browser.storage : chrome.storage;

const tokenInput = document.getElementById('github-token');
const saveButton = document.getElementById('save-button');
const clearButton = document.getElementById('clear-button');
const statusDiv = document.getElementById('status');

function showStatus(message, isError = false) {
  statusDiv.textContent = message;
  statusDiv.className = `status ${isError ? 'error' : 'success'}`;
  statusDiv.style.display = 'block';

  setTimeout(() => {
    statusDiv.style.display = 'none';
  }, 3000);
}

async function loadSettings() {
  try {
    const result = await storage.sync.get(['githubToken']);
    if (result.githubToken) {
      tokenInput.value = result.githubToken;
    }
  } catch (err) {
    console.error('Failed to load settings:', err);
  }
}

async function saveSettings() {
  const token = tokenInput.value.trim();

  if (!token) {
    showStatus('Token cannot be empty. Use "Clear Token" to remove it.', true);
    return;
  }

  if (!token.startsWith('ghp_') && !token.startsWith('github_pat_')) {
    showStatus('Invalid token format. GitHub tokens start with "ghp_" or "github_pat_"', true);
    return;
  }

  try {
    await storage.sync.set({ githubToken: token });
    showStatus('Settings saved successfully!');
  } catch (err) {
    console.error('Failed to save settings:', err);
    showStatus(`Failed to save settings: ${err.message}`, true);
  }
}

async function clearSettings() {
  try {
    await storage.sync.remove(['githubToken']);
    tokenInput.value = '';
    showStatus('Token cleared successfully!');
  } catch (err) {
    console.error('Failed to clear settings:', err);
    showStatus(`Failed to clear token: ${err.message}`, true);
  }
}

saveButton.addEventListener('click', saveSettings);
clearButton.addEventListener('click', clearSettings);

tokenInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    saveSettings();
  }
});

loadSettings();
