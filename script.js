const heroCopy = document.querySelector(".hero-copy.reveal");
const heroVisual = document.querySelector(".hero-visual.reveal");
const reveals = document.querySelectorAll(".reveal:not(.hero-copy):not(.hero-visual)");
document.documentElement.classList.add("motion-ready");
heroCopy?.classList.add("visible");
heroVisual?.classList.add("visible");

const scrollProgress = document.querySelector(".scroll-progress");
let progressFrame = 0;

const updateScrollProgress = () => {
  if (!scrollProgress || progressFrame) return;
  progressFrame = requestAnimationFrame(() => {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
    scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    progressFrame = 0;
  });
};

window.addEventListener("scroll", updateScrollProgress, { passive: true });
window.addEventListener("resize", updateScrollProgress);
updateScrollProgress();

const themeToggle = document.querySelector(".theme-toggle");
const modeMessage = document.querySelector(".mode-message");
themeToggle?.addEventListener("click", () => {
  if (modeMessage) modeMessage.hidden = false;
});

const revealThreshold = 0.18;
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const isVisible = entry.isIntersecting && entry.intersectionRatio >= revealThreshold;
    if (isVisible) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: revealThreshold, rootMargin: "0px 0px -8% 0px" });

reveals.forEach((element) => observer.observe(element));

const mixConsole = document.querySelector(".mix-console");
if (mixConsole) {
  const playButtons = [...mixConsole.querySelectorAll(".mix-play")];
  const platters = [...mixConsole.querySelectorAll(".mix-platter")];
  const volumeSliders = [...mixConsole.querySelectorAll(".deck-volume")];
  const trackInputs = [...mixConsole.querySelectorAll(".track-file")];
  const trackNames = [...mixConsole.querySelectorAll(".track-name")];
  const crossfader = mixConsole.querySelector(".crossfader-input");
  const mixStatus = document.querySelector(".mix-status");
  const patterns = [
    { bpm: 124, kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    { bpm: 128, kick: [0, 6, 8, 14], snare: [4, 12], hat: [2, 4, 6, 10, 12, 14] }
  ];
  const deckPlaying = [false, false];
  const deckAudio = [new Audio(), new Audio()];
  const deckTrackSources = [null, null];
  const deckTrackUrls = [null, null];
  let audioContext;
  let noiseBuffer;
  let deckGains;
  let nextSteps = [0, 0];
  let nextStepTimes = [0, 0];
  let scheduler;

  const updateMixerGains = () => {
    if (!deckGains) return;
    const position = Number(crossfader.value);
    deckGains.forEach((gain, index) => {
      const fade = index === 0 ? Math.cos(position * Math.PI / 2) : Math.sin(position * Math.PI / 2);
      gain.gain.setTargetAtTime(Number(volumeSliders[index].value) * fade * 0.7, audioContext.currentTime, 0.02);
    });
  };

  const createNoiseBuffer = () => {
    const buffer = audioContext.createBuffer(1, audioContext.sampleRate, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1;
    return buffer;
  };

  const playKick = (destination, time) => {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(145, time);
    oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.16);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(0.8, time + 0.006);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.2);
    oscillator.connect(envelope).connect(destination);
    oscillator.start(time);
    oscillator.stop(time + 0.21);
  };

  const playNoiseHit = (destination, time, type) => {
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const envelope = audioContext.createGain();
    source.buffer = noiseBuffer;
    filter.type = type === "hat" ? "highpass" : "bandpass";
    filter.frequency.value = type === "hat" ? 8500 : 1800;
    envelope.gain.setValueAtTime(type === "hat" ? 0.12 : 0.22, time);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + (type === "hat" ? 0.045 : 0.13));
    source.connect(filter).connect(envelope).connect(destination);
    source.start(time);
    source.stop(time + 0.14);
  };

  const scheduleStep = (deckIndex, step, time) => {
    const pattern = patterns[deckIndex];
    if (pattern.kick.includes(step)) playKick(deckGains[deckIndex], time);
    if (pattern.snare.includes(step)) playNoiseHit(deckGains[deckIndex], time, "snare");
    if (pattern.hat.includes(step)) playNoiseHit(deckGains[deckIndex], time, "hat");
  };

  const startScheduler = () => {
    if (scheduler) return;
    scheduler = window.setInterval(() => {
      const horizon = audioContext.currentTime + 0.1;
      deckPlaying.forEach((isPlaying, deckIndex) => {
        if (!isPlaying || deckTrackUrls[deckIndex]) return;
        const pattern = patterns[deckIndex];
        const stepDuration = 60 / pattern.bpm / 4;
        while (nextStepTimes[deckIndex] < horizon) {
          scheduleStep(deckIndex, nextSteps[deckIndex], nextStepTimes[deckIndex]);
          nextSteps[deckIndex] = (nextSteps[deckIndex] + 1) % 16;
          nextStepTimes[deckIndex] += stepDuration;
        }
      });
      if (!deckPlaying.some((isPlaying, index) => isPlaying && !deckTrackUrls[index])) {
        window.clearInterval(scheduler);
        scheduler = undefined;
      }
    }, 25);
  };

  const setDeckPlaying = (deckIndex, isPlaying) => {
    deckPlaying[deckIndex] = isPlaying;
    if (!isPlaying) deckAudio[deckIndex].pause();
    mixConsole.classList.toggle("is-playing", deckPlaying.some(Boolean));
    const buttonText = isPlaying ? "Ⅱ PAUSE" : "▶ START";
    playButtons[deckIndex].textContent = buttonText;
    playButtons[deckIndex].setAttribute("aria-pressed", String(isPlaying));
    playButtons[deckIndex].setAttribute("aria-label", `Deck ${deckIndex === 0 ? "A" : "B"} ${isPlaying ? "pausieren" : "starten"}`);
    platters[deckIndex].setAttribute("aria-pressed", String(isPlaying));
    platters[deckIndex].setAttribute("aria-label", `Deck ${deckIndex === 0 ? "A" : "B"} ${isPlaying ? "pausieren" : "starten"}`);
    mixConsole.querySelectorAll(".mix-wave")[deckIndex].classList.toggle("is-playing", isPlaying);
    mixStatus.textContent = isPlaying
      ? `Deck ${deckIndex === 0 ? "A" : "B"} läuft – Crossfader zum Mixen bewegen.`
      : `Deck ${deckIndex === 0 ? "A" : "B"} pausiert.`;
  };

  const ensureAudioGraph = () => {
    if (audioContext) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("Web Audio wird von diesem Browser nicht unterstützt.");
    audioContext = new AudioContextConstructor();
    noiseBuffer = createNoiseBuffer();
    deckGains = [0, 1].map(() => {
      const gain = audioContext.createGain();
      gain.connect(audioContext.destination);
      return gain;
    });
    updateMixerGains();
  };

  const connectAudioTrack = (deckIndex) => {
    if (!deckTrackUrls[deckIndex] || deckTrackSources[deckIndex]) return;
    deckTrackSources[deckIndex] = audioContext.createMediaElementSource(deckAudio[deckIndex]);
    deckTrackSources[deckIndex].connect(deckGains[deckIndex]);
  };

  const toggleDeck = async (deckIndex) => {
    if (deckPlaying[deckIndex]) {
      setDeckPlaying(deckIndex, false);
      return;
    }

    try {
      ensureAudioGraph();
      connectAudioTrack(deckIndex);
      await audioContext.resume();
      if (deckTrackUrls[deckIndex]) {
        await deckAudio[deckIndex].play();
      } else {
        nextStepTimes[deckIndex] = audioContext.currentTime + 0.04;
      }
      setDeckPlaying(deckIndex, true);
      if (!deckTrackUrls[deckIndex]) startScheduler();
    } catch (error) {
      mixStatus.textContent = `Audio konnte nicht gestartet werden: ${error.message}`;
      console.error("DJ-Mixer Audio konnte nicht gestartet werden.", error);
    }
  };

  trackInputs.forEach((input, deckIndex) => {
    input.addEventListener("change", () => {
      const file = input.files?.[0];
      if (!file) return;
      if (deckPlaying[deckIndex]) setDeckPlaying(deckIndex, false);
      if (deckTrackUrls[deckIndex]) URL.revokeObjectURL(deckTrackUrls[deckIndex]);
      deckTrackUrls[deckIndex] = URL.createObjectURL(file);
      deckAudio[deckIndex].src = deckTrackUrls[deckIndex];
      deckAudio[deckIndex].load();
      trackNames[deckIndex].textContent = file.name;
      mixStatus.textContent = `${file.name} auf Deck ${deckIndex === 0 ? "A" : "B"} geladen.`;
      if (audioContext) {
        try {
          connectAudioTrack(deckIndex);
        } catch (error) {
          mixStatus.textContent = `Track konnte nicht verbunden werden: ${error.message}`;
          console.error("DJ-Mixer Track konnte nicht verbunden werden.", error);
        }
      }
    });
  });

  playButtons.forEach((button, index) => button.addEventListener("click", () => toggleDeck(index)));
  platters.forEach((platter, index) => platter.addEventListener("click", () => toggleDeck(index)));
  volumeSliders.forEach((slider) => slider.addEventListener("input", updateMixerGains));
  crossfader.addEventListener("input", updateMixerGains);
}

document.querySelectorAll(".knob").forEach((knob) => {
  knob.addEventListener("click", () => {
    const adjusted = knob.classList.toggle("adjusted");
    knob.setAttribute("aria-pressed", String(adjusted));
  });
});

document.querySelectorAll(".platter").forEach((platter, index) => {
  platter.addEventListener("click", () => {
    const isPlaying = platter.getAttribute("aria-pressed") === "true";
    platter.setAttribute("aria-pressed", String(!isPlaying));
    platter.setAttribute(
      "aria-label",
      `${index === 0 ? "Linken" : "Rechten"} Plattenteller ${isPlaying ? "abspielen" : "pausieren"}`
    );
  });
});