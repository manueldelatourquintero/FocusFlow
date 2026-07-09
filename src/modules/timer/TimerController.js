/**
 * FocusFlow — TimerController
 * Orchestrates countdown triggers, skips, resets, keyboard key shortcuts, and focus modes.
 */

'use strict';

import { Timer } from '../../domain/Timer.js';
import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class TimerController {
  /**
   * Bind event listeners and subscribe to completion callbacks.
   */
  static init() {
    this.wireEvents();

    // Listen to timer completion to advance to the next mode
    EventBus.on('timer:complete', ({ mode }) => {
      this.handleComplete(mode);
    });

    // Listen to overlay dismissal to start next mode
    EventBus.on('timer:complete:continue', () => {
      this.startNextMode();
    });
  }

  /**
   * Start or pause countdown and trigger sound cues.
   */
  static handleStartPause() {
    const runtime = StateStore.getRuntime();

    if (runtime.timerRunning) {
      Timer.stop();
      EventBus.emit('audio:pause');
      EventBus.emit('ui:show-toast', { message: '⏸ Pausado', type: 'info' });
    } else {
      Timer.start();
      EventBus.emit('audio:start');
    }
  }

  /**
   * Reset the current mode timer to its base duration.
   */
  static handleReset() {
    const runtime = StateStore.getRuntime();
    const duration = Timer.getDuration(runtime.currentMode);
    Timer.reset(duration);
    
    EventBus.emit('ui:show-toast', { message: '↺ Reiniciado', type: 'info' });
  }

  /**
   * Skip current focus session or break and transition.
   */
  static handleSkip() {
    Timer.stop();
    const runtime = StateStore.getRuntime();
    const settings = StateStore.getSettings();

    if (runtime.currentMode === 'pomodoro') {
      runtime.sessionCount++;
      const isLong = runtime.sessionCount >= settings.sessionsPerCycle;
      if (isLong) {
        runtime.sessionCount = 0;
      }
      this.applyTimerMode(isLong ? 'longBreak' : 'shortBreak');
    } else {
      this.applyTimerMode('pomodoro');
    }

    EventBus.emit('timer:skipped');
    EventBus.emit('ui:show-toast', { message: '⏭ Sesión saltada', type: 'info' });
  }

  /**
   * Transition to a specific timer mode upon tab selection.
   * @param {string} mode - 'pomodoro' | 'shortBreak' | 'longBreak'
   */
  static handleModeTabClick(mode) {
    Timer.stop();
    this.applyTimerMode(mode);
    
    const modeLabels = {
      pomodoro: 'Pomodoro',
      shortBreak: 'Descanso Corto',
      longBreak: 'Descanso Largo'
    };
    EventBus.emit('ui:show-toast', { 
      message: `Cambiado a ${modeLabels[mode] || mode}`, 
      type: 'info' 
    });
  }

  /**
   * Apply timer duration parameters and broadcast the mode shift.
   * @param {string} mode 
   * @param {boolean} [softReset] - Keep remaining counter state if possible
   */
  static applyTimerMode(mode, softReset = false) {
    const runtime = StateStore.getRuntime();
    runtime.currentMode = mode;

    const duration = Timer.getDuration(mode);
    if (!softReset || runtime.timeRemaining === runtime.totalTime) {
      Timer.reset(duration);
    } else {
      runtime.totalTime = duration;
    }

    EventBus.emit('timer:modechange', { mode, duration });
  }

  /**
   * Orchestrate logic execution upon countdown end.
   * @param {string} mode 
   */
  static handleComplete(mode) {
    // Trigger overlay visual completion and confetti
    EventBus.emit('timer:showcompletion', { mode });
  }

  /**
   * Move to next logical mode after overlay dismissal.
   */
  static startNextMode() {
    const runtime = StateStore.getRuntime();
    const settings = StateStore.getSettings();
    const mode = runtime.currentMode;

    if (mode === 'pomodoro') {
      runtime.sessionCount++;
      const isLong = runtime.sessionCount >= settings.sessionsPerCycle;
      const nextMode = isLong ? 'longBreak' : 'shortBreak';
      if (isLong) {
        runtime.sessionCount = 0;
      }

      this.applyTimerMode(nextMode);

      if (settings.autoStartBreaks) {
        setTimeout(() => this.handleStartPause(), 500);
      }
    } else {
      this.applyTimerMode('pomodoro');

      if (settings.autoStartPomodoros) {
        setTimeout(() => this.handleStartPause(), 500);
      }
    }
  }

  /**
   * Toggle fullscreen focus mode states.
   */
  static toggleFocusMode() {
    const runtime = StateStore.getRuntime();
    runtime.focusMode = !runtime.focusMode;

    document.body.classList.toggle('focus-mode', runtime.focusMode);

    if (runtime.focusMode) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      EventBus.emit('ui:show-toast', { message: '🎯 Modo Focus activado — solo el cronómetro', type: 'info' });
    } else {
      document.exitFullscreen?.().catch(() => {});
      EventBus.emit('ui:show-toast', { message: '👁 Modo normal restaurado', type: 'info' });
    }
    
    EventBus.emit('ui:focusmodechange', { focusMode: runtime.focusMode });
  }

  /**
   * Intercept keyboard shortcuts.
   */
  static handleKeyboard(e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
    if (document.getElementById('settingsModal')?.classList.contains('visible')) return;

    switch (e.code) {
      case 'Space':
        e.preventDefault();
        this.handleStartPause();
        break;
      case 'KeyR':
        e.preventDefault();
        this.handleReset();
        break;
      case 'KeyS':
        e.preventDefault();
        this.handleSkip();
        break;
      case 'KeyM':
        e.preventDefault();
        {
          const runtime = StateStore.getRuntime();
          runtime.isMuted = !runtime.isMuted;
          EventBus.emit('ui:show-toast', { 
            message: runtime.isMuted ? '🔇 Silenciado' : '🔊 Sonido activado', 
            type: 'info' 
          });
        }
        break;
      case 'Escape':
        EventBus.emit('settings:close');
        EventBus.emit('timer:hidecompletion');
        break;
    }
  }

  /**
   * Wire DOM buttons and window keyboard triggers.
   */
  static wireEvents() {
    // Buttons
    document.getElementById('startPauseBtn')?.addEventListener('click', () => this.handleStartPause());
    document.getElementById('resetBtn')?.addEventListener('click', () => this.handleReset());
    document.getElementById('skipBtn')?.addEventListener('click', () => this.handleSkip());
    document.getElementById('focusModeBtn')?.addEventListener('click', () => this.toggleFocusMode());

    // Mode tab buttons
    document.querySelectorAll('.mode-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        this.handleModeTabClick(tab.dataset.mode);
      });
    });

    // Keyboard capture
    document.addEventListener('keydown', e => this.handleKeyboard(e));
    
    // Adjust durations when user updates settings values
    EventBus.on('settings:updated', () => {
      this.applyTimerMode(StateStore.getRuntime().currentMode, true);
    });
  }
}
