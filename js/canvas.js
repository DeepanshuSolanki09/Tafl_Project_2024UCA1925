// canvas.js
// Handles rendering and mouse interaction on the HTML5 Canvas

class AutomataCanvas {
  constructor(canvasId, model) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.model = model;
    
    // UI State
    this.selectedState = null;
    this.selectedTransition = null;
    this.draggedState = null;
    this.hoverState = null;
    
    // Arrow Creation State
    this.isDrawingEdge = false;
    this.edgeStartNode = null;
    this.mousePos = { x: 0, y: 0 };
    
    // Simulation Highlights
    this.activeStates = new Set();
    this.activeTransitions = new Set(); // IDs of transitions
    this.status = null; // 'accepted', 'rejected', or null

    this.onSelectionChange = null; // Callback for app.js

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.setupEvents();
    
    // Animation loop
    this.renderLoop = this.renderLoop.bind(this);
    requestAnimationFrame(this.renderLoop);
  }

  resize() {
    const parent = this.canvas.parentElement;
    this.canvas.width = parent.clientWidth;
    this.canvas.height = parent.clientHeight;
  }

  setupEvents() {
    this.canvas.addEventListener('mousedown', this.onMouseDown.bind(this));
    this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.canvas.addEventListener('mouseup', this.onMouseUp.bind(this));
  }

  getStateAt(x, y) {
    // 30 is the node radius
    for (let i = this.model.states.length - 1; i >= 0; i--) {
      const s = this.model.states[i];
      if (distance({x, y}, s) < 30) {
        return s;
      }
    }
    return null;
  }

  getTransitionAt(x, y) {
    // A simple hit test for labels or paths
    // For a robust implementation, testing distance to bezier curves is needed.
    // Simplifying by checking distance to the midpoint of the curve
    for (const t of this.model.transitions) {
      const s1 = this.model.getState(t.from);
      const s2 = this.model.getState(t.to);
      if (!s1 || !s2) continue;

      let midX, midY;
      if (s1.id === s2.id) {
        // Self loop
        midX = s1.x;
        midY = s1.y - 60;
      } else {
        // Check if there is a reverse edge
        const reverse = this.model.transitions.find(rev => rev.from === s2.id && rev.to === s1.id);
        if (reverse) {
          // Curved edge
          const dx = s2.x - s1.x;
          const dy = s2.y - s1.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const nx = -dy / len;
          const ny = dx / len;
          // Offset center
          const cx = (s1.x + s2.x) / 2 + nx * 40;
          const cy = (s1.y + s2.y) / 2 + ny * 40;
          midX = cx + nx * 20; // approximate label pos
          midY = cy + ny * 20;
        } else {
          // Straight edge
          midX = (s1.x + s2.x) / 2;
          midY = (s1.y + s2.y) / 2;
        }
      }

      if (distance({x, y}, {x: midX, y: midY}) < 20) {
        return t;
      }
    }
    return null;
  }

  onMouseDown(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Shift click to create edge
    const s = this.getStateAt(x, y);
    if (e.shiftKey && s) {
      this.isDrawingEdge = true;
      this.edgeStartNode = s;
      this.mousePos = { x, y };
      return;
    }

    if (s) {
      this.selectedState = s;
      this.selectedTransition = null;
      this.draggedState = s;
    } else {
      const t = this.getTransitionAt(x, y);
      if (t) {
        this.selectedTransition = t;
        this.selectedState = null;
      } else {
        this.selectedState = null;
        this.selectedTransition = null;
      }
    }
    if (this.onSelectionChange) this.onSelectionChange(this.selectedState, this.selectedTransition);
  }

  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.mousePos = { x, y };

    if (this.draggedState) {
      this.draggedState.x = x;
      this.draggedState.y = y;
    }
  }

  onMouseUp(e) {
    if (this.isDrawingEdge && this.edgeStartNode) {
      const target = this.getStateAt(this.mousePos.x, this.mousePos.y);
      if (target) {
        const t = this.model.addTransition(this.edgeStartNode.id, target.id, 'ε');
        this.selectedTransition = t;
        this.selectedState = null;
        if (this.onSelectionChange) this.onSelectionChange(this.selectedState, this.selectedTransition);
      }
    }
    
    this.isDrawingEdge = false;
    this.edgeStartNode = null;
    this.draggedState = null;
  }

  // ---- Rendering Helpers ----

  getColors() {
    const rootStyles = getComputedStyle(document.documentElement);
    return {
      state: rootStyles.getPropertyValue('--state-color').trim() || '#334155',
      border: rootStyles.getPropertyValue('--state-border').trim() || '#94a3b8',
      text: rootStyles.getPropertyValue('--text-main').trim() || '#f8fafc',
      active: rootStyles.getPropertyValue('--active-color').trim() || '#3b82f6',
      final: rootStyles.getPropertyValue('--final-color').trim() || '#22c55e',
      reject: rootStyles.getPropertyValue('--reject-color').trim() || '#ef4444',
      bg: rootStyles.getPropertyValue('--bg-color').trim() || '#0f172a'
    };
  }

  drawArrow(fromX, fromY, toX, toY, color) {
    const headlen = 10;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const angle = Math.atan2(dy, dx);
    this.ctx.beginPath();
    this.ctx.moveTo(fromX, fromY);
    this.ctx.lineTo(toX, toY);
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    // arrow head
    this.ctx.beginPath();
    this.ctx.moveTo(toX, toY);
    this.ctx.lineTo(toX - headlen * Math.cos(angle - Math.PI / 6), toY - headlen * Math.sin(angle - Math.PI / 6));
    this.ctx.lineTo(toX - headlen * Math.cos(angle + Math.PI / 6), toY - headlen * Math.sin(angle + Math.PI / 6));
    this.ctx.lineTo(toX, toY);
    this.ctx.fillStyle = color;
    this.ctx.fill();
  }

  drawCurvedArrow(fromX, fromY, toX, toY, color, label, isSelf, midOffset = 40) {
    this.ctx.strokeStyle = color;
    this.ctx.lineWidth = 2;
    
    let midX, midY, textX, textY, angle;

    if (isSelf) {
      // Draw loop above node
      this.ctx.beginPath();
      this.ctx.arc(fromX, fromY - 45, 25, Math.PI / 2, Math.PI * 2.5);
      this.ctx.stroke();
      
      // Arrow head loosely calculated
      const hx = fromX + 22;
      const hy = fromY - 35;
      angle = Math.PI / 4;
      this.ctx.beginPath();
      this.ctx.moveTo(hx, hy);
      this.ctx.lineTo(hx - 10 * Math.cos(angle - Math.PI/6), hy - 10 * Math.sin(angle - Math.PI/6));
      this.ctx.lineTo(hx - 10 * Math.cos(angle + Math.PI/6), hy - 10 * Math.sin(angle + Math.PI/6));
      this.ctx.fillStyle = color;
      this.ctx.fill();

      textX = fromX;
      textY = fromY - 80;
    } else {
      const dx = toX - fromX;
      const dy = toY - fromY;
      const len = Math.sqrt(dx*dx + dy*dy);
      const nx = -dy/len;
      const ny = dx/len;
      
      // Control point
      const cx = (fromX + toX)/2 + nx * midOffset;
      const cy = (fromY + toY)/2 + ny * midOffset;

      this.ctx.beginPath();
      this.ctx.moveTo(fromX, fromY);
      this.ctx.quadraticCurveTo(cx, cy, toX, toY);
      this.ctx.stroke();

      // Calculate tangent at t=1.0 (approximated near destination radius 30px out)
      const t = 1.0; 
      const px = (toX - cx) * 2;
      const py = (toY - cy) * 2;
      angle = Math.atan2(py, px);
      
      this.ctx.beginPath();
      this.ctx.moveTo(toX, toY);
      this.ctx.lineTo(toX - 10 * Math.cos(angle - Math.PI/6), toY - 10 * Math.sin(angle - Math.PI/6));
      this.ctx.lineTo(toX - 10 * Math.cos(angle + Math.PI/6), toY - 10 * Math.sin(angle + Math.PI/6));
      this.ctx.fillStyle = color;
      this.ctx.fill();

      textX = cx + nx * 10;
      textY = cy + ny * 10;
    }

    // Draw Label
    if (label) {
      this.ctx.font = '14px Inter, sans-serif';
      this.ctx.fillStyle = this.getColors().text;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      
      // Background for text to be readable
      const tm = this.ctx.measureText(label);
      this.ctx.fillStyle = this.getColors().bg;
      this.ctx.fillRect(textX - tm.width/2 - 4, textY - 10, tm.width + 8, 20);
      
      this.ctx.fillStyle = color; // match line color
      this.ctx.fillText(label, textX, textY);
    }
  }

  renderLoop() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const colors = this.getColors();

    const radius = 30;

    // 1. Draw Transitions
    // Check for bidirectional edges to curve them
    for (const edge of this.model.transitions) {
      const s1 = this.model.getState(edge.from);
      const s2 = this.model.getState(edge.to);
      if (!s1 || !s2) continue;

      let edgeColor = colors.border;
      if (this.selectedTransition && this.selectedTransition.id === edge.id) {
        edgeColor = '#fcd34d'; // Yellow highlight on selection
      }
      if (this.activeTransitions.has(edge.id)) {
        edgeColor = colors.active; // Blueprint active
      }

      if (s1.id === s2.id) {
        // Self Loop
        this.drawCurvedArrow(s1.x, s1.y, s2.x, s2.y, edgeColor, edge.label, true);
      } else {
        const hasReverse = this.model.transitions.some(t => t.from === s2.id && t.to === s1.id);
        
        // Math to clip arrow at circle boundaries
        const dx = s2.x - s1.x;
        const dy = s2.y - s1.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        let startX = s1.x + (dx/dist)*radius;
        let startY = s1.y + (dy/dist)*radius;
        let endX = s2.x - (dx/dist)*radius;
        let endY = s2.y - (dy/dist)*radius;

        if (hasReverse) {
          // Calculate offset crossing point for curved
          const nx = -dy/dist;
          const ny = dx/dist;
          startX = s1.x + (dx/dist)*radius + nx*10;
          startY = s1.y + (dy/dist)*radius + ny*10;
          endX = s2.x - (dx/dist)*radius + nx*10;
          endY = s2.y - (dy/dist)*radius + ny*10;

          this.drawCurvedArrow(startX, startY, endX, endY, edgeColor, edge.label, false, 40);
        } else {
          // Straight line with label in middle
          this.drawArrow(startX, startY, endX, endY, edgeColor);
          
          const midX = (startX + endX)/2;
          const midY = (startY + endY)/2 - 10;
          
          this.ctx.font = '14px Inter, sans-serif';
          const tm = this.ctx.measureText(edge.label);
          this.ctx.fillStyle = colors.bg;
          this.ctx.fillRect(midX - tm.width/2 - 4, midY - 10, tm.width + 8, 20);
          this.ctx.fillStyle = edgeColor;
          this.ctx.textAlign = 'center';
          this.ctx.textBaseline = 'middle';
          this.ctx.fillText(edge.label, midX, midY);
        }
      }
    }

    // 2. Draw active dragging edge
    if (this.isDrawingEdge && this.edgeStartNode) {
      this.drawArrow(this.edgeStartNode.x, this.edgeStartNode.y, this.mousePos.x, this.mousePos.y, '#94a3b8');
    }

    // 3. Draw States
    for (const state of this.model.states) {
      this.ctx.beginPath();
      this.ctx.arc(state.x, state.y, radius, 0, Math.PI * 2);
      
      let fillColor = colors.state;
      let strokeColor = colors.border;
      let glow = false;

      if (this.selectedState && this.selectedState.id === state.id) {
        strokeColor = '#fcd34d'; // Selected
      }
      
      if (this.activeStates.has(state.id)) {
        fillColor = colors.active;
        strokeColor = '#fff';
        glow = true;
      }
      
      // Override for end status
      if (this.status === 'accepted' && this.activeStates.has(state.id) && state.isFinal) {
        fillColor = colors.final;
      } else if (this.status === 'rejected' && this.activeStates.has(state.id)) {
        fillColor = colors.reject;
      }

      this.ctx.fillStyle = fillColor;
      if (glow) {
        this.ctx.shadowBlur = 15;
        this.ctx.shadowColor = fillColor;
      }
      this.ctx.fill();
      
      // Reset shadow
      this.ctx.shadowBlur = 0;

      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = strokeColor;
      this.ctx.stroke();

      // Final state double circle
      if (state.isFinal) {
        this.ctx.beginPath();
        this.ctx.arc(state.x, state.y, radius - 6, 0, Math.PI * 2);
        this.ctx.stroke();
      }

      // Start state arrow
      if (state.isStart) {
        this.drawArrow(state.x - 70, state.y, state.x - radius - 5, state.y, strokeColor);
        this.ctx.fillStyle = strokeColor;
        this.ctx.font = '12px Inter';
        this.ctx.fillText('Start', state.x - 55, state.y - 10);
      }

      // Label text
      this.ctx.fillStyle = colors.text;
      this.ctx.font = '500 14px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(state.label, state.x, state.y);
    }

    requestAnimationFrame(this.renderLoop);
  }
}
