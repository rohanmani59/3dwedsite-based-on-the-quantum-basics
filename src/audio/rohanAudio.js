// Procedural Web Audio API sound effects + Web Speech API voice for Rohan

let audioCtx = null;
let soundEnabled = true;

function getContext() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(enabled) {
  soundEnabled = enabled;
  if (!enabled) {
    stopSpeech();
  } else {
    getContext();
  }
}

export function unlockAudio() {
  if (!soundEnabled) return null;
  return getContext();
}

export function stopSpeech() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

// Schedule a soft footstep at exact AudioContext timestamp
function scheduleFootstepAt(ctx, when, stepIndex = 0) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(360, when);

  const baseFreq = stepIndex % 2 === 0 ? 125 : 110;
  osc.type = "triangle";
  osc.frequency.setValueAtTime(baseFreq, when);
  osc.frequency.exponentialRampToValueAtTime(48, when + 0.09);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.linearRampToValueAtTime(0.24, when + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(when);
  osc.stop(when + 0.12);
}

// Schedule cheerful multi-syllable laugh ("ha-ha-ha-ha!") at exact timestamp
function scheduleLaughAt(ctx, startWhen) {
  const syllables = [
    { offset: 0.0, pitch: 310, dur: 0.13 },
    { offset: 0.16, pitch: 285, dur: 0.13 },
    { offset: 0.32, pitch: 265, dur: 0.13 },
    { offset: 0.48, pitch: 245, dur: 0.15 },
    { offset: 0.66, pitch: 225, dur: 0.18 },
  ];

  syllables.forEach(({ offset, pitch, dur }) => {
    const start = startWhen + offset;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const formant = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(pitch * 1.06, start);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.88, start + dur);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(pitch * 2, start);

    formant.type = "bandpass";
    formant.frequency.setValueAtTime(820, start);
    formant.Q.setValueAtTime(1.6, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.26, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

    osc.connect(formant);
    osc2.connect(formant);
    formant.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc2.start(start);
    osc.stop(start + dur + 0.03);
    osc2.stop(start + dur + 0.03);
  });
}

export function playFootstep(stepIndex = 0) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  scheduleFootstepAt(ctx, ctx.currentTime + 0.01, stepIndex);
}

export function playLaughSound() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;
  scheduleLaughAt(ctx, ctx.currentTime + 0.02);
}

// Call synchronously inside user click handler so browser permits all audio + speech!
export function playRohanSequenceAudio() {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (ctx) {
    const startAction = () => {
      const base = ctx.currentTime + 0.04;
      // 4 crisp footsteps during 1.6s walk-in
      scheduleFootstepAt(ctx, base + 0.05, 0);
      scheduleFootstepAt(ctx, base + 0.42, 1);
      scheduleFootstepAt(ctx, base + 0.78, 2);
      scheduleFootstepAt(ctx, base + 1.15, 3);
      // Laugh sound right as Rohan arrives & starts laughing
      scheduleLaughAt(ctx, base + 1.45);
    };

    if (ctx.state === "suspended") {
      ctx.resume().then(startAction).catch(() => {});
    } else {
      startAction();
    }
  }

  speakRohanIntro();
}

// Subtle futuristic chime for interactions
export function playQuantumChime(freq = 528) {
  if (!soundEnabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const trigger = () => {
    const now = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.18);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.26);
  };

  if (ctx.state === "suspended") {
    ctx.resume().then(trigger).catch(() => {});
  } else {
    trigger();
  }
}

// Spoken voice introduction for Rohan using browser SpeechSynthesis
// Must be invoked synchronously inside user click handler for Edge/Chrome autoplay support
export function speakRohanIntro() {
  if (!soundEnabled) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  const synth = window.speechSynthesis;

  const doSpeak = () => {
    const utterance = new SpeechSynthesisUtterance(
      "Haha! Hi, I'm Rohan, creator of The QuantumUniverse. Welcome to my interactive 3D quantum computing lab!"
    );
    utterance.rate = 1.02;
    utterance.pitch = 1.06;
    utterance.volume = 1.0;

    const voices = synth.getVoices();
    const preferred =
      voices.find((v) => /en/i.test(v.lang) && /natural|david|mark|ravi|guy|daniel/i.test(v.name)) ||
      voices.find((v) => /en/i.test(v.lang));
    if (preferred) utterance.voice = preferred;

    synth.resume();
    synth.speak(utterance);
  };

  // Avoid Chromium bug where cancel() + speak() in same tick drops the utterance
  if (synth.speaking || synth.pending) {
    synth.cancel();
    setTimeout(doSpeak, 60);
  } else {
    doSpeak();
  }
}
