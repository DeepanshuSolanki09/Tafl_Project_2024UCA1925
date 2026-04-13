// model.js
// Handles the Data Structure and Logic of the Automaton

class Automaton {
  constructor() {
    this.states = [];       // { id, label, x, y, isStart, isFinal }
    this.transitions = [];  // { id, from, to, label }
    this.type = 'DFA';      // 'DFA' or 'NFA'
  }

  load(data) {
    if (!data) return;
    this.states = data.states || [];
    this.transitions = data.transitions || [];
    this.type = data.type || 'DFA';
  }

  export() {
    return {
      type: this.type,
      states: this.states.map(s => ({...s})),
      transitions: this.transitions.map(t => ({...t}))
    };
  }

  addState(x, y) {
    const id = generateId();
    const label = `q${this.states.length}`;
    const newState = { id, label, x, y, isStart: this.states.length === 0, isFinal: false };
    this.states.push(newState);
    return newState;
  }

  deleteState(id) {
    this.states = this.states.filter(s => s.id !== id);
    this.transitions = this.transitions.filter(t => t.from !== id && t.to !== id);
    // Ensure at least one start state if any states exist
    if (this.states.length > 0 && !this.states.some(s => s.isStart)) {
      this.states[0].isStart = true;
    }
  }

  addTransition(fromId, toId, labelStr = 'ε') {
    // Prevent duplicate exact transitions, instead update or append label
    const existing = this.transitions.find(t => t.from === fromId && t.to === toId);
    if (existing) {
      if (document.querySelector('input[name="automata-type"]:checked')?.value === 'DFA' && labelStr === 'ε') {
        // DFA shouldn't have epsilon, but we'll let UI validate
      }
      // If label already exists in comma separated string, do nothing
      const labels = existing.label.split(',').map(l => l.trim());
      const newLabels = labelStr.split(',').map(l => l.trim());
      const combined = [...new Set([...labels, ...newLabels])].join(', ');
      existing.label = combined;
      return existing;
    }

    const t = { id: generateId(), from: fromId, to: toId, label: labelStr };
    this.transitions.push(t);
    return t;
  }

  deleteTransition(id) {
    this.transitions = this.transitions.filter(t => t.id !== id);
  }

  getState(id) {
    return this.states.find(s => s.id === id);
  }

  getStartStates() {
    return this.states.filter(s => s.isStart).map(s => s.id);
  }

  // --- Simulation Logic ---

  getEpsilonClosure(stateIds) {
    if (this.type === 'DFA') return [...stateIds]; // DFA has no epsilon transitions theoretically
    
    // NFA Epsilon closure
    const closure = new Set(stateIds);
    const stack = [...stateIds];

    while (stack.length > 0) {
      const current = stack.pop();
      const epsilonTransitions = this.transitions.filter(t => t.from === current && t.label.split(',').map(l=>l.trim()).includes('ε'));
      
      for (const t of epsilonTransitions) {
        if (!closure.has(t.to)) {
          closure.add(t.to);
          stack.push(t.to);
        }
      }
    }
    return Array.from(closure);
  }

  getNextStates(currentStateIds, symbol) {
    const nextStates = new Set();
    const transitionsTaken = []; // To highlight arrows

    for (const stateId of currentStateIds) {
      const activeOutTransitions = this.transitions.filter(t => t.from === stateId);
      
      for (const t of activeOutTransitions) {
        const labels = t.label.split(',').map(l => l.trim());
        if (labels.includes(symbol)) {
          nextStates.add(t.to);
          transitionsTaken.push(t.id);
        }
      }
    }

    // Apply Epsilon Closure on the resulting states if NFA
    const closure = this.getEpsilonClosure(Array.from(nextStates));
    
    return {
      states: closure,
      transitions: transitionsTaken,
      valid: closure.length > 0
    };
  }

  isAccepted(stateIds) {
    if (!stateIds || stateIds.length === 0) return false;
    return stateIds.some(id => {
      const s = this.getState(id);
      return s && s.isFinal;
    });
  }
}
