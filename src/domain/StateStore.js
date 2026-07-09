/**
 * FocusFlow — StateStore
 * Domain state management and persistence orchestrator.
 */

'use strict';

import { StorageService } from '../services/StorageService.js';
import { EventBus } from '../core/EventBus.js';

const STORAGE_KEY = 'focusflow_v2';

const DEFAULT_SETTINGS = {
  pomodoroTime:    25,
  shortBreakTime:  5,
  longBreakTime:   15,
  sessionsPerCycle: 4,
  autoStartBreaks:  false,
  autoStartPomodoros: false,
  soundEnabled:    true,
  notificationsEnabled: false,
  volume:          70,
  theme:           'dark',
};

const DEFAULT_DATA = {
  sessions: [],           // { date, mode, duration, timestamp }
  tasks: [],              // { id, text, completed, priority, pomodoros, pomodorosDone }
  stats: {
    totalSessions: 0,
    totalMinutes:  0,
    streak:        0,
    lastActiveDate: null,
  },
  lastReset: null,
};

let _state = {
  settings: { ...DEFAULT_SETTINGS },
  data:     JSON.parse(JSON.stringify(DEFAULT_DATA)),
  runtime: {
    currentMode:       'pomodoro',   // 'pomodoro' | 'shortBreak' | 'longBreak'
    timerRunning:      false,
    timeRemaining:     DEFAULT_SETTINGS.pomodoroTime * 60,
    totalTime:         DEFAULT_SETTINGS.pomodoroTime * 60,
    sessionCount:      0,            // sessions in current cycle
    completedToday:    0,
    todayMinutes:      0,
    isMuted:           false,
    focusMode:         false,
    activeTaskId:      null,
    taskFilter:        'all',
  },
};

export class StateStore {
  /**
   * Get the whole state.
   */
  static get() {
    return _state;
  }

  /**
   * Get application settings.
   */
  static getSettings() {
    return _state.settings;
  }

  /**
   * Get application runtime state.
   */
  static getRuntime() {
    return _state.runtime;
  }

  /**
   * Get user data (sessions, tasks, accumulated stats).
   */
  static getData() {
    return _state.data;
  }

  /**
   * Load persisted state from localStorage.
   */
  static load() {
    try {
      const parsed = StorageService.get(STORAGE_KEY);
      if (!parsed) return;
      if (parsed.settings) Object.assign(_state.settings, parsed.settings);
      if (parsed.data)     Object.assign(_state.data, parsed.data);
    } catch (e) {
      console.warn('[FocusFlow] Could not load state:', e);
    }
  }

  /**
   * Persist state to localStorage.
   */
  static save() {
    try {
      StorageService.set(STORAGE_KEY, {
        settings: _state.settings,
        data:     _state.data,
      });
      EventBus.emit('state:saved');
    } catch (e) {
      console.warn('[FocusFlow] Could not save state:', e);
    }
  }

  /**
   * Get today's ISO date string.
   */
  static todayStr() {
    return new Date().toISOString().slice(0, 10);
  }

  /**
   * Compute today's statistics based on completed sessions.
   */
  static computeTodayStats() {
    const today = this.todayStr();
    const todaySessions = _state.data.sessions.filter(s => s.date === today && s.mode === 'pomodoro');
    _state.runtime.completedToday = todaySessions.length;
    _state.runtime.todayMinutes   = todaySessions.reduce((acc, s) => acc + (s.duration || 0), 0);
  }

  /**
   * Update consecutive days streak.
   */
  static updateStreak() {
    const today     = this.todayStr();
    const last      = _state.data.stats.lastActiveDate;
    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
    const yStr      = yesterday.toISOString().slice(0, 10);

    if (last === today) return;
    if (last === yStr) {
      _state.data.stats.streak++;
    } else if (last !== today) {
      _state.data.stats.streak = 1;
    }
    _state.data.stats.lastActiveDate = today;
  }

  /**
   * Reset settings to default values.
   */
  static resetSettings() {
    _state.settings = { ...DEFAULT_SETTINGS };
    this.save();
    EventBus.emit('settings:reset');
  }
}
