/**
 * FocusFlow — StatisticsController
 * Computes, aggregates, and persists session statistics, streaks, and productivity badge milestones.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class StatisticsController {
  /**
   * Register observers to compute stats when focus sessions finish or statuses shift.
   */
  static init() {
    EventBus.on('timer:complete', ({ mode }) => {
      if (mode === 'pomodoro') {
        const data = StateStore.getData();
        const settings = StateStore.getSettings();
        
        // Push session node to data
        const session = {
          date:      StateStore.todayStr(),
          mode:      'pomodoro',
          duration:  settings.pomodoroTime,
          timestamp: Date.now(),
        };
        data.sessions.push(session);
        data.stats.totalSessions++;
        data.stats.totalMinutes += settings.pomodoroTime;

        // Perform domain calculations
        StateStore.updateStreak();
        StateStore.computeTodayStats();
        StateStore.save();
        
        EventBus.emit('stats:updated');
      }
    });

    EventBus.on('timer:status', () => {
      EventBus.emit('stats:updated');
    });
  }

  /**
   * Return aggregated stats and badge descriptors.
   * @returns {Object} Stats package
   */
  static getStats() {
    const runtime = StateStore.getRuntime();
    const data = StateStore.getData();

    // Re-verify daily aggregates
    StateStore.computeTodayStats();

    const totalMins = data.stats.totalMinutes;
    const todayMins = runtime.todayMinutes;
    const sessions = data.sessions.filter(s => s.mode === 'pomodoro');
    
    const totalHours = (totalMins / 60).toFixed(1);
    const todayHours = todayMins >= 60
      ? `${Math.floor(todayMins / 60)}h ${todayMins % 60}m`
      : `0h ${todayMins}m`;

    let longest = 0;
    let avg = 0;
    if (sessions.length > 0) {
      longest = Math.max(...sessions.map(s => s.duration || 0));
      const days = new Set(sessions.map(s => s.date)).size;
      avg = days > 0 ? Math.round(sessions.length / days) : 0;
    }

    // Determine productivity badge thresholds
    let label = 'Listo';
    let badge = '⚡';

    if (runtime.completedToday >= 8)       { label = 'Productivo'; badge = '🔥'; }
    else if (runtime.completedToday >= 4)  { label = 'En flujo';   badge = '⚡'; }
    else if (runtime.completedToday >= 2)  { label = 'Calentando'; badge = '🌱'; }
    else if (runtime.timerRunning)         { label = 'Activo';      badge = '💪'; }

    return {
      completedToday: runtime.completedToday,
      todayHours,
      totalHours,
      streak: data.stats.streak,
      totalSessions: data.stats.totalSessions,
      longest: longest > 0 ? `${longest} min` : '—',
      avg: avg > 0 ? `${avg} ses/día` : '—',
      productivityLabel: label,
      productivityBadge: badge
    };
  }
}
