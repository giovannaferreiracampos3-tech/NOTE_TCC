/* NoteWave – desenha o CENÁRIO do avatar em largura de banner.
   Uso: window.nwFundoSvg(indiceDoCenario) -> string <svg> */
   (function () {
    const FUNDOS = [
      { a: '#f3e0ff', d: 'notas', c: '#a855f7' }, { a: '#dbeafe', d: 'ondas', c: '#3b82f6' },
      { a: '#d1fae5' }, { a: '#ffe4d6', d: 'notas', c: '#f97316' },
      { a: '#fef3c7' }, { a: '#ffe0ee', d: 'notas', c: '#ec4899' },
      { a: '#1c2541', b: '#0b132b', d: 'notas', c: '#38bdf8' }, { a: '#003399', b: '#38bdf8', d: 'ondas', c: '#ffffff' },
      { a: '#ffd89b', b: '#ff7e8b', v: 1, d: 'sol' }, { a: '#bae6fd', b: '#0ea5e9', v: 1, d: 'mar' },
      { a: '#0b132b', b: '#1e40af', v: 1, d: 'lua' }, { a: '#fef3c7', b: '#a7f3d0', v: 1, d: 'palma', c: '#15803d' },
      { a: '#1c2541', b: '#7c3aed', v: 1, d: 'eq', c: '#38bdf8' }, { a: '#ffe4e6', b: '#fda4af', d: 'notas', c: '#e11d48' },
      { a: '#e0f2fe', b: '#fef9c3', v: 1, d: 'arco' }, { a: '#1f1b2e', b: '#4c1d95', v: 1, d: 'vinil', c: '#f472b6' },
      { a: '#fde68a', b: '#fb923c', v: 1, d: 'golden' }, { a: '#7dd3fc', b: '#f0f9ff', v: 1, d: 'nuvens' },
      { a: '#0b132b', b: '#134e4a', v: 1, d: 'aurora' }
    ];
    const nota = (x, y, s, c, o = .4) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" fill-opacity="${o}"><ellipse cx="0" cy="12" rx="6.5" ry="4.8" transform="rotate(-20 0 12)"/><rect x="4.5" y="-12" width="2.4" height="24" rx="1"/><path d="M6.5 -12q9 3 7 13q-3 -7 -7 -7z"/></g>`;
    const onda = (y, c, o = .25) => `<path d="M0 ${y}Q25 ${y - 15} 50 ${y}T100 ${y}T150 ${y}T200 ${y}V200H0Z" fill="${c}" fill-opacity="${o}"/>`;
    const folhas = (x, y, flip) => `<g transform="translate(${x} ${y})" fill="#15803d" fill-opacity=".5">${[-15, -45, -75].map(a => `<ellipse cx="${flip ? 42 : -42}" rx="42" ry="9" transform="rotate(${flip ? a : -a} 0 0)"/>`).join('')}</g>`;
    const nuvem = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" fill-opacity=".85"><ellipse rx="26" ry="11"/><ellipse cx="-14" cy="-8" rx="14" ry="11"/><ellipse cx="8" cy="-13" rx="16" ry="13"/></g>`;
    const estrelas = pts => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#fff"/>`).join('');
  
    /* lado = true: cópia lateral, sem os "astros únicos" (sol, lua, disco, arco-íris) */
    function tile(i, lado) {
      const f = FUNDOS[i], id = 'nwb' + i + (lado ? 'l' : 'c'), U = !lado;
      let s = f.b ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${f.v ? 0 : 1}" y2="1"><stop offset="0" stop-color="${f.a}"/><stop offset="1" stop-color="${f.b}"/></linearGradient></defs>` : '';
      s += `<rect width="200" height="200" fill="${f.b ? `url(#${id})` : f.a}"/>`;
      if (f.d === 'notas') s += nota(22, 40, .9, f.c) + nota(170, 60, .7, f.c) + nota(30, 150, .6, f.c) + nota(168, 130, 1, f.c);
      if (f.d === 'ondas') s += onda(125, f.c) + onda(152, f.c);
      if (f.d === 'sol') s += (U ? '<circle cx="38" cy="46" r="34" fill="#fff" fill-opacity=".25"/><circle cx="38" cy="46" r="20" fill="#fff7c2"/>' : '') + nota(168, 60, .7, '#fff', .55) + onda(128, '#0ea5e9', .55) + onda(128, '#fff', .2) + onda(152, '#0369a1', .45);
      if (f.d === 'mar') s += onda(112, '#fff', .3) + onda(136, '#fff', .3) + onda(160, '#0c4a6e', .35) + nota(170, 40, .8, '#fff', .6);
      if (f.d === 'lua') s += (U ? '<circle cx="160" cy="42" r="30" fill="#fde68a" fill-opacity=".15"/><circle cx="160" cy="42" r="17" fill="#fde68a"/>' : '')
        + estrelas([[30, 30], [72, 18], [118, 40], [34, 92], [182, 100], [18, 126]]) + onda(140, '#93c5fd', .3) + onda(164, '#1e3a8a', .55);
      if (f.d === 'palma') s += folhas(200, 0, false) + folhas(0, 200, true) + nota(30, 50, .7, '#15803d', .35);
      if (f.d === 'eq') s += [30, 55, 40, 70, 45, 85, 60, 35, 75, 50, 28, 62].map((h, k) => `<rect x="${8 + k * 16}" y="${200 - h}" width="10" height="${h}" rx="5" fill="${f.c}" fill-opacity=".4"/>`).join('');
      if (f.d === 'arco') s += (U ? ['#f87171', '#fb923c', '#facc15', '#4ade80', '#60a5fa'].map((c, k) => { const r = 86 - k * 11; return `<path d="M${100 - r} 175A${r} ${r} 0 0 1 ${100 + r} 175" fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="9"/>`; }).join('') : '') + nuvem(28, 168, .8) + nuvem(172, 168, .8);
      if (f.d === 'vinil') s += (U ? '<circle cx="150" cy="52" r="36" fill="#0b0b12" fill-opacity=".75"/><circle cx="150" cy="52" r="28" fill="none" stroke="#fff" stroke-opacity=".12"/><circle cx="150" cy="52" r="20" fill="none" stroke="#fff" stroke-opacity=".12"/>' + `<circle cx="150" cy="52" r="9" fill="${f.c}"/><circle cx="150" cy="52" r="2.5" fill="#fff"/>` : '') + nota(30, 150, .8, '#fff', .25) + nota(44, 60, .6, '#fff', .2);
      if (f.d === 'golden') s += (U ? '<circle cx="100" cy="132" r="64" fill="#fff" fill-opacity=".18"/><circle cx="100" cy="132" r="42" fill="#fff7c2" fill-opacity=".75"/>' : '') + onda(142, '#0ea5e9', .5) + onda(164, '#0c4a6e', .5) + nota(28, 50, .7, '#fff', .5);
      if (f.d === 'nuvens') s += nuvem(40, 44, 1) + nuvem(160, 70, .8) + nuvem(34, 150, .7) + nuvem(170, 150, 1);
      if (f.d === 'aurora') s += estrelas([[26, 26], [80, 16], [140, 30], [180, 20], [20, 80], [176, 90]])
        + '<path d="M0 90Q50 30 100 80T200 60V110Q150 140 100 110T0 130Z" fill="#34d399" fill-opacity=".3"/><path d="M0 120Q60 70 110 110T200 100V140Q150 170 100 140T0 160Z" fill="#a78bfa" fill-opacity=".25"/>';
      return s;
    }
  
    window.nwFundoSvg = function (i) {
      if (!Number.isInteger(i) || i < 0 || i >= FUNDOS.length) return '';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-400 0 1000 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`
        + `<defs><g id="nwFC">${tile(i, false)}</g><g id="nwFL">${tile(i, true)}</g></defs>`
        + `<use href="#nwFL" transform="translate(-400 0)"/><use href="#nwFL" transform="scale(-1 1)"/>`
        + `<use href="#nwFC"/><use href="#nwFL" transform="translate(400 0) scale(-1 1)"/><use href="#nwFL" transform="translate(400 0)"/></svg>`;
    };
  })();