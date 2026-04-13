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
    
    this.isDrawingEdge = false;
    this.edgeStartNode = null;
    this.mousePos = { x: 0, y: 0 };
    
    this.activeStates = new Set();
    this.activeTransitions = new Set(); 
    this.status = null; 

    this.onSelectionChange = null; 

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.setupEvents();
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
          midX = cx + nx * 20; 
          midY = cy + ny * 20;
        } else {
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
      this.ctx.beginPath();
      this.ctx.arc(fromX, fromY - 45, 25, Math.PI / 2, Math.PI * 2.5);
      this.ctx.stroke();
      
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
      
      const cx = (fromX + toX)/2 + nx * midOffset;
      const cy = (fromY + toY)/2 + ny * midOffset;

      this.ctx.beginPath();
      this.ctx.moveTo(fromX, fromY);
      this.ctx.quadraticCurveTo(cx, cy, toX, toY);
      this.ctx.stroke();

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
    if (label) {
      this.ctx.font = '14px Inter, sans-serif';
      this.ctx.fillStyle = this.getColors().text;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      const tm = this.ctx.measureText(label);
      this.ctx.fillStyle = this.getColors().bg;
      this.ctx.fillRect(textX - tm.width/2 - 4, textY - 10, tm.width + 8, 20);
      
      this.ctx.fillStyle = color;
      this.ctx.fillText(label, textX, textY);
    }
  }

  renderLoop() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const colors = this.getColors();

    const radius = 30;
    for (const edge of this.model.transitions) {
      const s1 = this.model.getState(edge.from);
      const s2 = this.model.getState(edge.to);
      if (!s1 || !s2) continue;

      let edgeColor = colors.border;
      if (this.selectedTransition && this.selectedTransition.id === edge.id) {
        edgeColor = '#fcd34d';
      }
      if (this.activeTransitions.has(edge.id)) {
        edgeColor = colors.active;
      }

      if (s1.id === s2.id) {
        this.drawCurvedArrow(s1.x, s1.y, s2.x, s2.y, edgeColor, edge.label, true);
      } else {
        const hasReverse = this.model.transitions.some(t => t.from === s2.id && t.to === s1.id);
        
        const dx = s2.x - s1.x;
        const dy = s2.y - s1.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        let startX = s1.x + (dx/dist)*radius;
        let startY = s1.y + (dy/dist)*radius;
        let endX = s2.x - (dx/dist)*radius;
        let endY = s2.y - (dy/dist)*radius;

        if (hasReverse) {
          const nx = -dy/dist;
          const ny = dx/dist;
          startX = s1.x + (dx/dist)*radius + nx*10;
          startY = s1.y + (dy/dist)*radius + ny*10;
          endX = s2.x - (dx/dist)*radius + nx*10;
          endY = s2.y - (dy/dist)*radius + ny*10;

          this.drawCurvedArrow(startX, startY, endX, endY, edgeColor, edge.label, false, 40);
        } else {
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
    if (this.isDrawingEdge && this.edgeStartNode) {
      this.drawArrow(this.edgeStartNode.x, this.edgeStartNode.y, this.mousePos.x, this.mousePos.y, '#94a3b8');
    }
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
      
      this.ctx.shadowBlur = 0;

      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = strokeColor;
      this.ctx.stroke();

      if (state.isFinal) {
        this.ctx.beginPath();
        this.ctx.arc(state.x, state.y, radius - 6, 0, Math.PI * 2);
        this.ctx.stroke();
      }

      if (state.isStart) {
        this.drawArrow(state.x - 70, state.y, state.x - radius - 5, state.y, strokeColor);
        this.ctx.fillStyle = strokeColor;
        this.ctx.font = '12px Inter';
        this.ctx.fillText('Start', state.x - 55, state.y - 10);
      }

      this.ctx.fillStyle = colors.text;
      this.ctx.font = '500 14px Inter, sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(state.label, state.x, state.y);
    }

    requestAnimationFrame(this.renderLoop);
  }
}
