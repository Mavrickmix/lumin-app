/* ═══════════════════════════════════════════════════════════
   LUMIN v4.0 — Vibration Engine (24+ haptic patterns)
   ═══════════════════════════════════════════════════════════ */

const LuminVibration = (() => {
  let beatInterval = null;
  let currentBPM = 120;

  const PATTERNS = {
    // Basic
    'short':      [80],
    'long':       [400],
    'double':     [80, 60, 80],
    'triple':     [80, 60, 80, 60, 80],

    // Emotional
    'heartbeat':  [100, 100, 100, 600, 100, 100, 100, 600],
    'breathing':  [200, 200, 400, 200, 200, 200, 400, 800],

    // Sports
    'goal':       [100, 50, 100, 50, 100, 50, 500],
    'touchdown':  [200, 100, 200, 100, 600],
    'homerun':    [80, 40, 80, 40, 80, 40, 80, 40, 400],
    'victory':    [100, 50, 100, 50, 100, 50, 100, 50, 100, 50, 800],
    'penalty':    [500, 200, 500],

    // Music
    'drop':       [50, 30, 50, 30, 800],
    'bass':       [300, 100, 300],
    'buildup':    [30, 60, 30, 50, 30, 40, 30, 30, 30, 20, 30, 15, 30, 10, 500],
    'riff':       [60, 40, 60, 40, 60, 40, 120, 80, 60, 40, 60],

    // Alert / Notification
    'calm-down':  [200, 300, 200, 300, 200, 300, 200], // "allumez votre téléphone"
    'attention':  [100, 100, 100, 100, 300],
    'sos':        [100, 50, 100, 50, 100, 200, 300, 50, 300, 50, 300, 200, 100, 50, 100, 50, 100],
    'countdown3': [200, 800, 200, 800, 200, 300, 600],

    // Fun
    'applause':   [40, 30, 40, 30, 40, 30, 40, 30, 40, 30, 40, 30, 40, 30, 40, 30, 40, 30, 40],
    'drum-roll':  [30, 20, 30, 20, 30, 20, 30, 20, 30, 20, 30, 20, 30, 20, 30, 20, 400],
    'morse-hi':   [100, 100, 100, 100, 300, 100, 100],
    'firework':   [50, 200, 100, 50, 100, 50, 300, 400],

    // Rhythm patterns (for beat clapping)
    'beat-4-4':   [80, 420, 80, 420, 80, 420, 80],  // 4/4 at ~120 BPM
    'beat-waltz':  [120, 280, 60, 340, 60, 340],      // 3/4 waltz
    'beat-reggae': [50, 200, 80, 170, 50, 200, 80],    // offbeat reggae
  };

  /* ─── Vibrate with pattern ─── */
  function vibrate(patternName) {
    const pattern = PATTERNS[patternName];
    if (!pattern) return false;
    if (navigator.vibrate) {
      navigator.vibrate(pattern);
      return true;
    }
    return false;
  }

  /* ─── Vibrate with custom sequence ─── */
  function vibrateCustom(sequence) {
    if (navigator.vibrate) {
      navigator.vibrate(sequence);
      return true;
    }
    return false;
  }

  /* ─── Beat Clapping: vibrate on every beat at BPM ─── */
  function startBeatClap(bpm, vibeDuration) {
    stopBeatClap();
    currentBPM = bpm || 120;
    vibeDuration = vibeDuration || 60;
    const intervalMs = 60000 / currentBPM;

    // Vibrate immediately
    if (navigator.vibrate) navigator.vibrate(vibeDuration);

    beatInterval = setInterval(() => {
      if (navigator.vibrate) navigator.vibrate(vibeDuration);
    }, intervalMs);

    return true;
  }

  /* ─── Stop Beat Clapping ─── */
  function stopBeatClap() {
    if (beatInterval) {
      clearInterval(beatInterval);
      beatInterval = null;
    }
    if (navigator.vibrate) navigator.vibrate(0);
  }

  /* ─── Generate BPM vibration pattern ─── */
  function generateBPMPattern(bpm, beats, vibeDuration) {
    bpm = bpm || 120;
    beats = beats || 4;
    vibeDuration = vibeDuration || 60;
    const interval = 60000 / bpm;
    const pause = interval - vibeDuration;
    const pattern = [];
    for (let i = 0; i < beats; i++) {
      pattern.push(vibeDuration);
      if (i < beats - 1) pattern.push(Math.max(10, pause));
    }
    return pattern;
  }

  /* ─── Morse Code Vibration ─── */
  function vibrateFromMorse(text) {
    const MORSE = {
      'A':'.-','B':'-...','C':'-.-.','D':'-..','E':'.','F':'..-.','G':'--.','H':'....',
      'I':'..','J':'.---','K':'-.-','L':'.-..','M':'--','N':'-.','O':'---','P':'.--.',
      'Q':'--.-','R':'.-.','S':'...','T':'-','U':'..-','V':'...-','W':'.--','X':'-..-',
      'Y':'-.--','Z':'--..','0':'-----','1':'.----','2':'..---','3':'...--','4':'....-',
      '5':'.....','6':'-....','7':'--...','8':'---..','9':'----.', ' ':' ',
    };
    const DOT = 60, DASH = 180, GAP = 60, LETTER_GAP = 180, WORD_GAP = 400;
    const pattern = [];
    const upper = text.toUpperCase();

    for (let i = 0; i < upper.length; i++) {
      const char = upper[i];
      if (char === ' ') { pattern.push(0, WORD_GAP); continue; }
      const morse = MORSE[char];
      if (!morse) continue;
      for (let j = 0; j < morse.length; j++) {
        if (j > 0) pattern.push(0, GAP);
        pattern.push(morse[j] === '.' ? DOT : DASH);
      }
      if (i < upper.length - 1 && upper[i+1] !== ' ') pattern.push(0, LETTER_GAP);
    }

    if (navigator.vibrate && pattern.length) {
      // Clean pattern: merge consecutive zeros
      const clean = [];
      for (let i = 0; i < pattern.length; i++) {
        if (pattern[i] === 0 && clean.length && clean[clean.length-1] === 0) {
          // skip
        } else {
          clean.push(pattern[i]);
        }
      }
      navigator.vibrate(clean.filter(v => v > 0));
    }
  }

  /* ─── Calm Down Alert (attention-getter) ─── */
  function calmDownAlert() {
    vibrate('calm-down');
  }

  /* ─── Check vibration support ─── */
  function isSupported() {
    return 'vibrate' in navigator;
  }

  /* ─── Stop all vibration ─── */
  function stop() {
    stopBeatClap();
    if (navigator.vibrate) navigator.vibrate(0);
  }

  return {
    PATTERNS,
    vibrate, vibrateCustom,
    startBeatClap, stopBeatClap,
    generateBPMPattern,
    vibrateFromMorse,
    calmDownAlert,
    isSupported, stop,
    getCurrentBPM: () => currentBPM,
  };
})();

if (typeof window !== 'undefined') window.LuminVibration = LuminVibration;
