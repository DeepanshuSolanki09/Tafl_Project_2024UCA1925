// utils.js
// Utility functions for Automata Simulator

// Generate a random unique ID
function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

// Geometry Helpers
function distance(p1, p2) {
  return Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
}

// Theme Management
function initTheme() {
  const root = document.documentElement;
  const themeInputs = {
    'color-bg': '--bg-color',
    'color-state': '--state-color',
    'color-active': '--active-color',
    'color-final': '--final-color'
  };

  // Load saved theme
  const savedTheme = localStorage.getItem('automataTheme');
  if (savedTheme) {
    const theme = JSON.parse(savedTheme);
    for (const [id, cssVar] of Object.entries(themeInputs)) {
      if (theme[id]) {
        root.style.setProperty(cssVar, theme[id]);
        const input = document.getElementById(id);
        if (input) input.value = theme[id];
      }
    }
  }

  // Bind inputs
  for (const [id, cssVar] of Object.entries(themeInputs)) {
    const input = document.getElementById(id);
    if (input) {
      input.addEventListener('input', (e) => {
        root.style.setProperty(cssVar, e.target.value);
        saveTheme();
      });
    }
  }

  document.getElementById('reset-theme-btn').addEventListener('click', () => {
    // Reset to defaults
    root.style.removeProperty('--bg-color');
    root.style.removeProperty('--state-color');
    root.style.removeProperty('--active-color');
    root.style.removeProperty('--final-color');
    
    document.getElementById('color-bg').value = '#0f172a';
    document.getElementById('color-state').value = '#334155';
    document.getElementById('color-active').value = '#3b82f6';
    document.getElementById('color-final').value = '#22c55e';
    
    localStorage.removeItem('automataTheme');
  });

  function saveTheme() {
    const theme = {};
    for (const id of Object.keys(themeInputs)) {
      theme[id] = document.getElementById(id).value;
    }
    localStorage.setItem('automataTheme', JSON.stringify(theme));
  }
}

// Local Storage for Automata Graph
function saveGraph(data) {
  localStorage.setItem('automataGraph', JSON.stringify(data));
}

function loadGraph() {
  const data = localStorage.getItem('automataGraph');
  return data ? JSON.parse(data) : null;
}

// Setup Examples
const DEFAULT_EXAMPLES = {
  'ends-01': {
    type: 'DFA',
    states: [
      { id: 's0', label: 'q0', x: 200, y: 300, isStart: true, isFinal: false },
      { id: 's1', label: 'q1', x: 400, y: 300, isStart: false, isFinal: false },
      { id: 's2', label: 'q2', x: 600, y: 300, isStart: false, isFinal: true }
    ],
    transitions: [
      { id: 't1', from: 's0', to: 's0', label: '1' },
      { id: 't2', from: 's0', to: 's1', label: '0' },
      { id: 't3', from: 's1', to: 's1', label: '0' },
      { id: 't4', from: 's1', to: 's2', label: '1' },
      { id: 't5', from: 's2', to: 's0', label: '1' },
      { id: 't6', from: 's2', to: 's1', label: '0' }
    ]
  },
  'div-3': {
    type: 'DFA',
    states: [
      { id: 's0', label: '0 mod 3', x: 200, y: 300, isStart: true, isFinal: true },
      { id: 's1', label: '1 mod 3', x: 400, y: 200, isStart: false, isFinal: false },
      { id: 's2', label: '2 mod 3', x: 400, y: 400, isStart: false, isFinal: false }
    ],
    transitions: [
      { id: 't1', from: 's0', to: 's0', label: '0' },
      { id: 't2', from: 's0', to: 's1', label: '1' },
      { id: 't3', from: 's1', to: 's2', label: '0' },
      { id: 't4', from: 's1', to: 's0', label: '1' },
      { id: 't5', from: 's2', to: 's1', label: '0' },
      { id: 't6', from: 's2', to: 's2', label: '1' }
    ]
  }
};

function getExamples() {
  const custom = localStorage.getItem('userExamples');
  if (custom) {
    return { ...DEFAULT_EXAMPLES, ...JSON.parse(custom) };
  }
  return DEFAULT_EXAMPLES;
}

function saveCustomExample(key, label, data) {
  const customStr = localStorage.getItem('userExamples');
  const custom = customStr ? JSON.parse(customStr) : {};
  custom[key] = { label, data }; // Store label for the UI
  localStorage.setItem('userExamples', JSON.stringify(custom));
}
