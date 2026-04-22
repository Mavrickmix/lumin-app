/* ═══════════════════════════════════════════════════════════
   LUMIN v6.0 — DJ Module
   BPM Detection, Spectrum Analysis, Auto-Light Sync
   Uses Web Audio API for real-time audio analysis
   ═══════════════════════════════════════════════════════════ */

const LuminDJ = (() => {
  let audioCtx = null;
  let analyser = null;
  let micStream = null;
  let source = null;
  let active = false;
  let bpm = 0;
  let lastBeatTime = 0;
  let beatIntervals = [];
  let energyHistory = [];
  let onBeatCallback = null;
  let onBPMCallback = null;
  let onSpectrumCallback = null;
  let onDropCallback = null;
  let rafId = null;
  let sensitivity = 1.0;
  let autoSync = false;

  // Audio buffers
  let freqData = null;
  let timeData = null;

  /* ─── Start Listening ─── */
  async function start() {
    if (active) return true;
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      micStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
      });
      source = audioCtx.createMediaStreamSource(micStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      source.connect(analyser);

      freqData = new Uint8Array(analyser.frequencyBinCount);
      timeData = new Uint8Array(analyser.fftSize);
      active = true;
      beatIntervals = [];
      energyHistory = [];
      analyse();
      console.log('[DJ] Audio analysis started');
      return true;
    } catch (e) {
      console.error('[DJ] Mic access failed:', e.message);
      return false;
    }
  }

  /* ─── Stop ─── */
  function stop() {
    active = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (micStream) micStream.getTracks().forEach(t => t.stop());
    if (audioCtx) audioCtx.close().catch(() => {});
    micStream = null; source = null; analyser = null; audioCtx = null;
    bpm = 0;
    console.log('[DJ] Stopped');
  }

  /* ─── Main Analysis Loop ─── */
  function analyse() {
    if (!active || !analyser) return;
    analyser.getByteFrequencyData(freqData);
    analyser.getByteTimeDomainData(timeData);

    // Calculate energy bands
    const bands = getEnergyBands();
    const totalEnergy = bands.total;

    // Beat detection
    detectBeat(totalEnergy, bands);

    // Spectrum callback
    if (onSpectrumCallback) {
      onSpectrumCallback({
        frequencies: freqData,
        waveform: timeData,
        bands,
        bpm,
        energy: totalEnergy
      });
    }

    // Auto-sync: trigger light changes on beat
    if (autoSync && onBeatCallback) {
      // Drop detection: sudden energy spike
      const avgEnergy = energyHistory.length > 0 ?
        energyHistory.reduce((a, b) => a + b, 0) / energyHistory.length : 0;
      if (totalEnergy > avgEnergy * 2.5 * sensitivity && totalEnergy > 120) {
        if (onDropCallback) onDropCallback({ energy: totalEnergy, bands });
      }
    }

    // Track energy history (last 60 frames ≈ 1 second)
    energyHistory.push(totalEnergy);
    if (energyHistory.length > 60) energyHistory.shift();

    rafId = requestAnimationFrame(analyse);
  }

  /* ─── Energy Bands ─── */
  function getEnergyBands() {
    if (!freqData) return { sub: 0, bass: 0, low: 0, mid: 0, high: 0, total: 0 };
    const binCount = freqData.length;
    const nyquist = audioCtx ? audioCtx.sampleRate / 2 : 22050;

    function bandAvg(minHz, maxHz) {
      const minBin = Math.floor(minHz / nyquist * binCount);
      const maxBin = Math.min(Math.floor(maxHz / nyquist * binCount), binCount - 1);
      let sum = 0, count = 0;
      for (let i = minBin; i <= maxBin; i++) { sum += freqData[i]; count++; }
      return count > 0 ? sum / count : 0;
    }

    const sub = bandAvg(20, 60);
    const bass = bandAvg(60, 250);
    const low = bandAvg(250, 500);
    const mid = bandAvg(500, 2000);
    const high = bandAvg(2000, 8000);
    const total = (sub + bass + low + mid + high) / 5;

    return { sub, bass, low, mid, high, total };
  }

  /* ─── Beat Detection ─── */
  function detectBeat(energy, bands) {
    const now = performance.now();
    const threshold = 140 * sensitivity;

    // Use bass for beat detection (most reliable for rhythm)
    if (bands.bass > threshold && (now - lastBeatTime) > 200) {
      // A beat!
      const interval = now - lastBeatTime;
      lastBeatTime = now;

      if (interval > 250 && interval < 2000) { // 30-240 BPM range
        beatIntervals.push(interval);
        if (beatIntervals.length > 16) beatIntervals.shift();

        // Calculate BPM from average interval
        if (beatIntervals.length >= 4) {
          const avgInterval = beatIntervals.reduce((a, b) => a + b, 0) / beatIntervals.length;
          bpm = Math.round(60000 / avgInterval);
          // Clamp to reasonable range
          if (bpm > 200) bpm = Math.round(bpm / 2);
          if (bpm < 50) bpm = Math.round(bpm * 2);
          if (onBPMCallback) onBPMCallback(bpm);
        }
      }

      if (onBeatCallback) onBeatCallback({ time: now, energy, bands, bpm });
    }
  }

  /* ─── Get Spectrum for Visualization ─── */
  function getSpectrum(barCount) {
    if (!freqData) return new Array(barCount || 32).fill(0);
    barCount = barCount || 32;
    const binCount = freqData.length;
    const binsPerBar = Math.floor(binCount / barCount);
    const bars = [];
    for (let i = 0; i < barCount; i++) {
      let sum = 0;
      for (let j = 0; j < binsPerBar; j++) {
        sum += freqData[i * binsPerBar + j];
      }
      bars.push(sum / binsPerBar / 255); // 0..1
    }
    return bars;
  }

  /* ─── Auto-Sync Mappings ─── */
  function getAutoPattern(bands) {
    if (!bands) return null;
    if (bands.bass > 200) return 'strobe';
    if (bands.sub > 180) return 'pulse';
    if (bands.high > 160) return 'sparkle';
    if (bands.mid > 140) return 'wave';
    return 'solid';
  }

  function getAutoColor(bands) {
    if (!bands) return '#ff2d55';
    if (bands.bass > 180) return '#ff2d55'; // Red for heavy bass
    if (bands.high > 150) return '#00e5ff'; // Cyan for highs
    if (bands.mid > 130) return '#b6ff00'; // Lime for mids
    if (bands.sub > 160) return '#ff6b00'; // Orange for sub
    return '#9b59ff'; // Purple default
  }

  /* ─── Setters ─── */
  function setSensitivity(val) { sensitivity = Math.max(0.1, Math.min(3, val)); }
  function setAutoSync(val) { autoSync = !!val; }

  /* ─── Event handlers ─── */
  function onBeat(cb) { onBeatCallback = cb; }
  function onBPMChange(cb) { onBPMCallback = cb; }
  function onSpectrum(cb) { onSpectrumCallback = cb; }
  function onDrop(cb) { onDropCallback = cb; }

  /* ─── Getters ─── */
  function getBPM() { return bpm; }
  function isActive() { return active; }
  function getEnergy() {
    return energyHistory.length > 0 ? energyHistory[energyHistory.length - 1] : 0;
  }

  return {
    start, stop,
    getBPM, isActive, getEnergy,
    getSpectrum, getEnergyBands, getAutoPattern, getAutoColor,
    setSensitivity, setAutoSync,
    onBeat, onBPMChange, onSpectrum, onDrop,
  };
})();

if (typeof window !== 'undefined') window.LuminDJ = LuminDJ;
