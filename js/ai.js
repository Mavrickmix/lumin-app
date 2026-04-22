/* ═══════════════════════════════════════════════════════════
   LUMIN v4.0 — AI Module
   Heuristic-based "AI" for auto-DJ, mood detection,
   smart palette, scene generation, beat detection
   ═══════════════════════════════════════════════════════════ */

const LuminAI = (() => {

  /* ─── Pattern Categories ─── */
  const MOODS = {
    energetic: {
      patterns: ['strobe','plasma','fireworks','confetti','disco','police','explosion','lightning'],
      colors: ['#ff2d55','#ff006e','#ffb800','#ff5500','#8b00ff'],
      speed: [1.5, 2.5], intensity: [0.8, 1.0],
      gradients: ['neon','lava','candy'],
    },
    chill: {
      patterns: ['breathing','wave','aurora','water','galaxy','orbit'],
      colors: ['#0066ff','#00e5ff','#00ffa8','#004d7a','#8b00ff'],
      speed: [0.3, 0.8], intensity: [0.5, 0.8],
      gradients: ['ocean','arctic','forest'],
    },
    romantic: {
      patterns: ['breathing','pulse','sparkle','heartbeat'],
      colors: ['#ff2d55','#ff008c','#ff69e6','#ffb800'],
      speed: [0.3, 0.7], intensity: [0.6, 0.9],
      gradients: ['sunset','candy'],
    },
    dramatic: {
      patterns: ['fire','lightning','explosion','lava-flow','strobe'],
      colors: ['#ff2d55','#ff5500','#ffb800','#ffffff'],
      speed: [1.0, 2.0], intensity: [0.9, 1.0],
      gradients: ['lava','blood'],
    },
    futuristic: {
      patterns: ['cyber','matrix','tunnel','kaleido','dna','plasma'],
      colors: ['#00e5ff','#8b00ff','#b6ff00','#0066ff'],
      speed: [0.8, 1.5], intensity: [0.7, 1.0],
      gradients: ['neon','cyberpunk','arctic'],
    },
    celebration: {
      patterns: ['confetti','fireworks','sparkle','rainbow','disco'],
      colors: ['#ffb800','#ff2d55','#00e5ff','#b6ff00','#ff69e6'],
      speed: [1.0, 2.0], intensity: [0.8, 1.0],
      gradients: ['candy','pride','neon'],
    },
    sports: {
      patterns: ['strobe','pulse','chase','mexican-wave','police'],
      colors: ['#ff2d55','#0066ff','#ffb800','#ffffff'],
      speed: [1.0, 2.0], intensity: [0.8, 1.0],
      gradients: ['lava','neon'],
    },
    nature: {
      patterns: ['aurora','snow','fire','water','breathing'],
      colors: ['#00ffa8','#0066ff','#b6ff00','#008793'],
      speed: [0.3, 1.0], intensity: [0.6, 0.9],
      gradients: ['ocean','forest','arctic'],
    }
  };

  /* ─── Scene Keywords → Mood Mapping ─── */
  const KEYWORDS = {
    energetic: ['énergie','energy','pump','hype','crazy','wild','intense','party','rave','dance','danse','feu','électrique','electric','turbo','boost'],
    chill: ['chill','calm','relax','cool','zen','peace','doux','slow','ambient','lounge','tranquille','soft','easy','vibe'],
    romantic: ['romantic','romantique','amour','love','heart','coeur','kiss','wedding','mariage','tender','doux','sweet','passion'],
    dramatic: ['dramatic','dramatique','epic','power','puissance','thunder','explosion','rage','fury','battle','combat','war','intense'],
    futuristic: ['future','futuriste','cyber','tech','digital','matrix','sci-fi','neon','laser','synthwave','retro','pixel','code','hack'],
    celebration: ['celebrate','fête','party','birthday','anniversaire','new year','nouvel an','champagne','confetti','firework','bravo','win','gagner','victoire'],
    sports: ['sport','goal','but','hockey','touchdown','slam','dunk','homerun','penalty','team','équipe','score','match','game','jeu'],
    nature: ['nature','ocean','mer','sea','forest','forêt','snow','neige','fire','feu','aurora','water','eau','rain','pluie','sky','ciel','stars','étoiles'],
  };

  /* ─── Detect Mood from Text ─── */
  function detectMood(text) {
    const lower = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    let bestMood = 'energetic';
    let bestScore = 0;

    for (const [mood, keywords] of Object.entries(KEYWORDS)) {
      let score = 0;
      for (const kw of keywords) {
        const kwNorm = kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (lower.includes(kwNorm)) score += 2;
      }
      if (score > bestScore) { bestScore = score; bestMood = mood; }
    }

    return bestMood;
  }

  /* ─── Generate Scene from Text ─── */
  function generateScene(text) {
    const mood = detectMood(text);
    const config = MOODS[mood];

    const pattern = config.patterns[Math.floor(Math.random() * config.patterns.length)];
    const color = config.colors[Math.floor(Math.random() * config.colors.length)];
    const gradient = config.gradients[Math.floor(Math.random() * config.gradients.length)];
    const speed = config.speed[0] + Math.random() * (config.speed[1] - config.speed[0]);
    const intensity = config.intensity[0] + Math.random() * (config.intensity[1] - config.intensity[0]);
    const useGradient = Math.random() > 0.5;

    return {
      mood,
      pattern,
      color,
      gradient: useGradient ? gradient : null,
      speed: Math.round(speed * 10) / 10,
      intensity: Math.round(intensity * 100) / 100,
      description: `${mood.charAt(0).toUpperCase() + mood.slice(1)} — ${pattern} at ${speed.toFixed(1)}×`,
    };
  }

  /* ─── Smart Color Palette Generator ─── */
  function generatePalette(baseColor, harmony) {
    const hex = baseColor.replace('#', '');
    const r = parseInt(hex.substr(0,2),16)/255;
    const g = parseInt(hex.substr(2,2),16)/255;
    const b = parseInt(hex.substr(4,2),16)/255;

    // RGB → HSL
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    let h, s, l = (max+min)/2;
    if (max === min) { h = s = 0; }
    else {
      const d = max - min;
      s = l > 0.5 ? d/(2-max-min) : d/(max+min);
      switch(max) {
        case r: h = (g-b)/d + (g<b?6:0); break;
        case g: h = (b-r)/d + 2; break;
        case b: h = (r-g)/d + 4; break;
      }
      h /= 6;
    }

    const hsl2hex = (h2, s2, l2) => {
      const c = LuminEngine.hslToRgb(((h2%1)+1)%1, Math.max(0,Math.min(1,s2)), Math.max(0,Math.min(1,l2)));
      return LuminEngine.rgbToHex(c.r, c.g, c.b);
    };

    switch(harmony) {
      case 'complementary':
        return [baseColor, hsl2hex(h+0.5, s, l), hsl2hex(h, s*0.7, l*0.8), hsl2hex(h+0.5, s*0.7, l*1.2)];
      case 'analogous':
        return [hsl2hex(h-0.083, s, l), baseColor, hsl2hex(h+0.083, s, l), hsl2hex(h+0.167, s*0.8, l)];
      case 'triadic':
        return [baseColor, hsl2hex(h+0.333, s, l), hsl2hex(h+0.667, s, l), hsl2hex(h, s*0.5, l*1.3)];
      case 'split-complementary':
        return [baseColor, hsl2hex(h+0.417, s, l), hsl2hex(h+0.583, s, l), hsl2hex(h, s*0.6, l*0.7)];
      case 'monochromatic':
        return [hsl2hex(h, s, l*0.3), hsl2hex(h, s, l*0.6), baseColor, hsl2hex(h, s*0.5, l*1.4)];
      default:
        return [baseColor, hsl2hex(h+0.25, s, l), hsl2hex(h+0.5, s, l), hsl2hex(h+0.75, s, l)];
    }
  }

  /* ─── AI Suggestions based on history ─── */
  let history = [];

  function recordAction(action) {
    history.push({ ...action, time: Date.now() });
    if (history.length > 100) history = history.slice(-50);
  }

  function getSuggestions() {
    const suggestions = [];
    const lastAction = history[history.length - 1];

    if (!lastAction || history.length < 2) {
      suggestions.push(
        { title: '🎆 Start with a Bang', desc: 'Open with fireworks + vibrate', action: { preset: 'goal' } },
        { title: '🌊 Chill Intro', desc: 'Slow aurora to warm up the crowd', action: { preset: 'aurora' } },
        { title: '🏟 Team Colors', desc: 'Split the venue in two colors', action: { type: 'teams' } },
      );
      return suggestions;
    }

    // Based on last action, suggest next
    if (lastAction.pattern === 'strobe' || lastAction.pattern === 'fireworks') {
      suggestions.push(
        { title: '🌊 Cool Down', desc: 'Transition to breathing wave', action: { pattern: 'breathing', speed: 0.5 } },
        { title: '✨ Sparkle Fade', desc: 'Gentle sparkle into blackout', action: { pattern: 'sparkle', speed: 0.8 } },
      );
    }

    if (lastAction.type === 'message') {
      suggestions.push(
        { title: '⚡ Flash Effect', desc: 'Follow up with a color flash', action: { pattern: 'strobe', speed: 2 } },
        { title: '🎉 Confetti Burst', desc: 'Celebrate the message', action: { pattern: 'confetti' } },
      );
    }

    if (lastAction.pattern === 'breathing' || lastAction.pattern === 'wave') {
      suggestions.push(
        { title: '🔥 Build Up', desc: 'Increase energy gradually', action: { pattern: 'pulse', speed: 1.5 } },
        { title: '💥 Drop!', desc: 'Sudden strobe + bass vibration', action: { preset: 'drop' } },
      );
    }

    // Always offer variety
    const unusedMoods = Object.keys(MOODS).filter(m => {
      const recent = history.slice(-5);
      return !recent.some(h => h.mood === m);
    });
    if (unusedMoods.length) {
      const mood = unusedMoods[Math.floor(Math.random() * unusedMoods.length)];
      const config = MOODS[mood];
      suggestions.push({
        title: `🎯 Try ${mood.charAt(0).toUpperCase() + mood.slice(1)}`,
        desc: `${config.patterns[0]} — fresh vibe`,
        action: { pattern: config.patterns[0], color: config.colors[0], mood },
      });
    }

    return suggestions.slice(0, 4);
  }

  /* ─── Auto-DJ Mode ─── */
  let autoDJInterval = null;
  let autoDJCallback = null;

  function startAutoDJ(mood, callback, intervalMs) {
    stopAutoDJ();
    autoDJCallback = callback;
    intervalMs = intervalMs || 8000; // Change scene every 8 seconds

    const config = MOODS[mood] || MOODS.energetic;
    let idx = 0;

    const nextScene = () => {
      const pattern = config.patterns[idx % config.patterns.length];
      const color = config.colors[Math.floor(Math.random() * config.colors.length)];
      const speed = config.speed[0] + Math.random() * (config.speed[1] - config.speed[0]);
      const intensity = config.intensity[0] + Math.random() * (config.intensity[1] - config.intensity[0]);
      const useGradient = Math.random() > 0.6;
      const gradient = useGradient ? config.gradients[Math.floor(Math.random() * config.gradients.length)] : null;

      if (autoDJCallback) {
        autoDJCallback({
          pattern, color, gradient,
          speed: Math.round(speed * 10) / 10,
          intensity: Math.round(intensity * 100) / 100,
        });
      }
      idx++;
    };

    nextScene();
    autoDJInterval = setInterval(nextScene, intervalMs);
  }

  function stopAutoDJ() {
    if (autoDJInterval) { clearInterval(autoDJInterval); autoDJInterval = null; }
  }

  function isAutoDJRunning() { return !!autoDJInterval; }

  /* ─── Beat Detection (from audio level) ─── */
  let beatHistory = [];
  let lastBeatTime = 0;
  let detectedBPM = 120;
  let beatCallback = null;

  function feedAudioLevel(level) {
    const now = Date.now();
    beatHistory.push({ level, time: now });
    if (beatHistory.length > 200) beatHistory = beatHistory.slice(-100);

    // Detect beat: level spike above threshold
    const recentAvg = beatHistory.slice(-20).reduce((s, b) => s + b.level, 0) / Math.min(20, beatHistory.length);
    const threshold = recentAvg * 1.6;

    if (level > threshold && level > 0.3 && now - lastBeatTime > 200) {
      // Beat detected
      const interval = now - lastBeatTime;
      if (interval > 250 && interval < 2000) {
        detectedBPM = Math.round(60000 / interval);
        // Average with previous
        detectedBPM = Math.round(detectedBPM * 0.3 + (detectedBPM || 120) * 0.7);
        detectedBPM = Math.max(60, Math.min(200, detectedBPM));
      }
      lastBeatTime = now;
      if (beatCallback) beatCallback(detectedBPM, level);
    }
  }

  function onBeatDetected(cb) { beatCallback = cb; }
  function getDetectedBPM() { return detectedBPM; }

  /* ─── Mood Detection from Audio Energy ─── */
  function detectMoodFromAudio(audioLevel, history) {
    if (audioLevel > 0.7) return 'energetic';
    if (audioLevel > 0.5) return 'dramatic';
    if (audioLevel > 0.3) return 'celebration';
    if (audioLevel > 0.15) return 'chill';
    return 'romantic';
  }

  return {
    MOODS, KEYWORDS,
    detectMood, generateScene,
    generatePalette,
    recordAction, getSuggestions,
    startAutoDJ, stopAutoDJ, isAutoDJRunning,
    feedAudioLevel, onBeatDetected, getDetectedBPM,
    detectMoodFromAudio,
  };
})();

if (typeof window !== 'undefined') window.LuminAI = LuminAI;
