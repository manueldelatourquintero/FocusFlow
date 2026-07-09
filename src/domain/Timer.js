/**
 * FocusFlow — Timer
 * Domain core timer logic. Handles the setInterval count.
 */

'use strict';

import { StateStore } from './StateStore.js';
import { EventBus } from '../core/EventBus.js';

export class Timer {
  static #intervalId = null;

  /**
   * Start the timer countdown.
   */
  static start() {
    if (this.#intervalId) return;

    const runtime = StateStore.getRuntime();
    runtime.timerRunning = true;
    EventBus.emit('timer:status', { running: true });

    this.#intervalId = setInterval(() => {
      runtime.timeRemaining--;

      if (runtime.timeRemaining <= 0) {
        runtime.timeRemaining = 0;
        this.stop();
        // Emit tick at 0 first
        EventBus.emit('timer:tick', { 
          timeRemaining: runtime.timeRemaining, 
          totalTime: runtime.totalTime 
        });
        EventBus.emit('timer:complete', { mode: runtime.currentMode });
      } else {
        EventBus.emit('timer:tick', { 
          timeRemaining: runtime.timeRemaining, 
          totalTime: runtime.totalTime 
        });
      }
    }, 1000);
  }

  /**
   * Stop/Pause the timer countdown.
   */
  static stop() {
    if (this.#intervalId) {
      clearInterval(this.#intervalId);
      this.#intervalId = null;
    }
    
    const runtime = StateStore.getRuntime();
    runtime.timerRunning = false;
    EventBus.emit('timer:status', { running: false });
  }

  /**
   * Reset the timer to a specific duration in seconds.
   * @param {number} seconds 
   */
  static reset(seconds) {
    this.stop();
    const runtime = StateStore.getRuntime();
    runtime.timeRemaining = seconds;
    runtime.totalTime = seconds;
    EventBus.emit('timer:tick', { 
      timeRemaining: runtime.timeRemaining, 
      totalTime: runtime.totalTime 
    });
  }

  /**
   * Get the duration in seconds for a specific mode from settings.
   * @param {string} mode - 'pomodoro' | 'shortBreak' | 'longBreak'
   * @returns {number} duration in seconds
   */
  static getDuration(mode) {
    const settings = StateStore.getSettings();
    const map = {
      pomodoro:   settings.pomodoroTime   * 60,
      shortBreak: settings.shortBreakTime * 60,
      longBreak:  settings.longBreakTime  * 60,
    };
    return map[mode] || settings.pomodoroTime * 60;
  }
}
