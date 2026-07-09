/**
 * FocusFlow — TooltipController
 * Listens to hover events and displays dynamic tooltips for elements with a data-tooltip attribute.
 */

'use strict';

export class TooltipController {
  static #tooltipEl = null;

  /**
   * Bind dynamic tooltips to DOM elements.
   */
  static init() {
    this.#tooltipEl = document.getElementById('globalTooltip');
    if (!this.#tooltipEl) return;

    document.addEventListener('mouseover', e => {
      const target = e.target.closest('[data-tooltip]');
      if (!target) return;

      this.#tooltipEl.textContent = target.dataset.tooltip;
      this.#tooltipEl.classList.add('visible');

      const rect = target.getBoundingClientRect();
      const tipW = this.#tooltipEl.offsetWidth;
      let left = rect.left + rect.width / 2 - tipW / 2;
      let top  = rect.bottom + 8;

      // Clamping tooltips inside the browser window viewport boundaries
      left = Math.max(8, Math.min(left, window.innerWidth - tipW - 8));
      if (top + 30 > window.innerHeight) top = rect.top - 34;

      this.#tooltipEl.style.left = `${left}px`;
      this.#tooltipEl.style.top  = `${top}px`;
    });

    document.addEventListener('mouseout', e => {
      if (!e.target.closest('[data-tooltip]')) return;
      this.#tooltipEl.classList.remove('visible');
    });
  }
}
