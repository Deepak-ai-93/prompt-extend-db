document.addEventListener('DOMContentLoaded', () => {
  const textFields = ['role', 'context', 'task', 'format', 'tone'];
  const imageFields = ['img-subject', 'img-style', 'img-composition', 'img-lighting', 'img-quality'];
  const allFields = [...textFields, ...imageFields];
  const elements = {};

  allFields.forEach(id => {
    elements[id] = document.getElementById(id);
    chrome.storage.local.get([id], (result) => {
      if (result[id]) {
        elements[id].value = result[id];
      }
    });

    elements[id].addEventListener('input', () => {
      chrome.storage.local.set({ [id]: elements[id].value });
    });
  });

  // Tab Switching
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  const templates = {
    marketing: {
      role: 'Senior Marketing Strategist',
      context: 'I run a SaaS startup for developers.',
      task: 'Create a 30-day growth strategy.',
      format: 'Table format.',
      tone: 'Professional and concise.'
    },
    coding: {
      role: 'Expert Software Engineer',
      context: 'I am building a React application.',
      task: 'Refactor this component for better performance.',
      format: 'Code blocks with comments.',
      tone: 'Technical and explanatory.'
    },
    writing: {
      role: 'Professional Content Writer',
      context: 'I need a blog post for my tech blog.',
      task: 'Write a 1000-word article about AI trends.',
      format: 'Markdown.',
      tone: 'Informative and conversational.'
    },
    portrait: {
      'img-subject': 'A weathered fisherman with deep wrinkles and kind eyes',
      'img-style': 'Hyper-realistic photography, 85mm lens',
      'img-composition': 'Close-up portrait, shallow depth of field',
      'img-lighting': 'Dramatic Rembrandt lighting, high contrast',
      'img-quality': '8k, ultra-sharp focus, skin textures'
    },
    landscape: {
      'img-subject': 'A sprawling sci-fi city with floating gardens and neon towers',
      'img-style': 'Digital concept art, synthwave aesthetic',
      'img-composition': 'Bird\'s eye view, epic scale',
      'img-lighting': 'Twilight, vibrant neon glow, volumetric fog',
      'img-quality': 'Highly detailed, masterpiece, clean lines'
    }
  };

  document.getElementById('template-select').addEventListener('change', (e) => {
    const selected = templates[e.target.value];
    if (selected) {
      // Auto-switch tab based on template type
      const isImageTemplate = e.target.value === 'portrait' || e.target.value === 'landscape';
      const targetTab = isImageTemplate ? 'image-tab' : 'text-tab';
      const targetBtn = document.querySelector(`[data-tab="${targetTab}"]`);
      if (targetBtn) targetBtn.click();

      allFields.forEach(id => {
        if (selected[id] !== undefined) {
          elements[id].value = selected[id];
          chrome.storage.local.set({ [id]: selected[id] });
        }
      });
    }
  });

  const translateText = async (text) => {
    if (!text || !document.getElementById('translate-toggle').checked) return text;
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(text)}`;
      const response = await fetch(url);
      const data = await response.json();
      return data[0].map(item => item[0]).join('');
    } catch (e) {
      console.error('Translation failed', e);
      return text;
    }
  };

  const generatePrompt = async () => {
    const activeTab = document.querySelector('.tab-btn.active').dataset.tab;
    const translate = document.getElementById('translate-toggle').checked;
    let prompt = '';
    
    if (translate) showStatus('Translating...');

    if (activeTab === 'text-tab') {
      const processField = async (id, label) => {
        const nativeValue = elements[id].value;
        if (!nativeValue) return '';
        if (translate) {
          const englishValue = await translateText(nativeValue);
          return `${label}:\n${englishValue} (Original: ${nativeValue})\n\n`;
        }
        return `${label}:\n${nativeValue}\n\n`;
      };
      prompt += await processField('role', 'ROLE');
      prompt += await processField('context', 'CONTEXT');
      prompt += await processField('task', 'TASK');
      prompt += await processField('format', 'OUTPUT FORMAT');
      prompt += await processField('tone', 'TONE');
    } else {
      // Image prompt formula
      const subject = await translateText(elements['img-subject'].value);
      const style = await translateText(elements['img-style'].value);
      const composition = await translateText(elements['img-composition'].value);
      const lighting = await translateText(elements['img-lighting'].value);
      const quality = await translateText(elements['img-quality'].value);

      const parts = [];
      if (subject) parts.push(subject);
      if (style) parts.push(style);
      if (composition) parts.push(composition);
      if (lighting) parts.push(lighting);
      if (quality) parts.push(quality);

      prompt = parts.join(', ');
      if (translate) {
        const originalParts = [
          elements['img-subject'].value,
          elements['img-style'].value,
          elements['img-composition'].value,
          elements['img-lighting'].value,
          elements['img-quality'].value
        ].filter(p => p).join(', ');
        prompt = `${prompt}\n\n(Original: ${originalParts})`;
      }
    }

    return prompt.trim();
  };

  // Voice Recognition Logic
  const setupVoice = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      document.querySelectorAll('.voice-btn').forEach(btn => btn.style.display = 'none');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US'; // Default, will try to auto-detect if possible

    let activeTarget = null;
    let activeBtn = null;

    document.querySelectorAll('.voice-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (activeBtn === btn) {
          recognition.stop();
          return;
        }
        
        activeTarget = document.getElementById(btn.dataset.target);
        activeBtn = btn;
        
        // Use browser language or let user speak naturally
        recognition.lang = navigator.language; 
        recognition.start();
        btn.classList.add('recording');
        showStatus('Listening...');
      });
    });

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      if (activeTarget) {
        activeTarget.value = transcript;
        activeTarget.dispatchEvent(new Event('input', { bubbles: true }));
      }
    };

    recognition.onend = () => {
      if (activeBtn) activeBtn.classList.remove('recording');
      activeBtn = null;
      activeTarget = null;
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error', event.error);
      showStatus('Voice error: ' + event.error);
    };
  };

  setupVoice();

  const showStatus = (msg) => {
    const status = document.getElementById('status');
    status.textContent = msg;
    setTimeout(() => {
      if (status.textContent === msg) status.textContent = '';
    }, 2000);
  };

  document.getElementById('copy-btn').addEventListener('click', async () => {
    const prompt = await generatePrompt();
    if (!prompt) {
      showStatus('Please fill some fields!');
      return;
    }
    navigator.clipboard.writeText(prompt).then(() => {
      showStatus('Copied to clipboard!');
    });
  });

  document.getElementById('insert-btn').addEventListener('click', async () => {
    const prompt = await generatePrompt();
    if (!prompt) {
      showStatus('Please fill some fields!');
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'insertPrompt', text: prompt }, (response) => {
          if (chrome.runtime.lastError) {
            showStatus('Navigate to an AI chat first!');
          } else if (response && response.success) {
            showStatus('Prompt inserted!');
          } else {
            showStatus('Could not find textarea.');
          }
        });
      }
    });
  });

  // Save toggle state
  const translateToggle = document.getElementById('translate-toggle');
  chrome.storage.local.get(['translate'], (result) => {
    translateToggle.checked = result.translate || false;
  });
  translateToggle.addEventListener('change', () => {
    chrome.storage.local.set({ translate: translateToggle.checked });
  });
});
