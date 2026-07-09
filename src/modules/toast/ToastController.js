/**
 * FocusFlow — ToastController
 * Listens to toast events on the EventBus and presents temporary toast alerts in the UI.
 */

'use strict';

import { EventBus } from '../../core/EventBus.js';

export class ToastController {
  static #containerEl = null;

  /**
   * Bind to the toast container element and register event listeners.
   */
  static init() {
    this.#containerEl = document.getElementById('toastContainer');
    if (!this.#containerEl) return;

    // Subscribe to toast notification triggers
    EventBus.on('ui:show-toast', ({ message, type }) => {
      this.show(message, type || 'info');
    });
  }

  /**
   * Inject and animate a notification toast block.
   * @param {string} message - Text message to present
   * @param {string} [type] - 'success' | 'error' | 'info' | 'warning'
   */
  static show(message, type = 'info') {
    if (!this.#containerEl) return;

    const toast = document.createElement('div');
    toast.className = 'toast';

    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;

    this.#containerEl.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove(), { once: true });
    }, 3000);
  }
}
