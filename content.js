// Content script for AI Prompt Engineer Sidebar
(function() {
  if (window.promptBuilderInjected) return;
  window.promptBuilderInjected = true;

  const container = document.createElement('div');
  const shadow = container.attachShadow({ mode: 'open' });

  // Inject Styles
  const styleLink = document.createElement('link');
  styleLink.rel = 'stylesheet';
  styleLink.href = chrome.runtime.getURL('sidebar.css');
  shadow.appendChild(styleLink);

  const sidebar = document.createElement('div');
  sidebar.className = 'prompt-sidebar-container';
  sidebar.innerHTML = `
    <div class="sidebar-header">
      <h2>AI Prompt Formula</h2>
      <button class="close-btn">&times;</button>
    </div>
    <div class="sidebar-content">
      <div class="tabs">
        <button class="tab-btn active" data-tab="st-text">Text</button>
        <button class="tab-btn" data-tab="st-image">Image</button>
      </div>
      
      <div class="translate-row">
        <label class="switch-container">
          <input type="checkbox" id="st-translate">
          <span class="slider"></span>
        </label>
        <span style="font-size: 12px;">Auto-Translate to English</span>
      </div>

      <div id="st-text" class="tab-content active">
        <div class="input-group"><label>Role</label><div class="input-wrapper"><input id="st-role" placeholder="e.g., Expert AI"><button class="voice-btn" data-target="st-role">🎤</button></div></div>
        <div class="input-group"><label>Context</label><div class="input-wrapper"><textarea id="st-context" placeholder="e.g., Research task"></textarea><button class="voice-btn" data-target="st-context">🎤</button></div></div>
        <div class="input-group"><label>Task</label><div class="input-wrapper"><textarea id="st-task" placeholder="e.g., Analyze this data"></textarea><button class="voice-btn" data-target="st-task">🎤</button></div></div>
        <div class="input-group"><label>Format</label><div class="input-wrapper"><input id="st-format" placeholder="e.g., Summary"><button class="voice-btn" data-target="st-format">🎤</button></div></div>
        <div class="input-group"><label>Tone</label><div class="input-wrapper"><input id="st-tone" placeholder="e.g., Academic"><button class="voice-btn" data-target="st-tone">🎤</button></div></div>
      </div>

      <div id="st-image" class="tab-content">
        <div class="input-group"><label>Subject</label><div class="input-wrapper"><textarea id="st-img-subject"></textarea><button class="voice-btn" data-target="st-img-subject">🎤</button></div></div>
        <div class="input-group"><label>Style</label><div class="input-wrapper"><input id="st-img-style"></input><button class="voice-btn" data-target="st-img-style">🎤</button></div></div>
        <div class="input-group"><label>Composition</label><div class="input-wrapper"><input id="st-img-composition"></input><button class="voice-btn" data-target="st-img-composition">🎤</button></div></div>
        <div class="input-group"><label>Lighting</label><div class="input-wrapper"><input id="st-img-lighting"></input><button class="voice-btn" data-target="st-img-lighting">🎤</button></div></div>
        <div class="input-group"><label>Quality</label><div class="input-wrapper"><input id="st-img-quality"></input><button class="voice-btn" data-target="st-img-quality">🎤</button></div></div>
      </div>
      
      <div id="st-status" class="status-msg"></div>
    </div>
    <footer>
      <button id="st-insert-btn" class="primary-btn">Insert into Chat</button>
    </footer>
  `;

  const toggle = document.createElement('div');
  toggle.className = 'floating-toggle';
  toggle.innerHTML = `<img src="${chrome.runtime.getURL('icon.svg')}">`;
  
  shadow.appendChild(sidebar);
  shadow.appendChild(toggle);
  document.body.appendChild(container);

  // Logic
  const fields = ['st-role', 'st-context', 'st-task', 'st-format', 'st-tone', 'st-img-subject', 'st-img-style', 'st-img-composition', 'st-img-lighting', 'st-img-quality'];
  
  toggle.onclick = () => sidebar.classList.toggle('open');
  shadow.querySelector('.close-btn').onclick = () => sidebar.classList.remove('open');

  // Tab switching
  shadow.querySelectorAll('.tab-btn').forEach(btn => {
    btn.onclick = () => {
      shadow.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      shadow.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      shadow.getElementById(btn.dataset.tab).classList.add('active');
    };
  });

  // Sync and save
  fields.forEach(id => {
    const el = shadow.getElementById(id);
    chrome.storage.local.get([id], (r) => { if (r[id]) el.value = r[id]; });
    el.oninput = () => chrome.storage.local.set({ [id]: el.value });
  });

  const translateText = async (text) => {
    if (!text || !shadow.getElementById('st-translate').checked) return text;
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
      const response = await fetch(url);
      const data = await response.json();
      return data[0].map(item => item[0]).join('');
    } catch (e) { return text; }
  };

  const insertPrompt = async () => {
    const activeTab = shadow.querySelector('.tab-btn.active').dataset.tab;
    const translate = shadow.getElementById('st-translate').checked;
    let prompt = '';

    if (activeTab === 'st-text') {
      const getF = async (id, label) => {
        const val = shadow.getElementById(id).value;
        if (!val) return '';
        if (translate) {
          const eng = await translateText(val);
          return `${label}:\n${eng} (Original: ${val})\n\n`;
        }
        return `${label}:\n${val}\n\n`;
      };
      prompt = (await getF('st-role', 'ROLE')) + (await getF('st-context', 'CONTEXT')) + (await getF('st-task', 'TASK')) + (await getF('st-format', 'OUTPUT FORMAT')) + (await getF('st-tone', 'TONE'));
    } else {
      const f = async (id) => {
        const v = shadow.getElementById(id).value;
        if (!v) return null;
        return translate ? await translateText(v) : v;
      };
      const p = await Promise.all([f('st-img-subject'), f('st-img-style'), f('st-img-composition'), f('st-img-lighting'), f('st-img-quality')]);
      prompt = p.filter(x => x).join(', ');
    }

    const success = doInsertion(prompt.trim());
    shadow.getElementById('st-status').textContent = success ? 'Inserted!' : 'Could not find textarea';
    setTimeout(() => { shadow.getElementById('st-status').textContent = ''; }, 2000);
  };

  shadow.getElementById('st-insert-btn').onclick = insertPrompt;

  // Voice Logic
  shadow.querySelectorAll('.voice-btn').forEach(btn => {
    btn.onclick = () => {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRecognition) {
        shadow.getElementById('st-status').textContent = 'Voice not supported';
        return;
      }
      
      const recognition = new SpeechRecognition();
      recognition.lang = navigator.language;
      recognition.start();
      btn.classList.add('recording');
      
      recognition.onresult = (e) => {
        const val = e.results[0][0].transcript;
        const target = shadow.getElementById(btn.dataset.target);
        target.value = val;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      };
      
      recognition.onerror = (e) => {
        console.error('Speech recognition error', e.error);
        shadow.getElementById('st-status').textContent = 'Voice error: ' + e.error;
      };
      
      recognition.onend = () => {
        btn.classList.remove('recording');
      };
    };
  });
})();

// Reusable insertion logic
function doInsertion(text) {
  const selectors = [
    '#prompt-textarea', 
    'div[contenteditable="true"]', 
    'div.ql-editor', 
    'textarea[aria-label="Enter a prompt here"]', 
    '.ql-editor', 
    'textarea', 
    '[role="textbox"]'
  ];
  let target = null;
  for (const selector of selectors) {
    const elements = document.querySelectorAll(selector);
    for (const el of elements) {
      if (el.offsetWidth > 0 || el.offsetHeight > 0) { target = el; break; }
    }
    if (target) break;
  }

  if (target) {
    target.focus();
    try {
      if (target.isContentEditable) {
        document.execCommand('insertText', false, text);
      } else {
        target.value = text;
      }
    } catch (e) {
      if (target.tagName === 'TEXTAREA') target.value = text;
      else target.innerText = text;
    }
    ['input', 'change', 'blur'].forEach(t => target.dispatchEvent(new Event(t, { bubbles: true })));
    return true;
  }
  return false;
}

// Restore listener for popup-to-content communication
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'insertPrompt') {
    const success = doInsertion(request.text);
    sendResponse({ success: success });
  }
  return true;
});
