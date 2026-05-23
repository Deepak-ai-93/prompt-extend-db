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
      
      <div class="template-row" style="margin-bottom: 12px;">
        <label style="font-size: 10px; margin-bottom: 2px;">Templates</label>
        <select id="st-template-select" style="width: 100%; padding: 6px; border-radius: 4px; border: 1px solid #e2e8f0; font-size: 12px; background: #f8fafc;">
          <option value="">-- Choose a Template --</option>
          <option value="marketing">Marketing Strategist</option>
          <option value="coding">Code Assistant</option>
          <option value="writing">Content Writer</option>
          <option value="social">Social Media Post (Img)</option>
          <option value="banner">Website Banner (Img)</option>
          <option value="website">Website Hero Image (Img)</option>
          <option value="portrait">Realistic Portrait (Img)</option>
          <option value="landscape">Sci-Fi Landscape (Img)</option>
        </select>
      </div>

      <div class="translate-row">
        <label class="switch-container">
          <input type="checkbox" id="st-translate">
          <span class="slider"></span>
        </label>
        <span style="font-size: 12px;">Auto-Translate to English</span>
      </div>

      <div id="st-text" class="tab-content active">
        <div class="input-group"><label>Role</label><input id="st-role" placeholder="e.g., Expert AI"></div>
        <div class="input-group"><label>Context</label><textarea id="st-context" placeholder="e.g., Research task"></textarea></div>
        <div class="input-group"><label>Task</label><textarea id="st-task" placeholder="e.g., Analyze this data"></textarea></div>
        <div class="input-group"><label>Format</label><input id="st-format" placeholder="e.g., Summary"></div>
        <div class="input-group"><label>Tone</label><input id="st-tone" placeholder="e.g., Academic"></div>
      </div>

      <div id="st-image" class="tab-content">
        <div class="input-group"><label>Subject</label><textarea id="st-img-subject"></textarea></div>
        <div class="input-group"><label>Style</label><input id="st-img-style"></div>
        <div class="input-group"><label>Composition</label><input id="st-img-composition"></div>
        <div class="input-group"><label>Lighting</label><input id="st-img-lighting"></div>
        <div class="input-group"><label>Quality</label><input id="st-img-quality"></div>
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

  const quickTrigger = document.createElement('div');
  quickTrigger.className = 'field-quick-trigger';
  quickTrigger.style.display = 'none';
  quickTrigger.innerHTML = `<img src="${chrome.runtime.getURL('icon.svg')}">`;
  shadow.appendChild(quickTrigger);

  document.body.appendChild(container);

  // Logic
  const textFields = ['st-role', 'st-context', 'st-task', 'st-format', 'st-tone'];
  const imageFields = ['st-img-subject', 'st-img-style', 'st-img-composition', 'st-img-lighting', 'st-img-quality'];
  const allFields = [...textFields, ...imageFields];

  const templates = {
    marketing: { 'st-role': 'Senior Marketing Strategist', 'st-context': 'I run a SaaS startup for developers.', 'st-task': 'Create a 30-day growth strategy.', 'st-format': 'Table format.', 'st-tone': 'Professional and concise.' },
    coding: { 'st-role': 'Expert Software Engineer', 'st-context': 'I am building a React application.', 'st-task': 'Refactor this component for better performance.', 'st-format': 'Code blocks with comments.', 'st-tone': 'Technical and explanatory.' },
    writing: { 'st-role': 'Professional Content Writer', 'st-context': 'I need a blog post for my tech blog.', 'st-task': 'Write a 1000-word article about AI trends.', 'st-format': 'Markdown.', 'st-tone': 'Informative and conversational.' },
    social: { 'st-img-subject': 'A vibrant and energetic scene showing diverse people collaborating in a modern tech office', 'st-img-style': 'Vivid digital photography, saturated colors, modern aesthetic', 'st-img-composition': 'Eye-level, dynamic angles, lifestyle photography', 'st-img-lighting': 'Bright natural light, warm highlights', 'st-img-quality': 'Highly detailed, optimized for Instagram, sharp focus' },
    banner: { 'st-img-subject': 'An abstract minimalist background with soft flowing shapes and plenty of empty space', 'st-img-style': 'Vector illustration, clean lines, corporate blue palette', 'st-img-composition': 'Wide aspect ratio, copy space on the right, panoramic', 'st-img-lighting': 'Soft diffused lighting, subtle gradients', 'st-img-quality': '4k resolution, clean and crisp, professional' },
    website: { 'st-img-subject': 'A high-end modern laptop on a clean wooden desk with a small plant', 'st-img-style': 'Minimalist product photography, Apple aesthetic', 'st-img-composition': 'Top-down view, centered, clean margins', 'st-img-lighting': 'Soft window light, natural shadows', 'st-img-quality': 'Masterpiece, studio quality, ultra-detailed textures' },
    portrait: { 'st-img-subject': 'A weathered fisherman with deep wrinkles and kind eyes', 'st-img-style': 'Hyper-realistic photography, 85mm lens', 'st-img-composition': 'Close-up portrait, shallow depth of field', 'st-img-lighting': 'Dramatic Rembrandt lighting, high contrast', 'st-img-quality': '8k, ultra-sharp focus, skin textures' },
    landscape: { 'st-img-subject': 'A sprawling sci-fi city with floating gardens and neon towers', 'st-img-style': 'Digital concept art, synthwave aesthetic', 'st-img-composition': 'Bird\'s eye view, epic scale', 'st-img-lighting': 'Twilight, vibrant neon glow, volumetric fog', 'st-img-quality': 'Highly detailed, masterpiece, clean lines' }
  };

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

  // Template select logic
  shadow.getElementById('st-template-select').onchange = (e) => {
    const selected = templates[e.target.value];
    if (selected) {
      const isImage = ['social', 'banner', 'website', 'portrait', 'landscape'].includes(e.target.value);
      shadow.querySelectorAll('.tab-btn')[isImage ? 1 : 0].click();
      Object.keys(selected).forEach(id => {
        const el = shadow.getElementById(id);
        if (el) {
          el.value = selected[id];
          chrome.storage.local.set({ [id]: selected[id] });
        }
      });
    }
  };

  // Sync and save
  allFields.forEach(id => {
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

  // In-Field Quick Trigger Logic
  const updateQuickTrigger = () => {
    const selectors = ['#prompt-textarea', 'div[contenteditable="true"]', 'div.ql-editor', 'textarea[aria-label="Enter a prompt here"]', 'textarea'];
    let activeTarget = null;

    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      for (const el of elements) {
        if (el.offsetWidth > 0 || el.offsetHeight > 0) {
          activeTarget = el;
          break;
        }
      }
      if (activeTarget) break;
    }

    if (activeTarget) {
      const rect = activeTarget.getBoundingClientRect();
      quickTrigger.style.display = 'flex';
      // Position slightly inside the top-right corner of the actual visible area
      quickTrigger.style.top = `${window.scrollY + rect.top + 8}px`;
      quickTrigger.style.left = `${window.scrollX + rect.right - 40}px`;
    } else {
      quickTrigger.style.display = 'none';
    }
  };

  quickTrigger.onclick = () => sidebar.classList.add('open');

  // Watch for focus and scroll
  window.addEventListener('focusin', updateQuickTrigger);
  window.addEventListener('scroll', updateQuickTrigger);
  window.addEventListener('resize', updateQuickTrigger);
  setInterval(updateQuickTrigger, 1000); // Poll for dynamic changes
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
