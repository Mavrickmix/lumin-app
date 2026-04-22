/* ═══════════════════════════════════════════════════════════
   LUMIN v6.0 — Contest & Interaction Module
   Random selection, quiz, fan cam, applaudimètre, tirage
   ═══════════════════════════════════════════════════════════ */

const LuminContest = (() => {
  let activeContest = null;
  let onResultCallback = null;

  /* ─── Random Person Selection ─── */
  function randomPerson(crowdSize) {
    crowdSize = crowdSize || 21302;
    const winner = Math.floor(Math.random() * crowdSize);
    const section = Math.floor(100 + Math.random() * 336);
    const row = String.fromCharCode(65 + Math.floor(Math.random() * 20));
    const seat = Math.floor(1 + Math.random() * 30);
    const seatId = `${section}-${row}-${seat}`;

    activeContest = { type: 'random-person', winner, seatId, timestamp: Date.now() };
    return { winner, seatId, section, row, seat };
  }

  /* ─── Random Section Selection ─── */
  function randomSection() {
    const sections = [];
    for (let i = 100; i <= 435; i++) sections.push(i);
    const picked = sections[Math.floor(Math.random() * sections.length)];
    activeContest = { type: 'random-section', section: picked, timestamp: Date.now() };
    return picked;
  }

  /* ─── Highlight Section Command ─── */
  function highlightSection(sectionNum, color) {
    return {
      type: 'section-highlight',
      section: sectionNum,
      color: color || '#ffd700',
      timestamp: Date.now()
    };
  }

  /* ─── Spotlight Person Command ─── */
  function spotlightPerson(seatId) {
    return {
      type: 'spotlight',
      seatId,
      color: '#ffd700',
      timestamp: Date.now()
    };
  }

  /* ─── Lucky Draw Animation ─── */
  function luckyDraw(crowdSize, duration) {
    duration = duration || 5;
    return {
      type: 'lucky-draw',
      crowdSize: crowdSize || 21302,
      duration,
      finalPerson: randomPerson(crowdSize),
      timestamp: Date.now()
    };
  }

  /* ─── Fan Cam ─── */
  function fanCam(camType, section) {
    const types = ['DANCE CAM 💃', 'KISS CAM 💋', 'FLEX CAM 💪', 'SELFIE CAM 📸', 'FAN CAM 🎉'];
    return {
      type: 'fan-cam',
      camText: camType || types[Math.floor(Math.random() * types.length)],
      section: section || randomSection(),
      timestamp: Date.now()
    };
  }

  /* ─── Quiz Question ─── */
  function createQuiz(question, options, correctIdx) {
    return {
      type: 'quiz',
      question,
      options: options || ['A', 'B', 'C', 'D'],
      correct: correctIdx || 0,
      responses: {},
      startTime: Date.now(),
      duration: 15, // seconds
    };
  }

  /* ─── Applaudimètre (Noise Meter per Section) ─── */
  function startApplaudimetre() {
    return {
      type: 'applaudimetre',
      sections: {},
      running: true,
      startTime: Date.now(),
      duration: 10,
    };
  }

  /* ─── Photo Moment (3-2-1 Flash) ─── */
  function photoMoment() {
    return {
      type: 'photo-moment',
      countdown: 3,
      timestamp: Date.now()
    };
  }

  /* ─── Mexican Wave ─── */
  function mexicanWave(speed, direction) {
    return {
      type: 'mexican-wave',
      speed: speed || 1,
      direction: direction || 'clockwise',
      color: '#ffd700',
      timestamp: Date.now()
    };
  }

  /* ─── Fireworks ─── */
  function fireworks(count, colors) {
    return {
      type: 'fireworks',
      count: count || 5,
      colors: colors || ['#ff2d55', '#ffd700', '#00e5ff', '#b6ff00', '#9b59ff'],
      timestamp: Date.now()
    };
  }

  /* ─── Shake to Light ─── */
  function shakeToLight(color) {
    return {
      type: 'shake-to-light',
      color: color || '#ff2d55',
      active: true,
      timestamp: Date.now()
    };
  }

  /* ─── Pride Rainbow Wave ─── */
  function prideRainbow(speed) {
    return {
      type: 'pride-rainbow',
      speed: speed || 0.5,
      timestamp: Date.now()
    };
  }

  /* ─── Message to Section/Person ─── */
  function sendMessageToSection(section, text, color) {
    return {
      type: 'section-message',
      section,
      text: text || '',
      color: color || '#ffffff',
      timestamp: Date.now()
    };
  }

  function sendMessageToPhone(seatId, text, color) {
    return {
      type: 'phone-message',
      seatId,
      text: text || '',
      color: color || '#ffffff',
      timestamp: Date.now()
    };
  }

  /* ─── Crowd Screen Message (full phone screen) ─── */
  function crowdScreenMessage(text, bgColor, textColor, size) {
    return {
      type: 'crowd-screen',
      text,
      bgColor: bgColor || '#000000',
      textColor: textColor || '#ffffff',
      fontSize: size || 'large',
      timestamp: Date.now()
    };
  }

  /* ─── Event Registration ─── */
  function onResult(cb) { onResultCallback = cb; }

  return {
    randomPerson, randomSection,
    highlightSection, spotlightPerson,
    luckyDraw, fanCam,
    createQuiz, startApplaudimetre,
    photoMoment, mexicanWave, fireworks, shakeToLight, prideRainbow,
    sendMessageToSection, sendMessageToPhone, crowdScreenMessage,
    onResult,
  };
})();

if (typeof window !== 'undefined') window.LuminContest = LuminContest;
