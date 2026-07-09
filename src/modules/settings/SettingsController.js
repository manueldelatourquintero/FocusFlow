/**
 * FocusFlow — SettingsController
 * Encapsulates the operations for updating, persisting, and resetting settings data.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { NotificationService } from '../../services/NotificationService.js';
import { EventBus } from '../../core/EventBus.js';

export class SettingsController {
  /**
   * Request settings modal display.
   */
  static open() {
    EventBus.emit('settings:open');
  }

  /**
   * Request settings modal hide.
   */
  static close() {
    EventBus.emit('settings:close');
  }

  /**
   * Save incoming config values, register notification requests if enabled, and save state.
   * @param {Object} settings - New settings configuration dictionary
   */
  static async save(settings) {
    const s = StateStore.getSettings();
    
    // Assign fields
    s.pomodoroTime         = parseInt(settings.pomodoroTime);
    s.shortBreakTime       = parseInt(settings.shortBreakTime);
    s.longBreakTime        = parseInt(settings.longBreakTime);
    s.sessionsPerCycle     = parseInt(settings.sessionsPerCycle);
    s.autoStartBreaks      = !!settings.autoStartBreaks;
    s.autoStartPomodoros   = !!settings.autoStartPomodoros;
    s.soundEnabled         = !!settings.soundEnabled;
    s.notificationsEnabled = !!settings.notificationsEnabled;
    s.volume               = parseInt(settings.volume);

    if (s.notificationsEnabled) {
      await NotificationService.requestPermission();
    }

    StateStore.save();
    
    EventBus.emit('settings:updated', { settings: s });
    EventBus.emit('ui:show-toast', { message: '✅ Configuración guardada', type: 'success' });
  }

  /**
   * Reset config values back to hardcoded defaults.
   */
  static reset() {
    StateStore.resetSettings();
    EventBus.emit('settings:open'); // Open/Refresh modal view with new loaded values
    EventBus.emit('ui:show-toast', { message: 'Configuración restablecida', type: 'info' });
  }
}
