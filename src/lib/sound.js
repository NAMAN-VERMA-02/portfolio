// The sound of the crack, made here from noise and a few tones, so there is nothing to download. Only ever started by a click.
export function makeSound() {
  const ac = new AudioContext(), out = ac.createGain(), noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  out.gain.value = 0;
  out.gain.linearRampToValueAtTime(0.8, ac.currentTime + 1.2);
  out.connect(ac.destination);

  const tone = (freq, level, length, { to = freq, type = 'sine', wait = 0 } = {}) => {
    const t = ac.currentTime + wait, o = ac.createOscillator(), v = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.exponentialRampToValueAtTime(level, t + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(v).connect(out);
    o.start(t);
    o.stop(t + length);
  };
  const hiss = (from, to, level, length) => {
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noise;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    v.gain.setValueAtTime(level, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.connect(f).connect(v).connect(out);
    s.start(t, Math.random());
    s.stop(t + length);
  };
  // a low room tone, and a rush that swells while something is going wrong
  const bed = (filter, level) => {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = noise;
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = filter;
    v.gain.value = level;
    s.connect(f).connect(v).connect(out);
    s.start();
    return { f, v };
  };
  bed(140, 0.16);
  const rush = bed(500, 0);
  let foot = 0;

  return {
    hit(power) {
      hiss(3800, 500, 0.5 * power, 0.35);
      tone(92, 0.7 * power, 0.7, { to: 34 });
      [1180, 1893, 2741, 3412, 4630].forEach((f, i) => tone(f * (0.97 + Math.random() * 0.06), 0.05 * power, 1.3 - i * 0.18, { wait: i * 0.012 }));
    },
    caught() { [294, 440, 587].forEach((f, i) => tone(f, 0.09, 1.5, { wait: i * 0.09 })); },
    // what is on screen right now: how much is going wrong, and where the walker's feet are
    follow(trouble, stride, walking) {
      const t = ac.currentTime;
      rush.v.gain.setTargetAtTime(trouble * 0.34, t, 0.2);
      rush.f.frequency.setTargetAtTime(260 + trouble * 900, t, 0.3);
      const step = Math.floor(stride / Math.PI);
      if (step !== foot && walking > 0.25) { hiss(900, 220, 0.16, 0.09); tone(150, 0.07, 0.08, { to: 70 }); }
      foot = step;
    },
    stop() { out.gain.setTargetAtTime(0, ac.currentTime, 0.15); setTimeout(() => ac.close(), 700); },
  };
}
