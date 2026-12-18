// Procedural Web Audio API sound effects + consistent male Rohan voice across all devices

const ROHAN_INTRO_AUDIO_URL = "/audio/rohan-intro.wav";
const ROHAN_INTRO_TEXT =
  "Haha! Hi, I'm Rohan, creator of The QuantumUniverse. Welcome to my interactive 3D quantum computing lab!";

let audioCtx = null;
let soundEnabled = true;
let rohanAudioElement = null;
let rohanBuffer = null;
let rohanBufferPromise = null;
let activeBufferSource = null;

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

function preloadRohanAudio() {
  if (typeof window === "undefined") return;
  if (!rohanAudioElement) {
    const audio = new Audio(ROHAN_INTRO_AUDIO_URL);
    audio.preload = "auto";
    rohanAudioElement = audio;
  }
  const ctx = getContext();
  if (ctx && !rohanBuffer && !rohanBufferPromise) {
    rohanBufferPromise = fetch(ROHAN_INTRO_AUDIO_URL)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error("Audio fetch failed"))))
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        rohanBuffer = decoded;
        return decoded;
      })
      .catch(() => null);
  }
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
    preloadRohanAudio();
  }
}

export function unlockAudio() {
  if (!soundEnabled) return null;
  preloadRohanAudio();
  return getContext();
}

export function stopSpeech() {
  if (activeBufferSource) {
    try {
      activeBufferSource.stop();
    } catch {}
    activeBufferSource = null;
  }
  if (rohanAudioElement) {
    try {
      rohanAudioElement.pause();
      rohanAudioElement.currentTime = 0;
    } catch {}
  }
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
    { offset: 0.0, pitch: 230, dur: 0.13 },
    { offset: 0.16, pitch: 215, dur: 0.13 },
    { offset: 0.32, pitch: 200, dur: 0.13 },
    { offset: 0.48, pitch: 185, dur: 0.15 },
    { offset: 0.66, pitch: 170, dur: 0.18 },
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
    formant.frequency.setValueAtTime(760, start);
    formant.Q.setValueAtTime(1.6, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.24, start + 0.025);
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
  preloadRohanAudio();
  const ctx = getContext();
  if (ctx) {
    const startAction = () => {
      const base = ctx.currentTime + 0.04;
      scheduleFootstepAt(ctx, base + 0.05, 0);
      scheduleFootstepAt(ctx, base + 0.42, 1);
      scheduleFootstepAt(ctx, base + 0.78, 2);
      scheduleFootstepAt(ctx, base + 1.15, 3);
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

function selectMaleEnglishVoice(voices) {
  const enVoices = voices.filter((v) => /^en\b/i.test(v.lang));
  const femalePattern =
    /\b(zira|aria|jenny|samantha|victoria|karen|moira|tessa|fiona|susan|hazel|libby|sonia|natasha|neerja|clara|heera|kalpana|veena|lekha|female|woman|girl|sara|emma|olivia|amy|joanna|kendra|kimberly|salli|ivy)\b/i;
  const malePattern =
    /\b(david|mark|guy|ryan|daniel|alex|aaron|arthur|ravi|prabhat|george|oliver|james|thomas|richard|christopher|andrew|brian|eric|steffan|male)\b|google uk english male/i;

  const explicitMale = enVoices.find((v) => malePattern.test(v.name) && !femalePattern.test(v.name));
  if (explicitMale) return { voice: explicitMale, isConfirmedMale: true };

  const nonFemale = enVoices.find((v) => !femalePattern.test(v.name));
  if (nonFemale) return { voice: nonFemale, isConfirmedMale: false };

  return { voice: enVoices[0] || voices[0] || null, isConfirmedMale: false };
}

function speakWithMaleSynthesisFallback() {
  if (!soundEnabled) return;
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  const synth = window.speechSynthesis;
  const doSpeak = () => {
    const utterance = new SpeechSynthesisUtterance(ROHAN_INTRO_TEXT);
    const { voice, isConfirmedMale } = selectMaleEnglishVoice(synth.getVoices());
    if (voice) utterance.voice = voice;
    utterance.rate = 1.0;
    utterance.pitch = isConfirmedMale ? 1.0 : 0.85;
    utterance.volume = 1.0;

    synth.resume();
    synth.speak(utterance);
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    setTimeout(doSpeak, 60);
  } else {
    doSpeak();
  }
}

// Plays the exact recorded Microsoft David male voice across all devices (desktop + mobile),
// falling back to male-filtered SpeechSynthesis only if audio asset playback fails.
export function speakRohanIntro() {
  if (!soundEnabled || typeof window === "undefined") return;
  stopSpeech();

  const ctx = getContext();
  if (ctx && rohanBuffer) {
    const src = ctx.createBufferSource();
    src.buffer = rohanBuffer;
    src.connect(ctx.destination);
    src.onended = () => {
      if (activeBufferSource === src) activeBufferSource = null;
    };
    activeBufferSource = src;
    src.start(ctx.currentTime + 0.02);
    return;
  }

  preloadRohanAudio();
  if (rohanAudioElement) {
    rohanAudioElement.currentTime = 0;
    const playPromise = rohanAudioElement.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        speakWithMaleSynthesisFallback();
      });
    }
    return;
  }

  speakWithMaleSynthesisFallback();
}
