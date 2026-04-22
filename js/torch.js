/* ═══════════════════════════════════════════════════════════
   LUMIN v5.0 — Torch Module (Flash LED Control)
   Uses MediaDevices API + ImageCapture torch constraint
   ═══════════════════════════════════════════════════════════ */

const LuminTorch = (() => {
  let stream = null;
  let track = null;
  let torchSupported = false;
  let torchActive = false;
  let strobeInterval = null;
  let consentGranted = false;

  /* ─── Check Support ─── */
  function isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  /* ─── Request Permission & Initialize ─── */
  async function init() {
    if (!isSupported()) {
      console.warn('[Torch] MediaDevices API not supported');
      return false;
    }

    try {
      // Request camera access (rear camera for torch)
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });

      track = stream.getVideoTracks()[0];
      if (!track) {
        console.warn('[Torch] No video track available');
        return false;
      }

      // Check if torch is supported on this track
      const capabilities = track.getCapabilities ? track.getCapabilities() : {};
      torchSupported = !!capabilities.torch;

      if (!torchSupported) {
        console.warn('[Torch] Torch not supported on this device/camera');
        // Keep stream alive in case torch becomes available
      }

      consentGranted = true;
      console.log(`[Torch] Initialized — supported: ${torchSupported}`);
      return torchSupported;
    } catch (err) {
      console.error('[Torch] Permission denied or error:', err.message);
      return false;
    }
  }

  /* ─── Turn Torch ON ─── */
  async function on() {
    if (!track || !torchSupported) return false;
    try {
      await track.applyConstraints({ advanced: [{ torch: true }] });
      torchActive = true;
      return true;
    } catch (e) {
      console.warn('[Torch] Failed to turn on:', e.message);
      return false;
    }
  }

  /* ─── Turn Torch OFF ─── */
  async function off() {
    stopPattern();
    if (!track || !torchSupported) return;
    try {
      await track.applyConstraints({ advanced: [{ torch: false }] });
      torchActive = false;
    } catch (e) {
      console.warn('[Torch] Failed to turn off:', e.message);
    }
  }

  /* ─── Toggle ─── */
  async function toggle() {
    return torchActive ? off() : on();
  }

  /* ─── Strobe Pattern ─── */
  function strobe(intervalMs) {
    stopPattern();
    intervalMs = intervalMs || 100;
    let state = false;
    strobeInterval = setInterval(async () => {
      state = !state;
      if (state) await on(); else await off();
    }, intervalMs);
  }

  /* ─── Pulse Pattern (slower strobe) ─── */
  function pulse(intervalMs) {
    strobe(intervalMs || 500);
  }

  /* ─── SOS Pattern ─── */
  function sos() {
    stopPattern();
    // S = ... O = --- S = ...
    const pattern = [
      // S: short short short
      100, 100, 100, 100, 100, 300,
      // O: long long long
      300, 100, 300, 100, 300, 300,
      // S: short short short
      100, 100, 100, 100, 100, 500,
    ];
    let idx = 0;
    const run = async () => {
      if (idx >= pattern.length) { idx = 0; } // loop
      const isOn = idx % 2 === 0;
      if (isOn) await on(); else await off();
      strobeInterval = setTimeout(run, pattern[idx]);
      idx++;
    };
    run();
  }

  /* ─── Beat Sync ─── */
  function beatSync(bpm) {
    stopPattern();
    const intervalMs = 60000 / (bpm || 120);
    const flashDuration = Math.min(intervalMs * 0.3, 150);
    strobeInterval = setInterval(async () => {
      await on();
      setTimeout(() => off(), flashDuration);
    }, intervalMs);
  }

  /* ─── Run Pattern by Name ─── */
  async function runPattern(name, options) {
    options = options || {};
    stopPattern();
    switch (name) {
      case 'on': await on(); break;
      case 'off': await off(); break;
      case 'toggle': await toggle(); break;
      case 'strobe': strobe(options.interval || 100); break;
      case 'pulse': pulse(options.interval || 500); break;
      case 'sos': sos(); break;
      case 'beat': beatSync(options.bpm || 120); break;
      default: await on(); break;
    }
  }

  /* ─── Stop Any Running Pattern ─── */
  function stopPattern() {
    if (strobeInterval) {
      clearInterval(strobeInterval);
      clearTimeout(strobeInterval);
      strobeInterval = null;
    }
  }

  /* ─── Cleanup ─── */
  function destroy() {
    stopPattern();
    if (track) {
      try { track.applyConstraints({ advanced: [{ torch: false }] }); } catch(e) {}
      track.stop();
      track = null;
    }
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    torchActive = false;
    torchSupported = false;
    consentGranted = false;
  }

  /* ─── Getters ─── */
  function getState() { return torchActive; }
  function getSupported() { return torchSupported; }
  function getConsent() { return consentGranted; }

  return {
    isSupported, init,
    on, off, toggle,
    strobe, pulse, sos, beatSync,
    runPattern, stopPattern,
    destroy,
    getState, getSupported, getConsent,
  };
})();

if (typeof window !== 'undefined') window.LuminTorch = LuminTorch;
