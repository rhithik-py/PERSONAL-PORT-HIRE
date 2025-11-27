/* script.js
Filename: script.js
Instructions:
- Save this file alongside index.html and styles.css (or tool.css if your HTML references that).
- This script implements:
  - Password gate (stored in localStorage as base64 using btoa; default "admin123")
  - Tools stored in localStorage under "tools_data" as an array [{id,name,url,type,visible},...]
  - Search/filter by name or type
  - Show/hide toggle per tool (updates `visible`)
  - Add tool form with minimal URL validation
  - Change password (requires current + new)
  - Create file generator (html/css/js) that downloads a minimal template
- This is client-only, single-user, and uses btoa for demo hashing (NOT secure for production).
*/

/* ======= Configuration & Helpers ======= */
const LS_PW_KEY = 'tools_password';   // stores base64 of password via btoa()
const LS_TOOLS_KEY = 'tools_data';
const DEFAULT_PASSWORD = '2006';

// Minimal URL check (requires http:// or https://). Adjust if you want auto-prepend.
const URL_REGEX = /^https?:\/\/\S+$/i;

// Utility: friendly id
const makeId = () => `t_${Date.now().toString(36)}_${Math.floor(Math.random()*9000+1000)}`;

// Safe getter for localStorage JSON
function lsGetJSON(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch (e) {
    console.error('lsGetJSON error', e);
    return fallback;
  }
}
function lsSetJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

/* ======= Initial setup ======= */
document.addEventListener('DOMContentLoaded', () => {
  cacheEls();
  bindEvents();
  ensureDefaults();
  updateUIStateLocked(true); // show pw gate initially
});

/* ======= Cache DOM elements ======= */
let el = {};
function cacheEls() {
  el.pwGate = document.getElementById('pw-gate');
  el.pwInput = document.getElementById('pw-input');
  el.pwSubmit = document.getElementById('pw-submit');
  el.pwMessage = document.getElementById('pw-message');
  el.pwReset = document.getElementById('pw-reset-local');

  el.toolsUI = document.getElementById('tools-ui');
  el.searchBox = document.getElementById('search-box');
  el.logoutBtn = document.getElementById('btn-logout');

  el.toolsTbody = document.getElementById('tools-tbody');
  el.showOnlyVisibleBtn = document.getElementById('btn-show-only-visible');

  el.changePwForm = document.getElementById('change-pw-form');
  el.currentPw = document.getElementById('current-pw');
  el.newPw = document.getElementById('new-pw');
  el.changePwMsg = document.getElementById('change-pw-msg');

  el.addToolForm = document.getElementById('add-tool-form');
  el.toolName = document.getElementById('tool-name');
  el.toolUrl = document.getElementById('tool-url');
  el.toolType = document.getElementById('tool-type');
  el.addToolMsg = document.getElementById('add-tool-msg');
  el.clearToolsBtn = document.getElementById('btn-clear-tools');

  el.createFileForm = document.getElementById('create-file-form');
  el.fileType = document.getElementById('file-type');
  el.fileName = document.getElementById('file-name');
}

/* ======= Ensure initial localStorage defaults ======= */
function ensureDefaults() {
  // Set default password hashed if not present
  if (!localStorage.getItem(LS_PW_KEY)) {
    localStorage.setItem(LS_PW_KEY, btoa(DEFAULT_PASSWORD));
  }

  // Seed sample tools if none
  const tools = lsGetJSON(LS_TOOLS_KEY, null);
  if (!Array.isArray(tools)) {
    const sample = [
      { id: makeId(), name: 'Example: Google', url: 'https://www.google.com', type: 'web', visible: true },
      { id: makeId(), name: 'Example: MDN', url: 'https://developer.mozilla.org', type: 'web', visible: true },
    ];
    lsSetJSON(LS_TOOLS_KEY, sample);
  }
}

/* ======= Event bindings ======= */
function bindEvents() {
  // Password gate
  el.pwSubmit.addEventListener('click', tryUnlock);
  el.pwInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
  el.pwReset.addEventListener('click', resetPasswordToDefault);

  // Logout / lock
  el.logoutBtn.addEventListener('click', () => updateUIStateLocked(true));

  // Search
  el.searchBox.addEventListener('input', renderToolsTable);

  // Show only visible toggle
  el.showOnlyVisibleBtn.addEventListener('click', () => {
    const active = el.showOnlyVisibleBtn.classList.toggle('active');
    el.showOnlyVisibleBtn.textContent = active ? 'Only visible: ON' : 'Only visible';
    renderToolsTable();
  });

  // Change password form
  el.changePwForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleChangePassword();
  });

  // Add tool
  el.addToolForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleAddTool();
  });
  el.clearToolsBtn.addEventListener('click', handleClearTools);

  // Create file
  el.createFileForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleCreateFile();
  });
}

/* ======= Password logic ======= */
function getStoredHash() {
  return localStorage.getItem(LS_PW_KEY);
}

function tryUnlock() {
  const attempt = el.pwInput.value || '';
  el.pwMessage.textContent = '';
  if (!attempt) {
    el.pwMessage.textContent = 'Please enter the password.';
    return;
  }
  const hashed = btoa(attempt);
  if (hashed === getStoredHash()) {
    // success
    el.pwInput.value = '';
    updateUIStateLocked(false);
    renderToolsTable();
    // focus the search input for convenience
    setTimeout(() => el.searchBox.focus(), 150);
  } else {
    el.pwMessage.textContent = 'Incorrect password.';
    // small shake effect (class toggled)
    el.pwGate.classList.remove('shake');
    void el.pwGate.offsetWidth;
    el.pwGate.classList.add('shake');
  }
}

function resetPasswordToDefault() {
  if (!confirm('Reset stored password to default (admin123)?')) return;
  localStorage.setItem(LS_PW_KEY, btoa(DEFAULT_PASSWORD));
  alert('Password reset to default ("admin123"). Use that to unlock.');
}

/* Lock/unlock UI display */
function updateUIStateLocked(lock = true) {
  if (lock) {
    // show gate
    el.pwGate.classList.remove('hidden');
    el.pwGate.setAttribute('aria-hidden', 'false');
    el.toolsUI.classList.add('hidden');
    el.toolsUI.setAttribute('aria-hidden', 'true');
  } else {
    el.pwGate.classList.add('hidden');
    el.pwGate.setAttribute('aria-hidden', 'true');
    el.toolsUI.classList.remove('hidden');
    el.toolsUI.setAttribute('aria-hidden', 'false');
  }
}

/* ======= Tools management ======= */
function getTools() {
  return lsGetJSON(LS_TOOLS_KEY, []);
}
function saveTools(arr) {
  lsSetJSON(LS_TOOLS_KEY, arr);
}

/* Render tools table based on search + visibility toggle */
function renderToolsTable() {
  const tools = getTools();
  const filter = (el.searchBox.value || '').trim().toLowerCase();
  const onlyVisible = el.showOnlyVisibleBtn.classList.contains('active');

  // Clear
  el.toolsTbody.innerHTML = '';

  // Filter tools
  const filtered = tools.filter(t => {
    if (onlyVisible && !t.visible) return false;
    if (!filter) return true;
    return (t.name || '').toLowerCase().includes(filter) || (t.type || '').toLowerCase().includes(filter);
  });

  if (filtered.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="5" class="muted small">No tools found.</td>`;
    el.toolsTbody.appendChild(tr);
    return;
  }

  for (const t of filtered) {
    const tr = document.createElement('tr');
    tr.dataset.id = t.id;

    // Create cells
    const tdName = document.createElement('td');
    tdName.innerHTML = `<div class="tool-name">${escapeHtml(t.name)}</div><div class="tool-row-meta tool-type">${escapeHtml(t.type)}</div>`;

    const tdType = document.createElement('td');
    tdType.textContent = t.type;

    const tdLink = document.createElement('td');
    const a = document.createElement('a');
    a.className = 'tool-link';
    a.href = t.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = t.url;
    tdLink.appendChild(a);

    const tdVisible = document.createElement('td');
    // build toggle
    const toggleId = `vis_${t.id}`;
    tdVisible.innerHTML = `
      <label class="toggle" title="Toggle visibility">
        <input type="checkbox" id="${toggleId}" ${t.visible ? 'checked' : ''}>
        <span class="switch"><span class="knob"></span></span>
      </label>
    `;

    // Actions (edit/remove)
    const tdActions = document.createElement('td');
    tdActions.innerHTML = `
      <div class="row">
        <button class="action-btn" data-act="open">Open</button>
        <button class="action-btn" data-act="remove">Remove</button>
      </div>
    `;

    // Append cells
    tr.appendChild(tdName);
    tr.appendChild(tdType);
    tr.appendChild(tdLink);
    tr.appendChild(tdVisible);
    tr.appendChild(tdActions);

    // Event listeners: toggle, open, remove
    const checkbox = tdVisible.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => {
      toggleToolVisibility(t.id, checkbox.checked);
    });

    tdActions.querySelector('[data-act="open"]').addEventListener('click', () => {
      window.open(t.url, '_blank', 'noopener');
    });
    tdActions.querySelector('[data-act="remove"]').addEventListener('click', () => {
      if (!confirm(`Remove tool "${t.name}"? This cannot be undone.`)) return;
      removeTool(t.id);
    });

    el.toolsTbody.appendChild(tr);
  }
}

/* Toggle visibility */
function toggleToolVisibility(id, visible) {
  const tools = getTools();
  const idx = tools.findIndex(x => x.id === id);
  if (idx === -1) return;
  tools[idx].visible = !!visible;
  saveTools(tools);
  renderToolsTable();
}

/* Remove tool */
function removeTool(id) {
  const tools = getTools().filter(x => x.id !== id);
  saveTools(tools);
  renderToolsTable();
}

/* ======= Add tool handling ======= */
function handleAddTool() {
  el.addToolMsg.textContent = '';
  const name = (el.toolName.value || '').trim();
  const url = (el.toolUrl.value || '').trim();
  const type = (el.toolType.value || '').trim();

  if (!name || !url || !type) {
    el.addToolMsg.textContent = 'Please fill all fields.';
    return;
  }
  if (!URL_REGEX.test(url)) {
    el.addToolMsg.textContent = 'Please enter a valid URL starting with http:// or https://';
    return;
  }

  const tools = getTools();
  const newTool = { id: makeId(), name, url, type, visible: true };
  tools.unshift(newTool); // newest first
  saveTools(tools);

  el.toolName.value = '';
  el.toolUrl.value = '';
  el.toolType.value = '';
  el.addToolMsg.textContent = 'Tool added.';
  setTimeout(() => el.addToolMsg.textContent = '', 2000);
  renderToolsTable();
}

/* Clear all tools (local only) */
function handleClearTools() {
  if (!confirm('Clear ALL tools stored locally? This will remove every tool and cannot be undone.')) return;
  localStorage.removeItem(LS_TOOLS_KEY);
  ensureDefaults();
  renderToolsTable();
}

/* ======= Change password handling ======= */
function handleChangePassword() {
  el.changePwMsg.textContent = '';
  const cur = (el.currentPw.value || '').trim();
  const nw = (el.newPw.value || '').trim();
  if (!cur || !nw) {
    el.changePwMsg.textContent = 'Please provide current and new password.';
    return;
  }
  if (btoa(cur) !== getStoredHash()) {
    el.changePwMsg.textContent = 'Current password is incorrect.';
    return;
  }
  // Update stored hash
  localStorage.setItem(LS_PW_KEY, btoa(nw));
  el.currentPw.value = '';
  el.newPw.value = '';
  el.changePwMsg.textContent = 'Password changed.';
  setTimeout(() => el.changePwMsg.textContent = '', 2500);
}

/* ======= Create file generator ======= */
function handleCreateFile() {
  const type = el.fileType.value;
  const fnameRaw = (el.fileName.value || '').trim();
  if (!fnameRaw) {
    alert('Please provide a filename (without extension).');
    return;
  }
  // sanitize filename (allow letters, numbers, -, _, .)
  const safeName = fnameRaw.replace(/[^a-zA-Z0-9_\-\.]/g, '_').replace(/^\.+/, '');
  const ext = type === 'html' ? 'html' : type === 'css' ? 'css' : 'js';
  const fullName = `${safeName}.${ext}`;
  let content = '';

  if (type === 'html') {
    content = `<!doctype html>
<!-- ${fullName} - generated by Tools UI -->
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(safeName)}</title>
  <link rel="stylesheet" href="${safeName}.css">
</head>
<body>
  <h1>${escapeHtml(safeName)}</h1>
  <script src="${safeName}.js" defer></script>
</body>
</html>`;
  } else if (type === 'css') {
    content = `/* ${fullName} - generated by Tools UI */
:root{
  --accent:#3b82f6;
}
body{
  font-family: system-ui, -apple-system, "Segoe UI", Roboto, Arial;
}
`;
  } else {
    // js
    content = `// ${fullName} - generated by Tools UI
document.addEventListener('DOMContentLoaded', ()=> {
  console.log('Script "${safeName}.js" loaded.');
});
`;
  }

  downloadFile(fullName, content);
  // clear filename after generation (optional)
  el.fileName.value = '';
}

/* Trigger browser download */
function downloadFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ======= Utilities ======= */
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* ======= Extra: small CSS animation class for shake (applied via JS) ======= */
/* This style is added dynamically to the page for the shake effect so users don't need to edit CSS. */
(function addShakeStyle(){
  const css = `.shake .card { animation: tools_shake 320ms ease; }
@keyframes tools_shake {
  0% { transform: translateX(0); }
  25% { transform: translateX(-6px); }
  50% { transform: translateX(6px); }
  75% { transform: translateX(-4px); }
  100% { transform: translateX(0); }
}`;
  const s = document.createElement('style');
  s.appendChild(document.createTextNode(css));
  document.head.appendChild(s);
})();
