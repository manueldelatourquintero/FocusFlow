/**
 * FocusFlow — SettingsModal
 * Handles rendering the settings forms, plus/minus triggers, volume sliders, and modal close triggers.
 */

'use strict';

import { SettingsController } from './SettingsController.js';
import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class SettingsModal {
  static #modalEl = null;
  static #closeBtn = null;
  static #openBtn = null;
  static #saveBtn = null;
  static #resetBtn = null;
  static #volumeSlider = null;
  static #volumeValueEl = null;
  
  // Input fields
  static #pomodoroInput = null;
  static #shortBreakInput = null;
  static #longBreakInput = null;
  static #sessionsInput = null;
  static #autoBreakCheck = null;
  static #autoPomodoroCheck = null;
  static #soundCheck = null;
  static #notificationsCheck = null;

  /**
   * Bind properties to DOM elements, setup events, and register observers.
   */
  static init() {
    this.#modalEl = document.getElementById('settingsModal');
    this.#closeBtn = document.getElementById('settingsClose');
    this.#openBtn = document.getElementById('settingsBtn');
    this.#saveBtn = document.getElementById('saveSettingsBtn');
    this.#resetBtn = document.getElementById('resetSettingsBtn');
    this.#volumeSlider = document.getElementById('settingVolume');
    this.#volumeValueEl = document.getElementById('volumeValue');
    
    this.#pomodoroInput = document.getElementById('settingPomodoro');
    this.#shortBreakInput = document.getElementById('settingShortBreak');
    this.#longBreakInput = document.getElementById('settingLongBreak');
    this.#sessionsInput = document.getElementById('settingSessions');
    this.#autoBreakCheck = document.getElementById('settingAutoBreak');
    this.#autoPomodoroCheck = document.getElementById('settingAutoPomodoro');
    this.#soundCheck = document.getElementById('settingSound');
    this.#notificationsCheck = document.getElementById('settingNotifications');

    this.wireEvents();

    // Subscribe to modal display triggers
    EventBus.on('settings:open', () => this.show());
    EventBus.on('settings:close', () => this.hide());
  }

  /**
   * Populate setting inputs with actual state parameters and display modal.
   */
  static show() {
    if (!this.#modalEl) return;
    
    const settings = StateStore.getSettings();
    if (this.#pomodoroInput) this.#pomodoroInput.value = settings.pomodoroTime;
    if (this.#shortBreakInput) this.#shortBreakInput.value = settings.shortBreakTime;
    if (this.#longBreakInput) this.#longBreakInput.value = settings.longBreakTime;
    if (this.#sessionsInput) this.#sessionsInput.value = settings.sessionsPerCycle;
    if (this.#autoBreakCheck) this.#autoBreakCheck.checked = settings.autoStartBreaks;
    if (this.#autoPomodoroCheck) this.#autoPomodoroCheck.checked = settings.autoStartPomodoros;
    if (this.#soundCheck) this.#soundCheck.checked = settings.soundEnabled;
    if (this.#notificationsCheck) this.#notificationsCheck.checked = settings.notificationsEnabled;
    if (this.#volumeSlider) this.#volumeSlider.value = settings.volume;
    if (this.#volumeValueEl) this.#volumeValueEl.textContent = `${settings.volume}%`;

    this.#modalEl.classList.add('visible');
    this.#modalEl.setAttribute('aria-hidden', 'false');
    this.#closeBtn?.focus();
  }

  /**
   * Hide settings modal and return focus back to configuration launch button.
   */
  static hide() {
    if (!this.#modalEl) return;
    this.#modalEl.classList.remove('visible');
    this.#modalEl.setAttribute('aria-hidden', 'true');
    this.#openBtn?.focus();
  }

  /**
   * Wire DOM buttons and forms events.
   */
  static wireEvents() {
    this.#openBtn?.addEventListener('click', () => SettingsController.open());
    this.#closeBtn?.addEventListener('click', () => SettingsController.close());
    
    this.#modalEl?.addEventListener('click', e => {
      if (e.target === this.#modalEl) SettingsController.close();
    });

    this.#saveBtn?.addEventListener('click', () => {
      SettingsController.save({
        pomodoroTime: this.#pomodoroInput?.value || 25,
        shortBreakTime: this.#shortBreakInput?.value || 5,
        longBreakTime: this.#longBreakInput?.value || 15,
        sessionsPerCycle: this.#sessionsInput?.value || 4,
        autoStartBreaks: this.#autoBreakCheck?.checked || false,
        autoStartPomodoros: this.#autoPomodoroCheck?.checked || false,
        soundEnabled: this.#soundCheck?.checked || false,
        notificationsEnabled: this.#notificationsCheck?.checked || false,
        volume: this.#volumeSlider?.value || 70,
      });
      SettingsController.close();
    });

    this.#resetBtn?.addEventListener('click', () => {
      SettingsController.reset();
    });

    this.#volumeSlider?.addEventListener('input', () => {
      if (this.#volumeValueEl) {
        this.#volumeValueEl.textContent = `${this.#volumeSlider.value}%`;
      }
    });

    // wire setting custom +/- helper buttons
    document.querySelectorAll('.setting-num-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        const action = btn.dataset.action;
        const targetId = btn.dataset.target;
        const input = document.getElementById(targetId);
        if (!input) return;

        const val = parseInt(input.value);
        const min = parseInt(input.min || 1);
        const max = parseInt(input.max || 99);

        if (action === 'inc') input.value = Math.min(val + 1, max);
        if (action === 'dec') input.value = Math.max(val - 1, min);
      });
    });
  }
}
