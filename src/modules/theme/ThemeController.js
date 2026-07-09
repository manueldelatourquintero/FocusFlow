/**
 * FocusFlow — ThemeController
 * Manages application themes (dark/light), applies theme attributes to DOM, and saves preferences.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class ThemeController {
  static #themeToggleBtn = null;
  static #themeIcon = null;

  /**
   * Bind event listeners and set up default state theme.
   */
  static init() {
    this.#themeToggleBtn = document.getElementById('themeToggle');
    this.#themeIcon = document.getElementById('themeIcon');

    // Apply saved theme
    const settings = StateStore.getSettings();
    this.applyTheme(settings.theme || 'dark');

    // Wire up toggle button
    this.#themeToggleBtn?.addEventListener('click', () => {
      const current = StateStore.getSettings().theme;
      const nextTheme = current === 'dark' ? 'light' : 'dark';
      this.applyTheme(nextTheme);
    });
  }

  /**
   * Set theme attribute, toggle icons, save choice, and notify subscribers.
   * @param {string} theme - 'dark' | 'light'
   */
  static applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    StateStore.getSettings().theme = theme;
    StateStore.save();

    if (this.#themeIcon) {
      if (theme === 'dark') {
        this.#themeIcon.innerHTML = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
      } else {
        this.#themeIcon.innerHTML = `<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`;
      }
    }

    // Trigger charts redraw or background adjustment
    EventBus.emit('theme:change', { theme });
  }
}
