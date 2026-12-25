window.Warstones = window.Warstones || {};

(function (W) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch((err) => {
          console.warn('No se pudo reanudar AudioContext:', err);
        });
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    createNoiseBuffer(ctx, durationSec, decayFactor) {
      const size = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
      const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * decayFactor));
      }
      return buffer;
    }

    playToneSequence(notes, opts) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      notes.forEach(({ freq, offset, dur }) => {
        const now = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = opts.type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(opts.gain, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        if (opts.lowpass) {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = opts.lowpass;
          osc.connect(filter);
          filter.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      });
    }

    playSelect() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(540, now);
      osc.frequency.exponentialRampToValueAtTime(910, now + 0.042);
      gain.gain.setValueAtTime(0.085, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    // Impacto metálico pesado y seco al clavar una ficha en el tablero
    playPlace() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Sub-golpe de placa de acero
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(165, now);
      thud.frequency.exponentialRampToValueAtTime(38, now + 0.16);
      thudGain.gain.setValueAtTime(0.36, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      thud.connect(thudGain);
      thudGain.connect(ctx.destination);
      thud.start(now);
      thud.stop(now + 0.2);

      // Resonancia metálica (yunque corto)
      [780, 1215, 1940].forEach((freq, idx) => {
        const ring = ctx.createOscillator();
        const rGain = ctx.createGain();
        ring.type = 'triangle';
        ring.frequency.setValueAtTime(freq, now);
        ring.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.11);
        rGain.gain.setValueAtTime(0.075 / (idx + 1), now);
        rGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        ring.connect(rGain);
        rGain.connect(ctx.destination);
        ring.start(now);
        ring.stop(now + 0.13);
      });

      // Chispazo de fricción metálica
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.08, 0.22);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1650;
      filter.Q.value = 2.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.22, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    }

    // Choque de acero con chispas + giro mecánico de la carta capturada
    playCapture(comboIndex) {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const idx = comboIndex || 0;
      const now = ctx.currentTime + idx * 0.085;
      const baseFreq = 340 + idx * 90;

      // Choque de chispas agudas
      const sparkNoise = ctx.createBufferSource();
      sparkNoise.buffer = this.createNoiseBuffer(ctx, 0.09, 0.2);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2400;
      const spGain = ctx.createGain();
      spGain.gain.setValueAtTime(0.18, now);
      spGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      sparkNoise.connect(hp);
      hp.connect(spGain);
      spGain.connect(ctx.destination);
      sparkNoise.start(now);

      // Acero golpeando + tono ascendente de conquista
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc1.type = 'sawtooth';
      osc2.type = 'square';
      osc1.frequency.setValueAtTime(baseFreq, now);
      osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.55, now + 0.16);
      osc2.frequency.setValueAtTime(baseFreq * 0.5, now);
      osc2.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + 0.16);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2600, now);
      filter.frequency.exponentialRampToValueAtTime(650, now + 0.2);

      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.23);
      osc2.stop(now + 0.23);

      // Clac final al asentarse la cara volteada
      const clackAt = now + 0.22;
      const clack = ctx.createOscillator();
      const clackGain = ctx.createGain();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(210, clackAt);
      clack.frequency.exponentialRampToValueAtTime(75, clackAt + 0.055);
      clackGain.gain.setValueAtTime(0.16, clackAt);
      clackGain.gain.exponentialRampToValueAtTime(0.001, clackAt + 0.06);
      clack.connect(clackGain);
      clackGain.connect(ctx.destination);
      clack.start(clackAt);
      clack.stop(clackAt + 0.065);
    }

    // Fanfarria grave metálica al desplegar una Figura Histórica
    playCommanderEntrance() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const freqs = [146.83, 220.0, 293.66];
      freqs.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = i === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 1.015, now + 0.42);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(520, now);
        filter.frequency.exponentialRampToValueAtTime(1850, now + 0.14);
        filter.frequency.exponentialRampToValueAtTime(680, now + 0.52);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(i === 0 ? 0.14 : 0.09, now + 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.58);
      });
    }

    // Explosión sorda de Mina, Gran Batería o Ataque Aeronaval
    playExplosion() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      const boom = ctx.createOscillator();
      const bGain = ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(115, now);
      boom.frequency.exponentialRampToValueAtTime(26, now + 0.34);
      bGain.gain.setValueAtTime(0.38, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      boom.connect(bGain);
      bGain.connect(ctx.destination);
      boom.start(now);
      boom.stop(now + 0.4);

      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.36, 0.35);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1150, now);
      lp.frequency.exponentialRampToValueAtTime(180, now + 0.35);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.3, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      noise.connect(lp);
      lp.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
    }

    // Rebote metálico cuando un escudo de Fortaleza bloquea una captura
    playShieldBlock() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;

      [980, 1520].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.24, now + 0.14);
        gain.gain.setValueAtTime(i === 0 ? 0.14 : 0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.2);
      });
    }

    playInvalid() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.setValueAtTime(120, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }

    playVictory() {
      this.playToneSequence(
        [
          { freq: 392.0, offset: 0, dur: 0.12 },
          { freq: 523.25, offset: 0.11, dur: 0.12 },
          { freq: 659.25, offset: 0.22, dur: 0.12 },
          { freq: 783.99, offset: 0.34, dur: 0.45 },
        ],
        { type: 'triangle', gain: 0.14 }
      );
    }

    playDefeat() {
      this.playToneSequence(
        [293.66, 261.63, 220.0, 174.61].map((freq, i) => ({ freq, offset: i * 0.16, dur: 0.28 })),
        { type: 'sawtooth', gain: 0.09, lowpass: 650 }
      );
    }

    playDraw() {
      this.playToneSequence(
        [330, 392, 330].map((freq, i) => ({ freq, offset: i * 0.14, dur: 0.2 })),
        { type: 'sine', gain: 0.11 }
      );
    }
  }

  W.audio = new SoundEngine();
})(window.Warstones);
