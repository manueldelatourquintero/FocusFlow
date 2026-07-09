/**
 * FocusFlow — ChartsRenderer
 * Renders weekly and monthly canvas bar charts from state data.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class ChartsRenderer {
  static #weeklyCanvas = null;
  static #monthlyCanvas = null;

  /**
   * Initialize canvas references, render charts, and listen for events.
   */
  static init() {
    this.#weeklyCanvas = document.getElementById('weeklyChart');
    this.#monthlyCanvas = document.getElementById('monthlyChart');

    // Perform initial draw
    this.renderAll();

    // Redraw charts when state stats or settings are updated
    EventBus.on('stats:updated', () => this.renderAll());
    
    // Adjust colors and redraw when theme shifts
    EventBus.on('theme:change', () => {
      // Delay redraw slightly so variables finish recalculation in stylesheet
      setTimeout(() => this.renderAll(), 350);
    });

    // Wire up resize listeners with debounce
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.renderAll(), 300);
    });
  }

  /**
   * Draw both weekly and monthly charts.
   */
  static renderAll() {
    this.updateWeekly();
    this.updateMonthly();
  }

  /**
   * Internal bar rendering function using basic 2D contexts.
   * @param {HTMLCanvasElement} canvasEl 
   * @param {Array} data 
   * @param {Array} labels 
   * @param {string} color 
   */
  static drawBars(canvasEl, data, labels, color) {
    if (!canvasEl) return;
    const dpr = window.devicePixelRatio || 1;
    const w   = canvasEl.offsetWidth  || 220;
    const h   = canvasEl.offsetHeight || 100;
    
    canvasEl.width  = w * dpr;
    canvasEl.height = h * dpr;
    
    const ctx = canvasEl.getContext('2d');
    ctx.scale(dpr, dpr);

    const max     = Math.max(...data, 1);
    const barW    = (w - (data.length - 1) * 6) / data.length;
    const padB    = 18;
    const chartH  = h - padB;

    // Fetch theme color values
    const style   = getComputedStyle(document.documentElement);
    const bg      = style.getPropertyValue('--bg-card').trim();
    const textMuted = style.getPropertyValue('--text-muted').trim();

    ctx.clearRect(0, 0, w, h);

    data.forEach((val, i) => {
      const x   = i * (barW + 6);
      const bH  = val > 0 ? Math.max((val / max) * chartH * 0.85, 4) : 0;
      const y   = chartH - bH;

      // Draw background bar columns
      ctx.fillStyle = bg;
      ctx.beginPath();
      this.roundRect(ctx, x, 0, barW, chartH, 4);
      ctx.fill();

      if (val > 0) {
        // Draw colored filled columns
        const grad = ctx.createLinearGradient(x, y, x, chartH);
        grad.addColorStop(0, color + 'CC');
        grad.addColorStop(1, color + '55');
        ctx.fillStyle = grad;
        ctx.beginPath();
        this.roundRect(ctx, x, y, barW, bH, 4);
        ctx.fill();
      }

      // Draw horizontal axis labels
      ctx.fillStyle = textMuted;
      ctx.font      = `bold ${Math.min(barW * 0.55, 9)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], x + barW / 2, h - 4);
    });
  }

  /**
   * Helper function for rendering rounded rectangle columns.
   */
  static roundRect(ctx, x, y, w, h, r) {
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /**
   * Extract and group today's weekly metrics to draw canvas.
   */
  static updateWeekly() {
    if (!this.#weeklyCanvas) return;
    
    const sessions = StateStore.getData().sessions.filter(s => s.mode === 'pomodoro');
    const days     = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const counts   = Array(7).fill(0);
    const now      = new Date();

    sessions.forEach(s => {
      const d = new Date(s.timestamp);
      const diff = Math.floor((now - d) / 86400000);
      if (diff < 7) {
        const idx = d.getDay();
        counts[idx]++;
      }
    });

    // Reorder lists starting from current weekday
    const today = now.getDay();
    const orderedCounts  = [...counts.slice(today + 1), ...counts.slice(0, today + 1)];
    const orderedLabels  = [...days.slice(today + 1), ...days.slice(0, today + 1)];

    const color = getComputedStyle(document.documentElement).getPropertyValue('--color-primary').trim() || '#3B82F6';
    this.drawBars(this.#weeklyCanvas, orderedCounts, orderedLabels, color);
  }

  /**
   * Extract monthly sessions and group into weekly chunks.
   */
  static updateMonthly() {
    if (!this.#monthlyCanvas) return;

    const sessions = StateStore.getData().sessions.filter(s => s.mode === 'pomodoro');
    const now      = new Date();
    const weeks    = ['S1', 'S2', 'S3', 'S4'];
    const counts   = Array(4).fill(0);

    sessions.forEach(s => {
      const d = new Date(s.timestamp);
      if (d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()) {
        const w = Math.min(Math.floor((d.getDate() - 1) / 7), 3);
        counts[w]++;
      }
    });

    const color = getComputedStyle(document.documentElement).getPropertyValue('--color-secondary').trim() || '#6366F1';
    this.drawBars(this.#monthlyCanvas, counts, weeks, color);
  }
}
