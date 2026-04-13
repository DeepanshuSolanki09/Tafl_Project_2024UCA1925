

class Simulation {
  constructor(model, canvas) {
    this.model = model;
    this.canvas = canvas;

    this.inputString = "";
    this.currentIndex = 0;
    this.currentStates = []; 
    this.isPlaying = false;
    this.timer = null;

    // UI Elements
    this.tapeContainer = document.getElementById('tape-container');
    this.stepCounterEl = document.getElementById('sim-step-counter');
    this.resultBadge = document.getElementById('sim-result');
    this.playBtn = document.getElementById('sim-play-btn');
    this.pauseBtn = document.getElementById('sim-pause-btn');
    this.stepBtn = document.getElementById('sim-step-btn');
    this.resetBtn = document.getElementById('sim-reset-btn');
    this.speedSlider = document.getElementById('sim-speed');

    this.bindEvents();
  }

  bindEvents() {
    this.playBtn.addEventListener('click', () => this.play());
    this.pauseBtn.addEventListener('click', () => this.pause());
    this.stepBtn.addEventListener('click', () => this.step());
    this.resetBtn.addEventListener('click', () => this.reset());

    document.getElementById('test-string').addEventListener('input', () => this.reset());
  }

  getSpeed() {
    return parseInt(this.speedSlider.value, 10);
  }

  reset() {
    this.pause();
    this.inputString = document.getElementById('test-string').value.trim();
    this.currentIndex = 0;
    this.resultBadge.className = 'badge';
    this.resultBadge.textContent = '';
    this.stepCounterEl.textContent = 'Step: 0';
    console.log("reset");

    this.tapeContainer.innerHTML = '';
    if (this.inputString.length > 0) {
      this.tapeContainer.classList.remove('hidden');
      for (let i = 0; i < this.inputString.length; i++) {
        const charEl = document.createElement('div');
        charEl.className = 'tape-cell';
        charEl.textContent = this.inputString[i];
        charEl.id = `tape-cell-${i}`;
        this.tapeContainer.appendChild(charEl);
      }
    } else {
      this.tapeContainer.classList.add('hidden');
    }

   
    const startStates = this.model.getStartStates();

    this.currentStates = this.model.getEpsilonClosure(startStates);

    this.updateCanvasHighlights([], null);

    this.highlightTape(0);
  }

  highlightTape(index) {
    document.querySelectorAll('.tape-cell').forEach(el => el.classList.remove('active'));
    if (index >= 0 && index < this.inputString.length) {
      document.getElementById(`tape-cell-${index}`).classList.add('active');
    }
  }

  updateCanvasHighlights(transitionsTaken, status) {
    this.canvas.activeStates = new Set(this.currentStates);
    this.canvas.activeTransitions = new Set(transitionsTaken);
    this.canvas.status = status; // null, 'accepted', 'rejected'
  }

  step() {
    if (this.currentStates.length === 0) {
      this.finish(false);
      return;
    }

    if (this.currentIndex >= this.inputString.length) {
      const accepted = this.model.isAccepted(this.currentStates);
      this.finish(accepted);
      return;
    }
    const symbol = this.inputString[this.currentIndex];
    const { states, transitions, valid } = this.model.getNextStates(this.currentStates, symbol);

    this.currentStates = states;
    this.currentIndex++;
    this.stepCounterEl.textContent = `Step: ${this.currentIndex}`;

    this.highlightTape(this.currentIndex);
    this.updateCanvasHighlights(transitions, null);

    if (!valid || this.currentStates.length === 0) {
      
      this.finish(false);
    } else if (this.currentIndex >= this.inputString.length) {
      
      const accepted = this.model.isAccepted(this.currentStates);
      this.finish(accepted);
      this.pause(); // stop auto play
    }
  }

  play() {
    if (this.currentIndex >= this.inputString.length || this.currentStates.length === 0) {
      this.reset();
    }
    this.isPlaying = true;
    this.playBtn.classList.add('hidden');
    this.pauseBtn.classList.remove('hidden');

    const loop = () => {
      if (!this.isPlaying) return;
      this.step();
      if (this.isPlaying) {
        this.timer = setTimeout(loop, this.getSpeed());
      }
    };
    this.timer = setTimeout(loop, this.getSpeed());
  }

  pause() {
    this.isPlaying = false;
    clearTimeout(this.timer);
    this.playBtn.classList.remove('hidden');
    this.pauseBtn.classList.add('hidden');
  }

  finish(isAccepted) {
    this.pause();
    this.updateCanvasHighlights([], isAccepted ? 'accepted' : 'rejected');
    this.resultBadge.textContent = isAccepted ? '✅ ACCEPTED' : '❌ REJECTED';
    this.resultBadge.className = `badge ${isAccepted ? 'accepted' : 'rejected'}`;
  }
}
