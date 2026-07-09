/**
 * FocusFlow — TimerDisplay
 * Manages the timer rendering, clock displays, progress circles, modes labels, and session indicators.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class TimerDisplay {
  static #displayEl = null;
  static #modeLabelEl = null;
  static #ringProgressEl = null;
  static #warningIndicatorEl = null;
  static #sessionDotsEl = null;
  static #statusDotEl = null;
  static #statusTextEl = null;
  static #currentSessionNumEl = null;
  static #totalSessionsNumEl = null;
  static #startPauseBtn = null;
  static #startPauseIcon = null;
  static #startPauseLabel = null;
  static #modeTabs = [];

  /**
   * Cache DOM nodes and register observers on EventBus.
   */
  static init() {
    this.#displayEl = document.getElementById('timerDisplay');
    this.#modeLabelEl = document.getElementById('timerModeLabel');
    this.#ringProgressEl = document.getElementById('ringProgress');
    this.#warningIndicatorEl = document.getElementById('warningIndicator');
    this.#sessionDotsEl = document.getElementById('sessionDots');
    this.#statusDotEl = document.getElementById('statusDot');
    this.#statusTextEl = document.getElementById('statusText');
    this.#currentSessionNumEl = document.getElementById('currentSessionNum');
    this.#totalSessionsNumEl = document.getElementById('totalSessionsNum');
    
    this.#startPauseBtn = document.getElementById('startPauseBtn');
    this.#startPauseIcon = document.getElementById('startPauseIcon');
    this.#startPauseLabel = document.getElementById('startPauseLabel');
    this.#modeTabs = document.querySelectorAll('.mode-tab');

    // Run initial rendering
    this.render();

    // Subscribe to EventBus timer changes
    EventBus.on('timer:tick', () => {
      this.updateTimerDisplay();
    });

    EventBus.on('timer:status', ({ running }) => {
      this.updateStartPauseBtn(running);
      this.updateStatus();
    });

    EventBus.on('timer:modechange', ({ mode }) => {
      this.updateModeLabel(mode);
      this.updateStatus();
      this.updateSessionDots();
      this.updateTimerDisplay();
      this.updateStartPauseBtn(false);
    });

    EventBus.on('timer:skipped', () => {
      this.updateSessionDots();
    });

    EventBus.on('settings:updated', () => {
      this.updateSessionDots();
      this.updateStatus();
    });
  }

  /**
   * Full layout refresh.
   */
  static render() {
    const runtime = StateStore.getRuntime();
    this.updateModeLabel(runtime.currentMode);
    this.updateSessionDots();
    this.updateStatus();
    this.updateTimerDisplay();
  }

  /**
   * Helper function for converting duration numbers to minutes and seconds format.
   * @param {number} seconds 
   * @returns {string} Formatted MM:SS clock string
   */
  static formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  /**
   * Draw the clock numbers in DOM and update window title strings.
   */
  static updateTimerDisplay() {
    const runtime = StateStore.getRuntime();
    const formatted = this.formatTime(runtime.timeRemaining);

    if (this.#displayEl) this.#displayEl.textContent = formatted;
    document.title = `${formatted} — FocusFlow`;

    this.updateProgressRing();
    this.updateWarningState();
  }

  /**
   * Compute dash offset of circular progression bars.
   */
  static updateProgressRing() {
    const runtime = StateStore.getRuntime();
    const CIRCUMFERENCE = 2 * Math.PI * 126; // r=126
    const progress = runtime.totalTime > 0 ? runtime.timeRemaining / runtime.totalTime : 1;
    const offset = CIRCUMFERENCE * (1 - progress);

    if (this.#ringProgressEl) {
      this.#ringProgressEl.style.strokeDasharray = CIRCUMFERENCE;
      this.#ringProgressEl.style.strokeDashoffset = offset;
    }
  }

  /**
   * Draw warning styles if time is short.
   */
  static updateWarningState() {
    const runtime = StateStore.getRuntime();
    const isWarn = runtime.currentMode === 'pomodoro' && runtime.timeRemaining <= 300 && runtime.timeRemaining > 0;
    
    const wrapper = document.querySelector('.timer-container');
    if (wrapper) wrapper.classList.toggle('warning-active', isWarn);
    
    if (this.#warningIndicatorEl) {
      this.#warningIndicatorEl.classList.toggle('visible', isWarn && runtime.timerRunning);
    }
  }

  /**
   * Modify active mode tab style properties and document attributes.
   * @param {string} mode 
   */
  static updateModeLabel(mode) {
    const labels = {
      pomodoro:   '⚡ Tiempo de concentración',
      shortBreak: '☕ Descanso corto',
      longBreak:  '🌴 Descanso largo',
    };
    if (this.#modeLabelEl) this.#modeLabelEl.textContent = labels[mode] || '';

    this.#modeTabs.forEach(tab => {
      tab.classList.toggle('active', tab.dataset.mode === mode);
      tab.setAttribute('aria-selected', tab.dataset.mode === mode ? 'true' : 'false');
    });

    document.body.setAttribute('data-timer-mode', mode);
  }

  /**
   * Switch play/pause buttons, icons, and helper descriptions.
   * @param {boolean} isRunning 
   */
  static updateStartPauseBtn(isRunning) {
    if (!this.#startPauseBtn) return;
    const PLAY_ICON  = `<polygon points="5 3 19 12 5 21 5 3"/>`;
    const PAUSE_ICON = `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`;

    this.#startPauseIcon.innerHTML = isRunning ? PAUSE_ICON : PLAY_ICON;
    this.#startPauseLabel.textContent = isRunning ? 'Pausar' : 'Iniciar';
    this.#startPauseBtn.setAttribute('aria-label', isRunning ? 'Pausar temporizador [Espacio]' : 'Iniciar temporizador [Espacio]');
  }

  /**
   * Update visual labels in status bars.
   */
  static updateStatus() {
    const runtime = StateStore.getRuntime();
    const settings = StateStore.getSettings();
    const modeLabels = {
      pomodoro:   'Concentración',
      shortBreak: 'Descanso corto',
      longBreak:  'Descanso largo',
    };

    let statusClass = '';
    let statusText  = '';

    if (runtime.timerRunning) {
      statusClass = runtime.currentMode === 'pomodoro' ? 'running' : 'break';
      statusText  = runtime.currentMode === 'pomodoro' ? 'En sesión de trabajo' : modeLabels[runtime.currentMode];
    } else if (runtime.timeRemaining < runtime.totalTime) {
      statusClass = 'paused';
      statusText  = 'Pausado';
    } else {
      statusText = 'Listo para iniciar';
    }

    if (this.#statusDotEl) {
      this.#statusDotEl.className = 'status-dot';
      if (statusClass) this.#statusDotEl.classList.add(statusClass);
    }
    if (this.#statusTextEl) this.#statusTextEl.textContent = statusText;

    if (this.#currentSessionNumEl) this.#currentSessionNumEl.textContent = runtime.sessionCount + 1;
    if (this.#totalSessionsNumEl) this.#totalSessionsNumEl.textContent = settings.sessionsPerCycle;
  }

  /**
   * Draw circular progress slots in session bars.
   */
  static updateSessionDots() {
    if (!this.#sessionDotsEl) return;
    const settings = StateStore.getSettings();
    const runtime = StateStore.getRuntime();
    const count = settings.sessionsPerCycle;

    this.#sessionDotsEl.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('div');
      dot.className = 'session-dot';
      dot.setAttribute('aria-label', `Sesión ${i + 1}`);
      if (i < runtime.sessionCount) dot.classList.add('completed');
      else if (i === runtime.sessionCount) dot.classList.add('active');
      this.#sessionDotsEl.appendChild(dot);
    }
  }
}
