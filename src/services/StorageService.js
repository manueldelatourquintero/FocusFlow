/**
 * FocusFlow — StorageService
 * Wrapper for localStorage read/write operations.
 */

'use strict';

export class StorageService {
  /**
   * Get an item from localStorage.
   * @param {string} key 
   * @returns {Object|null}
   */
  static get(key) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch (e) {
      console.warn(`[StorageService] Could not load key "${key}":`, e);
      return null;
    }
  }

  /**
   * Set an item in localStorage.
   * @param {string} key 
   * @param {Object} value 
   * @returns {boolean} Success status
   */
  static set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn(`[StorageService] Could not save key "${key}":`, e);
      return false;
    }
  }

  /**
   * Remove an item from localStorage.
   * @param {string} key 
   * @returns {boolean} Success status
   */
  static remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      console.warn(`[StorageService] Could not remove key "${key}":`, e);
      return false;
    }
  }
}
