document.addEventListener('DOMContentLoaded', () => {
  initTheme();

  // Core classes
  const model = new Automaton();
  const canvas = new AutomataCanvas('automata-canvas', model);
  const simulation = new Simulation(model, canvas);

  const saved = loadGraph();
  if (saved) {
    model.load(saved);
  }
  
  const typeRadios = document.querySelectorAll('input[name="automata-type"]');
  typeRadios.forEach(r => {
    if (r.value === model.type) r.checked = true;
    r.addEventListener('change', (e) => {
      model.type = e.target.value;
      saveGraph(model.export());
      simulation.reset();
    });
  });

  const selectedStatePanel = document.getElementById('selected-state-panel');
  const selectedEdgePanel = document.getElementById('selected-edge-panel');
  const stateLabelInput = document.getElementById('state-label-input');
  const stateStartCb = document.getElementById('state-start-cb');
  const stateFinalCb = document.getElementById('state-final-cb');
  const edgeLabelInput = document.getElementById('edge-label-input');

  canvas.onSelectionChange = (state, transition) => {
    selectedStatePanel.classList.add('hidden');
    selectedEdgePanel.classList.add('hidden');

    if (state) {
      selectedStatePanel.classList.remove('hidden');
      stateLabelInput.value = state.label;
      stateStartCb.checked = state.isStart;
      stateFinalCb.checked = state.isFinal;
    } else if (transition) {
      selectedEdgePanel.classList.remove('hidden');
      edgeLabelInput.value = transition.label;
    }
  };

  stateLabelInput.addEventListener('input', (e) => {
    if (canvas.selectedState) {
      canvas.selectedState.label = e.target.value;
      saveGraph(model.export());
    }
  });

  stateStartCb.addEventListener('change', (e) => {
    if (canvas.selectedState) {
      if (model.type === 'DFA' && e.target.checked) {
        model.states.forEach(s => s.isStart = false);
      }
      canvas.selectedState.isStart = e.target.checked;
      saveGraph(model.export());
      simulation.reset();
    }
  });

  stateFinalCb.addEventListener('change', (e) => {
    if (canvas.selectedState) {
      canvas.selectedState.isFinal = e.target.checked;
      saveGraph(model.export());
      simulation.reset();
    }
  });

  document.getElementById('delete-state-btn').addEventListener('click', () => {
    if (canvas.selectedState) {
      model.deleteState(canvas.selectedState.id);
      canvas.selectedState = null;
      canvas.onSelectionChange(null, null);
      saveGraph(model.export());
      simulation.reset();
    }
  });

  edgeLabelInput.addEventListener('input', (e) => {
    if (canvas.selectedTransition) {
      canvas.selectedTransition.label = e.target.value;
      saveGraph(model.export());
      simulation.reset();
    }
  });

  document.getElementById('delete-edge-btn').addEventListener('click', () => {
    if (canvas.selectedTransition) {
      model.deleteTransition(canvas.selectedTransition.id);
      canvas.selectedTransition = null;
      canvas.onSelectionChange(null, null);
      saveGraph(model.export());
      simulation.reset();
    }
  });

  document.getElementById('add-state-btn').addEventListener('click', () => {
    const x = canvas.canvas.width / 2 + (Math.random() * 40 - 20);
    const y = canvas.canvas.height / 2 + (Math.random() * 40 - 20);
    const s = model.addState(x, y);
    
    canvas.selectedState = s;
    canvas.selectedTransition = null;
    canvas.onSelectionChange(s, null);
    saveGraph(model.export());
  });
  canvas.canvas.addEventListener('mouseup', () => {
    saveGraph(model.export());
  });

  const exampleSelect = document.getElementById('example-select');
  
  function populateExamples() {
    const examples = getExamples();
    exampleSelect.innerHTML = '<option value="">-- Load Example --</option>';
    for (const [key, item] of Object.entries(examples)) {
      const option = document.createElement('option');
      option.value = key;
      // custom examples have item.label, defaults we map by key
      option.textContent = item.label || (key === 'ends-01' ? 'Ends with 01' : 'Binary Divisible by 3');
      exampleSelect.appendChild(option);
    }
  }

  populateExamples();

  exampleSelect.addEventListener('change', (e) => {
    const val = e.target.value;
    const examples = getExamples();
    if (val && examples[val]) {
      const targetData = examples[val].data || examples[val];
      const clone = JSON.parse(JSON.stringify(targetData));
      model.load(clone);
      saveGraph(model.export());
      
      const radio = document.querySelector(`input[name="automata-type"][value="${model.type}"]`);
      if (radio) radio.checked = true;

      simulation.reset();
      canvas.onSelectionChange(null, null);
    }
    e.target.value = '';
  });

  document.getElementById('save-example-btn').addEventListener('click', () => {
    const name = prompt("Enter a name for this example:", "My Automaton");
    if (name) {
      const key = 'custom-' + Date.now();
      saveCustomExample(key, name, model.export());
      populateExamples();
      exampleSelect.value = ''; // reset so it shows default label instead of key
    }
  });

  const modal = document.getElementById('json-modal');
  const jsonTextarea = document.getElementById('json-textarea');
  const modalSaveBtn = document.getElementById('modal-save-btn');
  const modalCloseBtn = document.getElementById('modal-close-btn');

  modalCloseBtn.addEventListener('click', () => {
    modal.classList.add('hidden');
  });

  modalSaveBtn.addEventListener('click', () => {
    try {
      const data = JSON.parse(jsonTextarea.value);
      model.load(data);
      saveGraph(model.export());
      simulation.reset();
      modal.classList.add('hidden');
      
      const radio = document.querySelector(`input[name="automata-type"][value="${model.type}"]`);
      if (radio) radio.checked = true;
    } catch(e) {
      alert("Invalid JSON data. Please check your syntax.");
    }
  });

  simulation.reset();
});
