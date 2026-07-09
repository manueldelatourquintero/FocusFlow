/**
 * FocusFlow — EventBus
 * Core utility for pub/sub decoupled communication between modules.
 */

'use strict';

export class EventBus {
  static #listeners = {};

  /**
   * Subscribe to an event.
   * @param {string} event - Event name
   * @param {function} callback - Callback function
   * @returns {function} Unsubscribe function
   */
  static on(event, callback) {
    if (!this.#listeners[event]) {
      this.#listeners[event] = [];
    }
    this.#listeners[event].push(callback);
    
    return () => {
      this.#listeners[event] = this.#listeners[event].filter(cb => cb !== callback);
    };
  }

  /**
   * Emit an event to all subscribers.
   * @param {string} event - Event name
   * @param {*} data - Payload data
   */
  static emit(event, data) {
    if (!this.#listeners[event]) return;
    this.#listeners[event].forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error(`[EventBus] Error in listener for event "${event}":`, error);
      }
    });
  }

  /**
   * Clear listeners.
   * @param {string} [event] - Optional specific event to clear. Clears all if omitted.
   */
  static clear(event) {
    if (event) {
      delete this.#listeners[event];
    } else {
      this.#listeners = {};
    }
  }
}
