export const soundPresets = [
  ["cafe", "Barista"],
  ["rain", "Rain outside"],
  ["drips", "After the rain"],
  ["crickets", "Night garden"],
  ["train", "Train ride"],
  ["brown", "Brown noise"],
  ["pink", "Pink noise"]
];

export function createFocusAudio(onEnd = () => {}) {
  let context, gain, voice, request = 0, startedAt = 0;
  let preset, duration, elapsed = 0;
  const buffers = new Map();

  function pause() {
    request++;
    if (!voice) return;
    const current = voice;
    elapsed += context.currentTime - startedAt;
    voice = null;
    current.onended = null;
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setTargetAtTime(0, context.currentTime, .008);
    current.stop(context.currentTime + .035);
    current.onended = () => current.disconnect();
  }

  function stop() { pause(); elapsed = 0; }

  function setVolume(value) {
    if (gain && voice) gain.gain.setTargetAtTime(value, context.currentTime, .025);
  }

  async function load(track) {
    if (buffers.has(track)) return buffers.get(track);
    const prefix = ["rain","drips","cafe"].includes(track) ? "focus" : "metiq";
    const response = await fetch(new URL(`./${prefix}-${track}.ogg`, import.meta.url));
    if (!response.ok) throw new Error("Sound is unavailable.");
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (buffers.size >= 2) buffers.delete(buffers.keys().next().value);
    buffers.set(track, buffer);
    return buffer;
  }

  async function play(track = "rain", volume = .5, minutes = 0) {
    pause();
    if (!soundPresets.some(([key]) => key === track)) track = "rain";
    if (track !== preset || minutes !== duration) elapsed = 0;
    preset = track;
    duration = minutes;
    const token = request;
    const AudioEngine = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AudioEngine) throw new Error("This device does not support focus audio.");
    if (!context) {
      context = new AudioEngine();
      gain = context.createGain();
      gain.connect(context.destination);
    }
    const [, buffer] = await Promise.all([context.resume(), load(track)]);
    if (token !== request) return;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    voice = source;
    source.onended = () => {
      source.disconnect();
      if (voice !== source) return;
      voice = null;
      elapsed = 0;
      onEnd();
    };
    startedAt = context.currentTime;
    gain.gain.cancelScheduledValues(startedAt);
    gain.gain.setValueAtTime(0, startedAt);
    gain.gain.linearRampToValueAtTime(volume, startedAt + .04);
    source.start(startedAt, elapsed % buffer.duration);
    if (minutes > 0) source.stop(startedAt + Math.max(0, minutes * 60 - elapsed));
  }

  return { play, pause, stop, setVolume, get playing() { return Boolean(voice); } };
}
