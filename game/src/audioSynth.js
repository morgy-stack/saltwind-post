// Every sound is synthesised here: waves, wind, engine hum, footsteps, chimes and a slow accordion-like tune.
export class AudioSynth {
  constructor({ silent = false } = {}) { this.context = null; this.muted = false; this.silent = silent; }

  /** Browsers only allow sound after a key or click. */
  wake() {
    if (this.silent) return;
    if (this.context) { this.context.resume(); return; }
    const Context = window.AudioContext;
    if (!Context) return;
    this.context = new Context();
    this.master = this.context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.context.destination);
    this.noise = this.makeNoise();
    this.waves = this.loopNoise(420, 0.09);
    this.wind = this.loopNoise(1100, 0.02);
    this.engine = this.makeEngine();
    this.nextNote = this.context.currentTime + 1;
    this.step = 0;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  makeNoise() {
    const buffer = this.context.createBuffer(1, this.context.sampleRate * 2, this.context.sampleRate), data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    return buffer;
  }

  loopNoise(cutoff, volume) {
    const source = this.context.createBufferSource(), filter = this.context.createBiquadFilter(), gain = this.context.createGain();
    source.buffer = this.noise; source.loop = true; filter.type = 'lowpass'; filter.frequency.value = cutoff; gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start();
    return gain;
  }

  makeEngine() {
    const low = this.context.createOscillator(), high = this.context.createOscillator(), filter = this.context.createBiquadFilter(), gain = this.context.createGain();
    low.type = 'triangle'; high.type = 'square'; filter.type = 'lowpass'; filter.frequency.value = 420; gain.gain.value = 0;
    low.connect(filter); high.connect(filter); filter.connect(gain).connect(this.master);
    low.start(); high.start();
    return { low, high, gain };
  }

  tone(frequency, delay, length, volume, type = 'sine') {
    if (!this.context) return;
    const at = this.context.currentTime + delay, oscillator = this.context.createOscillator(), gain = this.context.createGain();
    oscillator.type = type; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(volume, at + 0.02); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(this.master);
    oscillator.start(at); oscillator.stop(at + length + 0.05);
  }

  hush(cutoff, length, volume) {
    if (!this.context) return;
    const source = this.context.createBufferSource(), filter = this.context.createBiquadFilter(), gain = this.context.createGain(), at = this.context.currentTime;
    source.buffer = this.noise; filter.type = 'bandpass'; filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(filter).connect(gain).connect(this.master);
    source.start(at, Math.random()); source.stop(at + length);
  }

  footstep(isWet) { this.hush(isWet ? 1500 : 480, isWet ? 0.22 : 0.09, isWet ? 0.16 : 0.24); }
  knock() { this.hush(220, 0.25, 0.6); this.tone(92, 0, 0.2, 0.3, 'triangle'); }
  click() { this.tone(660, 0, 0.09, 0.14, 'triangle'); }
  hornCall() { this.tone(392, 0, 0.22, 0.13, 'sawtooth'); this.tone(523, 0.2, 0.4, 0.13, 'sawtooth'); }
  deliveryChime() { [523, 659, 784, 1047, 1319].forEach((note, index) => this.tone(note, index * 0.11, 0.8, 0.2, 'triangle')); }
  discoveryChime() { [440, 554, 659, 880].forEach((note, index) => this.tone(note, index * 0.16, 1.3, 0.17)); }

  update({ travel, speed, shoreCloseness }) {
    if (!this.context) return;
    const now = this.context.currentTime, riding = travel === 'scooter' ? 1 : 0, pitch = 46 + Math.abs(speed) * 4.6;
    this.engine.low.frequency.setTargetAtTime(pitch, now, 0.08);
    this.engine.high.frequency.setTargetAtTime(pitch * 0.5, now, 0.08);
    this.engine.gain.gain.setTargetAtTime(riding * (0.05 + Math.abs(speed) * 0.003), now, 0.1);
    this.waves.gain.setTargetAtTime((0.03 + shoreCloseness * 0.13) * (0.75 + Math.sin(now * 0.7) * 0.25), now, 0.3);
    this.wind.gain.setTargetAtTime(0.012 + Math.abs(speed) * 0.0022, now, 0.3);
    this.playTune(now);
  }

  /** A gentle wandering tune in D, a bar scheduled at a time. */
  playTune(now) {
    if (now < this.nextNote - 0.2) return;
    const chords = [[147, 220, 294], [196, 247, 294], [123, 185, 247], [165, 220, 277]], scale = [587, 659, 740, 880, 988, 880, 740, 659];
    const start = Math.max(0, this.nextNote - now), chord = chords[this.step % 4];
    chord.forEach((note) => this.tone(note, start, 3.1, 0.035, 'triangle'));
    [0, 0.8, 1.2, 2].forEach((beat, index) => { if ((this.step * 5 + index * 3) % 4) this.tone(scale[(this.step * 3 + index * 2 + (this.step >> 2)) % 8], start + beat, 0.9, 0.03); });
    this.nextNote = Math.max(now, this.nextNote) + 3.2;
    this.step += 1;
  }
}
