/**
 * FocusFlow — StatsPanel
 * Presenter module to render numeric metrics, streaks, and badges in the sidebar.
 */

'use strict';

import { StatisticsController } from './StatisticsController.js';
import { EventBus } from '../../core/EventBus.js';

export class StatsPanel {
  static #statSessionsEl = null;
  static #statTimeTodayEl = null;
  static #statTotalTimeEl = null;
  static #statStreakEl = null;
  static #statTotalSessionsEl = null;
  static #statLongestEl = null;
  static #statAvgEl = null;
  static #productivityLabelEl = null;
  static #productivityIconEl = null;
  static #collapseBtn = null;

  /**
   * Cache DOM elements, bind collapse click triggers, and subscribe to updates.
   */
  static init() {
    this.#statSessionsEl = document.getElementById('statSessions');
    this.#statTimeTodayEl = document.getElementById('statTimeToday');
    this.#statTotalTimeEl = document.getElementById('statTotalTime');
    this.#statStreakEl = document.getElementById('statStreak');
    this.#statTotalSessionsEl = document.getElementById('statTotalSessions');
    this.#statLongestEl = document.getElementById('statLongest');
    this.#statAvgEl = document.getElementById('statAvg');
    this.#productivityLabelEl = document.getElementById('productivityLabel');
    this.#productivityIconEl = document.querySelector('.productivity-icon');
    this.#collapseBtn = document.getElementById('statsCollapseBtn');

    this.wireEvents();
    this.render();

    // Re-render when stats are updated or calculated
    EventBus.on('stats:updated', () => this.render());
  }

  /**
   * Refresh numeric spans in sidebar stats lists.
   */
  static render() {
    const stats = StatisticsController.getStats();

    if (this.#statSessionsEl)      this.#statSessionsEl.textContent = stats.completedToday;
    if (this.#statTimeTodayEl)     this.#statTimeTodayEl.textContent = stats.todayHours;
    if (this.#statTotalTimeEl)     this.#statTotalTimeEl.textContent = `${stats.totalHours}h`;
    if (this.#statStreakEl)        this.#statStreakEl.textContent = stats.streak;
    if (this.#statTotalSessionsEl) this.#statTotalSessionsEl.textContent = stats.totalSessions;
    if (this.#statLongestEl)       this.#statLongestEl.textContent = stats.longest;
    if (this.#statAvgEl)           this.#statAvgEl.textContent = stats.avg;

    if (this.#productivityLabelEl) this.#productivityLabelEl.textContent = stats.productivityLabel;
    if (this.#productivityIconEl)  this.#productivityIconEl.textContent = stats.productivityBadge;
  }

  /**
   * Bind collapse trigger for sidebar.
   */
  static wireEvents() {
    this.#collapseBtn?.addEventListener('click', () => {
      const panel = document.querySelector('.stats-panel');
      panel?.classList.toggle('collapsed');
    });
  }
}
