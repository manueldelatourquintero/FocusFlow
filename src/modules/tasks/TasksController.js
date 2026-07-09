/**
 * FocusFlow — TasksController
 * Manages the domain logic and operations for task CRUD, state updates, and persistence triggers.
 */

'use strict';

import { StateStore } from '../../domain/StateStore.js';
import { EventBus } from '../../core/EventBus.js';

export class TasksController {
  static #saveTimeout = null;

  /**
   * Listen to timer events to increment pomodoros completed on active tasks.
   */
  static init() {
    EventBus.on('timer:complete', ({ mode }) => {
      if (mode === 'pomodoro') {
        const runtime = StateStore.getRuntime();
        if (runtime.activeTaskId) {
          const task = this.getAll().find(t => t.id === runtime.activeTaskId);
          if (task) {
            task.pomodorosDone++;
            this.scheduleSave();
            EventBus.emit('tasks:updated');
          }
        }
      }
    });
  }

  /**
   * Get all tasks in the store.
   * @returns {Array} List of task objects
   */
  static getAll() {
    return StateStore.getData().tasks;
  }

  /**
   * Get subset of tasks by filter.
   * @param {string} filter - 'all' | 'pending' | 'completed'
   * @returns {Array} List of task objects
   */
  static getFiltered(filter) {
    const all = this.getAll();
    if (filter === 'pending')   return all.filter(t => !t.completed);
    if (filter === 'completed') return all.filter(t => t.completed);
    return all;
  }

  /**
   * Create and add a new task.
   * @param {string} text 
   * @param {string} [priority] - 'low' | 'medium' | 'high'
   * @param {number} [pomodoros] - Estimated pomodoros count
   * @returns {Object} Created task object
   */
  static add(text, priority = 'medium', pomodoros = 1) {
    const task = {
      id:           Date.now().toString(36) + Math.random().toString(36).slice(2),
      text:         text.trim(),
      completed:    false,
      priority,
      pomodoros:    parseInt(pomodoros) || 1,
      pomodorosDone: 0,
      createdAt:    Date.now(),
    };
    StateStore.getData().tasks.unshift(task);
    this.scheduleSave();
    EventBus.emit('tasks:updated');
    return task;
  }

  /**
   * Remove a task by its unique ID.
   * @param {string} id 
   */
  static remove(id) {
    const data = StateStore.getData();
    data.tasks = data.tasks.filter(t => t.id !== id);
    const runtime = StateStore.getRuntime();
    if (runtime.activeTaskId === id) {
      runtime.activeTaskId = null;
    }
    this.scheduleSave();
    EventBus.emit('tasks:updated');
  }

  /**
   * Toggle completed status of a task.
   * @param {string} id 
   */
  static toggle(id) {
    const task = this.getAll().find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      this.scheduleSave();
      EventBus.emit('tasks:updated');
    }
  }

  /**
   * Remove all completed tasks.
   */
  static clearCompleted() {
    const data = StateStore.getData();
    data.tasks = this.getAll().filter(t => !t.completed);
    this.scheduleSave();
    EventBus.emit('tasks:updated');
  }

  /**
   * Toggle a task as active/focused or inactive.
   * @param {string} id 
   */
  static toggleActive(id) {
    const runtime = StateStore.getRuntime();
    runtime.activeTaskId = runtime.activeTaskId === id ? null : id;
    EventBus.emit('tasks:updated');
  }

  /**
   * Set tasks filter status.
   * @param {string} filter - 'all' | 'pending' | 'completed'
   */
  static setFilter(filter) {
    const runtime = StateStore.getRuntime();
    runtime.taskFilter = filter;
    EventBus.emit('tasks:updated');
  }

  /**
   * Schedule state save operation with simple debounce.
   */
  static scheduleSave() {
    clearTimeout(this.#saveTimeout);
    this.#saveTimeout = setTimeout(() => {
      StateStore.save();
      EventBus.emit('tasks:saved');
    }, 500);
  }

  /**
   * Get pending tasks count.
   * @returns {number} Pending tasks count
   */
  static getPendingCount() {
    return this.getAll().filter(t => !t.completed).length;
  }
}
