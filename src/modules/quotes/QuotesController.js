/**
 * FocusFlow — QuotesController
 * Manages the presentation layer for motivational quotes, fade animations, and intervals.
 */

'use strict';

import { QuotesManager } from '../../shared/quotes/QuotesData.js';
import { EventBus } from '../../core/EventBus.js';

export class QuotesController {
  static #quoteEl = null;
  static #intervalId = null;

  /**
   * Initialize quotes, wire up DOM and event listeners.
   */
  static init() {
    this.#quoteEl = document.getElementById('quoteText');
    if (!this.#quoteEl) return;

    this.#quoteEl.textContent = QuotesManager.getCurrent();
    
    // Start the periodic rotation
    this.startInterval();

    // Rotate quote whenever the timer starts running
    EventBus.on('timer:status', ({ running }) => {
      if (running) {
        this.rotate();
      }
    });
  }

  /**
   * Perform fade animation and update text content.
   */
  static rotate() {
    if (!this.#quoteEl) return;
    this.#quoteEl.style.opacity = '0';
    setTimeout(() => {
      this.#quoteEl.textContent = QuotesManager.next();
      this.#quoteEl.style.opacity = '1';
    }, 400);
  }

  /**
   * Start periodic rotation.
   */
  static startInterval() {
    this.stopInterval();
    this.#intervalId = setInterval(() => {
      this.rotate();
    }, 30000);
  }

  /**
   * Clear the periodic rotation interval.
   */
  static stopInterval() {
    if (this.#intervalId) {
      clearInterval(this.#intervalId);
      this.#intervalId = null;
    }
  }
}
