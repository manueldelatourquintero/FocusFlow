/**
 * FocusFlow — CompletionOverlay
 * Presentation component showing completion alerts, Confetti animations, and handling auto-dismiss timeout intervals.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';
import { Confetti } from './Confetti.js';

export class CompletionOverlay {
  static #overlayEl = null;
  static #emojiEl = null;
  static #titleEl = null;
  static #subtitleEl = null;
  static #sessionsEl = null;
  static #timeEl = null;
  static #continueBtn = null;
  static #timeoutId = null;

  /**
   * Cache DOM nodes and subscribe to completion notifications.
   */
  static init() {
    this.#overlayEl = document.getElementById('completionOverlay');
    this.#emojiEl = document.getElementById('completionEmoji');
    this.#titleEl = document.getElementById('completionTitle');
    this.#subtitleEl = document.getElementById('completionSubtitle');
    this.#sessionsEl = document.getElementById('compSessions');
    this.#timeEl = document.getElementById('compTime');
    this.#continueBtn = document.getElementById('completionContinueBtn');

    this.wireEvents();

    EventBus.on('timer:showcompletion', ({ mode }) => {
      this.show(mode);
    });

    EventBus.on('timer:hidecompletion', () => {
      this.hide();
    });
  }

  /**
   * Render completion data and layout details, launch confetti, and set auto-dismiss timer.
   * @param {string} mode - 'pomodoro' | 'shortBreak' | 'longBreak'
   */
  static show(mode) {
    if (!this.#overlayEl) return;
    const runtime = StateStore.getRuntime();

    const isPomodoro = mode === 'pomodoro';
    if (this.#emojiEl) this.#emojiEl.textContent = isPomodoro ? '🎉' : '✅';
    if (this.#titleEl) this.#titleEl.textContent = isPomodoro ? '¡Pomodoro completado!' : '¡Descanso terminado!';
    if (this.#subtitleEl) this.#subtitleEl.textContent = isPomodoro
      ? `¡Excelente trabajo! Has completado ${runtime.completedToday} sesión${runtime.completedToday !== 1 ? 'es' : ''} hoy.`
      : 'Listo para volver al trabajo. ¡Tú puedes!';

    if (this.#sessionsEl) this.#sessionsEl.textContent = runtime.completedToday;
    if (this.#timeEl) {
      const m = runtime.todayMinutes;
      this.#timeEl.textContent = m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
    }

    this.#overlayEl.classList.add('visible');
    this.#overlayEl.setAttribute('aria-hidden', 'false');

    if (isPomodoro) {
      Confetti.launch();
    }

    // Set 5-second automatic close timeout
    clearTimeout(this.#timeoutId);
    this.#timeoutId = setTimeout(() => {
      this.dismiss();
    }, 5000);
  }

  /**
   * Hide completion card from view.
   */
  static hide() {
    if (!this.#overlayEl) return;
    this.#overlayEl.classList.remove('visible');
    this.#overlayEl.setAttribute('aria-hidden', 'true');
    clearTimeout(this.#timeoutId);
  }

  /**
   * Dismiss overlay and broadcast complete trigger to transition modes.
   */
  static dismiss() {
    this.hide();
    EventBus.emit('timer:complete:continue');
  }

  /**
   * Wire overlay button click listeners.
   */
  static wireEvents() {
    this.#continueBtn?.addEventListener('click', () => {
      this.dismiss();
    });
  }
}
