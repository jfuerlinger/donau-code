export function synth() {
  let context: AudioContext | undefined,
    bus: GainNode,
    engine: OscillatorNode,
    volume: GainNode,
    muted = false,
    beat = 0,
    next = 0,
    last = 0;
  function start() {
    if (context) {
      if (context.state === "suspended") void context.resume();
      return;
    }
    context = new AudioContext();
    bus = context.createGain();
    bus.gain.value = 0.18;
    bus.connect(context.destination);
    engine = context.createOscillator();
    engine.type = "triangle";
    volume = context.createGain();
    volume.gain.value = 0;
    engine.connect(volume).connect(bus);
    engine.start();
  }
  function note(
    freq: number,
    level = 0.22,
    len = 0.28,
    type: OscillatorType = "sine",
  ) {
    if (!context) return;
    const now = context.currentTime,
      o = context.createOscillator(),
      gain = context.createGain();
    o.type = type;
    o.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + 0.017);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + len);
    o.connect(gain).connect(bus);
    o.start();
    o.stop(now + len);
  }
  function update(
    speed: number,
    ride: number,
    impact: boolean,
    paused: boolean,
  ) {
    if (!context) return;
    const now = context.currentTime;
    bus.gain.setTargetAtTime(muted || paused ? 0 : 0.18, now, 0.04);
    volume.gain.setTargetAtTime(ride === 1 ? 0.26 : 0, now, 0.06);
    engine.frequency.setTargetAtTime(48 + Math.abs(speed) * 3, now, 0.1);
    if (muted || paused) return;
    if (now >= next) {
      next = now + 0.34;
      const bass = [55, 65.41, 49, 43.65][Math.floor(beat / 8) % 4];
      if (beat % 4 === 0) note(bass, 0.36, 1.3, "triangle");
      const melody = [4, 6, 0, 9, 8, 0, 6, 0, 4, 0, 5, 6, 0, 8, 0, 5][
        beat % 16
      ];
      if (melody) note(bass * melody, 0.11, 0.84);
      if (beat % 4 === 2) note(106, 0.25, 0.13, "triangle");
      beat++;
    }
    if (impact) note(75, 0.6, 0.23, "sawtooth");
    if (
      !ride &&
      Math.abs(speed) > 1 &&
      now - last > 0.37 - Math.abs(speed) * 0.022
    ) {
      last = now;
      note(84, 0.23, 0.09, "triangle");
    }
  }
  return {
    start,
    note,
    horn(kind: number) {
      if (kind === 1) {
        note(370, 0.37, 0.45, "sawtooth");
        note(466, 0.31, 0.48, "triangle");
      } else {
        note(1380, 0.6, 0.54);
        note(2070, 0.3, 0.38);
      }
    },
    update,
    toggle() {
      start();
      muted = !muted;
      return muted;
    },
  };
}
