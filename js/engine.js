/* ═══════════════════════════════════════════════════════════
   LUMIN v4.0 — Pattern & Color Engine
   ═══════════════════════════════════════════════════════════ */

const LuminEngine = (() => {
  /* ─── Color Helpers ─── */
  function hexToRgb(hex) {
    const m = hex.replace('#', '');
    return { r: parseInt(m.substr(0,2),16), g: parseInt(m.substr(2,2),16), b: parseInt(m.substr(4,2),16) };
  }

  function rgbToHex(r, g, b) {
    return '#' + [r,g,b].map(x => Math.round(Math.max(0,Math.min(255,x))).toString(16).padStart(2,'0')).join('');
  }

  function hsvToRgb(h, s, v) {
    const i = Math.floor(h * 6), f = h * 6 - i;
    const p = v*(1-s), q = v*(1-f*s), tt = v*(1-(1-f)*s);
    let r,g,b;
    switch(i%6) {
      case 0: r=v;g=tt;b=p; break; case 1: r=q;g=v;b=p; break;
      case 2: r=p;g=v;b=tt; break; case 3: r=p;g=q;b=v; break;
      case 4: r=tt;g=p;b=v; break; case 5: r=v;g=p;b=q; break;
    }
    return { r: r*255, g: g*255, b: b*255 };
  }

  function hslToRgb(h, s, l) {
    let r, g, b;
    if (s === 0) { r = g = b = l; }
    else {
      const hue2rgb = (p, q, t) => { if(t<0)t+=1; if(t>1)t-=1; if(t<1/6)return p+(q-p)*6*t; if(t<1/2)return q; if(t<2/3)return p+(q-p)*(2/3-t)*6; return p; };
      const q2 = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p2 = 2 * l - q2;
      r = hue2rgb(p2, q2, h + 1/3);
      g = hue2rgb(p2, q2, h);
      b = hue2rgb(p2, q2, h - 1/3);
    }
    return { r: r * 255, g: g * 255, b: b * 255 };
  }

  function interpolateColor(colors, t) {
    t = Math.max(0, Math.min(0.999, t));
    const n = colors.length - 1;
    const idx = Math.floor(t * n);
    const localT = (t * n) - idx;
    const c1 = hexToRgb(colors[idx]);
    const c2 = hexToRgb(colors[Math.min(n, idx + 1)]);
    return { r: c1.r+(c2.r-c1.r)*localT, g: c1.g+(c2.g-c1.g)*localT, b: c1.b+(c2.b-c1.b)*localT };
  }

  /* ─── Color Palettes ─── */
  const COLORS = [
    '#ff2d55','#ff008c','#8b00ff','#0066ff','#00e5ff','#00ffa8','#b6ff00','#ffee00',
    '#ffb800','#ff5500','#ffffff','#ff69e6','#7cff00','#ff006e','#00ffd5','#ffcc00',
  ];

  const GRADIENTS = {
    sunset: ['#ff006e','#ff5500','#ffb800'],
    ocean: ['#004d7a','#008793','#00bf72'],
    forest: ['#0a5c36','#2d8b00','#b6ff00'],
    neon: ['#ff006e','#8338ec','#3a86ff','#00e5ff'],
    candy: ['#ff69e6','#ffd700','#00e5ff'],
    lava: ['#330000','#ff2d55','#ffb800','#ffee00'],
    arctic: ['#001133','#0066cc','#88ddff','#ffffff'],
    pride: ['#ff0000','#ffaa00','#ffff00','#00ff00','#0099ff','#9900cc'],
    emerald: ['#004d00','#00cc44','#66ff99'],
    cyberpunk: ['#ff006e','#8b00ff','#00e5ff'],
    blood: ['#1a0000','#660000','#ff0000','#ff6600'],
    ice: ['#000033','#003366','#0099cc','#66ccff','#ccf0ff'],
  };

  /* ─── Zone Masking ─── */
  function isInZone(p, zone) {
    switch(zone) {
      case 'all': return true;
      case 'front': return p.y > 0.55;
      case 'back': return p.y < 0.55;
      case 'left': return p.x < 0.4;
      case 'right': return p.x > 0.6;
      case 'center': return p.x > 0.35 && p.x < 0.65;
      case 'top-left': return p.x < 0.5 && p.y < 0.5;
      case 'top-right': return p.x > 0.5 && p.y < 0.5;
      case 'bot-left': return p.x < 0.5 && p.y > 0.5;
      case 'bot-right': return p.x > 0.5 && p.y > 0.5;
      default:
        // Section-based zone: "section-101"
        if (zone.startsWith('section-') && p.section) return p.section === zone.replace('section-', '');
        return true;
    }
  }

  /* ─── Shape Masking ─── */
  function isInShape(nx, ny, shape) {
    const cx = 0.5, cy = 0.58;
    const sx = (nx - cx) / 0.35, sy = (ny - cy) / 0.35;
    switch(shape) {
      case 'heart': { const x=sx, y=-sy; return Math.pow(x*x+y*y-1,3)-x*x*y*y*y<0; }
      case 'circle': return sx*sx + sy*sy < 1;
      case 'diamond': return Math.abs(sx) + Math.abs(sy) < 1;
      case 'triangle': return sy <= 0.7 && Math.abs(sx) < (0.7-sy)*0.8;
      case 'star': { const a=Math.atan2(sy,sx),r=Math.sqrt(sx*sx+sy*sy); const ang=(a+Math.PI)%(Math.PI*2/5); const t2=Math.abs(ang-Math.PI/5)/(Math.PI/5); return r<0.4+0.6*(1-t2); }
      case 'smiley': { if(sx*sx+sy*sy>1)return false; const eL=(sx+0.35)*(sx+0.35)+(sy+0.25)*(sy+0.25)<0.025; const eR=(sx-0.35)*(sx-0.35)+(sy+0.25)*(sy+0.25)<0.025; const mr=Math.sqrt(sx*sx+(sy-0.1)*(sy-0.1)); const mouth=mr>0.4&&mr<0.5&&sy>0.1; return eL||eR||mouth; }
      case 'cross': return (Math.abs(sx)<0.2&&Math.abs(sy)<0.8)||(Math.abs(sy)<0.2&&Math.abs(sx)<0.8);
      case 'arrow': return (sy<-0.2&&Math.abs(sx)<0.5)||(sy>-0.2&&sy<0.6&&Math.abs(sx)<(0.6-sy)*1.4);
      default: return false;
    }
  }

  /* ─── Pseudo-random ─── */
  function hash(n) { return Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1; }

  /* ─── Compute Color For Phone ─── */
  function computeColor(p, t, state) {
    const mode = state.currentBroadcast || { type: 'pattern', pattern: 'solid' };
    if (mode.type === 'pattern' && !isInZone(p, state.zone)) return { r:4, g:4, b:8, a:0.08 };
    switch(mode.type) {
      case 'pattern': return computePattern(p, t, mode.pattern, state);
      case 'message': return computeMessageBg(p, t, mode, state);
      case 'drawing': return computeDrawing(p, mode, state);
      case 'emoji': return { r:5, g:5, b:12, a: 0.12 };
      case 'shape': return computeShape(p, t, mode, state);
      case 'teams': return computeTeams(p, t, mode, state);
      case 'audio': return computeAudio(p, t, mode, state);
      case 'countdown': return { r:0, g:0, b:0, a:0.05 };
      case 'brand': return computeBrand(p, t, mode, state);
      case 'blackout': return { r:0, g:0, b:0, a:0 };
      case 'qrcode': return computeQR(p, mode, state);
      case 'crowdflash': return { r:255, g:255, b:255, a: state.intensity };
      default: return { r:8, g:8, b:16, a:0.15 };
    }
  }

  function getBaseColor(state) {
    return state.gradient ? null : hexToRgb(state.color);
  }

  function getColorForPos(p, state) {
    if (state.gradient) return interpolateColor(state.gradient, p.x);
    return hexToRgb(state.color);
  }

  /* ─── Pattern Engine (32+ patterns) ─── */
  function computePattern(p, t, pattern, state) {
    const I = state.intensity, S = state.speed;
    const base = getColorForPos(p, state);
    switch (pattern) {
      case 'solid': return { ...base, a: I };
      case 'pulse': { const v=(Math.sin(t*S*2)+1)/2; return { ...base, a:(0.2+v*0.8)*I }; }
      case 'wave': { const v=(Math.sin(p.x*4-t*S*2)+1)/2; return { ...base, a: v*I }; }
      case 'ripple': { const dx=p.x-0.5,dy=p.y-0.55; const v=Math.max(0,Math.sin(Math.sqrt(dx*dx+dy*dy)*12-t*S*3)); return { ...base, a: v*I }; }
      case 'strobe': { const on=Math.floor(t*S*8)%2; return { ...base, a: on?I:0 }; }
      case 'rainbow': { const h=(p.x+p.y+t*S*0.2)%1; return { ...hsvToRgb(Math.abs(h),1,1), a:I }; }
      case 'sparkle': { const seed=Math.floor(t*S*4)+Math.floor(p.x*73)*31+Math.floor(p.y*97)*17; const v=hash(seed); return { ...base, a: v>0.85?I:0.05*I }; }
      case 'fire': { const heat=Math.max(0,1-(1-p.y)*1.2); const flicker=Math.sin(t*S*6+p.x*30)*0.3+0.7; const h2=0.08-heat*0.08; return { ...hsvToRgb(Math.abs(h2),1,heat*flicker), a:heat*flicker*I }; }
      case 'aurora': { const h2=(0.5+Math.sin(p.x*3+t*S)*0.2+p.y*0.1)%1; const v=0.5+Math.sin(p.x*8+t*S*2)*0.3+Math.cos(p.y*5-t*S)*0.2; return { ...hsvToRgb(Math.abs(h2),0.8,Math.max(0.2,v)), a:I }; }
      case 'snow': { const seed=Math.floor(p.x*131)*17+Math.floor(p.y*211)*41; const fall=(t*S*0.3+hash(seed)); const yf=(fall+p.y)%1; const on=(Math.abs(yf-p.y)<0.02)&&(hash(seed*7)>0.7); return on?{r:255,g:255,b:255,a:I}:{r:20,g:30,b:60,a:0.15}; }
      case 'matrix': { const col=Math.floor(p.x*40); const head=(t*S*0.4+col*0.13)%1.2; const d=Math.abs(p.y-head); if(d<0.05)return{r:180,g:255,b:120,a:I}; if(d<0.3)return{r:0,g:180,b:40,a:(0.3-d)*I}; return{r:0,g:20,b:0,a:0.08}; }
      case 'plasma': { const v=Math.sin(p.x*10+t*S)+Math.sin(p.y*10+t*S*1.3)+Math.sin((p.x+p.y)*8+t*S*0.7); const h2=(v/6+0.5+t*S*0.05)%1; return { ...hsvToRgb(Math.abs(h2),1,1), a:I }; }
      case 'lightning': { const tb=Math.floor(t*S*1.5); const r1=hash(tb); if(r1>0.7){const r2=hash(tb*3.7); if(Math.abs(p.x-r2)<0.15)return{r:255,g:255,b:255,a:I};} return{r:5,g:5,b:20,a:0.12}; }
      case 'chase': { const phase=(t*S*0.5)%1; const d=Math.abs(((p.x-phase+1.5)%1)-0.05); const v=d<0.08?(0.08-d)/0.08:0; return { ...base, a: v*I+0.06 }; }
      case 'pong': { const bx1=(Math.sin(t*S*0.7)+1)/2,by1=(Math.cos(t*S*1.1)+1)/2*0.7+0.2; const bx2=(Math.sin(t*S*0.9+2)+1)/2,by2=(Math.cos(t*S*0.6+1)+1)/2*0.7+0.2; const d1=Math.sqrt((p.x-bx1)**2+(p.y-by1)**2),d2=Math.sqrt((p.x-bx2)**2+(p.y-by2)**2); const d=Math.min(d1,d2); if(d<0.08){const c=d===d1?hexToRgb('#ff2d55'):hexToRgb('#00e5ff');return{...c,a:(1-d/0.08)*I};} return{r:5,g:5,b:15,a:0.12}; }
      case 'snake': { const len=8; const headT=(t*S*0.3)%2; let alpha=0; for(let i=0;i<len;i++){const segT=(headT-i*0.05+2)%2; const sx2=0.5+Math.sin(segT*Math.PI*2)*0.4; const sy2=0.5+Math.cos(segT*Math.PI*4)*0.3; const d=Math.sqrt((p.x-sx2)**2+(p.y-sy2)**2); if(d<0.06)alpha=Math.max(alpha,(1-d/0.06)*(1-i/len));} return alpha>0?{...base,a:alpha*I}:{r:5,g:5,b:15,a:0.08}; }
      case 'tunnel': { const dx=p.x-0.5,dy=p.y-0.55; const d=Math.sqrt(dx*dx+dy*dy); const v=(Math.sin(d*20-t*S*4)+1)/2; const h2=(d*2+t*S*0.1)%1; return { ...hsvToRgb(Math.abs(h2),1,v), a:v*I }; }
      case 'kaleido': { const dx=p.x-0.5,dy=p.y-0.55; const a2=Math.atan2(dy,dx); const r2=Math.sqrt(dx*dx+dy*dy); const ang=((a2+t*S*0.5)%(Math.PI*2/6)); const v=(Math.sin(r2*15+ang*4)+1)/2; const h2=(ang/Math.PI+r2*2)%1; return { ...hsvToRgb(Math.abs(h2),1,v), a:I }; }
      case 'confetti': { const seed=Math.floor(p.x*50)*13+Math.floor(p.y*30)*7; const fall=((t*S*0.4)+hash(seed))%1; const d=Math.abs(p.y-fall); if(d<0.04){const h2=hash(seed*5.3); return{...hsvToRgb(h2,1,1),a:I};} return{r:5,g:5,b:15,a:0.08}; }
      case 'disco': { const tile=Math.floor(p.x*8)+Math.floor(p.y*6); const h2=(tile*0.13+Math.floor(t*S*2)*0.2)%1; return{...hsvToRgb(Math.abs(h2),1,1),a:I}; }
      case 'spotlight': { const sp1=(Math.sin(t*S*0.4)+1)/2,sp2=(Math.sin(t*S*0.6+2)+1)/2,sp3=(Math.sin(t*S*0.8+4)+1)/2; const d1=Math.abs(p.x-sp1),d2=Math.abs(p.x-sp2),d3=Math.abs(p.x-sp3); const d=Math.min(d1,d2,d3); const v=d<0.1?(0.1-d)*10:0; const c=d===d1?hexToRgb('#ff2d55'):d===d2?hexToRgb('#00e5ff'):hexToRgb('#b6ff00'); return{...c,a:v*I+0.04}; }
      case 'galaxy': { const dx=p.x-0.5,dy=p.y-0.55; const a2=Math.atan2(dy,dx); const r2=Math.sqrt(dx*dx+dy*dy); const arm=Math.sin(a2*3+r2*10-t*S*0.5); const v=Math.max(0,arm)*Math.exp(-r2*2); const h2=(r2*1.5+0.6)%1; return{...hsvToRgb(Math.abs(h2),1,v+0.1),a:(v+0.05)*I}; }
      case 'heartbeat': { const beat=(t*S*1)%1; let v=0.1; if(beat<0.05)v=1; else if(beat<0.1)v=0.6; else if(beat<0.18)v=0.9; return{...hexToRgb('#ff2d55'),a:v*I}; }
      case 'police': { const left=p.x<0.5; const phase=Math.floor(t*S*4)%2; const onLeft=(phase===0&&left)||(phase===1&&!left); const c=left?hexToRgb('#ff2d55'):hexToRgb('#0066ff'); return onLeft?{...c,a:I}:{r:0,g:0,b:0,a:0}; }
      case 'fireworks': { const tb=Math.floor(t*S); const r1=hash(tb*1.1),r2=hash(tb*3.7); const cx2=r1,cy2=r2*0.5+0.25; const elapsed=(t*S)-tb; const radius=elapsed*0.4; const dx=p.x-cx2,dy=p.y-cy2; const d=Math.sqrt(dx*dx+dy*dy); if(Math.abs(d-radius)<0.04){const h2=(tb*0.27)%1; return{...hsvToRgb(h2,1,1),a:(1-elapsed)*I};} return{r:5,g:5,b:25,a:0.08}; }
      case 'lava-flow': { const flow=Math.sin(p.x*3+t*S*0.5)*0.1; const heat=Math.max(0,Math.min(1,((p.y+flow)-0.3)*1.5)); const h2=0.05+(1-heat)*0.1; return{...hsvToRgb(h2,1,heat*0.8+0.2),a:I}; }
      case 'cyber': { const gx=Math.floor(p.x*20),gy=Math.floor(p.y*12); const onGrid=(gx+gy+Math.floor(t*S*2))%4===0; return onGrid?{...hexToRgb('#00e5ff'),a:I}:{r:0,g:20,b:30,a:0.15}; }
      case 'dna': { const wave=Math.sin(p.y*8+t*S)*0.2; const d1=Math.abs((p.x-0.5)-wave),d2=Math.abs((p.x-0.5)+wave); const d=Math.min(d1,d2); if(d<0.04){const c=d===d1?hexToRgb('#00e5ff'):hexToRgb('#ff2d55');return{...c,a:I};} return{r:5,g:5,b:20,a:0.08}; }
      case 'breathing': { const v=(Math.sin(t*S*0.5)+1)/2; return{...base,a:(0.1+v*0.7)*I}; }
      case 'orbit': { const dx=p.x-0.5,dy=p.y-0.55; const a2=Math.atan2(dy,dx); const phase=(a2/(Math.PI*2)+t*S*0.3+1)%1; const v=phase<0.15?(1-phase/0.15):0; return{...base,a:v*I+0.04}; }
      case 'explosion': { const cycle=(t*S*0.5)%1; const dx=p.x-0.5,dy=p.y-0.55; const d=Math.sqrt(dx*dx+dy*dy); const radius=cycle*0.6; if(d<radius&&d>radius-0.1){const h2=(cycle+0.05)%1; return{...hsvToRgb(h2,1,1),a:(1-cycle)*I};} return{r:5,g:0,b:10,a:0.08}; }
      case 'water': { const v=Math.sin(p.x*8+t*S*1.5)*0.5+Math.sin(p.y*6-t*S*1.2)*0.5; const c=interpolateColor(['#001a4d','#0066ff','#00e5ff','#aaffff'],(v+1)/2); return{...c,a:I}; }
      case 'mexican-wave': { const wavePos=((t*S*0.3)%1.4)-0.2; const dist=Math.abs(p.x-wavePos); if(dist<0.08)return{...base,a:I}; if(dist<0.2)return{...base,a:(0.2-dist)*5*I*0.3}; return{r:4,g:4,b:8,a:0.08}; }
      case 'sections-wave': { const secProgress=((t*S*0.2)%1); const secDist=Math.abs((p.sectionNorm||p.x)-secProgress); if(secDist<0.05||secDist>0.95)return{...base,a:I}; return{r:4,g:4,b:8,a:0.08}; }

      /* ═══ FUN PATTERNS (Ring-Aware) ═══ */
      case 'ring-wave': {
        // Mexican wave that follows the ring curvature
        const cx=0.5, cy=0.52;
        const dx=p.x-cx, dy=(p.y-cy)*1.3;
        const angle = (Math.atan2(dy,dx)+Math.PI) / (2*Math.PI); // 0..1 around ring
        const waveHead = ((t*S*0.15)%1); // wave position 0..1
        let dist = angle - waveHead;
        if (dist < -0.5) dist += 1; if (dist > 0.5) dist -= 1;
        dist = Math.abs(dist);
        const waveWidth = 0.08;
        if (dist < waveWidth) {
          const bright = 1 - dist/waveWidth;
          return {...base, a: bright*I};
        }
        if (dist < waveWidth*3) {
          const trail = (1 - (dist-waveWidth)/(waveWidth*2)) * 0.3;
          return {...base, a: trail*I};
        }
        return {r:4,g:4,b:8,a:0.06};
      }
      case 'ring-wave-reverse': {
        const cx=0.5, cy=0.52;
        const dx=p.x-cx, dy=(p.y-cy)*1.3;
        const angle = (Math.atan2(dy,dx)+Math.PI) / (2*Math.PI);
        const waveHead = (1 - (t*S*0.15)%1);
        let dist = angle - waveHead;
        if (dist < -0.5) dist += 1; if (dist > 0.5) dist -= 1;
        dist = Math.abs(dist);
        const waveWidth = 0.08;
        if (dist < waveWidth) return {...base, a: (1-dist/waveWidth)*I};
        if (dist < waveWidth*3) return {...base, a: (1-(dist-waveWidth)/(waveWidth*2))*0.3*I};
        return {r:4,g:4,b:8,a:0.06};
      }
      case 'ring-rainbow': {
        // Pride rainbow that flows around the ring
        const cx=0.5, cy=0.52;
        const dx=p.x-cx, dy=(p.y-cy)*1.3;
        const angle = (Math.atan2(dy,dx)+Math.PI) / (2*Math.PI);
        const h = (angle + t*S*0.05) % 1;
        return {...hsvToRgb(Math.abs(h), 1, 1), a: I};
      }
      case 'ring-fireworks': {
        // Multiple firework explosions from random positions on the ring
        const cx=0.5, cy=0.52;
        const dx=p.x-cx, dy=(p.y-cy)*1.3;
        const angle = (Math.atan2(dy,dx)+Math.PI) / (2*Math.PI);
        const dist = Math.sqrt(dx*dx+dy*dy);
        let maxBright = 0;
        let col = {r:5,g:5,b:25};
        for (let burst = 0; burst < 4; burst++) {
          const bt = Math.floor(t*S*0.5) + burst*0.25;
          const bangAngle = hash(bt*1.1+burst*7.3);
          const bangDist = 0.2 + hash(bt*3.7+burst*11.1)*0.25;
          const elapsed = ((t*S*0.5) - Math.floor(t*S*0.5) + burst*0.25) % 1;
          if (elapsed < 0 || elapsed > 1) continue;
          const radius = elapsed * 0.5;
          const ad = Math.abs(angle - bangAngle);
          const angleDist = Math.min(ad, 1-ad);
          const radDist = Math.abs(dist - (0.15 + bangDist*elapsed));
          const d = Math.sqrt(angleDist*angleDist*4 + radDist*radDist);
          if (d < 0.06 + elapsed*0.04) {
            const bright = (1 - elapsed) * (1 - d/(0.06+elapsed*0.04));
            if (bright > maxBright) {
              maxBright = bright;
              const h2 = hash(bt*5.3+burst) ;
              col = hsvToRgb(h2, 1, 1);
            }
          }
        }
        return maxBright > 0 ? {...col, a: maxBright*I} : {r:5,g:5,b:25,a:0.06};
      }
      case 'photo-flash': {
        // Build up then flash white
        const cycle = (t*S) % 5; // 5-second cycle
        if (cycle > 4.5) return {r:255,g:255,b:255,a:I}; // FLASH!
        if (cycle > 3.5) { const v=(cycle-3.5)*0.5; return {...base, a:v*I}; } // build
        return {r:5,g:5,b:15,a:0.08};
      }
      case 'fancam-glow': {
        // Pulsing glow effect on a random area
        const cx=0.5, cy=0.52;
        const dx=p.x-cx, dy=(p.y-cy)*1.3;
        const angle = (Math.atan2(dy,dx)+Math.PI) / (2*Math.PI);
        const targetAngle = hash(Math.floor(t*S*0.1)) * 0.3 + 0.1;
        let ad = Math.abs(angle - targetAngle);
        ad = Math.min(ad, 1-ad);
        if (ad < 0.06) {
          const pulse = (Math.sin(t*S*4)+1)/2;
          return {r:255,g:215,b:0, a: (1-ad/0.06)*(0.5+pulse*0.5)*I};
        }
        return {r:5,g:5,b:15,a:0.06};
      }
      case 'shake-pulse': {
        // Random per-phone flashing (simulates shake-triggered lights)
        const seed = Math.floor(p.x*100)*13 + Math.floor(p.y*100)*7;
        const phase = (hash(seed)*2 + t*S*0.5) % 1;
        const on = phase < 0.3;
        if (on) {
          const h2 = hash(seed*3.7 + Math.floor(t*S));
          return {...hsvToRgb(h2, 1, 1), a: I};
        }
        return {r:5,g:5,b:15,a:0.08};
      }
      case 'section-bolt': {
        // Lightning bolt that traverses from left to right
        const boltX = ((t*S*0.4) % 1.3) - 0.15;
        const boltWidth = 0.03;
        const jitter = Math.sin(p.y*30 + t*100)*0.015;
        const dist = Math.abs(p.x - boltX + jitter);
        if (dist < boltWidth) return {r:255,g:255,b:255, a: (1-dist/boltWidth)*I};
        if (dist < boltWidth*4) return {r:100,g:150,b:255, a: (1-(dist-boltWidth)/(boltWidth*3))*0.4*I};
        return {r:5,g:5,b:20, a:0.06};
      }
      case 'ring-pong': {
        // Ball bouncing around the ring between two sides
        const cx=0.5, cy=0.52;
        const dx=p.x-cx, dy=(p.y-cy)*1.3;
        const angle = (Math.atan2(dy,dx)+Math.PI) / (2*Math.PI);
        const dist = Math.sqrt(dx*dx+dy*dy);
        // Ball position
        const ballAngle = (Math.sin(t*S*0.8)+1)/2;
        const ballDist = 0.25 + Math.sin(t*S*1.3)*0.1;
        const ad = Math.abs(angle - ballAngle);
        const angleDist = Math.min(ad, 1-ad);
        const radDist = Math.abs(dist - ballDist);
        const d = Math.sqrt(angleDist*angleDist*4 + radDist*radDist);
        // Paddles at 0 and 0.5
        const pad1 = Math.abs(angle - 0.0) < 0.03 || Math.abs(angle - 1.0) < 0.03;
        const pad2 = Math.abs(angle - 0.5) < 0.03;
        if (d < 0.04) return {r:255,g:255,b:255, a: (1-d/0.04)*I}; // ball
        if (pad1) return {r:255,g:45,b:85, a: 0.8*I}; // paddle 1
        if (pad2) return {r:0,g:229,b:255, a: 0.8*I}; // paddle 2
        // court lines
        const midLine = Math.abs(angle-0.25)<0.003 || Math.abs(angle-0.75)<0.003;
        if (midLine) return {r:80,g:80,b:100, a: 0.3*I};
        return {r:5,g:5,b:15, a:0.06};
      }
      default: return { ...base, a: I };
    }
  }

  function computeMessageBg(p, t, mode, state) {
    const c = hexToRgb(mode.color || '#ffffff');
    if (mode.style === 'all') return { ...c, a: state.intensity * 0.35 };
    if (mode.style === 'flash') {
      const on = Math.floor(t * (state.msgSpeed || 1) * 3) % 2;
      return on ? { ...c, a: state.intensity * 0.5 } : { r:0,g:0,b:0, a:0.1 };
    }
    return { r:0, g:0, b:0, a: 0.2 };
  }

  function computeShape(p, t, mode, state) {
    const c = hexToRgb(mode.color || '#ff2d55');
    const S = state.speed;
    let inside = false;
    if (mode.anim === 'zoom') {
      const scale = 0.5 + (Math.sin(t*S*1.5)+1)/2 * 0.7;
      inside = isInShape((p.x-0.5)/scale+0.5, (p.y-0.58)/scale+0.58, mode.shape);
    } else if (mode.anim === 'rotate') {
      const a = t*S*0.5;
      const dx=p.x-0.5, dy=p.y-0.58;
      inside = isInShape(dx*Math.cos(a)-dy*Math.sin(a)+0.5, dx*Math.sin(a)+dy*Math.cos(a)+0.58, mode.shape);
    } else {
      inside = isInShape(p.x, p.y, mode.shape);
    }
    let alpha = state.intensity;
    if (mode.anim === 'pulse') alpha *= 0.4 + (Math.sin(t*S*3)+1)/2 * 0.6;
    return inside ? { ...c, a: alpha } : { r:8, g:8, b:16, a:0.08 };
  }

  function computeTeams(p, t, mode, state) {
    const a = hexToRgb(state.teamA);
    const b = hexToRgb(state.teamB);
    const onA = p.x < 0.5;
    if (mode.anim === 'alternate') {
      const phase = Math.floor(t*2)%2;
      const active = phase===0 ? onA : !onA;
      const col = phase===0 ? a : b;
      return active ? { ...col, a: state.intensity } : { r:8,g:8,b:16,a:0.08 };
    }
    if (mode.anim === 'battle') {
      const pA=(Math.sin(t*2)+1)/2, pB=(Math.sin(t*2+Math.PI)+1)/2;
      return onA ? { ...a, a:(0.3+pA*0.7)*state.intensity } : { ...b, a:(0.3+pB*0.7)*state.intensity };
    }
    return onA ? { ...a, a: state.intensity } : { ...b, a: state.intensity };
  }

  function computeAudio(p, t, mode, state) {
    const c = hexToRgb(state.audioColor || '#ff2d55');
    const lvl = state.micActive ? state.audioLevel : 0.3 + 0.5*Math.abs(Math.sin(t*3));
    switch(mode.effect) {
      case 'equalizer': {
        const band = Math.floor(p.x*16);
        const bandLvl = lvl * (0.5 + Math.abs(Math.sin(t*(2+band*0.3)+band))*0.5);
        const h=(band/16+0.5)%1;
        const cc=hsvToRgb(Math.abs(h),0.9,1);
        return p.y > (1-bandLvl) ? { ...cc, a: state.intensity } : { r:8,g:8,b:16,a:0.08 };
      }
      case 'bass-pulse': return { ...c, a: (0.2+lvl*0.8)*state.intensity };
      case 'bounce': { const v=Math.max(0,Math.sin(p.x*3-t*2))*lvl*0.5+(1-lvl*0.5)*0.3; return { ...c, a: v*state.intensity }; }
      case 'reactive-strobe': return { ...c, a: lvl>0.55 ? state.intensity : 0.04 };
      default: return { ...c, a: state.intensity };
    }
  }

  function computeBrand(p, t, mode, state) {
    const c = hexToRgb(state.brandColor || '#ff2d55');
    const v = (Math.sin(t*0.5)+1)/2*0.3+0.7;
    return { ...c, a: v * state.intensity };
  }

  function computeDrawing(p, mode, state) {
    if (!mode.imageData) return { r:0,g:0,b:0,a:0.08 };
    const w=mode.imageData.width, h=mode.imageData.height;
    const mx=Math.min(w-1,Math.max(0,Math.floor(((p.x-0.08)/0.84)*w)));
    const my=Math.min(h-1,Math.max(0,Math.floor(((p.y-0.18)/0.78)*h)));
    const idx=(my*w+mx)*4;
    const r=mode.imageData.data[idx], g=mode.imageData.data[idx+1], b=mode.imageData.data[idx+2];
    const lum=(r+g+b)/3;
    return { r,g,b, a: lum>10 ? state.intensity : 0.03 };
  }

  function computeQR(p, mode, state) {
    if (!mode.qrData) return { r:0,g:0,b:0,a:0.08 };
    const size = mode.qrData.length;
    const px = Math.floor(p.x * size);
    const py = Math.floor(p.y * size);
    if (px >= 0 && px < size && py >= 0 && py < size) {
      return mode.qrData[py][px] ? { r:255,g:255,b:255,a:state.intensity } : { r:0,g:0,b:0,a:0.05 };
    }
    return { r:0,g:0,b:0,a:0.05 };
  }

  /* ─── Crowd Layout Builder ─── */
  function buildCrowdLayout(layout, N, rows, cols) {
    const out = [];
    N = Math.min(N, 8000);
    if (layout === 'grid') {
      const r2 = rows || Math.round(Math.sqrt(N / 1.25));
      const c2 = cols || Math.ceil(N / r2);
      for (let r=0; r<r2; r++) for (let c=0; c<c2 && out.length<N; c++) {
        out.push({ x:0.08+(c/Math.max(1,c2-1))*0.84, y:0.18+(r/Math.max(1,r2-1))*0.78, row:r, col:c, seat:`${String.fromCharCode(65+Math.floor(r/4))}-${c+1}` });
      }
    } else if (layout === 'curved') {
      const r2=Math.round(Math.sqrt(N/1.25)), c2=Math.ceil(N/r2);
      for (let r=0;r<r2;r++) for (let c=0;c<c2&&out.length<N;c++) {
        const nx=0.08+(c/Math.max(1,c2-1))*0.84;
        const ny=0.18+(r/Math.max(1,r2-1))*0.78+Math.pow(Math.abs(nx-0.5),2)*0.12;
        out.push({x:nx,y:ny,row:r,col:c,seat:`${String.fromCharCode(65+Math.floor(r/4))}-${c+1}`});
      }
    } else if (layout === 'ring') {
      const rings=Math.max(3,Math.round(Math.sqrt(N/60))); const perRing=Math.ceil(N/rings);
      for (let ring=0;ring<rings&&out.length<N;ring++) for (let k=0;k<perRing&&out.length<N;k++) {
        const t2=(k/perRing)*Math.PI*2;
        const rx=0.42-(ring*(0.32/rings)),ry=0.32-(ring*(0.22/rings));
        out.push({x:0.5+Math.cos(t2)*rx,y:0.5+Math.sin(t2)*ry,row:ring,col:k,seat:`S${out.length}`});
      }
    } else if (layout === 'round') {
      const rings=Math.max(3,Math.round(Math.sqrt(N/30)));
      for (let ring=0;ring<rings&&out.length<N;ring++) {
        const count=Math.max(6,Math.floor(N/rings*(0.4+ring/rings*0.8)));
        for (let k=0;k<count&&out.length<N;k++) {
          const t2=(k/count)*Math.PI*2+ring*0.1;
          const rr=0.06+ring*(0.36/rings);
          out.push({x:0.5+Math.cos(t2)*rr,y:0.5+Math.sin(t2)*rr*0.72,row:ring,col:k,seat:`R${out.length}`});
        }
      }
    } else if (layout === 'standing') {
      for (let i=0;i<N;i++) {
        const r=Math.pow(Math.random(),0.6);
        const y=0.2+r*0.75;
        const spread=0.18+r*0.3;
        const x=0.5+(Math.random()-0.5)*2*spread;
        out.push({x,y,row:Math.floor(y*10),col:i,seat:`F${i}`});
      }
    } else if (layout === 'cabaret') {
      const tables=Math.ceil(N/8);
      const tableCols=Math.ceil(Math.sqrt(tables*1.5)),tableRows=Math.ceil(tables/tableCols);
      for (let t2=0;t2<tables&&out.length<N;t2++) {
        const tr=Math.floor(t2/tableCols),tc=t2%tableCols;
        const cx2=0.1+(tc/Math.max(1,tableCols-1))*0.8;
        const cy2=0.2+(tr/Math.max(1,tableRows-1))*0.7;
        for (let s=0;s<8&&out.length<N;s++) {
          const a2=(s/8)*Math.PI*2;
          out.push({x:cx2+Math.cos(a2)*0.025,y:cy2+Math.sin(a2)*0.025,row:tr,col:tc*8+s,seat:`T${t2+1}-${s+1}`});
        }
      }
    } else if (layout === 'centre-bell') {
      // Special layout handled by venues.js
      return out;
    }
    return out;
  }

  /* ─── Public API ─── */
  return {
    hexToRgb, rgbToHex, hsvToRgb, hslToRgb, interpolateColor, hash,
    COLORS, GRADIENTS,
    isInZone, isInShape,
    computeColor, computePattern,
    buildCrowdLayout,
  };
})();

if (typeof window !== 'undefined') window.LuminEngine = LuminEngine;
