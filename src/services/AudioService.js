/**
 * FocusFlow — AudioService
 * Web Audio API synthesizer for playing cues and alarms without external assets.
 */

'use strict';

import { StateStore } from '../domain/StateStore.js';
import { EventBus } from '../core/EventBus.js';

export class AudioService {
  static #audioCtx = null;

  /**
   * Initialize audio event listeners.
   */
  static init() {
    EventBus.on('audio:start', () => this.playStart());
    EventBus.on('audio:pause', () => this.playPause());
    EventBus.on('audio:complete', () => this.playComplete());
  }

  /**
   * Lazily initialize and return the AudioContext.
   */
  static #getCtx() {
    if (!this.#audioCtx) {
      this.#audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return this.#audioCtx;
  }

  /**
   * Play a sequence of tones.
   * @param {Array} notes - [{freq, dur, type, gain}]
   * @param {number} [volume] - Base volume level (0 to 1)
   */
  static playSequence(notes, volume = 0.5) {
    const settings = StateStore.getSettings();
    const runtime = StateStore.getRuntime();
    if (!settings.soundEnabled || runtime.isMuted) return;

    try {
      const ctx = this.#getCtx();
      let startTime = ctx.currentTime;

      notes.forEach(({ freq, dur, type = 'sine', gain: gVal }) => {
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.type = type;
        osc.frequency.setValueAtTime(freq, startTime);

        const targetVolume = (gVal !== undefined ? gVal : volume) * (settings.volume / 100);
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(targetVolume, startTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + dur);

        osc.start(startTime);
        osc.stop(startTime + dur + 0.05);

        startTime += dur * 0.8;
      });
    } catch (e) {
      console.warn('[AudioService] Could not play sound sequence:', e);
    }
  }

  static playStart() {
    this.playSequence([
      { freq: 440, dur: 0.12 },
      { freq: 523, dur: 0.12 },
      { freq: 659, dur: 0.18 },
    ], 0.4);
  }

  static playPause() {
    this.playSequence([
      { freq: 523, dur: 0.1 },
      { freq: 440, dur: 0.15 },
    ], 0.3);
  }

  static playComplete() {
    this.playSequence([
      { freq: 523, dur: 0.15 },
      { freq: 659, dur: 0.15 },
      { freq: 784, dur: 0.15 },
      { freq: 1047, dur: 0.3 },
    ], 0.5);
  }

  static playBreakStart() {
    this.playSequence([
      { freq: 784, dur: 0.2 },
      { freq: 659, dur: 0.2 },
      { freq: 523, dur: 0.25, type: 'triangle' },
    ], 0.35);
  }

  static playTick() {
    this.playSequence([
      { freq: 880, dur: 0.04 },
    ], 0.08);
  }
}
