/**
 * FocusFlow — ClockController
 * Periodically updates the current time and date in the UI header.
 */

'use strict';

export class ClockController {
  static #timeEl = null;
  static #dateEl = null;
  static #intervalId = null;

  /**
   * Cache DOM elements and start the clock interval.
   */
  static init() {
    this.#timeEl = document.getElementById('currentTime');
    this.#dateEl = document.getElementById('currentDate');
    
    this.update();
    this.#intervalId = setInterval(() => this.update(), 1000);
  }

  /**
   * Refresh DOM text with the current formatted date and time.
   */
  static update() {
    const now = new Date();
    const time = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const date = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });

    if (this.#timeEl) this.#timeEl.textContent = time;
    if (this.#dateEl) this.#dateEl.textContent = date;
  }
}
