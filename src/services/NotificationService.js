/**
 * FocusFlow — NotificationService
 * Wrapper for browser system push notifications.
 */

'use strict';

import { StateStore } from '../domain/StateStore.js';
import { EventBus } from '../core/EventBus.js';

export class NotificationService {
  /**
   * Initialize notification event listeners.
   */
  static init() {
    EventBus.on('timer:complete', ({ mode }) => {
      const settings = StateStore.getSettings();
      if (mode === 'pomodoro') {
        this.send(
          '¡Sesión completada!',
          `¡Buen trabajo! Tomaste ${settings.pomodoroTime} min de concentración.`
        );
      } else {
        this.send(
          '¡Descanso terminado!',
          'Es hora de volver al trabajo.'
        );
      }
    });
  }
  /**
   * Request system permission for notifications.
   * @returns {Promise<boolean>} Granted status
   */
  static async requestPermission() {
    if (!('Notification' in window)) return false;
    if (Notification.permission === 'granted') return true;
    const result = await Notification.requestPermission();
    return result === 'granted';
  }

  /**
   * Send a browser notification if settings permit.
   * @param {string} title 
   * @param {string} body 
   * @param {string} [icon] - Emoji representation or icon
   */
  static send(title, body, icon = '🍅') {
    const settings = StateStore.getSettings();
    if (!settings.notificationsEnabled) return;
    if (Notification.permission !== 'granted') return;

    try {
      new Notification(`FocusFlow — ${title}`, {
        body,
        icon: `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><text y="26" font-size="28">${icon}</text></svg>`,
      });
    } catch (e) {
      console.warn('[NotificationService] Notification error:', e);
    }
  }
}
