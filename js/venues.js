/* ═══════════════════════════════════════════════════════════
   LUMIN v4.0 — Venues Data (Centre Bell + Generic)
   ═══════════════════════════════════════════════════════════ */

const LuminVenues = (() => {

  /* ─── Generic Venue Types ─── */
  const VENUE_TYPES = [
    { id:'centre-bell', icon:'🏟️', name:'Centre Bell', meta:'Montréal · 21,302', layout:'centre-bell', defaultSize:21302, real:true },
    { id:'concert-hall', icon:'🎼', name:'Concert Hall', meta:'Seated · 500–5K', layout:'curved', defaultSize:2000 },
    { id:'arena', icon:'🏟️', name:'Sports Arena', meta:'Oval · 5K–25K', layout:'ring', defaultSize:18000 },
    { id:'stadium', icon:'🏆', name:'Mega Stadium', meta:'Open bowl · 30K+', layout:'ring', defaultSize:60000 },
    { id:'theater', icon:'🎭', name:'Theater', meta:'Curved · 200–2K', layout:'curved', defaultSize:800 },
    { id:'festival', icon:'🎪', name:'Festival Field', meta:'Standing · 5K–100K', layout:'standing', defaultSize:15000 },
    { id:'club', icon:'🎧', name:'Club / EDM', meta:'Standing · 200–3K', layout:'standing', defaultSize:1500 },
    { id:'church', icon:'⛪', name:'Church', meta:'Pews · 100–5K', layout:'grid', defaultSize:1000 },
    { id:'wedding', icon:'💒', name:'Wedding', meta:'Tables · 50–500', layout:'cabaret', defaultSize:200 },
    { id:'conference', icon:'🎤', name:'Conference', meta:'Seated · 200–10K', layout:'grid', defaultSize:1500 },
    { id:'esports', icon:'🎮', name:'Esports', meta:'Mixed · 1K–20K', layout:'curved', defaultSize:8000 },
    { id:'circus', icon:'🎪', name:'In-the-Round', meta:'360° · 500–10K', layout:'round', defaultSize:3000 },
    { id:'custom', icon:'⚙️', name:'Custom', meta:'You define it', layout:'grid', defaultSize:2000 },
  ];

  /* ─── Centre Bell Configuration ─── 
     Based on official data:
     - 100 Level (Reds): Sections 101–124, Rows AA-FF + A-W (~28 rows avg, ~16 seats/row)
     - 200 Level (Club): Sections 201–224, Rows A-F (~6 rows, ~18 seats/row)
     - 300 Level (Whites): Sections 301–336, Rows AA-FF (~6 rows, ~18 seats/row)
     - 400 Level (Blues): Sections 401–436, Rows A-D (~4 rows, ~20 seats/row)
     Total: ~21,302 seats
  */
  const CENTRE_BELL = {
    name: 'Centre Bell',
    city: 'Montréal, QC',
    capacity: 21302,
    levels: [
      {
        id: 'level-100', name: 'Niveau 100 — Rouges', color: '#ff2d55',
        sections: (() => {
          const secs = [];
          for (let i = 101; i <= 124; i++) {
            const angle = ((i - 101) / 24) * Math.PI * 2 - Math.PI / 2;
            const rowCount = i >= 110 && i <= 118 ? 26 : 22; // sides have more rows
            const seatsPerRow = i >= 106 && i <= 120 ? 18 : 14;
            secs.push({
              id: String(i), angle,
              innerRadius: 0.18, outerRadius: 0.32,
              rows: rowCount, seatsPerRow,
              rowLabels: ['AA','BB','CC','DD','EE','FF','A','B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W'].slice(0, rowCount),
            });
          }
          return secs;
        })()
      },
      {
        id: 'level-200', name: 'Niveau 200 — Club Desjardins', color: '#ffb800',
        sections: (() => {
          const secs = [];
          for (let i = 201; i <= 224; i++) {
            const angle = ((i - 201) / 24) * Math.PI * 2 - Math.PI / 2;
            secs.push({
              id: String(i), angle,
              innerRadius: 0.34, outerRadius: 0.40,
              rows: 6, seatsPerRow: 18,
              rowLabels: ['A','B','C','D','E','F'],
            });
          }
          return secs;
        })()
      },
      {
        id: 'level-300', name: 'Niveau 300 — Blancs', color: '#ffffff',
        sections: (() => {
          const secs = [];
          for (let i = 301; i <= 336; i++) {
            const angle = ((i - 301) / 36) * Math.PI * 2 - Math.PI / 2;
            secs.push({
              id: String(i), angle,
              innerRadius: 0.42, outerRadius: 0.49,
              rows: 6, seatsPerRow: 18,
              rowLabels: ['AA','BB','CC','DD','EE','FF'],
            });
          }
          return secs;
        })()
      },
      {
        id: 'level-400', name: 'Niveau 400 — Bleus', color: '#0066ff',
        sections: (() => {
          const secs = [];
          for (let i = 401; i <= 436; i++) {
            const angle = ((i - 401) / 36) * Math.PI * 2 - Math.PI / 2;
            secs.push({
              id: String(i), angle,
              innerRadius: 0.50, outerRadius: 0.55,
              rows: 4, seatsPerRow: 20,
              rowLabels: ['A','B','C','D'],
            });
          }
          return secs;
        })()
      }
    ],
    ice: { cx: 0.5, cy: 0.5, rx: 0.14, ry: 0.10 },
    shootingEnd: { sections: ['115','116','117','118','119','120','121','122','123'] },
    familyZone: { sections: ['426','427','428','429','430'] },
  };

  /* ─── Build Centre Bell Crowd Points ─── */
  function buildCentreBellCrowd(maxPoints) {
    const crowd = [];
    const cb = CENTRE_BELL;
    const cx = cb.ice.cx, cy = cb.ice.cy;

    for (const level of cb.levels) {
      for (const sec of level.sections) {
        const angSpan = (Math.PI * 2) / (level.sections.length);
        const angStart = sec.angle - angSpan / 2;
        const angEnd = sec.angle + angSpan / 2;
        const totalSeats = sec.rows * sec.seatsPerRow;
        // Limit points for performance
        const ratio = maxPoints / cb.capacity;
        const pointsForSection = Math.max(2, Math.round(totalSeats * ratio));
        const rowsToRender = Math.max(1, Math.round(sec.rows * Math.sqrt(ratio)));
        const seatsToRender = Math.max(1, Math.round(sec.seatsPerRow * Math.sqrt(ratio)));

        for (let r = 0; r < rowsToRender && crowd.length < maxPoints; r++) {
          const rowFrac = r / Math.max(1, rowsToRender - 1);
          const radius = sec.innerRadius + rowFrac * (sec.outerRadius - sec.innerRadius);

          for (let s = 0; s < seatsToRender && crowd.length < maxPoints; s++) {
            const seatFrac = s / Math.max(1, seatsToRender - 1);
            const ang = angStart + seatFrac * (angEnd - angStart);

            // Elliptical: hockey rink is wider than tall
            const x = cx + Math.cos(ang) * radius * 1.1;
            const y = cy + Math.sin(ang) * radius * 0.85;

            if (x >= 0.02 && x <= 0.98 && y >= 0.02 && y <= 0.98) {
              const rowLabel = sec.rowLabels ? sec.rowLabels[Math.floor(r / rowsToRender * sec.rows)] || 'A' : 'A';
              const seatNum = Math.floor(s / seatsToRender * sec.seatsPerRow) + 1;
              crowd.push({
                x, y,
                row: r, col: s,
                section: sec.id,
                level: level.id,
                seat: `${sec.id}-${rowLabel}-${seatNum}`,
                sectionNorm: parseFloat(sec.id) / 436, // normalized for wave effects
                levelColor: level.color,
              });
            }
          }
        }
      }
    }
    return crowd;
  }

  /* ─── Draw Centre Bell Rink on Canvas ─── */
  function drawRink(ctx, w, h) {
    const cb = CENTRE_BELL;
    const cx = cb.ice.cx * w, cy = cb.ice.cy * h;
    const rx = cb.ice.rx * w * 1.1, ry = cb.ice.ry * h * 0.85;

    // Ice surface
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(200, 230, 255, 0.06)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Center line
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry);
    ctx.lineTo(cx, cy + ry);
    ctx.strokeStyle = 'rgba(255,45,85,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Center circle
    ctx.beginPath();
    ctx.arc(cx, cy, ry * 0.35, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,100,255,0.15)';
    ctx.stroke();

    // Blue lines
    const blueX1 = cx - rx * 0.33, blueX2 = cx + rx * 0.33;
    ctx.beginPath();
    ctx.moveTo(blueX1, cy - ry); ctx.lineTo(blueX1, cy + ry);
    ctx.moveTo(blueX2, cy - ry); ctx.lineTo(blueX2, cy + ry);
    ctx.strokeStyle = 'rgba(0,100,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Goals
    const goalW = rx * 0.06, goalH = ry * 0.15;
    ctx.strokeStyle = 'rgba(255,255,255,0.15)';
    ctx.lineWidth = 1;
    ctx.strokeRect(cx - rx + rx * 0.08 - goalW/2, cy - goalH/2, goalW, goalH);
    ctx.strokeRect(cx + rx - rx * 0.08 - goalW/2, cy - goalH/2, goalW, goalH);

    // "CENTRE BELL" label
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.font = `${Math.max(8, h * 0.015)}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CENTRE BELL', cx, cy);

    ctx.restore();
  }

  /* ─── Draw Section Labels ─── */
  function drawSectionLabels(ctx, w, h, highlightedSection) {
    const cb = CENTRE_BELL;
    const cx = cb.ice.cx * w, cy = cb.ice.cy * h;
    const fontSize = Math.max(7, w * 0.008);

    ctx.font = `bold ${fontSize}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const level of cb.levels) {
      for (const sec of level.sections) {
        const labelRadius = (sec.innerRadius + sec.outerRadius) / 2;
        const lx = cx + Math.cos(sec.angle) * labelRadius * w * 1.1;
        const ly = cy + Math.sin(sec.angle) * labelRadius * h * 0.85;

        if (highlightedSection === sec.id) {
          ctx.fillStyle = '#fff';
          ctx.shadowColor = level.color;
          ctx.shadowBlur = 8;
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.shadowBlur = 0;
        }
        ctx.fillText(sec.id, lx, ly);
      }
    }
    ctx.shadowBlur = 0;
  }

  return {
    VENUE_TYPES,
    CENTRE_BELL,
    buildCentreBellCrowd,
    drawRink,
    drawSectionLabels,
  };
})();

if (typeof window !== 'undefined') window.LuminVenues = LuminVenues;
