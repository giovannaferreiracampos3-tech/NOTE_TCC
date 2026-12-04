/* NoteWave – Editor de avatar (versão com visual melhorado)
   - O personagem é um SVG montado em camadas (fundo, cabelo, corpo, rosto, acessórios)
   - Ao salvar, o SVG vira PNG e é enviado pela mesma rota da foto de perfil (PUT /usuarios/me/foto)
   - As escolhas ficam em localStorage ('noteWave_avatarConfig') para poder editar de novo
   - Itens novos foram sempre ADICIONADOS ao fim das listas, então avatares já salvos continuam com as mesmas escolhas
   - Mudanças desta versão: rosto com formato mais natural (queixo, orelhas, nariz, brilho),
     olhos fofinhos estilo desenho (2 novos: arco-íris e sonolento), bocas menores e mais simples,
     linha do cabelo limpa (sem quina na testa, orelhas à mostra), 2 cabelos novos, sobrancelhas mais suaves, legenda no preview,
     barbas que acompanham o formato do rosto (4 novas), 4 formatos de rosto novos, 9 cabelos cacheados novos,
     2 barbas, 4 detalhes de pele, 3 óculos, 6 acessórios, 5 roupas e 5 cenários */
     document.addEventListener('DOMContentLoaded', () => {
        const $ = id => document.getElementById(id);
        const ls = window.localStorage;
      
        // ---------- API (igual ao perfil.js) ----------
        const API_BASE = window.NW_API_BASE
          || (window.NW_API_PROGRESSO ? window.NW_API_PROGRESSO.replace(/\/progresso\/?$/, '') : '')
          || 'https://note-tcc-backend.vercel.app/api';
        const HOST = API_BASE.replace(/\/api\/?$/, '');
        const fotoUrl = p => !p ? '' : /^https?:|^data:|^blob:/.test(p) ? p : HOST + p;
        const token = () => ls.getItem('token');
        const CHAVE_FOTO = 'noteWave_avatar';
        const CHAVE_CFG = 'noteWave_avatarConfig';
      
        // ---------- Paletas ----------
        const PELES = ['#6b3d36', '#7d4b41', '#8a4b26', '#a05a3c', '#b87043', '#c97b58', '#e08e6d', '#e8a064', '#f2a07f', '#ffc9a8', '#ffdcc8', '#ffe6d9'];
        const CORES_CABELO = ['#2b2220', '#5a3825', '#b4532a', '#e3b95a', '#9aa3ad', '#ff98cf', '#3b82f6', '#8b5cf6', '#7c3f1d', '#14b8a6', '#f97316', '#ef4444', '#f5f5f4',
          /* novas */ '#111111', '#d4a373', '#06b6d4', '#fb7185', '#a16207'];
        const CORES_ROUPA = ['#003399', '#38bdf8', '#ef4444', '#f59e0b', '#22c55e', '#a855f7', '#ec4899', '#1f2937', '#14b8a6', '#fb923c', '#f472b6', '#f8fafc',
          /* novas */ '#7c3aed', '#dc2626', '#0f172a', '#84cc16', '#fde047'];
        const TINTA = '#2a2a3a';
      
        // clareia (k > 0) ou escurece (k < 0) uma cor #rrggbb
        const tom = (hex, k) => {
          const n = parseInt(hex.slice(1), 16);
          const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
          return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
        };
        // brilho suave de cabelo
        const BR = d => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="3" stroke-linecap="round"/>`;
      
        // ---------- Fundos: música, mar e praia ----------
        const FUNDOS = [
          { a: '#f3e0ff', d: 'notas', c: '#a855f7' }, { a: '#dbeafe', d: 'ondas', c: '#3b82f6' },
          { a: '#d1fae5' }, { a: '#ffe4d6', d: 'notas', c: '#f97316' },
          { a: '#fef3c7' }, { a: '#ffe0ee', d: 'notas', c: '#ec4899' },
          { a: '#1c2541', b: '#0b132b', d: 'notas', c: '#38bdf8' }, { a: '#003399', b: '#38bdf8', d: 'ondas', c: '#ffffff' },
          { a: '#ffd89b', b: '#ff7e8b', v: 1, d: 'sol' },
          { a: '#bae6fd', b: '#0ea5e9', v: 1, d: 'mar' },
          { a: '#0b132b', b: '#1e40af', v: 1, d: 'lua' },
          { a: '#fef3c7', b: '#a7f3d0', v: 1, d: 'palma', c: '#15803d' },
          { a: '#1c2541', b: '#7c3aed', v: 1, d: 'eq', c: '#38bdf8' },
          { a: '#ffe4e6', b: '#fda4af', d: 'notas', c: '#e11d48' },
          /* novos */
          { a: '#e0f2fe', b: '#fef9c3', v: 1, d: 'arco' },
          { a: '#1f1b2e', b: '#4c1d95', v: 1, d: 'vinil', c: '#f472b6' },
          { a: '#fde68a', b: '#fb923c', v: 1, d: 'golden' },
          { a: '#7dd3fc', b: '#f0f9ff', v: 1, d: 'nuvens' },
          { a: '#0b132b', b: '#134e4a', v: 1, d: 'aurora' }
        ];
        const nota = (x, y, s, c, o = .4) =>
          `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" fill-opacity="${o}"><ellipse cx="0" cy="12" rx="6.5" ry="4.8" transform="rotate(-20 0 12)"/><rect x="4.5" y="-12" width="2.4" height="24" rx="1"/><path d="M6.5 -12q9 3 7 13q-3 -7 -7 -7z"/></g>`;
        const onda = (y, c, o = .25) => `<path d="M0 ${y}Q25 ${y - 15} 50 ${y}T100 ${y}T150 ${y}T200 ${y}V200H0Z" fill="${c}" fill-opacity="${o}"/>`;
        const folhas = (x, y, flip) => `<g transform="translate(${x} ${y})" fill="#15803d" fill-opacity=".5">${[-15, -45, -75].map(a => `<ellipse cx="${flip ? 42 : -42}" rx="42" ry="9" transform="rotate(${flip ? a : -a} 0 0)"/>`).join('')}</g>`;
        const nuvem = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" fill-opacity=".85"><ellipse rx="26" ry="11"/><ellipse cx="-14" cy="-8" rx="14" ry="11"/><ellipse cx="8" cy="-13" rx="16" ry="13"/></g>`;
        const estrelas = pts => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#fff"/>`).join('');
      
        function fundoSvg(i) {
          const f = FUNDOS[i], id = 'bg' + i;
          let s = f.b ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2="${f.v ? 0 : 1}" y2="1"><stop offset="0" stop-color="${f.a}"/><stop offset="1" stop-color="${f.b}"/></linearGradient></defs>` : '';
          s += `<rect width="200" height="200" fill="${f.b ? `url(#${id})` : f.a}"/>`;
          if (f.d === 'notas') s += nota(22, 40, .9, f.c) + nota(170, 60, .7, f.c) + nota(30, 150, .6, f.c) + nota(168, 130, 1, f.c);
          if (f.d === 'ondas') s += onda(125, f.c) + onda(152, f.c);
          if (f.d === 'sol') s += `<circle cx="38" cy="46" r="34" fill="#fff" fill-opacity=".25"/><circle cx="38" cy="46" r="20" fill="#fff7c2"/>` + nota(168, 60, .7, '#fff', .55) + onda(128, '#0ea5e9', .55) + onda(128, '#fff', .2) + onda(152, '#0369a1', .45);
          if (f.d === 'mar') s += onda(112, '#fff', .3) + onda(136, '#fff', .3) + onda(160, '#0c4a6e', .35) + nota(170, 40, .8, '#fff', .6);
          if (f.d === 'lua') s += '<circle cx="160" cy="42" r="30" fill="#fde68a" fill-opacity=".15"/><circle cx="160" cy="42" r="17" fill="#fde68a"/>'
            + estrelas([[30, 30], [72, 18], [118, 40], [34, 92], [182, 100], [18, 126]])
            + onda(140, '#93c5fd', .3) + onda(164, '#1e3a8a', .55);
          if (f.d === 'palma') s += folhas(200, 0, false) + folhas(0, 200, true) + nota(30, 50, .7, '#15803d', .35);
          if (f.d === 'eq') s += [30, 55, 40, 70, 45, 85, 60, 35, 75, 50, 28, 62].map((h, k) => `<rect x="${8 + k * 16}" y="${200 - h}" width="10" height="${h}" rx="5" fill="${f.c}" fill-opacity=".4"/>`).join('');
          if (f.d === 'arco') s += ['#f87171', '#fb923c', '#facc15', '#4ade80', '#60a5fa'].map((c, k) => { const r = 86 - k * 11; return `<path d="M${100 - r} 175A${r} ${r} 0 0 1 ${100 + r} 175" fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="9"/>`; }).join('')
            + nuvem(28, 168, .8) + nuvem(172, 168, .8);
          if (f.d === 'vinil') s += '<circle cx="150" cy="52" r="36" fill="#0b0b12" fill-opacity=".75"/><circle cx="150" cy="52" r="28" fill="none" stroke="#fff" stroke-opacity=".12"/><circle cx="150" cy="52" r="20" fill="none" stroke="#fff" stroke-opacity=".12"/>'
            + `<circle cx="150" cy="52" r="9" fill="${f.c}"/><circle cx="150" cy="52" r="2.5" fill="#fff"/>` + nota(30, 150, .8, '#fff', .25) + nota(44, 60, .6, '#fff', .2);
          if (f.d === 'golden') s += '<circle cx="100" cy="132" r="64" fill="#fff" fill-opacity=".18"/><circle cx="100" cy="132" r="42" fill="#fff7c2" fill-opacity=".75"/>'
            + onda(142, '#0ea5e9', .5) + onda(164, '#0c4a6e', .5) + nota(28, 50, .7, '#fff', .5);
          if (f.d === 'nuvens') s += nuvem(40, 44, 1) + nuvem(160, 70, .8) + nuvem(34, 150, .7) + nuvem(170, 150, 1);
          if (f.d === 'aurora') s += estrelas([[26, 26], [80, 16], [140, 30], [180, 20], [20, 80], [176, 90]])
            + '<path d="M0 90Q50 30 100 80T200 60V110Q150 140 100 110T0 130Z" fill="#34d399" fill-opacity=".3"/><path d="M0 120Q60 70 110 110T200 100V140Q150 170 100 140T0 160Z" fill="#a78bfa" fill-opacity=".25"/>';
          return s;
        }
      
        // ---------- Peças ----------
        /* Olhos cartoon 2D: formas chapadas, sem contorno realista, com brilho grande.
           Os índices 0-10 mantêm a ordem da lista; avatares salvos continuam válidos. */
        const ESTRELA_OLHO = '<path d="M0 -4.8L1.4 -1.4L4.8 0L1.4 1.4L0 4.8L-1.4 1.4L-4.8 0L-1.4 -1.4Z" fill="#fff"/>';
        const OLHO_CLASSICO = `<ellipse rx="6" ry="7.6" fill="${TINTA}"/><ellipse cy="3.4" rx="3.8" ry="2.6" fill="#5a4d86" fill-opacity=".55"/><circle cx="-2" cy="-2.8" r="2.7" fill="#fff"/><circle cx="2.2" cy="2.8" r="1.3" fill="#fff"/>`;
        const OLHO_FECHADO = `<path d="M-7 3Q0 -6 7 3" fill="none" stroke="${TINTA}" stroke-width="3.2" stroke-linecap="round"/>`;
        const OLHOS = [
          /* 0 Clássico */
          () => OLHO_CLASSICO,
          /* 1 Sorridente */
          () => OLHO_FECHADO,
          /* 2 Estrelinha */
          () => `<ellipse rx="6.8" ry="8.2" fill="${TINTA}"/><ellipse cy="3.6" rx="4.2" ry="2.8" fill="#5a4d86" fill-opacity=".5"/><g transform="translate(-1.2 -2)">${ESTRELA_OLHO}</g><circle cx="2.6" cy="3.8" r="1.3" fill="#fff"/>`,
          /* 3 Bolinha */
          () => `<circle r="4.8" fill="${TINTA}"/><circle cx="-1.5" cy="-1.6" r="1.7" fill="#fff"/>`,
          /* 4 Piscadinha (olho direito fecha) */
          s => s ? OLHO_FECHADO : OLHO_CLASSICO,
          /* 5 Cílios */
          s => { const d = s ? 1 : -1; return OLHO_CLASSICO + `<path d="M${d * 5} -4.4l${d * 3.6} -2.4M${d * 6.2} -1.2l${d * 4} -0.6" stroke="${TINTA}" stroke-width="1.9" stroke-linecap="round"/>`; },
          /* 6 Chocolate */
          () => `<ellipse rx="7.2" ry="8.6" fill="#3b2a24"/><ellipse cy="3.8" rx="4.8" ry="3.2" fill="#9a6a3c"/><circle cx="-2.4" cy="-3.2" r="3.1" fill="#fff"/><circle cx="2.6" cy="3.4" r="1.6" fill="#fff"/>`,
          /* 7 Apaixonado */
          () => `<path d="M0 6C-9 0 -8 -7 -3.5 -7C-1.5 -7 0 -5.5 0 -4C0 -5.5 1.5 -7 3.5 -7C8 -7 9 0 0 6Z" fill="#ef4444"/><ellipse cx="-3.2" cy="-3.2" rx="2" ry="1.4" fill="#fff" fill-opacity=".9" transform="rotate(-30 -3.2 -3.2)"/><circle cx="3" cy="1.6" r=".9" fill="#fff" fill-opacity=".7"/>`,
          /* 8 Olhão (branco + pupila grande) */
          () => `<circle r="7.6" fill="#fff"/><circle cx="0" cy="0.4" r="5" fill="${TINTA}"/><circle cx="-1.8" cy="-1.8" r="2" fill="#fff"/><circle cx="2" cy="2.6" r="1" fill="#fff"/>`,
          /* 9 Arco-íris */
          () => `<defs><linearGradient id="nwIris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f97316"/><stop offset=".5" stop-color="#84cc16"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs><ellipse rx="6.8" ry="8.2" fill="url(#nwIris)"/><ellipse cy=".6" rx="3.4" ry="4.4" fill="${TINTA}"/><circle cx="-2.1" cy="-2.6" r="2.4" fill="#fff"/><circle cx="2.4" cy="3.2" r="1.2" fill="#fff"/>`,
          /* 10 Sonolento */
          s => { const d = s ? 1 : -1; return `<path d="M-6.5 -1.5Q0 6.5 6.5 -1.5" fill="none" stroke="${TINTA}" stroke-width="3.2" stroke-linecap="round"/><path d="M${d * 5.8} 0.6l${d * 3} 2.2" stroke="${TINTA}" stroke-width="2" stroke-linecap="round"/>`; }
        ];
        const brow = (d, w) => `<path d="${d}" fill="none" stroke="#5b3f33" stroke-opacity=".85" stroke-width="${w}" stroke-linecap="round"/>`;
        const SOBRANCELHAS = [brow('M-8 2Q0 -3 8 0', 2.5), brow('M-8 1Q0 -3 8 -1', 4.5), brow('M-8 3Q-1 -5 8 1', 2.8), '', brow('M-8 -1Q0 -7 8 -3', 2.8),
          /* novas */ brow('M-8 0H8', 3), brow('M-8 4Q0 1 8 -3', 2.8), brow('M-8 -3Q0 -1 8 4', 3.2)];
      
        /* Bocas cartoon: formas simples e arredondadas, cores quentes (nada de vinho escuro) */
        const BOCA_COR = '#a8413f', BOCA_DENTRO = '#c2415a', LINGUA = '#ff9bb0';
        const sorriso = (w = 3.4) => `<path d="M92 110.5Q100 119 108 110.5" fill="none" stroke="${BOCA_COR}" stroke-width="${w}" stroke-linecap="round"/>`;
        const BOCAS = [
          /* 0 Sorriso */
          sorriso(),
          /* 1 Aberta */
          `<path d="M92 110H108C108 120 104 123 100 123C96 123 92 120 92 110Z" fill="${BOCA_DENTRO}"/><ellipse cx="100" cy="119.6" rx="4.6" ry="3" fill="${LINGUA}"/>`,
          /* 2 Neutra */
          `<path d="M96.5 114H103.5" stroke="${BOCA_COR}" stroke-width="3.2" stroke-linecap="round"/>`,
          /* 3 Cantando */
          `<ellipse cx="100" cy="115" rx="4.6" ry="5.4" fill="${BOCA_DENTRO}"/><ellipse cx="100" cy="118" rx="2.8" ry="2" fill="${LINGUA}"/>`,
          /* 4 Risadinha (dentinhos) */
          `<path d="M91 109.5H109C109 120 105 123 100 123C95 123 91 120 91 109.5Z" fill="${BOCA_DENTRO}"/><ellipse cx="100" cy="120" rx="4" ry="2.4" fill="${LINGUA}"/><path d="M92 109.5H108C108 112.6 104 113.4 100 113.4C96 113.4 92 112.6 92 109.5Z" fill="#fff"/>`,
          /* 5 Sorriso de lado */
          `<path d="M94 113Q100.5 118 108 109.5" fill="none" stroke="${BOCA_COR}" stroke-width="3.4" stroke-linecap="round"/>`,
          /* 6 Beijinho */
          `<path d="M100 117.5C95.5 114.5 96 110.8 98.4 110.8C99.4 110.8 100 111.6 100 112.2C100 111.6 100.6 110.8 101.6 110.8C104 110.8 104.5 114.5 100 117.5Z" fill="#ec5f7a"/>`,
          /* 7 Língua de fora */
          `<path d="M96.5 114.5V119C96.5 122.4 103.5 122.4 103.5 119V114.5Z" fill="${LINGUA}"/><path d="M100 115.5V119.5" stroke="#ec5f7a" stroke-width="1.3" stroke-linecap="round"/>` + sorriso(),
          /* 8 Covinhas */
          sorriso() + `<path d="M90.5 108.5q-1.6 2 .2 4.2M109.5 108.5q1.6 2 -.2 4.2" fill="none" stroke="${BOCA_COR}" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/>`,
          /* 9 Gargalhada */
          `<path d="M89 108.5H111C111 120 106 124 100 124C94 124 89 120 89 108.5Z" fill="${BOCA_DENTRO}"/><ellipse cx="100" cy="120.6" rx="5.4" ry="3" fill="${LINGUA}"/><path d="M90 108.5H110C110 112.6 105 114 100 114C95 114 90 112.6 90 108.5Z" fill="#fff"/>`
        ];
      
        /* Barbas cartoon: seguem o contorno do rosto escolhido (f) e deixam a boca livre.
           Recebem (cor do cabelo, cor da pele, contorno do rosto). Índices 0-6 mantêm a ordem; 7-10 são novos. */
        const A_BARBA = 'M20 200V86H64C66 98 70 102 76 105C84 101 92 101 100 105C108 101 116 101 124 105C130 102 134 98 136 86H180V200Z';
        const VOL_CHEIA = 'M66 104C66 128 84 144 100 146C116 144 134 128 134 104Z';
        const VOL_LONGA = 'M68 104C66 136 82 166 100 178C118 166 134 136 132 104Z';
        const barbaF = (c, f, o = {}) => `<defs><clipPath id="nwbarba"><path d="${A_BARBA}"/></clipPath></defs>`
          + `<g clip-path="url(#nwbarba)"><g opacity="${o.op ?? 1}"><path d="${f}" fill="${o.vazio ? 'none' : c}" stroke="${c}" stroke-width="${o.w ?? 10}" stroke-linejoin="round" stroke-linecap="round"/>${o.vol ? `<path d="${o.vol}" fill="${c}"/>` : ''}</g>${o.det || ''}</g>`;
        const LABIO = p => `<ellipse cx="100" cy="116.5" rx="12.5" ry="8.5" fill="${p}"/>`;
        const BIGODE = c => `<path d="M100 106C95 100 85 100 81 105C78 109 82 113 87 111C92 109 96 110 100 109C104 110 108 109 113 111C118 113 122 109 119 105C115 100 105 100 100 106Z" fill="${c}"/>`
          + `<path d="M86 104C90 102 94 102 97 104M114 104C110 102 106 102 103 104" fill="none" stroke="${tom(c, .3)}" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>`;
        const BRILHO_BARBA = c => `<path d="M70 110C71 126 82 138 97 142M130 110C129 126 118 138 103 142" fill="none" stroke="${tom(c, .28)}" stroke-opacity=".38" stroke-width="3" stroke-linecap="round"/>`;
        const PONTOS_BARBA = c => `<g fill="${c}" fill-opacity=".55">${Array.from({ length: 38 }, (_, i) => {
          const ang = (22 + i * 3.8) * Math.PI / 180, k = .62 + ((i * 37) % 9) / 24;
          return `<circle cx="${(100 + 33 * k * Math.cos(ang)).toFixed(1)}" cy="${(96 + 38 * k * Math.sin(ang)).toFixed(1)}" r="${(.8 + (i % 3) * .25).toFixed(2)}"/>`;
        }).join('')}</g>`;
        const COSTELETA = c => `<path d="M65 82C62 94 63 108 68 120C72 124 78 119 78 113C76 104 75 94 75 82Z" fill="${c}"/><path d="M69 90C68 100 69 108 71 114" fill="none" stroke="${tom(c, .3)}" stroke-opacity=".4" stroke-width="1.8" stroke-linecap="round"/>`;
        const BARBAS = [
          /* 0 sem barba */
          () => '',
          /* 1 bigode */
          c => BIGODE(c),
          /* 2 barba rala */
          (c, p, f) => barbaF(c, f, { w: 6, op: .26 }) + PONTOS_BARBA(c),
          /* 3 barba cheia */
          (c, p, f) => barbaF(c, f, { vol: VOL_CHEIA, det: BRILHO_BARBA(c) }) + LABIO(p) + BIGODE(c),
          /* 4 cavanhaque */
          c => `<path d="M92 124C92 119 108 119 108 124L107 134C106 141 103 144 100 144C97 144 94 141 93 134Z" fill="${c}"/>` + BIGODE(c),
          /* 5 costeletas */
          c => COSTELETA(c) + esp(COSTELETA(c)),
          /* 6 barba longa */
          (c, p, f) => barbaF(c, f, { vol: VOL_LONGA, det: BRILHO_BARBA(c) + `<path d="M100 130V168" fill="none" stroke="${tom(c, .28)}" stroke-opacity=".35" stroke-width="2.4" stroke-linecap="round"/>` }) + LABIO(p) + BIGODE(c),
          /* ---- novas ---- */
          /* 7 bigode guidão */
          c => `<path d="M100 105C93 100 85 101 80 106C77 109 73 108 72 105C71 102 74 99 77 100C74 101 75 104 78 104C83 103 91 105 100 109C109 105 117 103 122 104C125 104 126 101 123 100C126 99 129 102 128 105C127 108 123 109 120 106C115 101 107 100 100 105Z" fill="${c}"/>`,
          /* 8 barba de contorno */
          (c, p, f) => barbaF(c, f, { vazio: true, w: 7 }),
          /* 9 pera */
          c => `<path d="M96.5 123C96.5 120 103.5 120 103.5 123L102.6 128C102 130 98 130 97.4 128Z" fill="${c}"/>`,
          /* 10 barba grisalha */
          (c, p, f) => barbaF(c, f, { vol: VOL_CHEIA, det: BRILHO_BARBA(c) + `<path d="M68 112C70 128 82 140 98 144M132 112C130 128 118 140 102 144M78 122C82 132 90 138 100 140" fill="none" stroke="#f1f5f9" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>` }) + LABIO(p) + BIGODE(c)
            + `<path d="M84 107C88 104 94 104 98 107M116 107C112 104 106 104 102 107" fill="none" stroke="#f1f5f9" stroke-opacity=".75" stroke-width="2" stroke-linecap="round"/>`
        ];
      
        const esp = s => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
        const par = s => s + esp(s);
      
        /* ================= CABELOS (2D cartoon, cores chapadas) =================
           Cada cabelo é feito de formas chapadas + sombra suave + algumas mechas.
           "back" é desenhado ATRÁS do rosto (massa do cabelo); "front" na frente (franja, laterais).
           Os índices 0-37 mantêm a ordem antiga e 38-46 são os cacheados novos. */
        const lumi = c => { const n = parseInt(c.slice(1), 16); return (n >> 16 & 255) * .3 + (n >> 8 & 255) * .6 + (n & 255) * .1; };
        const r1 = v => +v.toFixed(1);
        let nwId = 0;
        const dk = (c, k = .2) => tom(c, -k), lt = (c, k = .3) => tom(c, k);
        const escuro = c => lumi(c) < 90;
        const tr = (d, col, w, op = 1) => `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="${op}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
        const fio = (c, d, w = 2) => tr(d, escuro(c) ? lt(c, .32) : dk(c, .32), w, .55);          // mecha
        brilho = (c, d, w = 5) => tr(d, lt(c, .5), Math.max(1.5, w * .4), escuro(c) ? .5 : .7);   // reflexo fino em curva
        const sombra = (c, d) => `<path d="${d}" fill="${dk(c, .2)}" fill-opacity=".75"/>`;
        /* preenche a forma d e desenha os detalhes (det) só dentro dela */
        const pintar = (c, d, det, op = 1) => {
                const id = 'nwc' + (++nwId), g = 'nwg' + nwId;
                /* cor cheia + sombra suave só na parte de baixo (gradiente), sem faixa plástica */
                const grad = `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="${dk(c, .3)}" stop-opacity="0"/><stop offset="1" stop-color="${dk(c, .3)}" stop-opacity=".55"/></linearGradient></defs>`;
                return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>${grad}<g opacity="${op}"><g clip-path="url(#${id})"><path d="${d}" fill="${c}"/><path d="${d}" fill="url(#${g})"/>${det ? det(c) : ''}</g></g>`;
              };
        /* touca de cabelo curto: t = topo, h = linha do cabelo (testa), s = fim da costeleta */
        cap = (t, h, s, W = 48) => frente(90, { t, hl: h - 2, s, W: W - 3 });
        const FADE_P = 'M67 92C63 78 64 62 72 54C70 66 71 78 73 88Z M133 92C137 78 136 62 128 54C130 66 129 78 127 88Z';
        const massa = c => `<ellipse cx="100" cy="118" rx="42" ry="50" fill="${dk(c, .18)}" fill-opacity=".6"/>`;   // sombra atrás da cabeça
        detTopo = c => detFrente(90)(c);
        detLiso = (c, y = 150) => [[58, 92, 52, y - 20, 7, -4], [52, 98, 46, y, 6, -3], [142, 92, 148, y - 20, 7, 4], [148, 98, 154, y, 6, 3]].map(a => `<path d="${folha(...a)}" fill="${dk(c, .3)}" fill-opacity=".28"/>`).join('') + brilho(c, 'M68 44C78 33 98 28 118 32', 4);
        const CAPSULA = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
      
              /* ================= v3: silhuetas naturais, mechas em folha e origem anatômica =================
                 caminho(): monta um path a partir de comandos e pode espelhar (flip) o desenho;
                 folha(): mecha com raiz e ponta afiladas (formato de folha/gota);
                 frente(): cabelo que cobre o crânio com linha da testa natural, risca e costeletas em ponta. */
              const caminho = (cmds, flip = false) => cmds.map(([k, ...v]) => k + v.map((n, i) => r1(i % 2 === 0 && flip ? 200 - n : n)).join(' ')).join('') + 'Z';
              const folha = (x0, y0, x1, y1, w = 6, b = 0) => {
                const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
                const P = (t, o) => `${r1(x0 + dx * t + nx * o)} ${r1(y0 + dy * t + ny * o)}`;
                return `M${x0} ${y0}C${P(.3, b + w)} ${P(.7, b + w * .6)} ${x1} ${y1}C${P(.7, b - w * .6)} ${P(.3, b - w)} ${x0} ${y0}Z`;
              };
              const frente = (px = 90, o = {}) => {
                const t = o.t ?? 24, W = o.W ?? 45, s = o.s ?? 90, hl = o.hl ?? 58, L = 100 - W, R = 100 + W;
                return caminho([['M', L, s], ['C', L - 7, t + 24, L + 14, t, 100, t], ['C', R - 14, t, R + 7, t + 24, R, s], ['Q', R - 2, s + 6, R - 9, s - 3],
                  ['C', R - 10, hl + 14, px + 30, hl + 2, px + 8, hl - 2], ['Q', px + 2, hl - 5, px, hl - 4],
                  ['C', px - 12, hl - 3, px - 26, hl + 6, px - 32, hl + 18], ['C', px - 36, s - 8, L + 10, s - 4, L + 9, s - 3], ['Q', L + 2, s + 6, L, s]], o.flip);
              };
              const frenteMeio = (o = {}) => {
                const t = o.t ?? 24, W = o.W ?? 45, s = o.s ?? 90, hl = o.hl ?? 54, L = 100 - W, R = 100 + W;
                return caminho([['M', L, s], ['C', L - 7, t + 24, L + 14, t, 100, t], ['C', R - 14, t, R + 7, t + 24, R, s], ['Q', R - 2, s + 6, R - 9, s - 3],
                  ['C', R - 10, hl + 22, R - 22, hl + 4, 100, hl], ['C', L + 22, hl + 4, L + 10, hl + 22, L + 9, s - 3], ['Q', L + 2, s + 6, L, s]]);
              };
              /* mechas da franja: saem da risca (px) e abrem para os dois lados, com pontas afiladas */
              const detFrente = (px = 90, flip = false) => c => {
                const s = [[px, 56, 56, 82, 9, -7], [px - 1, 55, 62, 70, 7, -5], [px - 3, 55, 72, 62, 6, -3], [px + 2, 56, 124, 70, 7, 5], [px + 5, 56, 134, 82, 8, 7]]
                  .map(a => `<path d="${folha(...a)}" fill="${dk(c, .3)}" fill-opacity=".28"/>`).join('')
                  + brilho(c, `M${px - 6} 54C${px - 20} 54 ${px - 30} 62 ${px - 34} 74`, 4) + brilho(c, 'M72 40C82 31 98 28 114 30', 4);
                return flip ? esp(s) : s;
              };
              /* trança com textura de trançado (segmentos em V que afinam até a ponta); nasce em (x0,y0) */
              const trancaPontos = (c, pts, w = 10, cor = '#ec4899') => {
                let s = '';
                pts.forEach(([x, y], i) => {
                  const q = pts[Math.min(i + 1, pts.length - 1)], p0 = pts[Math.max(i - 1, 0)], ang = Math.atan2(q[1] - p0[1], q[0] - p0[0]) * 180 / Math.PI, t = i / (pts.length - 1);
                  s += `<ellipse cx="${x}" cy="${y}" rx="${r1(w * .85 * (1 - .5 * t))}" ry="${r1(w * .55 * (1 - .35 * t))}" transform="rotate(${r1(ang + (i % 2 ? 62 : 118))} ${x} ${y})" fill="${c}" stroke="${dk(c, .3)}" stroke-opacity=".5" stroke-width="1.1"/>`;
                });
                const [ux, uy] = pts[pts.length - 1];
                return s + `<circle cx="${ux}" cy="${r1(uy + 2)}" r="${r1(w * .5)}" fill="${cor}"/>`;
              };
              const trancaOrigem = (c, x0, y0, x1, y1, w = 10, b = 0, cor = '#ec4899') => {
                const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, cx = (x0 + x1) / 2 - dy / L * b, cy = (y0 + y1) / 2 + dx / L * b;
                const pts = Array.from({ length: 11 }, (_, i) => { const t = i / 10, u = 1 - t; return [r1(u * u * x0 + 2 * u * t * cx + t * t * x1), r1(u * u * y0 + 2 * u * t * cy + t * t * y1)]; });
                return trancaPontos(c, pts, w, cor);
              };
              /* mecha de dread: folha grossa com marcas de torção */
              const loc = (c, x0, y0, x1, y1, w = 9, b = 0) => {
                const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, cx = (x0 + x1) / 2 - dy / L * b, cy = (y0 + y1) / 2 + dx / L * b, n = Math.ceil(L / (w * .5));
                let s = '';
                for (let i = 0; i <= n; i++) {
                  const t = i / n, u = 1 - t, x = r1(u * u * x0 + 2 * u * t * cx + t * t * x1), y = r1(u * u * y0 + 2 * u * t * cy + t * t * y1), r = r1(w * .55 * (1 - .4 * t));
                  s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${dk(c, .32)}" stroke-opacity=".5" stroke-width="1.1"/><path d="M${r1(x - r * .55)} ${r1(y - r * .25)}Q${x} ${r1(y + r * .3)} ${r1(x + r * .5)} ${r1(y - r * .3)}" fill="none" stroke="${lt(c, .4)}" stroke-opacity=".35" stroke-width="1.1" stroke-linecap="round"/>`;
                }
                return s;
              };
      
        /* massas atrás do rosto */
        M_CAP = 'M54 94C46 44 68 24 100 24C132 24 154 44 146 94C146 104 142 110 138 112H62C58 110 54 104 54 94Z';
        M_BOB = 'M52 98C44 44 68 24 100 24C132 24 156 44 148 98C150 114 148 130 142 140Q134 146 124 140H76Q66 146 58 140C52 130 50 114 52 98Z';
        M_MED = 'M52 98C44 44 68 24 100 24C132 24 156 44 148 98C152 122 156 142 154 156L144 168L138 154L128 164L120 152H80L72 164L62 154L56 168L46 156C44 142 48 122 52 98Z';
        M_LONGO = 'M52 98C44 44 68 24 100 24C132 24 156 44 148 98C154 124 158 152 156 182L146 192L138 176L126 190L114 176L100 192L86 176L74 190L62 176L54 192L44 182C42 152 46 124 52 98Z';
        M_ONDA = 'M52 98C44 44 68 24 100 24C132 24 156 44 148 98C156 120 146 140 154 160C158 176 146 188 134 184Q118 176 102 188Q86 176 70 184C56 188 42 176 46 160C54 140 44 120 52 98Z';
        /* franjas na frente */
        F_LADO = frente(88);
        F_RETA = caminho([['M', 55, 96], ['C', 48, 48, 69, 24, 100, 24], ['C', 131, 24, 152, 48, 145, 96], ['Q', 143, 102, 136, 93], ['L', 135, 72], ['Q', 127, 78, 116, 72], ['Q', 108, 78, 100, 70], ['Q', 90, 78, 82, 72], ['Q', 72, 78, 65, 72], ['L', 64, 93], ['Q', 57, 102, 55, 96]]);
        F_ARCO = frenteMeio({ hl: 60, s: 84 });
        F_MEIO_FULL = frenteMeio({ hl: 54, s: 92 });
        F_LADO2 = frente(90, { flip: true });
        F_CORT = caminho([['M', 55, 92], ['C', 48, 44, 69, 24, 100, 24], ['C', 131, 24, 152, 44, 145, 92], ['Q', 143, 98, 136, 89], ['C', 133, 76, 122, 74, 108, 60], ['Q', 100, 50, 92, 60], ['C', 78, 74, 67, 76, 64, 89], ['Q', 57, 98, 55, 92]]);
      
        detArco = c => [[80, 60, 70, 34, 7, -3], [100, 58, 100, 30, 7, 0], [120, 60, 130, 34, 7, 3]].map(a => `<path d="${folha(...a)}" fill="${dk(c, .3)}" fill-opacity=".28"/>`).join('') + brilho(c, 'M72 42C82 32 98 28 114 30', 4);
        detMeio = c => [[100, 53, 60, 84, 9, -6], [100, 52, 66, 72, 7, -4], [100, 52, 76, 62, 6, -3], [100, 53, 140, 84, 9, 6], [100, 52, 134, 72, 7, 4], [100, 52, 124, 62, 6, 3]].map(a => `<path d="${folha(...a)}" fill="${dk(c, .3)}" fill-opacity=".28"/>`).join('') + brilho(c, 'M70 44C80 32 98 27 114 29', 4);
        detLado = detFrente(88);
      
        /* ---------- CACHOS: silhueta recortada em "nuvem" + linhas de separação, SEM brilho de bola ---------- */
        const ptsAnel = (cx, cy, rx, ry, n, r, a0, a1) => Array.from({ length: n }, (_, i) => {
          const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180, k = 1 + (((i * 7) % 5) - 2) * .09, o = 1 + (((i * 5) % 3) - 1) * .045;
          return [r1(cx + rx * o * Math.cos(a)), r1(cy + ry * o * Math.sin(a)), r1(r * k)];
        });
        const ptsCaida = (x, y, n, r, dx, dir) => Array.from({ length: n }, (_, i) => [r1(x + Math.sin(i * 1.4) * dx * dir), r1(y + i * r * 1.45), r1(r * (1 - i * .045))]);
        const mirror = a => a.map(([x, y, r]) => [200 - x, y, r]);
        const cachosNuvem = (c, pts, det) => {
          const id = 'nwc' + (++nwId), sw = escuro(c) ? lt(c, .3) : dk(c, .3);
          const circ = pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
          const camada = pts.map(([x, y, r], i) => {
            const A = a => [r1(x + r * Math.cos(a * Math.PI / 180)), r1(y + r * Math.sin(a * Math.PI / 180))], s0 = A(205), s1 = A(335);
            const w = r1(Math.max(1.4, r * .13));
            return `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${sw}" stroke-opacity=".45" stroke-width="1.3"/>`
              + `<ellipse cx="${r1(x - r * .38)}" cy="${r1(y - r * .42)}" rx="${r1(r * .3)}" ry="${r1(r * .15)}" transform="rotate(-35 ${r1(x - r * .38)} ${r1(y - r * .42)})" fill="${lt(c, .4)}" fill-opacity=".4"/>`
              + `<path d="M${s0[0]} ${s0[1]}A${r} ${r} 0 0 1 ${s1[0]} ${s1[1]}" fill="none" stroke="${sw}" stroke-opacity=".42" stroke-width="${w}" stroke-linecap="round"/>`
              + (r > 7 ? `<g transform="translate(${x} ${y}) rotate(${(i * 67) % 360})"><path d="M${r1(r * .34)} ${r1(-r * .06)}A${r1(r * .34)} ${r1(r * .34)} 0 1 0 ${r1(-r * .08)} ${r1(r * .36)}" fill="none" stroke="${sw}" stroke-opacity=".6" stroke-width="${w}" stroke-linecap="round"/></g>` : '');
          }).join('');
          return `<defs><clipPath id="${id}">${circ}</clipPath></defs><g fill="${c}">${circ}</g><g clip-path="url(#${id})">${camada}${det ? det(c) : ''}</g>`;
        };
        /* cachos caindo (tipo "molinha"): tubo ondulado com anéis */
        const ringletAntigo = (c, x, y, len, dir = 1, amp = 4, w = 11) => {
          let d = '', marcas = '';
          const px = t => x + dir * amp * Math.sin(t / 7), sw = escuro(c) ? lt(c, .34) : dk(c, .32);
          for (let t = 0; t <= len; t += 3) d += (t ? 'L' : 'M') + r1(px(t)) + ' ' + r1(y + t);
          for (let t = 8; t < len - 3; t += 9) marcas += `M${r1(px(t) - w * .36)} ${r1(y + t - 2)}Q${r1(px(t))} ${r1(y + t + 3)} ${r1(px(t) + w * .36)} ${r1(y + t - 1)}`;
          return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
            + tr(marcas, sw, 1.7, .6)
            + `<path transform="translate(${r1(-w * .24)} 0)" d="${d}" fill="none" stroke="${lt(c, .3)}" stroke-opacity="${escuro(c) ? .3 : .42}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
        };
        /* franja de cachos (duas fileiras: a de cima cobre a testa, a de baixo faz o recorte da linha do cabelo) */
        const FR2 = (k = 1) => [[72, 46, 10.5], [86, 41, 11.5], [100, 39, 12], [114, 41, 11.5], [128, 46, 10.5], [68, 62, 9], [78, 57, 10], [90, 53, 10.5], [102, 52, 11], [114, 53, 10.5], [126, 57, 10], [134, 62, 9]].map(([x, y, r]) => [x, y, r1(r * k)]);
        const franjaC = FR2(1);
        const topC = (c, ...g) => cachosNuvem(c, g.flat());
      
        /* ---------- tranças, dreads, coques ---------- */
        const trancaV = c => {
          let s = `<path d="M55 98H69L67 176Q62 184 57 176Z" fill="${c}"/>`;
          for (let i = 0; i < 7; i++) s += tr(`M56 ${104 + i * 10}L62 ${111 + i * 10}L68 ${104 + i * 10}`, dk(c, .32), 2.6, .6);
          return s + `<circle cx="62" cy="96" r="5" fill="#ef4444"/><circle cx="62" cy="180" r="4.5" fill="#ef4444"/>`;
        };
        const lockD = (x, y, h, c, t = 0) => {
          const base = t ? dk(c, .1) : c;
          let s = `<rect x="${x - 5}" y="${y}" width="10" height="${h}" rx="5" fill="${base}"/>`;
          for (let k = 1; k * 11 < h - 4; k++) s += tr(`M${x - 4} ${y + k * 11}Q${x} ${y + k * 11 + 3} ${x + 4} ${y + k * 11}`, dk(c, .35), 1.6, .6);
          return s + tr(`M${x - 2} ${y + 4}V${y + h - 6}`, lt(c, .3), 1.6, .35);
        };
        const boxBraid = (c, x, y, len) => {
          let s = `<path d="M${x - 4.5} ${y}H${x + 4.5}L${x + 3.5} ${y + len}Q${x} ${y + len + 6} ${x - 3.5} ${y + len}Z" fill="${c}"/>`;
          for (let i = 0; i * 8 < len - 6; i++) s += tr(`M${x - 4} ${y + 4 + i * 8}L${x} ${y + 9 + i * 8}L${x + 4} ${y + 4 + i * 8}`, dk(c, .34), 1.8, .6);
          return s + `<circle cx="${x}" cy="${y + len + 4}" r="2.6" fill="#fde047"/>`;
        };
        const bun = (c, cx, cy, r) => pintar(c, CAPSULA(cx, cy, r), c2 => brilho(c2, `M${cx - r * .6} ${cy - r * .2}A${r * .65} ${r * .65} 0 0 1 ${cx} ${cy - r * .65}`, 3.5) + fio(c2, `M${cx + r * .5} ${cy - r * .4}Q${cx + r * .9} ${cy} ${cx + r * .4} ${cy + r * .6}`, 1.8) + fio(c2, `M${cx - r * .5} ${cy + r * .5}Q${cx} ${cy + r * .9} ${cx + r * .5} ${cy + r * .6}`, 1.8));
      
        const CABELOS = [
          /* 0 careca */
          { back: () => '', front: () => '' },
          /* 1 curto */
          { back: () => '', front: c => pintar(c, cap(26, 62, 90), detTopo) },
          /* 2 liso médio */
          { back: c => pintar(c, M_MED, k => massa(k) + fio(k, 'M54 110C52 128 52 144 50 158', 2.2) + fio(k, 'M146 110C148 128 148 144 150 158', 2.2)), front: c => pintar(c, F_LADO, detLado) },
          /* 3 black power */
          {
            back: c => topC(c, ptsAnel(100, 72, 56, 50, 17, 15, 150, 390), ptsAnel(100, 76, 40, 34, 10, 16, 165, 375)),
            front: c => topC(c, franjaC, [[63, 76, 8], [137, 76, 8]])
          },
          /* 4 coque */
          {
            back: c => bun(c, 100, 17, 17),
            front: c => pintar(c, cap(24, 60, 90), detTopo) + `<rect x="84" y="27" width="32" height="7" rx="3.5" fill="#ef4444"/>`
          },
          /* 5 maria-chiquinha */
          {
            back: c => par(pintar(c, 'M64 82C48 82 36 100 38 122C39 138 46 152 54 158C56 146 52 132 56 118C60 104 68 98 68 90Z', k => fio(k, 'M52 92C44 108 42 126 46 144', 2) + brilho(k, 'M50 90C42 100 38 112 38 122', 3.5))),
            front: c => pintar(c, cap(24, 62, 92), detTopo) + par(`<circle cx="53" cy="86" r="7" fill="#ef4444"/><path d="M50 83.5Q53 86 50 88.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>`)
          },
          /* 6 cacheado longo */
          {
            back: c => pintar(c, M_ONDA, massa) + par(ringlet(c, 44, 98, 66, 1, 4, 13)) + topC(c, ptsAnel(100, 72, 56, 50, 15, 16, 155, 385)),
            front: c => topC(c, franjaC, [[62, 78, 9], [138, 78, 9]]) + par(ringlet(c, 55, 98, 52, 1, 3, 11))
          },
          /* 7 tranças */
          { back: c => pintar(c, M_CAP, massa), front: c => pintar(c, F_MEIO_FULL, detMeio) + par(trancaV(c)) },
          /* 8 dreads */
          {
            back: c => pintar(c, M_CAP, massa) + par(lockD(44, 80, 76, c, 1) + lockD(53, 70, 70, c, 1)),
            front: c => pintar(c, F_LADO, detLado) + par(lockD(52, 90, 90, c) + lockD(62, 96, 74, c, 1))
          },
          /* 9 raspado */
          {
            back: () => '',
            front: c => pintar(c, cap(33, 63, 84), k => tr('M60 60H140', k, 0) + [...Array(9)].map((_, i) => fio(k, `M${66 + i * 8.5} ${70 - Math.abs(4 - i) * 3.2}l0 2`, 2.4)).join('') + brilho(k, 'M72 44C82 38 96 36 110 38', 4), .95)
          },
          /* 10 hijab */
          {
            back: () => '',
            front: c => {
              const id = 'nwc' + (++nwId), d = 'M50 96C44 24 156 24 150 96C152 124 162 150 152 178Q100 192 48 178C38 150 48 124 50 96ZM68 90C68 62 82 54 100 54C118 54 132 62 132 90C132 112 120 126 100 128C80 126 68 112 68 90Z';
              return `<defs><clipPath id="${id}"><path clip-rule="evenodd" d="${d}"/></clipPath></defs><path fill-rule="evenodd" fill="${c}" d="${d}"/><g clip-path="url(#${id})">`
                + `<path d="M40 150Q100 176 160 150V200H40Z" fill="${dk(c, .18)}" fill-opacity=".7"/>`
                + brilho(c, 'M64 62C74 40 96 34 118 38', 5) + tr('M58 70C56 100 58 130 62 150', dk(c, .3), 2.2, .45) + tr('M142 70C144 100 142 130 138 150', dk(c, .3), 2.2, .45)
                + tr('M62 146Q100 170 138 146', dk(c, .35), 2.4, .5) + tr('M72 162Q100 176 128 162', dk(c, .35), 2.4, .5) + `</g>`
                + `<path d="M68 90C68 62 82 54 100 54C118 54 132 62 132 90C132 112 120 126 100 128C80 126 68 112 68 90Z" fill="none" stroke="${dk(c, .28)}" stroke-width="2.2"/>`;
            }
          },
          /* 11 turbante */
          {
            back: () => '',
            front: c => `<defs><clipPath id="nwTurb"><path d="M56 90C44 20 156 20 144 90C132 62 68 62 56 90Z"/></clipPath></defs><path d="M56 90C44 20 156 20 144 90C132 62 68 62 56 90Z" fill="${c}"/>`
              + `<g clip-path="url(#nwTurb)"><g fill="none" stroke-linecap="round" transform="translate(0 -9)"><path d="M60 84C84 66 120 62 142 74" stroke="#fff" stroke-opacity=".16" stroke-width="9"/><path d="M58 68C86 48 122 46 142 60" stroke="#fff" stroke-opacity=".16" stroke-width="9"/><path d="M64 52C86 38 112 38 130 46" stroke="#fff" stroke-opacity=".16" stroke-width="8"/>`
              + `<path d="M58 76C84 58 120 54 143 66" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/><path d="M57 60C86 40 124 38 143 52" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/><path d="M70 66C86 82 114 84 136 68" stroke="#000" stroke-opacity=".14" stroke-width="2.5"/></g></g>`
              + `<g transform="translate(127 44) rotate(28)"><ellipse cx="-8" rx="10" ry="6.5" fill="${dk(c, .1)}"/><ellipse cx="8" rx="10" ry="6.5" fill="${dk(c, .1)}"/><circle r="5" fill="${lt(c, .2)}"/></g>`
          },
          /* 12 ondas de surfista */
          {
            back: c => pintar(c, M_BOB, massa),
            front: c => pintar(c, F_LADO, k => detLado(k) + fio(k, 'M62 94C56 102 56 112 62 120', 2) + fio(k, 'M138 94C144 102 144 112 138 120', 2))
              + fio(c, 'M52 120C46 126 48 136 54 140', 2) + fio(c, 'M148 120C154 126 152 136 146 140', 2)
          },
          /* 13 chanel com franja reta */
          {
            back: c => pintar(c, M_BOB, k => massa(k) + fio(k, 'M52 108C50 122 52 132 56 140', 2.2) + fio(k, 'M148 108C150 122 148 132 144 140', 2.2)),
            front: c => pintar(c, F_RETA, k => brilho(k, 'M66 44C80 32 104 28 126 34', 5) + [78, 90, 102, 114, 126].map(x => fio(k, `M${x} 34C${x - 3} 46 ${x - 2} 58 ${x - 4} 70`, 1.8)).join(''))
          },
          /* 14 longo liso */
          { back: c => pintar(c, M_LONGO, k => massa(k) + detLiso(k, 168)), front: c => pintar(c, F_MEIO_FULL, detMeio) },
          /* 15 rabo de cavalo */
          {
            back: c => pintar(c, 'M118 36C162 22 194 62 180 126C176 152 152 158 148 142C162 112 158 86 128 76Z', k => brilho(k, 'M146 40C170 46 182 70 178 100', 4) + fio(k, 'M138 60C158 72 162 100 154 130', 2) + fio(k, 'M150 50C170 62 176 90 170 120', 2)) + pintar(c, M_CAP, massa),
            front: c => pintar(c, F_ARCO, detArco) + `<rect x="124" y="46" width="14" height="8" rx="4" fill="#ec4899" transform="rotate(-30 131 50)"/>`
          },
          /* 16 coques duplos */
          {
            back: c => par(bun(c, 64, 32, 18)) + pintar(c, M_CAP, massa),
            front: c => pintar(c, F_ARCO, detArco) + par(`<rect x="54" y="44" width="16" height="6" rx="3" fill="#ec4899" transform="rotate(-35 62 47)"/>`)
          },
          /* 17 topete */
          {
            back: () => '',
            front: c => pintar(c, cap(30, 62, 90), detTopo)
              + pintar(c, 'M56 72C42 38 58 8 104 8C150 12 162 46 142 70C134 54 118 44 100 44C82 44 66 54 56 72Z', k => brilho(k, 'M66 44C70 26 90 16 114 16', 5) + fio(k, 'M80 20C74 30 72 42 74 52', 2) + fio(k, 'M104 14C98 26 96 38 100 46', 2) + fio(k, 'M126 20C134 30 138 42 136 54', 2))
          },
          /* 18 cachos curtos */
          {
            back: c => topC(c, ptsAnel(100, 66, 50, 42, 13, 14, 160, 380), [[54, 92, 12], [146, 92, 12], [58, 106, 9], [142, 106, 9]]),
            front: c => topC(c, FR2(.9))
          },
          /* 19 franja de lado */
          { back: c => pintar(c, M_BOB, massa), front: c => pintar(c, F_LADO2, k => brilho(k, 'M70 46C82 32 104 28 126 34', 5) + fio(k, 'M118 30C104 38 88 52 74 68', 2) + fio(k, 'M130 38C118 48 104 58 90 66', 2)) },
          /* 20 moicano */
          {
            back: () => '',
            front: c => pintar(c, FADE_P, null, .55)
              + pintar(c, 'M84 66C82 48 84 32 90 22C93 30 95 34 97 36C97 22 99 12 105 6C109 16 111 28 111 36C115 30 119 26 123 22C123 34 121 52 118 66Z', k => brilho(k, 'M92 34C93 42 93 50 93 58', 3.5) + fio(k, 'M104 20V56', 2) + fio(k, 'M114 34V58', 2))
          },
          /* 21 undercut */
          {
            back: () => '',
            front: c => pintar(c, FADE_P, null, .55)
              + pintar(c, 'M58 72C48 38 70 20 104 22C138 24 152 44 142 72C132 62 118 58 100 58C84 58 68 64 58 72Z', k => brilho(k, 'M68 44C80 32 102 27 124 33', 5) + fio(k, 'M100 24C98 38 90 50 78 60', 2) + fio(k, 'M118 28C120 40 116 52 108 60', 2))
          },
          /* 22 longo ondulado */
          {
            back: c => pintar(c, M_ONDA, k => massa(k) + fio(k, 'M52 112C46 126 56 138 50 154', 2.2) + fio(k, 'M148 112C154 126 144 138 150 154', 2.2)),
            front: c => pintar(c, F_MEIO_FULL, k => detMeio(k) + fio(k, 'M66 70C60 78 62 86 58 92', 2) + fio(k, 'M134 70C140 78 138 86 142 92', 2))
          },
          /* 23 social */
          {
            back: () => '',
            front: c => pintar(c, cap(24, 60, 92), k => brilho(k, 'M72 42C84 32 104 28 122 33', 5) + fio(k, 'M90 26C92 38 94 50 92 60', 2.2) + fio(k, 'M108 28C112 40 114 50 112 60', 2))
              + pintar(c, 'M60 72C52 40 76 28 104 28C132 28 150 40 140 72C130 56 116 50 100 50C84 50 68 58 60 72Z', k => brilho(k, 'M70 52C80 40 100 34 120 38', 4.5))
          },
          /* 24 degradê */
          {
            back: () => '',
            front: c => pintar(c, FADE_P, null, .55)
              + pintar(c, 'M60 70C52 36 76 24 104 24C132 24 148 38 140 70C130 56 118 52 100 52C84 52 70 58 60 70Z', detTopo)
          },
          /* 25 flat top */
          {
            back: () => '',
            front: c => pintar(c, FADE_P, null, .55)
              + pintar(c, 'M62 70V32Q62 20 74 20H126Q138 20 138 32V70C128 58 114 56 100 56C86 56 72 58 62 70Z', k => brilho(k, 'M72 30H120', 5) + fio(k, 'M82 24V54', 2) + fio(k, 'M100 22V56', 2) + fio(k, 'M118 24V54', 2))
          },
          /* 26 espetado */
          {
            back: () => '',
            front: c => pintar(c, cap(36, 62, 90), detTopo)
              + pintar(c, 'M58 58L54 30L72 44L76 12L91 40L103 6L115 40L129 12L133 44L148 30L142 58C128 50 116 48 100 48C84 48 72 50 58 58Z', k => brilho(k, 'M76 24L80 40', 3.5) + brilho(k, 'M103 18L104 36', 3.5) + fio(k, 'M91 46L96 30', 2) + fio(k, 'M115 46L110 30', 2))
          },
          /* 27 crespo curto */
          {
            back: () => '',
            front: c => topC(c, FR2(.82), [[64, 74, 7.5], [136, 74, 7.5]])
          },
          /* 28 rente com risco */
          {
            back: () => '',
            front: c => pintar(c, cap(34, 63, 88), k => brilho(k, 'M72 46C84 38 102 35 120 38', 4) + [...Array(11)].map((_, i) => fio(k, `M${66 + i * 6.8} ${64 - Math.sin(i / 10 * Math.PI) * 14}l0 2.4`, 2.2)).join('') + tr('M108 40L124 62', lt(k, .5), 2.6, .8), .96)
          },
          /* 29 para trás */
          {
            back: () => '',
            front: c => pintar(c, cap(24, 58, 90), k => brilho(k, 'M72 46C82 34 102 28 122 33', 5) + fio(k, 'M84 58C78 44 80 32 90 22', 2) + fio(k, 'M98 56C94 42 96 30 104 22', 2) + fio(k, 'M112 56C112 42 116 32 124 26', 2) + fio(k, 'M126 58C128 46 132 38 138 34', 2))
              + pintar(c, 'M58 76C46 40 66 14 104 14C142 14 158 44 142 76C136 58 126 48 112 42C96 38 78 52 58 76Z', k => brilho(k, 'M68 40C74 28 92 20 112 20', 5) + fio(k, 'M82 26C78 34 78 42 82 48', 2))
          },
          /* 30 coque masculino */
          {
            back: c => bun(c, 100, 18, 14),
            front: c => pintar(c, FADE_P, null, .55) + pintar(c, 'M60 70C52 36 76 28 104 28C132 28 148 38 140 70C130 56 118 52 100 52C84 52 70 58 60 70Z', detTopo) + `<rect x="90" y="28" width="20" height="6" rx="3" fill="#1f2937"/>`
          },
          /* 31 cacheado com degradê */
          {
            back: () => '',
            front: c => pintar(c, FADE_P, null, .55) + topC(c, FR2(.95))
          },
          /* 32 franja francesa */
          {
            back: () => '',
            front: c => pintar(c, 'M52 94C44 44 66 22 102 22C138 22 160 44 148 94H138V66Q100 58 62 66V94Z', k => brilho(k, 'M68 40C80 30 104 26 126 32', 5) + [76, 88, 100, 112, 124].map(x => fio(k, `M${x} 34C${x - 3} 45 ${x - 2} 56 ${x - 4} 66`, 1.8)).join(''))
          },
          /* 33 mullet */
          {
            back: c => pintar(c, 'M54 96C46 124 48 150 60 164L76 150L88 168L100 154L112 168L124 150L140 164C152 150 154 124 146 96Z', k => massa(k) + fio(k, 'M62 110C60 130 62 146 68 156', 2) + fio(k, 'M138 110C140 130 138 146 132 156', 2) + fio(k, 'M100 130V150', 2)),
            front: c => pintar(c, cap(26, 62, 92), detTopo) + par(pintar(c, 'M58 92C54 112 56 130 62 146Q68 150 74 142C71 128 72 112 72 96Z'))
          },
          /* 34 trancinhas rente */
          {
            back: () => '',
            front: c => pintar(c, cap(32, 64, 90), k => [[76, 62, 70, 36], [88, 60, 84, 32], [100, 59, 100, 30], [112, 60, 116, 32], [124, 62, 130, 36]].map(([x, y, tx, ty]) => tr(`M${x} ${y}C${x} ${y - 14} ${tx} ${ty + 10} ${tx} ${ty}`, escuro(k) ? lt(k, .32) : dk(k, .3), 2.4, .65)).join('') + tr('M64 78C60 62 62 48 68 38', escuro(c) ? lt(c, .3) : dk(c, .3), 2.4, .6) + tr('M136 78C140 62 138 48 132 38', escuro(c) ? lt(c, .3) : dk(c, .3), 2.4, .6))
          },
          /* 35 bagunçado */
          {
            back: () => '',
            front: c => pintar(c, cap(30, 62, 90), detTopo)
              + pintar(c, 'M54 74C44 46 56 22 82 22L90 34L102 16L116 32L130 22C150 32 152 54 144 74C134 58 118 52 100 52C84 52 66 58 54 74Z', k => brilho(k, 'M66 44C74 30 92 24 108 26', 4.5) + fio(k, 'M90 34C86 42 84 50 86 56', 2) + fio(k, 'M116 32C118 42 122 50 124 56', 2) + fio(k, 'M102 20C100 32 100 42 102 52', 2))
          },
          /* 36 longo com coque alto */
          {
            back: c => bun(c, 100, 15, 18) + pintar(c, M_LONGO, k => massa(k) + detLiso(k, 168)),
            front: c => pintar(c, F_LADO, detLado) + `<rect x="86" y="26" width="28" height="7" rx="3.5" fill="#ec4899"/>`
          },
          /* 37 franja cortininha */
          {
            back: c => pintar(c, M_MED, k => massa(k) + fio(k, 'M54 110C52 128 52 144 50 158', 2.2) + fio(k, 'M146 110C148 128 148 144 150 158', 2.2)),
            front: c => pintar(c, F_CORT, k => brilho(k, 'M66 44C80 32 104 27 126 33', 5) + fio(k, 'M94 24C90 40 82 56 70 70', 2) + fio(k, 'M106 24C110 40 118 56 130 70', 2) + fio(k, 'M100 24V48', 2))
          },
          /* ---- cacheados novos (38-46) ---- */
          /* 38 cachos longos */
          {
            back: c => pintar(c, M_LONGO, massa) + par(ringlet(c, 46, 96, 78, 1, 4, 13)) + topC(c, ptsAnel(100, 72, 56, 50, 15, 16, 158, 382)),
            front: c => par(ringlet(c, 55, 96, 64, 1, 3.5, 12)) + topC(c, franjaC, [[63, 78, 9], [137, 78, 9]])
          },
          /* 39 cacheado volumoso */
          {
            back: c => topC(c, ptsAnel(100, 74, 58, 52, 14, 19, 150, 390), [[47, 106, 16], [44, 126, 15], [50, 142, 12]], mirror([[47, 106, 16], [44, 126, 15], [50, 142, 12]])),
            front: c => topC(c, FR2(1.1), [[63, 78, 10], [137, 78, 10]])
          },
          /* 40 cacheado com franja */
          {
            back: c => pintar(c, M_BOB, massa) + topC(c, ptsAnel(100, 72, 54, 48, 13, 15, 160, 380), [[48, 108, 14], [46, 126, 13], [52, 142, 11]], mirror([[48, 108, 14], [46, 126, 13], [52, 142, 11]])),
            front: c => topC(c, FR2(1), [[64, 77, 9], [136, 77, 9]])
          },
          /* 41 dois puffs */
          {
            back: c => pintar(c, M_CAP, massa) + topC(c, [[62, 30, 14], [49, 38, 10], [75, 36, 10], [57, 17, 10], [70, 18, 10], [62, 46, 9]], mirror([[62, 30, 14], [49, 38, 10], [75, 36, 10], [57, 17, 10], [70, 18, 10], [62, 46, 9]])),
            front: c => pintar(c, F_ARCO, detArco) + topC(c, [[80, 57, 5.5], [89, 54, 6.5], [99, 53, 6], [109, 54, 6.8], [118, 57, 5.8], [126, 60, 5]]) + par(`<rect x="52" y="40" width="20" height="6" rx="3" fill="#ec4899" transform="rotate(-20 62 43)"/>`)
          },
          /* 42 bob cacheado */
          {
            back: c => pintar(c, M_BOB, massa) + topC(c, ptsAnel(100, 72, 56, 50, 15, 15, 155, 385), [[46, 108, 14], [45, 126, 13], [51, 140, 11]], mirror([[46, 108, 14], [45, 126, 13], [51, 140, 11]])),
            front: c => topC(c, FR2(1), [[64, 74, 9.5], [136, 74, 9.5]])
          },
          /* 43 cacheado de lado */
          {
            back: c => pintar(c, M_MED, massa) + ringlet(c, 47, 100, 84, 1, 4, 13) + topC(c, ptsAnel(100, 72, 56, 50, 15, 16, 155, 385), [[153, 106, 13], [155, 122, 11]]),
            front: c => ringlet(c, 56, 86, 46, 1, 3, 11) + topC(c, FR2(1.02), [[63, 76, 9]])
          },
          /* 44 rabo cacheado */
          {
            back: c => pintar(c, M_CAP, massa) + topC(c, [[152, 40, 15], [165, 56, 13], [157, 72, 13]]) + ringlet(c, 162, 80, 72, -1, 4, 13),
            front: c => pintar(c, F_ARCO, detArco) + topC(c, [[80, 57, 5.5], [89, 54, 6.5], [99, 53, 6], [109, 54, 6.8], [118, 57, 5.8], [126, 60, 5]]) + `<rect x="132" y="38" width="16" height="7" rx="3.5" fill="#ec4899" transform="rotate(-35 140 41)"/>`
          },
          /* 45 twist-out */
          {
            back: c => topC(c, ptsAnel(100, 74, 55, 49, 21, 12, 150, 390), ptsAnel(100, 78, 40, 34, 12, 12, 160, 380)),
            front: c => topC(c, FR2(.8), [[63, 78, 8], [137, 78, 8]])
          },
          /* 46 chiquinhas cacheadas */
          {
            back: c => pintar(c, M_CAP, massa) + par(ringlet(c, 42, 106, 52, 1, 3, 11)) + topC(c, [[44, 90, 14], [37, 106, 12], [48, 108, 11]], mirror([[44, 90, 14], [37, 106, 12], [48, 108, 11]])),
            front: c => pintar(c, F_ARCO, detArco) + topC(c, [[80, 57, 5.5], [89, 54, 6.5], [99, 53, 6], [109, 54, 6.8], [118, 57, 5.8], [126, 60, 5]]) + par(`<circle cx="52" cy="86" r="6" fill="#ec4899"/>`)
          },
          /* 47 ondulado com franja lateral */
          {
            back: c => pintar(c, M_ONDA, k => massa(k) + fio(k, 'M52 112C46 126 56 138 50 154', 2.2) + fio(k, 'M148 112C154 126 144 138 150 154', 2.2) + fio(k, 'M58 128C52 140 62 150 56 164', 2) + fio(k, 'M142 128C148 140 138 150 144 164', 2)),
            front: c => pintar(c, F_LADO2, k => brilho(k, 'M70 46C82 32 104 28 126 34', 5) + fio(k, 'M118 30C104 38 88 52 74 68', 2) + fio(k, 'M130 38C118 48 104 58 90 66', 2) + fio(k, 'M66 92C60 100 62 108 58 116', 2) + fio(k, 'M134 92C140 100 138 108 142 116', 2))
          },
          /* 48 coque de cachos */
          {
            back: c => topC(c, [[100, 18, 13], [85, 23, 11], [115, 23, 11], [92, 10, 9], [108, 10, 9], [100, 30, 12]]),
            front: c => pintar(c, cap(26, 60, 90), detTopo) + `<rect x="82" y="34" width="36" height="7" rx="3.5" fill="#ec4899"/>`
          },
          /* 49 box braids */
          {
            back: c => pintar(c, M_CAP, massa) + par(boxBraid(c, 46, 86, 96) + boxBraid(c, 54, 90, 104) + boxBraid(c, 62, 96, 90)),
            front: c => pintar(c, F_MEIO_FULL, k => detMeio(k) + fio(k, 'M80 30C78 40 76 50 74 60', 1.8) + fio(k, 'M120 30C122 40 124 50 126 60', 1.8)) + par(boxBraid(c, 50, 92, 100))
          },
          /* 50 dreads longos */
          {
            back: c => pintar(c, M_CAP, massa) + par(lockD(44, 80, 100, c, 1) + lockD(53, 76, 108, c, 1) + lockD(61, 86, 96, c, 1)),
            front: c => pintar(c, F_LADO, detLado) + par(lockD(49, 90, 108, c) + lockD(58, 94, 94, c, 1))
          }
        ];
      
        /* ================= REVISÃO: cachos em "gomos", lenços/hijabs e novos estilos =================
           Substitui as versões antigas dos índices citados (os índices continuam os mesmos).
           Estilo: poucas formas grandes e limpas, volume perto da cabeça (no máximo ~20% maior),
           sombra suave embaixo e reflexo claro. */
        const CTX = { fi: 1, estampa: 0, ex: 64 };           // formato do rosto, estampa do lenço e orelha em uso (preenchido em svgAvatar)
        const LENCOS = new Set([10, 11, 51, 52, 53, 54, 55]); // cabelos que são lenços (cobrem todo o cabelo)
      
        /* silhueta recortada em gomos (lóbulos grandes) ao redor de uma elipse */
        const gomos = (cx, cy, rx, ry, n, a0 = 0, a1 = 360, k = .62) => {
          const P = Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [r1(cx + rx * Math.cos(a)), r1(cy + ry * Math.sin(a))]; });
          let d = `M${P[0][0]} ${P[0][1]}`;
          for (let i = 1; i <= n; i++) { const ch = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), r = r1(ch * k); d += `A${r} ${r} 0 0 1 ${P[i][0]} ${P[i][1]}`; }
          return { d, P };
        };
        /* linhas curvas que separam as mechas, saindo dos entalhes entre os gomos */
        const linhasGomos = (c, P, cx, cy, cada = 2, off = 0) => P.slice(0, -1).filter((_, i) => (i + off) % cada === 0).map(([x, y]) => {
          const dx = cx - x, dy = cy - y, L = Math.hypot(dx, dy) || 1, ex = x + dx / L * 17, ey = y + dy / L * 17, mx = x + dx / L * 9 - dy / L * 5, my = y + dy / L * 9 + dx / L * 5;
          return tr(`M${x} ${y}Q${r1(mx)} ${r1(my)} ${r1(ex)} ${r1(ey)}`, escuro(c) ? lt(c, .3) : dk(c, .32), 1.7, .6);
        }).join('') + tr(P.slice(0, -1).map(([x, y], i) => {
          const mx = (x + P[i + 1][0]) / 2, my = (y + P[i + 1][1]) / 2, dx = mx - cx, dy = my - cy, L = Math.hypot(dx, dy) || 1;
          return `M${r1(mx + dx / L * 4 - 3)} ${r1(my + dy / L * 4)}a3.2 3.2 0 1 1 3.2 3.2`;
        }).join(''), escuro(c) ? lt(c, .34) : dk(c, .36), 1.7, .6);
        /* massa de cachos atrás da cabeça */
        const cachoMassa = (c, cx, cy, rx, ry, n, o = {}) => {
          const a0 = o.a0 ?? 10, g = gomos(cx, cy, rx, ry, n, a0, a0 + 360, o.k ?? .52);
          return pintar(c, g.d + 'Z', k => linhasGomos(k, g.P, cx, cy, o.cada ?? 2, o.off ?? 0)
            + brilho(k, `M${r1(cx - rx * .62)} ${r1(cy - ry * .45)}Q${r1(cx - rx * .3)} ${r1(cy - ry * .92)} ${r1(cx + rx * .15)} ${r1(cy - ry * .9)}`, 5));
        };
        /* franja de cachos: arco no topo e linha do cabelo com gomos arredondados */
        const franjaGomos = (c, o = {}) => {
          const top = o.top ?? 44, hy = o.hy ?? 62, n = o.n ?? 5, W = o.W ?? 38, k = o.k ?? .6, ys = o.ys ?? 90;
          const P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [r1(100 - W + 2 * W * t), r1(hy + 12 * (1 - Math.sin(Math.PI * t)))]; });
          let d = `M${100 + W + 12} ${ys}C${100 + W + 16} ${top + 6} ${100 + W - 4} ${top} 100 ${top}C${100 - W + 4} ${top} ${100 - W - 16} ${top + 6} ${100 - W - 12} ${ys}L${P[0][0]} ${P[0][1]}`;
          for (let i = 1; i <= n; i++) { const ch = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), r = r1(ch * k); d += `A${r} ${r} 0 0 0 ${P[i][0]} ${P[i][1]}`; }
          return pintar(c, d + 'Z', kk => brilho(kk, `M${100 - W + 8} ${top + 16}C${100 - W + 18} ${top + 4} 92 ${top - 2} 112 ${top + 2}`, 5)
            + tr(P.slice(0, -1).map(([x, y], i) => { const mx = (x + P[i + 1][0]) / 2, my = (y + P[i + 1][1]) / 2 - 7; return `M${r1(mx - 3)} ${r1(my)}a3.2 3.2 0 1 1 3.2 3.2`; }).join(''), escuro(c) ? lt(c, .34) : dk(c, .36), 1.7, .6));
        };
        /* trança em diagonal (para tranças laterais): elipses alternadas ao longo de uma curva */
        const trancaCurva = (c, x0, y0, dx, dy, w = 11, amp = 5) => {
          let s = '';
          for (let i = 0; i < 10; i++) {
            const t = i / 9, x = r1(x0 + dx * t + amp * Math.sin(t * Math.PI * 1.6)), y = r1(y0 + dy * t), rx = r1(w * .62 * (1 - .3 * t));
            s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${r1(w * .5)}" transform="rotate(${i % 2 ? 32 : -32} ${x} ${y})" fill="${c}" stroke="${dk(c, .3)}" stroke-opacity=".5" stroke-width="1.2"/>`;
          }
          return s + `<circle cx="${r1(x0 + dx + amp * Math.sin(Math.PI * 1.6))}" cy="${r1(y0 + dy + 4)}" r="4.2" fill="#ec4899"/>`;
        };
      
        /* ---------- lenços: tecido que emoldura o rosto (segue o formato escolhido), passa sob o queixo e cai nos ombros ---------- */
        const contraste = c => escuro(c) ? lt(c, .55) : dk(c, .3);
        const padraoLenco = (c, F) => {
          const e = CTX.estampa, claro = lt(c, .5);
          if (e === 1) return `<g stroke="${claro}" stroke-opacity=".5" stroke-width="3" stroke-linecap="round">${Array.from({ length: 14 }, (_, i) => `<path d="M${-30 + i * 17} 210L${50 + i * 17} -10"/>`).join('')}</g>`;
          if (e === 2) return `<g fill="${claro}" fill-opacity=".75">${Array.from({ length: 140 }, (_, i) => `<circle cx="${(i % 14) * 14 + (Math.floor(i / 14) % 2 ? 7 : 0)}" cy="${Math.floor(i / 14) * 14 + 6}" r="1.9"/>`).join('')}</g>`;
          if (e === 3) return `<path d="${F}" transform="translate(100 84) scale(1.2) translate(-100 -84)" fill="none" stroke="${claro}" stroke-opacity=".9" stroke-width="2.2" stroke-dasharray="1 5" stroke-linecap="round"/>`
            + `<g fill="${claro}" fill-opacity=".85">${Array.from({ length: 11 }, (_, i) => `<path d="M${22 + i * 16} 184l5 -6l5 6l-5 6z"/>`).join('')}</g>` + tr('M14 176Q100 168 186 176', claro, 2, .7);
          return '';
        };
        /* o = { sil: silhueta, ye/yc: arco da linha da testa, det: dobras, antes/depois: camadas extras, semContorno } */
        const lenco = (c, o) => {
          const F = FACES[CTX.fi], k = 'nwl' + (++nwId), rx = o.rx ?? 40, ry = r1(84 - (o.ye + o.yc) / 2);   // linha da testa = arco de elipse (acompanha a curva da cabeça)
          const base = `<path d="${o.sil}" fill="${c}"/>${o.det ? o.det(c) : ''}${padraoLenco(c, F)}`;
          const baseLados = base + `<path d="${F}" transform="translate(0 7)" fill="${dk(c, .4)}" fill-opacity=".38"/>`;   // sombra do queixo (só abaixo da testa; acompanha o formato)
          return `<defs><clipPath id="${k}s"><path clip-rule="evenodd" d="M0 0H200V200H0ZM${F.slice(1)}"/></clipPath>`
            + `<clipPath id="${k}o"><path d="${o.sil}"/></clipPath>`
            + `<clipPath id="${k}t"><path d="M0 0H200V84H${100 + rx}A${rx} ${ry} 0 0 0 ${100 - rx} 84H0Z"/></clipPath>`
            + `<clipPath id="${k}u"><path d="M0 84H${100 - rx}A${rx} ${ry} 0 0 1 ${100 + rx} 84H200V200H0Z"/></clipPath></defs>`
            + (o.antes ? o.antes(c) : '')
            + `<g clip-path="url(#${k}s)"><g clip-path="url(#${k}o)">${baseLados}</g></g>`
            + (o.semContorno ? '' : `<g clip-path="url(#${k}u)"><path d="${F}" fill="none" stroke="${dk(c, .4)}" stroke-opacity=".5" stroke-width="1.6"/></g>`)
            + `<g clip-path="url(#${k}t)"><g clip-path="url(#${k}o)">${base}</g></g>`
            + (o.depois ? o.depois(c) : '');
        };
        const SIL_HIJAB = 'M54 100C50 52 70 26 100 26C130 26 150 52 146 100C148 122 158 140 166 160L174 200H26L34 160C42 140 52 122 54 100Z';
        const detHijab = c => `<path d="M26 176Q100 152 174 176V200H26Z" fill="${dk(c, .3)}" fill-opacity=".28"/>` + brilho(c, 'M66 52C72 36 88 30 108 30', 5)
          + tr('M138 66C130 98 116 126 92 152', dk(c, .35), 2.4, .55) + tr('M144 72C138 104 126 130 102 158', lt(c, .4), 3.2, .4)
          + tr('M58 128C56 146 50 164 44 184', dk(c, .3), 2.2, .45) + tr('M142 128C144 146 150 164 156 184', dk(c, .3), 2.2, .45);
        const SIL_AFEGAO = 'M48 104C42 46 68 22 100 22C132 22 158 46 152 104C158 128 172 156 180 200H20C28 156 42 128 48 104Z';
        const SIL_CHADOR = 'M50 104C46 46 70 22 100 22C130 22 154 46 150 104C156 132 172 158 182 200H18C28 158 44 132 50 104Z';
        const SIL_NO = 'M52 94C48 46 70 24 100 24C130 24 152 46 148 94C140 82 124 74 100 74C76 74 60 82 52 94Z';
        const SIL_TURB = 'M54 96C48 44 72 22 100 22C128 22 152 44 146 96C140 80 124 70 100 70C76 70 60 80 54 96Z';
        const bordaSil = (c, sil) => `<path d="${sil}" fill="none" stroke="${lt(c, .5)}" stroke-width="9" stroke-opacity=".5"/><path d="${sil}" fill="none" stroke="${dk(c, .35)}" stroke-width="1.6" stroke-opacity=".6" stroke-dasharray="4 3" transform="translate(100 112) scale(.95) translate(-100 -112)"/>`;
      
        /* 10 hijab */
        CABELOS[10] = { back: () => '', front: c => lenco(c, { sil: SIL_HIJAB, ye: 66, yc: 46, det: detHijab }) };
        /* 11 lenço amarrado atrás (turbante leve) */
        CABELOS[11] = {
          back: () => '',
          front: c => lenco(c, {
            sil: SIL_TURB, ye: 60, yc: 44, semContorno: true,
            det: k => brilho(k, 'M64 56C72 38 90 30 112 30', 5) + tr('M58 76C84 56 118 50 144 62', dk(k, .35), 2.4, .55) + tr('M56 62C84 44 120 40 144 50', dk(k, .35), 2.2, .45) + tr('M60 84C84 66 116 64 142 74', lt(k, .4), 3, .4),
            depois: k => `<g transform="translate(138 60) rotate(24)"><path d="M0 0L16 -9L14 10Z" fill="${dk(k, .1)}" stroke="${dk(k, .35)}" stroke-opacity=".5" stroke-width="1.2" stroke-linejoin="round"/><path d="M0 0L14 14L-4 16Z" fill="${dk(k, .2)}" stroke="${dk(k, .35)}" stroke-opacity=".5" stroke-width="1.2" stroke-linejoin="round"/><circle r="5.5" fill="${k}" stroke="${dk(k, .35)}" stroke-opacity=".5" stroke-width="1.2"/></g>`
          })
        };
        /* ---- novos lenços (51-55) ---- */
        CABELOS[51] = {   // hijab com touca por baixo (duas camadas)
          back: () => '',
          front: c => lenco(c, { sil: SIL_HIJAB, ye: 66, yc: 46, det: detHijab, antes: k => `<path d="M60 84A40 28 0 0 1 140 84V94A40 28 0 0 0 60 94Z" fill="${contraste(k)}"/><path d="M60 94A40 28 0 0 1 140 94" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.4"/>` })
        };
        CABELOS[52] = {   // hijab drapeado de lado, com a ponta caindo sobre o ombro
          back: () => '',
          front: c => lenco(c, {
            sil: SIL_HIJAB, ye: 66, yc: 46, det: detHijab,
            depois: k => `<path d="M140 104C158 118 168 148 152 194L112 200L126 162C132 142 136 122 138 106Z" fill="${k}" stroke="${dk(k, .35)}" stroke-opacity=".45" stroke-width="1.4" stroke-linejoin="round"/>`
              + tr('M142 120C150 140 148 164 136 188', dk(k, .35), 2.2, .5) + tr('M148 130C156 148 154 170 146 188', lt(k, .4), 2.6, .4)
              + `<circle cx="141" cy="116" r="4" fill="#fde047" stroke="#b45309" stroke-width="1.2"/>`
          })
        };
        CABELOS[53] = {   // lenço afegão: largo, solto, franja à mostra e borda bordada
          back: () => '',
          front: c => lenco(c, {
            sil: SIL_AFEGAO, ye: 58, yc: 40, rx: 42,
            antes: () => `<path d="M58 84A42 35 0 0 1 142 84C134 74 122 66 100 66C78 66 66 74 58 84Z" fill="#3b2a24"/><path d="M72 62C84 56 98 55 112 57" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2.4" stroke-linecap="round"/>`,
            det: k => bordaSil(k, SIL_AFEGAO) + `<path d="M20 178Q100 156 180 178V200H20Z" fill="${dk(k, .3)}" fill-opacity=".25"/>` + brilho(k, 'M62 50C70 34 88 28 108 28', 5)
              + tr('M60 120C56 150 46 172 36 194', dk(k, .3), 2.2, .45) + tr('M140 120C144 150 154 172 164 194', dk(k, .3), 2.2, .45) + tr('M132 66C124 100 112 130 90 158', dk(k, .35), 2.2, .5)
          })
        };
        CABELOS[54] = {   // chador / xale com bordado simples
          back: () => '',
          front: c => lenco(c, {
            sil: SIL_CHADOR, ye: 66, yc: 46,
            det: k => bordaSil(k, SIL_CHADOR) + `<path d="${FACES[CTX.fi]}" transform="translate(100 84) scale(1.22) translate(-100 -84)" fill="none" stroke="${lt(k, .55)}" stroke-width="2" stroke-dasharray="1 4.5" stroke-linecap="round"/>`
              + `<g fill="${lt(k, .55)}" fill-opacity=".9">${Array.from({ length: 13 }, (_, i) => `<path d="M${14 + i * 14} 188l4.5 -5.5l4.5 5.5l-4.5 5.5z"/>`).join('')}</g>`
              + `<path d="M18 172Q100 150 182 172V200H18Z" fill="${dk(k, .3)}" fill-opacity=".25"/>` + brilho(k, 'M66 52C72 36 88 30 108 30', 5)
              + tr('M140 70C132 104 118 134 94 162', dk(k, .35), 2.6, .55) + tr('M60 126C56 152 46 174 34 196', dk(k, .3), 2.2, .45) + tr('M140 126C144 152 154 174 166 196', dk(k, .3), 2.2, .45)
          })
        };
        CABELOS[55] = {   // lenço de cabeça com nó no alto
          back: () => '',
          front: c => lenco(c, {
            sil: SIL_NO, ye: 62, yc: 46, semContorno: true,
            det: k => brilho(k, 'M66 52C72 38 88 30 108 30', 5) + tr('M58 80C84 62 118 58 144 70', dk(k, .35), 2.2, .5),
            depois: k => `<g transform="translate(80 32) rotate(-26)"><ellipse cx="-10" rx="11" ry="6.5" fill="${k}" stroke="${dk(k, .35)}" stroke-opacity=".5" stroke-width="1.2"/><ellipse cx="10" rx="11" ry="6.5" fill="${k}" stroke="${dk(k, .35)}" stroke-opacity=".5" stroke-width="1.2"/><circle r="5.2" fill="${dk(k, .12)}" stroke="${dk(k, .35)}" stroke-opacity=".5" stroke-width="1.2"/></g>`
          })
        };
      
        /* ---------- cachos revisados: silhueta de 5 a 12 gomos, bem perto da cabeça ---------- */
        CABELOS[3] = { back: c => cachoMassa(c, 100, 72, 43, 46, 10), front: c => franjaGomos(c, { W: 38 }) };
        CABELOS[6] = { back: c => cachoMassa(c, 100, 73, 34, 41, 8) + par(ringlet(c, 49, 100, 66, 1, 4, 12)), front: c => franjaGomos(c, { W: 36 }) + par(ringlet(c, 58, 96, 46, 1, 3, 10)) };
        CABELOS[18] = { back: c => cachoMassa(c, 100, 69, 32, 36, 7), front: c => franjaGomos(c, { W: 33, n: 4 }) };
        CABELOS[27] = { back: c => cachoMassa(c, 100, 66, 29, 31, 7), front: c => franjaGomos(c, { top: 46, hy: 60, W: 30, n: 4, ys: 86 }) };
        CABELOS[31] = { back: () => '', front: c => pintar(c, FADE_P, null, .55) + franjaGomos(c, { top: 30, hy: 60, W: 34, n: 4 }) };
        CABELOS[38] = { back: c => cachoMassa(c, 100, 73, 35, 42, 8) + par(ringlet(c, 48, 98, 84, 1, 4, 13)), front: c => par(ringlet(c, 56, 96, 66, 1, 3.5, 12)) + franjaGomos(c, { W: 37 }) };
        CABELOS[39] = { back: c => cachoMassa(c, 100, 72, 41, 45, 9), front: c => franjaGomos(c, { W: 38, n: 6 }) };
        CABELOS[40] = { back: c => cachoMassa(c, 100, 78, 35, 45, 8), front: c => franjaGomos(c, { W: 36 }) };
        CABELOS[41] = {
          back: c => pintar(c, M_CAP, massa) + par(cachoMassa(c, 60, 35, 13, 12, 6)),
          front: c => pintar(c, F_ARCO, detArco) + par(`<rect x="50" y="42" width="22" height="6" rx="3" fill="#ec4899" transform="rotate(-20 61 45)"/>`)
        };
        CABELOS[42] = { back: c => cachoMassa(c, 100, 80, 36, 46, 8), front: c => franjaGomos(c, { W: 36 }) };
        CABELOS[43] = { back: c => cachoMassa(c, 100, 73, 34, 41, 8) + ringlet(c, 48, 100, 84, 1, 4, 13), front: c => franjaGomos(c, { W: 37 }) + ringlet(c, 57, 88, 44, 1, 3, 11) };
        CABELOS[44] = {
          back: c => pintar(c, M_CAP, massa) + cachoMassa(c, 152, 56, 12, 13, 6) + ringlet(c, 160, 70, 80, -1, 4, 13),
          front: c => pintar(c, F_ARCO, detArco) + `<rect x="136" y="40" width="16" height="7" rx="3.5" fill="#ec4899" transform="rotate(-35 144 43)"/>`
        };
        CABELOS[45] = { back: c => cachoMassa(c, 100, 72, 40, 44, 11, { cada: 1 }), front: c => franjaGomos(c, { W: 38, n: 6 }) };
        CABELOS[46] = {
          back: c => pintar(c, M_CAP, massa) + par(cachoMassa(c, 44, 106, 10, 11, 6) + ringlet(c, 42, 116, 36, 1, 3, 11)),
          front: c => pintar(c, F_ARCO, detArco) + par(`<circle cx="52" cy="88" r="6" fill="#ec4899"/>`)
        };
        CABELOS[48] = { back: c => cachoMassa(c, 100, 26, 13, 11, 6), front: c => pintar(c, cap(26, 60, 90), detTopo) + `<rect x="82" y="36" width="36" height="7" rx="3.5" fill="#ec4899"/>` };
      
        /* ---------- 12 estilos novos (56-67) ---------- */
        CABELOS.push(
          /* 56 ondulado médio */
          {
            back: c => pintar(c, M_MED, k => massa(k) + fio(k, 'M54 106C48 120 58 132 52 148', 2.2) + fio(k, 'M146 106C152 120 142 132 148 148', 2.2) + fio(k, 'M60 122C54 134 64 144 58 156', 2) + fio(k, 'M140 122C146 134 136 144 142 156', 2)),
            front: c => pintar(c, F_MEIO_FULL, k => detMeio(k) + fio(k, 'M66 70C60 78 62 86 58 92', 2) + fio(k, 'M134 70C140 78 138 86 142 92', 2))
          },
          /* 57 cachos definidos */
          { back: c => cachoMassa(c, 100, 74, 34, 43, 8) + par(ringlet(c, 47, 102, 58, 1, 3.5, 12)), front: c => franjaGomos(c, { W: 36, n: 4 }) },
          /* 58 crespo baixinho */
          { back: c => cachoMassa(c, 100, 63, 32, 30, 7), front: c => franjaGomos(c, { top: 34, hy: 60, W: 32, n: 4, ys: 84 }) },
          /* 59 trança lateral */
          {
            back: c => pintar(c, M_CAP, massa),
            front: c => pintar(c, F_LADO, detLado) + trancaCurva(c, 140, 98, 8, 84, 11, 6)
          },
          /* 60 tranças de raiz */
          {
            back: () => '',
            front: c => pintar(c, cap(32, 62, 90), k => ['M70 64C66 52 66 42 70 32', 'M84 60C82 48 82 38 84 30', 'M100 58V28', 'M116 60C118 48 118 38 116 30', 'M130 64C134 52 134 42 130 32'].map(d => tr(d, dk(k, .4), 3, .55) + tr(d, lt(k, .3), 1, .5)).join('') + brilho(k, 'M72 44C82 36 98 34 114 36', 4))
          },
          /* 61 trança coroa */
          {
            back: () => '',
            front: c => pintar(c, cap(34, 64, 90), detTopo)
              + `<path d="M58 84C50 44 76 26 100 26C124 26 150 44 142 84" fill="none" stroke="${dk(c, .3)}" stroke-width="13" stroke-linecap="round"/><path d="M58 84C50 44 76 26 100 26C124 26 150 44 142 84" fill="none" stroke="${c}" stroke-width="10.5" stroke-linecap="round"/><path d="M58 84C50 44 76 26 100 26C124 26 150 44 142 84" fill="none" stroke="${dk(c, .3)}" stroke-opacity=".6" stroke-width="10" stroke-dasharray="2 6" stroke-linecap="round"/>` + brilho(c, 'M66 56C72 40 88 31 106 30', 3)
          },
          /* 62 coque baixo (de lado) */
          {
            back: c => bun(c, 148, 120, 14) + pintar(c, M_CAP, massa),
            front: c => pintar(c, F_MEIO_FULL, detMeio)
          },
          /* 63 pixie */
          {
            back: () => '',
            front: c => pintar(c, 'M52 90C44 44 70 24 102 24C134 24 156 44 148 90Q142 84 138 76L130 84L122 70L112 80L102 66L92 80L82 70L74 82L66 74Q60 84 52 90Z', k => brilho(k, 'M66 46C78 34 100 29 122 34', 5) + fio(k, 'M100 28C98 40 94 52 88 62', 2) + fio(k, 'M118 32C120 42 118 52 112 60', 2))
          },
          /* 64 chanel com franja curta */
          {
            back: c => pintar(c, M_BOB, k => massa(k) + fio(k, 'M52 108C50 122 52 132 56 140', 2.2) + fio(k, 'M148 108C150 122 148 132 144 140', 2.2)),
            front: c => pintar(c, 'M50 96C42 40 70 20 102 20C134 20 158 40 150 96H140V66Q100 56 60 66V96Z', k => brilho(k, 'M66 44C80 32 104 28 126 34', 5) + [78, 90, 102, 114, 126].map(x => fio(k, `M${x} 34C${x - 3} 44 ${x - 2} 54 ${x - 4} 64`, 1.8)).join(''))
          },
          /* 65 wolf cut */
          {
            back: c => pintar(c, 'M50 96C44 40 70 22 102 22C134 22 158 40 152 96L158 126L144 118L148 144L130 126L124 148L110 128L100 150L90 128L76 148L70 126L52 144L56 118L42 126Z', massa),
            front: c => pintar(c, cap(26, 62, 92), detTopo)
              + pintar(c, 'M58 74C50 42 74 24 104 24C136 24 152 44 142 74L134 66L126 76L116 60L106 74L96 58L86 74L76 62L68 76Z', k => brilho(k, 'M68 46C80 34 102 28 124 34', 5))
          },
          /* 66 puff alto */
          {
            back: c => cachoMassa(c, 100, 26, 22, 18, 7),
            front: c => pintar(c, cap(34, 60, 90), detTopo) + `<rect x="84" y="38" width="32" height="7" rx="3.5" fill="#ec4899"/>`
          },
          /* 67 meio preso */
          {
            back: c => bun(c, 100, 20, 12) + pintar(c, M_LONGO, k => massa(k) + detLiso(k, 168)),
            front: c => pintar(c, F_MEIO_FULL, detMeio) + `<rect x="88" y="30" width="24" height="6" rx="3" fill="#ec4899"/>`
          }
        );
      
      
      
      
        /* ---------- v3: cachos caídos agrupados, chiquinhas, tranças e dreads que NASCEM do cabelo ---------- */
        /* cacho caído: 3 cordões de gomos de tamanhos diferentes, afinando na ponta, saindo de uma origem (ox,oy) */
        const cachoCaida = (c, ox, oy, len, dir = 1) => {
          const corda = (x, y, L, r0, desl) => Array.from({ length: 5 }, (_, i) => { const t = i / 4; return [r1(x + dir * (Math.sin(t * 2.6) * 4 + t * desl)), r1(y + t * L), r1(r0 * (1 - .36 * t))]; });
          return cachosNuvem(c, [...corda(ox - dir * 3, oy + 6, len * .5, 7, 2), ...corda(ox + dir * 9, oy + 2, len * .78, 9.5, 6), ...corda(ox, oy, len, 11, 3)]);
        };
        /* mantém a assinatura antiga: a origem é puxada para dentro da massa do cabelo e o cacho cai para fora */
        const ringlet = (c, x, y, len) => { const lado = x < 100 ? -1 : 1; return cachoCaida(c, r1(100 + lado * Math.abs(100 - x) * .78), y - 10, len * .9, lado); };
      
        /* chiquinhas: o cabelo é repartido, sobe esticado das laterais até o elástico (na têmpora) e cai em mechas */
        const puxadoC = c => pintar(c, frenteMeio({ W: 47, s: 86, hl: 54 }), detMeio);
        const elastico = () => par(`<circle cx="52" cy="85" r="6.4" fill="#ec4899"/><path d="M48.5 82.5Q52 86 48.5 89" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>`);
        CABELOS[5] = {
          back: c => pintar(c, M_CAP, massa) + par(pintar(c, folha(52, 85, 36, 156, 15, -7), k => brilho(k, 'M46 100C40 116 38 130 40 142', 3)) + pintar(c, folha(56, 87, 54, 150, 11, 3))),
          front: c => puxadoC(c) + elastico()
        };
        CABELOS[46] = {
          back: c => pintar(c, M_CAP, massa) + par(cachoCaida(c, 50, 88, 62, -1)),
          front: c => puxadoC(c) + elastico()
        };
        /* tranças: nascem atrás da orelha/têmpora (a raiz fica escondida pelo cabelo) e descem sobre o ombro */
        CABELOS[7] = {
          back: c => pintar(c, M_CAP, massa),
          front: c => par(trancaOrigem(c, 62, 92, 50, 178, 11, -8)) + pintar(c, F_MEIO_FULL, detMeio)
        };
        CABELOS[49] = {
          back: c => pintar(c, M_CAP, massa),
          front: c => par(trancaOrigem(c, 56, 90, 40, 174, 8, -8) + trancaOrigem(c, 62, 92, 52, 184, 8, -5) + trancaOrigem(c, 66, 92, 66, 188, 8, 2)) + pintar(c, F_MEIO_FULL, k => detMeio(k) + [78, 90, 110, 122].map(x => fio(k, `M${x} 28C${x - 2} 38 ${x - 4} 46 ${x - 6} 54`, 1.6)).join(''))
        };
        CABELOS[59] = {
          back: c => pintar(c, M_CAP, massa),
          front: c => trancaOrigem(c, 138, 90, 150, 174, 12, 9) + pintar(c, F_LADO, detLado)
        };
        CABELOS[60] = {   // tranças de raiz: fileiras que saem da linha da testa e sobem para a coroa
          back: () => '',
          front: c => pintar(c, cap(32, 62, 90), k => detTopo(k) + [-2, -1, 0, 1, 2].map(i => {
            const x0 = 100 + i * 13, y0 = 64 - Math.abs(i) * 2, x1 = 100 + i * 9, y1 = 32 + Math.abs(i) * 3, cx = (x0 + x1) / 2 + i * 3, cy = (y0 + y1) / 2;
            const pts = Array.from({ length: 8 }, (_, j) => { const t = j / 7, u = 1 - t; return [r1(u * u * x0 + 2 * u * t * cx + t * t * x1), r1(u * u * y0 + 2 * u * t * cy + t * t * y1)]; });
            return trancaPontos(k, pts, 5.5, dk(k, .2));
          }).join(''))
        };
        CABELOS[61] = {   // trança coroa: trança que contorna a cabeça e sai da risca
          back: () => '',
          front: c => pintar(c, cap(34, 64, 90), detTopo) + trancaPontos(c, Array.from({ length: 13 }, (_, j) => { const a = (196 + j * 12) * Math.PI / 180; return [r1(100 + 41 * Math.cos(a)), r1(68 + 40 * Math.sin(a))]; }), 11, dk(c, .15))
        };
        /* dreads: mechas grossas que nascem do couro cabeludo e afinam */
        CABELOS[8] = {
          back: c => pintar(c, M_CAP, massa) + par(loc(c, 58, 88, 44, 150, 9, -6) + loc(c, 63, 92, 56, 160, 9, 3)),
          front: c => par(loc(c, 62, 90, 52, 170, 10, -5) + loc(c, 66, 92, 64, 176, 9, 3)) + pintar(c, F_LADO, detLado)
        };
        CABELOS[50] = {
          back: c => pintar(c, M_CAP, massa) + par(loc(c, 56, 86, 40, 168, 9, -8) + loc(c, 61, 90, 50, 176, 9, -3) + loc(c, 65, 92, 60, 182, 9, 3)),
          front: c => par(loc(c, 60, 90, 48, 188, 10, -7) + loc(c, 66, 92, 62, 194, 9, 3)) + pintar(c, F_LADO, detLado)
        };
      
        const heart = x => `<path d="M${x} 100C${x - 14} 91 ${x - 12} 80 ${x - 5} 80C${x - 2} 80 ${x} 82 ${x} 84C${x} 82 ${x + 2} 80 ${x + 5} 80C${x + 12} 80 ${x + 14} 91 ${x} 100Z"/>`;
        const gatinho = '<path d="M69 84C69 80 74 80 80 82L96 85C96 96 90 101 82 101C73 101 69 95 69 84Z"/>';
        const aviador = '<path d="M68 82H98V92C98 100 92 104 84 104C74 104 68 98 68 82Z"/>';
        const OCULOS = [
          '',
          `<g fill="#fff" fill-opacity=".18" stroke="#1e3a8a" stroke-width="4"><circle cx="84" cy="90" r="13"/><circle cx="116" cy="90" r="13"/></g><path d="M97 90H103" stroke="#1e3a8a" stroke-width="4"/>`,
          `<g fill="#fff" fill-opacity=".18" stroke="#1e3a8a" stroke-width="4"><rect x="71" y="79" width="26" height="22" rx="5"/><rect x="103" y="79" width="26" height="22" rx="5"/></g><path d="M97 88H103" stroke="#1e3a8a" stroke-width="4"/>`,
          `<g fill="#111827" stroke="#111827" stroke-width="3"><rect x="70" y="80" width="27" height="19" rx="8"/><rect x="103" y="80" width="27" height="19" rx="8"/></g><path d="M97 86H103" stroke="#111827" stroke-width="4"/>`,
          `<g fill="#0ea5e9" fill-opacity=".8" stroke="#0f172a" stroke-width="4"><circle cx="84" cy="90" r="13"/><circle cx="116" cy="90" r="13"/></g><path d="M97 90H103M71 88L62 84M129 88L138 84" stroke="#0f172a" stroke-width="4" stroke-linecap="round"/><path d="M76 84Q80 82 84 84" stroke="#fff" stroke-opacity=".6" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
          `<g fill="#ec4899" fill-opacity=".85" stroke="#9d174d" stroke-width="3" stroke-linejoin="round">${heart(84)}${heart(116)}</g><path d="M97 86H103" stroke="#9d174d" stroke-width="3"/>`,
          /* novos */
          `<g fill="#fff" fill-opacity=".18" stroke="#be185d" stroke-width="3.5" stroke-linejoin="round">${gatinho}<g transform="translate(200 0) scale(-1 1)">${gatinho}</g></g><path d="M96 88H104" stroke="#be185d" stroke-width="3.5"/>`,
          `<g fill="#94a3b8" fill-opacity=".55" stroke="#a16207" stroke-width="3" stroke-linejoin="round">${aviador}<g transform="translate(200 0) scale(-1 1)">${aviador}</g></g><path d="M98 85Q100 82 102 85" fill="none" stroke="#a16207" stroke-width="3"/>`,
          `<g fill="#fff" fill-opacity=".18" stroke="#7c3aed" stroke-width="3.5" stroke-linejoin="round"><polygon points="84,77 96,83 96,97 84,103 72,97 72,83"/><polygon points="116,77 128,83 128,97 116,103 104,97 104,83"/></g><path d="M96 88H104" stroke="#7c3aed" stroke-width="3.5"/>`
        ];
      
        /* Acessórios cartoon. Os de cabeça que cobrem o cabelo (boné, chapéu de palha, gorro, boina, bucket)
           "escondem" o cabelo que passaria por cima deles (veja CHAPEUS / nwSemChapeu em svgAvatar).
           Índices 0-14 mantêm a ordem; 15-19 são novos. */
        const ctr = 'stroke="#000" stroke-opacity=".2" stroke-width="1.8" stroke-linejoin="round"';
        const notaMini = (cor, k = 1) => `<g transform="scale(${k})"><ellipse cx="-2" cy="7" rx="4.6" ry="3.4" fill="${cor}" transform="rotate(-20 -2 7)"/><rect x="1.2" y="-8" width="2" height="15" fill="${cor}"/><path d="M3 -8q7 2 5 9q-2-5-5-5z" fill="${cor}"/></g>`;
        const CHAPEUS = [2, 5, 12, 15, 16];
        const FONE = `<path d="M60 92C56 18 144 18 140 92" fill="none" stroke="#1f2937" stroke-width="7" stroke-linecap="round"/><rect x="52" y="80" width="18" height="34" rx="8" fill="#003399"/><rect x="130" y="80" width="18" height="34" rx="8" fill="#003399"/><rect x="56" y="85" width="6" height="24" rx="3" fill="#38bdf8"/><rect x="138" y="85" width="6" height="24" rx="3" fill="#38bdf8"/>`;
        const ACESS = [
          '',
          /* 1 fone de música */
          FONE,
          /* 2 boné com notinha */
          `<path d="M62 67C58 20 142 20 138 67C120 62 80 62 62 67Z" fill="#ef4444" ${ctr}/><path d="M100 24V63M82 28C78 40 76 52 78 63M118 28C122 40 124 52 122 63" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="1.6"/><circle cx="100" cy="25" r="4.5" fill="#b91c1c"/><g transform="translate(100 46)">${notaMini('#fff', .7)}</g><path d="M50 68C70 58 130 58 150 68C146 72 54 72 50 68Z" fill="#b91c1c" ${ctr}/><path d="M60 65C78 60 122 60 140 65" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`,
          /* 3 laço */
          `<g transform="translate(72 34) rotate(-12) scale(1.1)"><path d="M-3 4L-10 17L-4.5 14.5L-1.5 19L1 5Z" fill="#be185d" ${ctr}/><path d="M3 4L10 17L4.5 14.5L1.5 19L-1 5Z" fill="#be185d" ${ctr}/><path d="M-3 0C-7 -11 -19 -14 -23 -8C-27 -3 -26 4 -23 8C-19 13 -8 11 -3 0Z" fill="#ec4899" ${ctr}/><path d="M3 0C7 -11 19 -14 23 -8C27 -3 26 4 23 8C19 13 8 11 3 0Z" fill="#ec4899" ${ctr}/><path d="M-5 0C-10 -4 -15 -4 -19 -2M5 0C10 -4 15 -4 19 -2" fill="none" stroke="#be185d" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/><path d="M-19 -8Q-13 -10 -8 -6M19 -8Q13 -10 8 -6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><ellipse rx="5" ry="6.5" fill="#db2777" ${ctr}/><path d="M-1.6 -3.2Q-.6 -4.4 1 -4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/></g>`,
          /* 4 florzinha */
          `<g transform="translate(124 46)" fill="#fb7185"><circle cy="-8" r="6.5"/><circle cx="7.6" cy="-2.5" r="6.5"/><circle cx="4.7" cy="6.5" r="6.5"/><circle cx="-4.7" cy="6.5" r="6.5"/><circle cx="-7.6" cy="-2.5" r="6.5"/><circle r="5" fill="#fde047"/></g>`,
          /* 5 chapéu de palha */
          `<ellipse cx="100" cy="58" rx="62" ry="11" fill="#e9c46a" ${ctr}/><path d="M68 58C64 16 136 16 132 58Z" fill="#f4d58d" ${ctr}/><path d="M67 50Q100 58 133 50V57Q100 65 67 57Z" fill="#0ea5e9"/><path d="M48 58Q100 69 152 58M60 63Q100 72 140 63" fill="none" stroke="#b9892f" stroke-opacity=".5" stroke-width="1.5" stroke-linecap="round"/>`,
          /* 6 hibisco */
          `<g transform="translate(70 54) rotate(-15)"><g fill="#ff5d73">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-9" rx="7.5" ry="10" transform="rotate(${a})"/>`).join('')}</g><circle r="4" fill="#fde047"/><path d="M0 0L9 -14" stroke="#fde047" stroke-width="2" stroke-linecap="round"/></g>`,
          /* 7 colar de conchas */
          `<path d="M76 142Q100 174 124 142" fill="none" stroke="#fde68a" stroke-width="5" stroke-dasharray="0.1 8" stroke-linecap="round"/><path d="M100 172L91 160Q100 150 109 160Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="2" stroke-linejoin="round"/><path d="M100 172V158M95 169L96 158M105 169L104 158" stroke="#f472b6" stroke-width="1.2"/>`,
          /* 8 aparelho auditivo */
          `<path d="M57 88C49 92 49 108 59 112" fill="none" stroke="#d4a373" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="108" r="3.5" fill="#64748b"/>`,
          /* 9 brincos de argola */
          `<g fill="none" stroke="#fbbf24" stroke-width="2.6"><circle cx="64" cy="105" r="5.5"/><circle cx="136" cy="105" r="5.5"/></g>`,
          /* 10 bandana */
          `<path d="M60 64C70 48 130 48 140 64V71C130 60 70 60 60 71Z" fill="#ef4444" ${ctr}/><g fill="#fff" fill-opacity=".9"><circle cx="76" cy="60" r="2"/><circle cx="90" cy="55" r="2"/><circle cx="106" cy="55" r="2"/><circle cx="122" cy="58" r="2"/><circle cx="130" cy="64" r="1.6"/></g><path d="M139 62L156 54L153 70Z" fill="#dc2626" ${ctr}/><path d="M139 66L154 72L146 80Z" fill="#b91c1c" ${ctr}/>`,
          /* 11 coroa de flores */
          `<g stroke="#15803d" stroke-width="3" fill="none"><path d="M64 64Q100 40 136 64"/></g>${[[68, 62, '#f472b6'], [82, 52, '#fde047'], [100, 47, '#fb7185'], [118, 52, '#fde047'], [132, 62, '#f472b6']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g fill="${c}">${[0, 72, 144, 216, 288].map(a => `<circle cy="-4" r="3.4" transform="rotate(${a})"/>`).join('')}</g><circle r="2.2" fill="#fff"/></g>`).join('')}`,
          /* 12 gorro com pompom */
          `<path d="M62 62C58 18 142 18 138 62Z" fill="#f97316" ${ctr}/>${[...Array(7)].map((_, k) => `<path d="M${72 + k * 9.4} 52l3.4-3.2l3.4 3.2l-3.4 3.2z" fill="#fff" fill-opacity=".75"/>`).join('')}<path d="M64 44Q100 34 136 44" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><rect x="50" y="56" width="100" height="13" rx="6.5" fill="#ea580c" ${ctr}/><path d="${[...Array(8)].map((_, k) => `M${60 + k * 11.4} 58.5V66.5`).join('')}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6" stroke-linecap="round"/><circle cx="100" cy="26" r="9" fill="#fed7aa" ${ctr}/>`,
          /* 13 headset com microfone */
          FONE + `<path d="M56 112Q58 132 84 128" fill="none" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/><circle cx="87" cy="128" r="4.5" fill="#1f2937"/>`,
          /* 14 concha no cabelo */
          `<g transform="translate(72 54) rotate(-20)"><path d="M0 9L-10 -4Q0 -15 10 -4Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="2" stroke-linejoin="round"/><path d="M0 9V-8M-5 6L-5 -6M5 6L5 -6" stroke="#f472b6" stroke-width="1.2"/></g>`,
          /* ---- novos ---- */
          /* 15 boina */
          `<path d="M46 66C42 36 76 24 104 26C134 28 154 46 154 66C128 70 72 70 46 66Z" fill="#be123c" ${ctr}/><path d="M50 64C76 68 124 68 150 64" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2.6" stroke-linecap="round"/><path d="M90 36C98 31 112 31 120 38" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3.5" stroke-linecap="round"/><rect x="101" y="20" width="7" height="8" rx="3" fill="#9f1239"/>`,
          /* 16 chapéu bucket com notinha */
          `<path d="M64 62L68 28C84 20 116 20 132 28L136 62Z" fill="#38bdf8" ${ctr}/><path d="M64 54H136V62H64Z" fill="#0ea5e9"/><g transform="translate(100 40)">${notaMini('#fff', .8)}</g><path d="M72 36Q100 30 128 36" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/><path d="M46 66C58 56 142 56 154 66C150 72 138 68 100 68C62 68 50 72 46 66Z" fill="#0ea5e9" ${ctr}/>`,
          /* 17 faixa anos 80 */
          `<path d="M58 68C70 46 130 46 142 68" fill="none" stroke="#f472b6" stroke-width="9" stroke-linecap="round"/><path d="M58 68C70 46 130 46 142 68" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6" transform="translate(0 -2.6)"/><path d="M58 68C70 46 130 46 142 68" fill="none" stroke="#fde047" stroke-width="1.6" transform="translate(0 2.6)"/>`,
          /* 18 notinhas voando */
          nota(42, 54, .85, '#ec4899', 1) + nota(160, 46, .9, '#38bdf8', 1) + nota(150, 20, .6, '#fde047', 1) + nota(50, 24, .6, '#a855f7', 1),
          /* 19 orelhas de gato */
          `<path d="M62 62C78 46 122 46 138 62" fill="none" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/><path d="M62 56L60 24L86 42Z" fill="#1f2937" ${ctr}/><path d="M66 50L65 34L78 42Z" fill="#f9a8d4"/><path d="M138 56L140 24L114 42Z" fill="#1f2937" ${ctr}/><path d="M134 50L135 34L122 42Z" fill="#f9a8d4"/>`
        ];
      
        /* ================= ÂNCORAS: pontos de referência de cada cabelo/lenço =================
           topo  = ponto mais alto do cabelo (a haste do fone passa por aqui)
           esq / dir = lugar para flor, laço, hibisco, concha e presilha (lado esquerdo e direito do cabelo)
           coque = ponto onde o coque/rabo se prende (laço no coque); broche = ponto no peito/dobra do lenço
           Cada cabelo só precisa declarar o que muda em relação ao ANC_PADRAO. */
        const ANC_PADRAO = { topo: [100, 24], esq: [74, 40], dir: [126, 40], coque: null, broche: [122, 160] };
        const ANCORAS = {
          3: { topo: [100, 20], esq: [68, 36], dir: [132, 36] },
          4: { coque: [100, 31], topo: [100, 6] },
          15: { coque: [131, 50] },
          16: { coque: [64, 44] },
          30: { coque: [100, 31], topo: [100, 6] },
          36: { coque: [100, 30], topo: [100, 4] },
          39: { topo: [100, 20], esq: [66, 38], dir: [134, 38] },
          41: { coque: [62, 46] },
          44: { coque: [146, 44] },
          45: { topo: [100, 20] },
          48: { coque: [100, 36], topo: [100, 6] },
          62: { coque: [148, 128] },
          66: { topo: [100, 2], coque: [100, 40] },
          67: { coque: [100, 31], topo: [100, 6] }
        };
        [10, 51, 52].forEach(i => { ANCORAS[i] = { topo: [100, 28], esq: [66, 70], dir: [134, 70], broche: [104, 152] }; });
        ANCORAS[53] = { topo: [100, 24], esq: [64, 74], dir: [136, 74], broche: [104, 156] };
        ANCORAS[54] = { topo: [100, 24], esq: [62, 74], dir: [138, 74], broche: [104, 156] };
        [11, 55].forEach(i => { ANCORAS[i] = { topo: [100, 24], esq: [70, 60], dir: [130, 60] }; });
        const ancoraDe = cab => ({ ...ANC_PADRAO, ...(ANCORAS[cab] || {}) });
      
        const sombraContato = (x, y, rx = 9, ry = 4) => `<ellipse cx="${r1(x + 1.5)}" cy="${r1(y + 3)}" rx="${rx}" ry="${ry}" fill="#000" fill-opacity=".14"/>`;
        const LACO_CORPO = `<path d="M-3 4L-10 17L-4.5 14.5L-1.5 19L1 5Z" fill="#be185d" ${ctr}/><path d="M3 4L10 17L4.5 14.5L1.5 19L-1 5Z" fill="#be185d" ${ctr}/><path d="M-3 0C-7 -11 -19 -14 -23 -8C-27 -3 -26 4 -23 8C-19 13 -8 11 -3 0Z" fill="#ec4899" ${ctr}/><path d="M3 0C7 -11 19 -14 23 -8C27 -3 26 4 23 8C19 13 8 11 3 0Z" fill="#ec4899" ${ctr}/><path d="M-5 0C-10 -4 -15 -4 -19 -2M5 0C10 -4 15 -4 19 -2" fill="none" stroke="#be185d" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/><path d="M-19 -8Q-13 -10 -8 -6M19 -8Q13 -10 8 -6" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/><ellipse rx="5" ry="6.5" fill="#db2777" ${ctr}/><path d="M-1.6 -3.2Q-.6 -4.4 1 -4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>`;
      
        /* fone e headset: a haste passa por cima do topo do cabelo e as conchas ficam sobre as orelhas */
        const foneA = a => {
          const ex = CTX.ex, ap = a.topo[1] - 2, cy = r1((ap - 23) / .75), dx = 200 - ex;
          return `<path d="M${ex - 4} 92C${ex - 8} ${cy} ${dx + 8} ${cy} ${dx + 4} 92" fill="none" stroke="#1f2937" stroke-width="7" stroke-linecap="round"/>`
            + `<path d="M${ex + 2} 70C${ex + 4} ${r1(ap + 20)} ${ex + 20} ${r1(ap + 6)} ${r1(100 - 10)} ${r1(ap + 2)}" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>`
            + `<rect x="${ex - 12}" y="80" width="18" height="34" rx="8" fill="#003399"/><rect x="${dx - 6}" y="80" width="18" height="34" rx="8" fill="#003399"/>`
            + `<rect x="${ex - 8}" y="85" width="6" height="24" rx="3" fill="#38bdf8"/><rect x="${dx + 2}" y="85" width="6" height="24" rx="3" fill="#38bdf8"/>`;
        };
        ACESS[1] = a => foneA(a);
        ACESS[3] = a => `${sombraContato(a.esq[0], a.esq[1] + 6, 17, 6)}<g transform="translate(${a.esq[0]} ${a.esq[1]}) rotate(-12) scale(1.1)">${LACO_CORPO}</g>`;
        ACESS[4] = a => `${sombraContato(a.dir[0], a.dir[1] + 4, 12, 5)}<g transform="translate(${a.dir[0]} ${a.dir[1]})" fill="#fb7185"><circle cy="-8" r="6.5"/><circle cx="7.6" cy="-2.5" r="6.5"/><circle cx="4.7" cy="6.5" r="6.5"/><circle cx="-4.7" cy="6.5" r="6.5"/><circle cx="-7.6" cy="-2.5" r="6.5"/><circle r="5" fill="#fde047"/></g>`;
        ACESS[6] = a => `${sombraContato(a.esq[0], a.esq[1] + 5, 12, 5)}<g transform="translate(${a.esq[0]} ${a.esq[1]}) rotate(-15)"><g fill="#ff5d73">${[0, 72, 144, 216, 288].map(r => `<ellipse cy="-9" rx="7.5" ry="10" transform="rotate(${r})"/>`).join('')}</g><circle r="4" fill="#fde047"/><path d="M0 0L9 -14" stroke="#fde047" stroke-width="2" stroke-linecap="round"/></g>`;
        ACESS[13] = a => foneA(a) + `<path d="M${CTX.ex - 8} 112Q${CTX.ex - 6} 132 ${CTX.ex + 20} 128" fill="none" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/><circle cx="${CTX.ex + 23}" cy="128" r="4.5" fill="#1f2937"/>`;
        ACESS[14] = a => `${sombraContato(a.esq[0], a.esq[1] + 4, 11, 4)}<g transform="translate(${a.esq[0]} ${a.esq[1]}) rotate(-20)"><path d="M0 9L-10 -4Q0 -15 10 -4Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="2" stroke-linejoin="round"/><path d="M0 9V-8M-5 6L-5 -6M5 6L5 -6" stroke="#f472b6" stroke-width="1.2"/></g>`;
        /* novos (20-23) */
        ACESS.push(
          /* 20 laço no coque (fica na base do coque ou rabo; sem coque, some) */
          a => a.coque ? `${sombraContato(a.coque[0], a.coque[1] + 3, 13, 5)}<g transform="translate(${a.coque[0]} ${a.coque[1]}) scale(.8)">${LACO_CORPO}</g>` : '',
          /* 21 presilha */
          a => `${sombraContato(a.esq[0], a.esq[1] + 4, 10, 4)}<g transform="translate(${a.esq[0]} ${a.esq[1]}) rotate(-20)"><rect x="-8" y="-5" width="16" height="4.6" rx="2.3" fill="#38bdf8" ${ctr}/><rect x="-8" y="1" width="16" height="4.6" rx="2.3" fill="#fde047" ${ctr}/></g>`,
          /* 22 broche (no lenço ou na roupa) */
          a => `${sombraContato(a.broche[0], a.broche[1] + 2, 8, 3.5)}<circle cx="${a.broche[0]}" cy="${a.broche[1]}" r="6.8" fill="#fde047" stroke="#b45309" stroke-width="1.4"/><circle cx="${a.broche[0]}" cy="${a.broche[1]}" r="3.2" fill="#ec4899"/><circle cx="${a.broche[0] - 1}" cy="${a.broche[1] - 1}" r="1" fill="#fff" fill-opacity=".8"/>`,
          /* 23 brincos de pérola */
          () => [CTX.ex - 1, 201 - CTX.ex].map(x => `<path d="M${x} 104V108" stroke="#cbd5e1" stroke-width="1.6" stroke-linecap="round"/><circle cx="${x}" cy="112" r="3.6" fill="#fff" stroke="#cbd5e1" stroke-width="1.2"/><circle cx="${x - 1}" cy="111" r="1" fill="#e2e8f0"/>`).join('')
        );
      
      
        /* Roupas cartoon: ombros definidos, mangas separadas e estampas retrô/musicais
           (sem aquele corpo de "balão"). Índices 0-11 mantêm a ordem; 12-16 são novos. */
        const BODY = 'M34 200V180C34 165 43 156 62 151L88 141H112L138 151C157 156 166 165 166 180V200Z';
        const CLIP = `<defs><clipPath id="nwCorpo"><path d="${BODY}"/></clipPath></defs>`;
        const mangas = `<path d="M34 200V180C34 165 43 156 62 151C58 166 56 184 56 200Z" fill="#000" fill-opacity=".07"/><path d="M166 200V180C166 165 157 156 138 151C142 166 144 184 144 200Z" fill="#000" fill-opacity=".07"/>`
          + `<path d="M62 151C58 166 56 184 56 200M138 151C142 166 144 184 144 200" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="2" stroke-linecap="round"/>`;
        const corpo = c => `<path d="${BODY}" fill="${c}"/>` + mangas
          + `<path d="M66 155Q76 149 87 146" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/>`;
        /* manga curta: do cotovelo para baixo aparece a pele */
        const curta = (c, p, y = 176) => `<g clip-path="url(#nwCorpo)"><path d="M0 ${y}H57.5V200H0Z" fill="${p}"/><path d="M142.5 ${y}H200V200H142.5Z" fill="${p}"/></g>`
          + `<path d="M33 ${y}H58M142 ${y}H167" stroke="${tom(c, -.22)}" stroke-width="3" stroke-linecap="round"/>`
          + `<path d="M57 ${y + 2}C56 186 56 194 56 200M143 ${y + 2}C144 186 144 194 144 200" fill="none" stroke="#000" stroke-opacity=".13" stroke-width="2"/>`;
        const punhos = (c, k = -.25) => `<path d="M34.5 190H56M144 190H165.5" stroke="${tom(c, k)}" stroke-width="5" stroke-linecap="round"/>`;
        const gola = (c, p) => `<path d="M85 141Q100 160 115 141Z" fill="${p}"/><path d="M85 141Q100 160 115 141" fill="none" stroke="${tom(c, -.22)}" stroke-width="3.5" stroke-linecap="round"/>`;
        const flapes = (cor, y = 153) => `<path d="M87 139L100 163L76 ${y}Z" fill="${cor}" stroke="#000" stroke-opacity=".15" stroke-width="1.5" stroke-linejoin="round"/><path d="M113 139L100 163L124 ${y}Z" fill="${cor}" stroke="#000" stroke-opacity=".15" stroke-width="1.5" stroke-linejoin="round"/>`;
        const flor = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})"><g fill="${col}">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-5" rx="3.6" ry="5" transform="rotate(${a})"/>`).join('')}</g><circle r="2" fill="#fde047"/></g>`;
        const notinha = (cor, k = 1) => `<g transform="scale(${k})"><ellipse cx="-2" cy="7" rx="4.6" ry="3.4" fill="${cor}" transform="rotate(-20 -2 7)"/><rect x="1.2" y="-8" width="2" height="15" fill="${cor}"/><path d="M3 -8q7 2 5 9q-2-5-5-5z" fill="${cor}"/></g>`;
        const ROUPAS = [
          /* 0 camiseta */
          (c, p) => CLIP + corpo(c) + curta(c, p) + gola(c, p),
          /* 1 moletom */
          (c, p) => corpo(c)
            + `<path d="M70 150C66 126 82 118 100 118C118 118 134 126 130 150Q116 164 100 164Q84 164 70 150Z" fill="${tom(c, -.18)}"/>`
            + `<path d="M86 141Q100 160 114 141Q108 128 100 126Q92 128 86 141Z" fill="${p}"/>`
            + `<path d="M93 154V178M107 154V178" stroke="#fff" stroke-opacity=".9" stroke-width="2.6" stroke-linecap="round"/><circle cx="93" cy="180" r="2.4" fill="#fff"/><circle cx="107" cy="180" r="2.4" fill="#fff"/>`
            + `<path d="M64 188Q100 176 136 188V200H64Z" fill="${tom(c, -.12)}" stroke="#000" stroke-opacity=".14" stroke-width="2" stroke-linejoin="round"/>` + punhos(c),
          /* 2 gola alta retrô */
          c => CLIP + corpo(c)
            + `<g clip-path="url(#nwCorpo)"><rect x="0" y="174" width="200" height="11" fill="${tom(c, .4)}" fill-opacity=".75"/>${[...Array(9)].map((_, k) => `<path d="M${40 + k * 15} 179.5l5-4l5 4l-5 4z" fill="${c}"/>`).join('')}</g>`
            + `<path d="M82 128Q82 121 90 121H110Q118 121 118 128V146Q100 153 82 146Z" fill="${tom(c, -.06)}"/><path d="M83 133Q100 139 117 133M83 139.5Q100 146 117 139.5" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/>` + punhos(c),
          /* 3 camisa */
          (c, p) => corpo(c) + `<path d="M88 141L100 164L112 141Z" fill="${p}"/>` + flapes(tom(c, .6))
            + `<path d="M100 163V200" stroke="#000" stroke-opacity=".15" stroke-width="2"/>` + [175, 187, 198].map(y => `<circle cx="100" cy="${y}" r="1.8" fill="#fff" stroke="#000" stroke-opacity=".2"/>`).join('')
            + `<rect x="114" y="172" width="18" height="16" rx="2" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="2"/>` + punhos(c, .45),
          /* 4 camisa havaiana */
          (c, p) => CLIP + corpo(c) + curta(c, p, 174) + flor(72, 170, 1.2, '#fff') + flor(130, 178, 1.2, '#fff') + flor(88, 191, .9, '#fda4af') + flor(114, 168, .9, '#fda4af')
            + `<path d="M80 176q10-6 16 2q-10 6-16-2zM128 194q-10-6-16 2q10 6 16-2z" fill="#16a34a" fill-opacity=".8"/>`
            + `<path d="M88 141L100 164L112 141Z" fill="${p}"/>` + flapes('#fff'),
          /* 5 regata */
          (c, p) => `<path d="${BODY}" fill="${p}"/><path d="M62 151C58 166 56 184 56 200M138 151C142 166 144 184 144 200" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="2"/>`
            + `<path d="M68 152C72 150 78 146 84 141H94Q100 156 106 141H116C122 146 128 150 132 152C134 168 136 184 138 200H62C64 184 66 168 68 152Z" fill="${c}"/>`
            + `<path d="M94 141Q100 156 106 141" fill="none" stroke="${tom(c, -.22)}" stroke-width="3" stroke-linecap="round"/>`
            + `<path d="M72 150Q66 168 64 190M128 150Q134 168 136 190" fill="none" stroke="${tom(c, -.2)}" stroke-width="2" stroke-linecap="round"/>`,
          /* 6 camiseta de música (nota + ondas sonoras) */
          (c, p) => CLIP + corpo(c) + curta(c, p) + gola(c, p)
            + `<g transform="translate(100 181) scale(.9)" fill="#fff" fill-opacity=".95"><ellipse cx="-6" cy="10" rx="6" ry="4.5" transform="rotate(-20 -6 10)"/><ellipse cx="9" cy="7" rx="6" ry="4.5" transform="rotate(-20 9 7)"/><rect x="-1.4" y="-12" width="2.4" height="22"/><rect x="13.4" y="-15" width="2.4" height="22"/><path d="M-1.4 -12L15.8 -15V-10L-1.4 -7Z"/></g>`
            + `<g fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2.2" stroke-linecap="round"><path d="M80 172Q76 180 80 188"/><path d="M73 168Q67 180 73 192"/><path d="M122 172Q126 180 122 188"/><path d="M129 168Q135 180 129 192"/></g>`,
          /* 7 jaqueta jeans com pins */
          (c, p) => corpo(c) + `<path d="M88 141Q100 164 112 141L116 200H84Z" fill="#f8fafc"/><path d="M88 141Q100 158 112 141Z" fill="${p}"/>`
            + `<path d="M84 139L96 174L72 158Z" fill="${tom(c, -.12)}" stroke="#000" stroke-opacity=".2" stroke-width="1.5" stroke-linejoin="round"/><path d="M116 139L104 174L128 158Z" fill="${tom(c, -.12)}" stroke="#000" stroke-opacity=".2" stroke-width="1.5" stroke-linejoin="round"/>`
            + `<path d="M96 174L84 200M104 174L116 200" stroke="#000" stroke-opacity=".28" stroke-width="2"/><path d="M92 176L81 200M108 176L119 200" stroke="#fde68a" stroke-opacity=".7" stroke-width="1.2" stroke-dasharray="3 3"/>`
            + `<g fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2"><rect x="62" y="176" width="18" height="14" rx="3"/><rect x="120" y="176" width="18" height="14" rx="3"/></g>`
            + `<circle cx="121" cy="168" r="5" fill="#ec4899" stroke="#fff" stroke-width="1.2"/><circle cx="72" cy="170" r="4.2" fill="#fde047" stroke="#fff" stroke-width="1.2"/><g transform="translate(72 170)">${notinha('#2a2a3a', .32)}</g>` + punhos(c, -.2),
          /* 8 suéter listrado */
          (c, p) => CLIP + corpo(c) + `<g clip-path="url(#nwCorpo)" fill="#fff" fill-opacity=".42"><rect y="160" width="200" height="5"/><rect y="170" width="200" height="5"/><rect y="180" width="200" height="5"/><rect y="190" width="200" height="5"/></g>`
            + `<path d="M86 141Q100 157 114 141Z" fill="${p}"/><path d="M79 141Q100 164 121 141" fill="none" stroke="${tom(c, -.2)}" stroke-width="6" stroke-linecap="round"/>` + punhos(c),
          /* 9 polo */
          (c, p) => CLIP + corpo(c) + curta(c, p) + `<path d="M89 141L100 157L111 141Z" fill="${p}"/><path d="M86 139L100 158L80 152Z" fill="${tom(c, .5)}" stroke="#000" stroke-opacity=".15" stroke-width="1.5" stroke-linejoin="round"/><path d="M114 139L100 158L120 152Z" fill="${tom(c, .5)}" stroke="#000" stroke-opacity=".15" stroke-width="1.5" stroke-linejoin="round"/>`
            + `<path d="M100 158V178" stroke="#000" stroke-opacity=".18" stroke-width="2"/><circle cx="100" cy="165" r="1.8" fill="#fff"/><circle cx="100" cy="173" r="1.8" fill="#fff"/>`,
          /* 10 camiseta de surf */
          (c, p) => CLIP + corpo(c) + curta(c, p) + gola(c, p) + `<circle cx="100" cy="181" r="14" fill="#fff" fill-opacity=".92"/><path d="M89 183Q94 171 102 173Q110 175 108 182Q104 178 100 181Q96 185 98 189Q91 189 89 183Z" fill="${c}"/><path d="M90 191Q100 186 110 191" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`,
          /* 11 macacão */
          (c, p) => CLIP + corpo('#f8fafc') + curta('#f8fafc', p) + gola('#f8fafc', p)
            + `<g clip-path="url(#nwCorpo)"><rect x="57" y="172" width="86" height="40" fill="${c}"/></g><path d="M80 200V162Q80 156 86 156H114Q120 156 120 162V200Z" fill="${tom(c, .08)}" stroke="#000" stroke-opacity=".15" stroke-width="1.5"/>`
            + `<path d="M84 158L74 146M116 158L126 146" stroke="${c}" stroke-width="9" stroke-linecap="round"/><circle cx="84" cy="161" r="2.6" fill="#fde047"/><circle cx="116" cy="161" r="2.6" fill="#fde047"/><rect x="92" y="170" width="16" height="12" rx="2" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="1.5"/>`,
          /* ---- novas ---- */
          /* 12 jaqueta de banda (estilo college) */
          (c, p) => corpo(c)
            + `<path d="M34 200V180C34 165 43 156 62 151C58 166 56 184 56 200Z" fill="#f8fafc"/><path d="M166 200V180C166 165 157 156 138 151C142 166 144 184 144 200Z" fill="#f8fafc"/>`
            + `<path d="M62 151C58 166 56 184 56 200M138 151C142 166 144 184 144 200" fill="none" stroke="#000" stroke-opacity=".15" stroke-width="2" stroke-linecap="round"/>`
            + `<path d="M34.4 186H56.2M34.2 192H56M143.8 186H165.6M144 192H165.8" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`
            + `<path d="M88 141Q100 157 112 141Z" fill="${p}"/><path d="M82 143Q100 168 118 143" fill="none" stroke="${tom(c, -.25)}" stroke-width="7" stroke-linecap="round"/>`
            + `<path d="M100 162V200" stroke="#fff" stroke-opacity=".85" stroke-width="2"/><path d="M100 162V200" stroke="#000" stroke-opacity=".2" stroke-width="2" stroke-dasharray="2 3"/>`
            + `<circle cx="78" cy="174" r="9" fill="#fde047" stroke="#fff" stroke-width="1.5"/><g transform="translate(78 174)">${notinha(c, .62)}</g>`,
          /* 13 camiseta cassete */
          (c, p) => CLIP + corpo(c) + curta(c, p) + gola(c, p)
            + `<g transform="translate(100 182)"><rect x="-18" y="-11" width="36" height="22" rx="3.5" fill="#f8fafc"/><rect x="-13" y="-8" width="26" height="10" rx="2" fill="#fde047"/><circle cx="-6" cy="-3" r="3.2" fill="#fff" stroke="#2a2a3a" stroke-width="1.4"/><circle cx="6" cy="-3" r="3.2" fill="#fff" stroke="#2a2a3a" stroke-width="1.4"/><path d="M-10 11L-7 4H7L10 11Z" fill="#2a2a3a" fill-opacity=".75"/><circle cx="-4" cy="8" r="1" fill="#fff"/><circle cx="4" cy="8" r="1" fill="#fff"/></g>`,
          /* 14 fones no pescoço */
          (c, p) => CLIP + corpo(c) + curta(c, p) + gola(c, p)
            + `<path d="M86 142C82 148 80 152 79 156M114 142C118 148 120 152 121 156" fill="none" stroke="#1f2937" stroke-width="4" stroke-linecap="round"/>`
            + `<rect x="70" y="154" width="15" height="22" rx="6" fill="#1f2937"/><rect x="73" y="158" width="9" height="14" rx="4.5" fill="#38bdf8"/>`
            + `<rect x="115" y="154" width="15" height="22" rx="6" fill="#1f2937"/><rect x="118" y="158" width="9" height="14" rx="4.5" fill="#38bdf8"/>`,
          /* 15 retrô anos 80 */
          (c, p) => CLIP + corpo(c) + curta(c, p)
            + `<g clip-path="url(#nwCorpo)"><rect x="57" y="162" width="86" height="5" fill="#f472b6"/><rect x="57" y="170" width="86" height="5" fill="#fde047"/><rect x="57" y="178" width="86" height="5" fill="#38bdf8"/></g>`
            + `<path d="M33 176H58M142 176H167" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>`
            + `<path d="M85 141Q100 160 115 141Z" fill="${p}"/><path d="M85 141Q100 160 115 141" fill="none" stroke="#f472b6" stroke-width="4" stroke-linecap="round"/>`,
          /* 16 cardigã com botões */
          (c, p) => corpo(c)
            + `<path d="M88 141Q100 164 112 141Q108 172 108 200H92Q92 172 88 141Z" fill="#f8fafc"/><path d="M89 141Q100 156 111 141Z" fill="${p}"/>`
            + `<path d="M86 141Q92 172 92 200M114 141Q108 172 108 200" fill="none" stroke="${tom(c, -.22)}" stroke-width="6" stroke-linecap="round"/>`
            + [166, 180, 194].map(y => `<circle cx="108" cy="${y}" r="2.4" fill="#fde68a" stroke="#000" stroke-opacity=".25" stroke-width="1"/>`).join('')
            + `<g fill="none" stroke="#000" stroke-opacity=".22" stroke-width="2"><rect x="64" y="178" width="16" height="14" rx="2"/><rect x="120" y="178" width="16" height="14" rx="2"/></g>` + punhos(c)
        ];
      
        const estrela = x => `<path transform="translate(${x} 104)" d="M0 -6L1.8 -1.8L6 0L1.8 1.8L0 6L-1.8 1.8L-6 0L-1.8 -1.8Z" fill="#facc15"/>`;
        const DETALHES = [
          () => '',
          () => `<g fill="#7a4a2a" fill-opacity=".5">${[[72, 100], [78, 106], [84, 101], [116, 101], [122, 106], [128, 100], [100, 98], [94, 100], [106, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>`,
          () => `<g fill="#fff2e6" fill-opacity=".6"><ellipse cx="110" cy="105" rx="10" ry="6" transform="rotate(-20 110 105)"/><ellipse cx="73" cy="80" rx="6" ry="4"/><ellipse cx="128" cy="76" rx="5" ry="8"/><ellipse cx="96" cy="68" rx="7" ry="4"/></g>`,
          () => `<circle cx="121" cy="113" r="2.2" fill="#3b2a24"/>`,
          () => `<g stroke-linecap="round" stroke-width="4" opacity=".9"><path d="M68 100l11-3" stroke="#38bdf8"/><path d="M68 107l11-3" stroke="#f472b6"/><path d="M132 100l-11-3" stroke="#38bdf8"/><path d="M132 107l-11-3" stroke="#f472b6"/></g>`,
          /* novos */
          () => `<g fill="#ff4d6d" fill-opacity=".3"><circle cx="75" cy="104" r="9"/><circle cx="125" cy="104" r="9"/></g>`,
          () => `<path d="M70 108Q67 111 70 114M130 108Q133 111 130 114" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`,
          () => estrela(74) + estrela(126),
          () => `<g>${[[76, 99, '#38bdf8'], [83, 102, '#f472b6'], [90, 100, '#fff'], [124, 99, '#38bdf8'], [117, 102, '#f472b6'], [110, 100, '#fff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${c}"/>`).join('')}</g>`
        ];
      
        // formatos de rosto (0-4 mantêm a ordem; 5-8 são novos)
        const FACES = [
          /* 0 redondo */
          'M63 84C63 56 80 42 100 42C120 42 137 56 137 84C137 112 121 128 100 128C79 128 63 112 63 84Z',
          /* 1 oval */
          'M66 80C66 54 82 42 100 42C118 42 134 54 134 80C134 106 122 130 100 132C78 130 66 106 66 80Z',
          /* 2 quadrado (queixo arredondado) */
          'M63 70C63 52 78 42 100 42C122 42 137 52 137 70V100C137 116 124 129 100 129C76 129 63 116 63 100Z',
          /* 3 coração */
          'M62 72C62 50 80 42 100 42C120 42 138 50 138 72C138 98 120 118 100 132C80 118 62 98 62 72Z',
          /* 4 bochechudo */
          'M61 86C61 56 80 44 100 44C120 44 139 56 139 86C139 110 123 124 100 124C77 124 61 110 61 86Z',
          /* ---- novos ---- */
          /* 5 alongado */
          'M68 76C68 52 82 40 100 40C118 40 132 52 132 76C132 104 122 134 100 136C78 134 68 104 68 76Z',
          /* 6 diamante */
          'M64 80C64 56 82 44 100 44C118 44 136 56 136 80C136 96 126 112 100 132C74 112 64 96 64 80Z',
          /* 7 pera */
          'M68 70C68 52 82 42 100 42C118 42 132 52 132 70C132 88 140 104 130 116C124 126 112 130 100 130C88 130 76 126 70 116C60 104 68 88 68 70Z',
          /* 8 queixo marcado */
          'M64 72C64 52 78 42 100 42C122 42 136 52 136 72V94L128 116Q120 130 100 130Q80 130 72 116L64 94Z'
        ];
      
        /* Encaixe por formato: largura do cabelo, posição das orelhas e largura do pescoço seguem o rosto */
        const FACE_SX = [1.03, .94, 1.03, 1.05, 1.08, .89, .97, .96, 1];
        const EAR_X = [64, 67, 63.5, 64, 62, 69.5, 66, 65.5, 64];
        const NECK_HW = [12, 11, 12, 11, 13, 10, 11, 12, 12];
      
        // ---------- Monta o avatar completo ----------
        function svgAvatar(c, vb = '0 0 200 200') {
          const p = PELES[c.pele], hc = CORES_CABELO[c.corCabelo], rc = CORES_ROUPA[c.corRoupa], H = CABELOS[c.cabelo];
          const a = ancoraDe(c.cabelo);
          /* tabela de compatibilidade: chapéus, bandana, coroa, faixa e orelhas não combinam com lenço (somem);
             laço no coque só existe se o cabelo tem coque/rabo */
          const escondeAc = (LENCOS.has(c.cabelo) && (CHAPEUS.includes(c.acess) || [10, 11, 17, 19].includes(c.acess))) || (c.acess === 20 && !a.coque);
          const ac = escondeAc ? 0 : c.acess;
          const cobre = CHAPEUS.includes(ac);
          const CORTE_CHAPEU = {
            2: 'M0 200V96H34Q40 76 52 70Q100 78 148 70Q160 76 166 96H200V200Z',      // boné
            5: 'M0 200V96H28Q32 70 40 62Q100 82 160 62Q168 70 172 96H200V200Z',      // chapéu de palha
            12: 'M0 200V96H34Q40 76 50 70H150Q160 76 166 96H200V200Z',               // gorro
            15: 'M0 200V96H32Q38 78 48 70Q100 78 152 70Q162 78 168 96H200V200Z',     // boina
            16: 'M0 200V96H30Q36 76 46 68Q100 76 154 68Q164 76 170 96H200V200Z'      // bucket
          };
          const CLIP_CHAPEU = `<defs><clipPath id="nwSemChapeu"><path d="${CORTE_CHAPEU[ac] || CORTE_CHAPEU[2]}"/></clipPath></defs>`;
          const fi = c.formato, sx = FACE_SX[fi] ?? 1, ex = EAR_X[fi] ?? 64, hw = NECK_HW[fi] ?? 12;
          CTX.fi = fi; CTX.estampa = c.estampa | 0; CTX.ex = ex;
          const ajuste = x => sx === 1 ? x : `<g transform="translate(100 0) scale(${sx} 1) translate(-100 0)">${x}</g>`;
          const contornoCab = x => {
            if (!x) return '';
            const id = 'nwo' + (++nwId);
            return `<defs><filter id="${id}" x="0" y="0" width="200" height="200" filterUnits="userSpaceOnUse"><feMorphology in="SourceAlpha" operator="dilate" radius="0.5" result="d"/><feFlood flood-color="${tom(hc, -.28)}" flood-opacity=".75" result="f"/><feComposite in="f" in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#${id})">${x}</g>`;
          };
          const sh = x => cobre ? `<g clip-path="url(#nwSemChapeu)">${contornoCab(ajuste(x))}</g>` : contornoCab(ajuste(x));
          /* pescoço: alarga até o ombro e a sombra do queixo segue o formato do rosto */
          const pescoco = `<defs><clipPath id="nwPescoco"><path d="M${100 - hw} 106V134Q${100 - hw} 142 ${91 - hw} 148H${109 + hw}Q${100 + hw} 142 ${100 + hw} 134V106Z"/></clipPath></defs>`
            + `<path d="M${100 - hw} 106V134Q${100 - hw} 142 ${91 - hw} 148H${109 + hw}Q${100 + hw} 142 ${100 + hw} 134V106Z" fill="${p}"/>`
            + `<g clip-path="url(#nwPescoco)"><path d="${FACES[fi]}" transform="translate(0 9)" fill="#000" fill-opacity=".15"/></g>`;
          const orelha = x => `<circle cx="${x}" cy="94" r="8" fill="${p}"/><circle cx="${x}" cy="94" r="4" fill="#ff5a7a" fill-opacity=".22"/>`;
          return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">`
            + fundoSvg(c.fundo) + (cobre ? CLIP_CHAPEU : '') + sh(H.back(hc, FACES[c.formato]))
            + pescoco
            + ROUPAS[c.roupa](rc, p)
            + orelha(ex) + orelha(200 - ex)
            + `<path d="${FACES[c.formato]}" fill="${p}" stroke="${tom(p, -.1)}" stroke-width="1.2" stroke-linejoin="round"/>`
            + `<ellipse cx="86" cy="58" rx="11" ry="5" fill="#fff" fill-opacity=".13" transform="rotate(-18 86 58)"/>`
            + `<circle cx="76" cy="104" r="6.5" fill="#ff5a7a" fill-opacity=".22"/><circle cx="124" cy="104" r="6.5" fill="#ff5a7a" fill-opacity=".22"/>`
            + DETALHES[c.detalhe]()
            + `<path d="M101 93Q104 100 102 103" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="2.2" stroke-linecap="round"/><path d="M96 104.5Q100 107.5 104 104.5" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2.2" stroke-linecap="round"/>`
            + `<g transform="translate(84 88)">${OLHOS[c.olhos](0)}</g><g transform="translate(116 88)">${OLHOS[c.olhos](1)}</g>`
            + `<g transform="translate(84 73)">${SOBRANCELHAS[c.sobrancelha]}</g><g transform="translate(116 73) scale(-1 1)">${SOBRANCELHAS[c.sobrancelha]}</g>`
            + BARBAS[c.barba](hc, p, FACES[c.formato]) + BOCAS[c.boca] + sh(H.front(hc, FACES[c.formato])) + OCULOS[c.oculos] + (typeof ACESS[ac] === 'function' ? ACESS[ac](a) : ACESS[ac])
            + '</svg>';
        }
      
        // ---------- Nomes (dicas ao passar o mouse e leitores de tela) ----------
        const NOMES = {
          formato: ['Redondo', 'Oval', 'Quadrado', 'Coração', 'Bochechudo', 'Alongado', 'Diamante', 'Pera', 'Queixo marcado'],
          detalhe: ['Nenhum', 'Sardas', 'Vitiligo', 'Sinal', 'Protetor colorido', 'Bochechas coradas', 'Covinhas', 'Estrelinhas', 'Glitter'],
          olhos: ['Clássico', 'Sorridente', 'Estrelinha', 'Bolinha', 'Piscadinha', 'Cílios', 'Chocolate', 'Apaixonado', 'Olhão', 'Arco-íris', 'Sonolento'],
          sobrancelha: ['Fina', 'Grossa', 'Arqueada', 'Sem sobrancelha', 'Surpresa', 'Reta', 'Triste', 'Brava'],
          boca: ['Sorriso', 'Aberta', 'Neutra', 'Cantando', 'Risadinha', 'Sorriso de lado', 'Beijinho', 'Língua de fora', 'Covinhas', 'Gargalhada'],
          cabelo: ['Careca', 'Curto', 'Liso médio', 'Black power', 'Coque', 'Maria-chiquinha', 'Cacheado longo', 'Tranças', 'Dreads', 'Raspado', 'Hijab', 'Lenço amarrado', 'Ondas de surfista',
            'Chanel', 'Longo liso', 'Rabo de cavalo', 'Coques duplos', 'Topete', 'Cachos curtos', 'Franja de lado', 'Moicano', 'Undercut', 'Longo ondulado',
            'Social', 'Degradê', 'Flat top', 'Espetado', 'Crespo curto', 'Rente com risco', 'Para trás', 'Coque masculino', 'Cacheado com fade', 'Franja francesa', 'Mullet', 'Trancinhas rente', 'Bagunçado', 'Longo com coque alto', 'Franja cortininha',
            'Cachos longos', 'Cacheado volumoso', 'Cacheado com franja', 'Dois puffs', 'Bob cacheado', 'Cacheado de lado', 'Rabo cacheado', 'Twist-out', 'Chiquinhas cacheadas',
                  'Ondulado com franja lateral', 'Coque de cachos', 'Box braids', 'Dreads longos',
                  'Hijab com touca', 'Hijab drapeado', 'Lenço afegão', 'Chador', 'Lenço com nó',
                  'Ondulado médio', 'Cachos definidos', 'Crespo baixinho', 'Trança lateral', 'Tranças de raiz', 'Trança coroa', 'Coque baixo', 'Pixie', 'Chanel franja curta', 'Wolf cut', 'Puff alto', 'Meio preso'],
                estampa: ['Liso', 'Listras', 'Pontilhado', 'Bordado'],
          barba: ['Sem barba', 'Bigode', 'Barba rala', 'Barba cheia', 'Cavanhaque', 'Costeletas', 'Barba longa', 'Bigode guidão', 'Barba de contorno', 'Pera', 'Barba grisalha'],
          oculos: ['Sem óculos', 'Redondo', 'Quadrado', 'Escuro', 'Sol azul-mar', 'Sol coração', 'Gatinho', 'Aviador', 'Hexagonal'],
          acess: ['Nenhum', 'Fone de música', 'Boné com notinha', 'Laço', 'Florzinha', 'Chapéu de palha', 'Hibisco', 'Colar de conchas', 'Aparelho auditivo',
            'Brincos de argola', 'Bandana', 'Coroa de flores', 'Gorro com pompom', 'Headset', 'Concha no cabelo',
            'Boina', 'Chapéu bucket', 'Faixa anos 80', 'Notinhas voando', 'Orelhas de gato',
                  'Laço no coque', 'Presilha', 'Broche', 'Brincos de pérola'],
          roupa: ['Camiseta', 'Moletom', 'Gola alta retrô', 'Camisa', 'Camisa havaiana', 'Regata', 'Camiseta de música', 'Jaqueta jeans', 'Suéter listrado', 'Polo', 'Camiseta de surf', 'Macacão', 'Jaqueta de banda', 'Camiseta cassete', 'Fones no pescoço', 'Retrô anos 80', 'Cardigã'],
          fundo: ['Notas roxas', 'Ondas azuis', 'Verde-menta', 'Notas laranja', 'Areia', 'Notas rosa', 'Noite musical', 'Mar profundo', 'Pôr do sol', 'Mar calmo', 'Noite no mar', 'Palmeiras', 'Equalizador', 'Notas coral',
            'Arco-íris', 'Disco de vinil', 'Hora dourada', 'Nuvens', 'Aurora']
        };
      
        // ---------- Estado ----------
        const LIM = {
          pele: PELES.length, formato: FACES.length, detalhe: DETALHES.length, olhos: OLHOS.length, sobrancelha: SOBRANCELHAS.length, boca: BOCAS.length,
          cabelo: CABELOS.length, corCabelo: CORES_CABELO.length, barba: BARBAS.length, oculos: OCULOS.length, acess: ACESS.length,
          roupa: ROUPAS.length, corRoupa: CORES_ROUPA.length, fundo: FUNDOS.length, estampa: 4
        };
        const PADRAO = { pele: 9, formato: 1, detalhe: 0, olhos: 0, sobrancelha: 0, boca: 0, cabelo: 1, corCabelo: 1, barba: 0, oculos: 0, acess: 0, roupa: 0, corRoupa: 0, fundo: 0, estampa: 0 };
      
        let cfg = { ...PADRAO };
        let vazio = true;            // true = a conta ainda não tem avatar montado
        let inicial = null;          // JSON do avatar salvo na conta (null = nenhum)
        let erroCarregar = false;
        let fotoCanvas = null, fotoData = '', abaAtual = 0;
      
        function sanear(salvo) {
          const o = { ...PADRAO };
          Object.keys(LIM).forEach(k => { if (Number.isInteger(salvo[k]) && salvo[k] >= 0 && salvo[k] < LIM[k]) o[k] = salvo[k]; });
          return o;
        }
      
        async function carregarDaConta() {
          ls.removeItem(CHAVE_CFG);                       // apaga o resto do armazenamento local antigo
          if (!token()) return;
          try {
            const r = await fetch(API_BASE + '/perfil/me/avatar', { headers: { Authorization: 'Bearer ' + token() } });
            if (!r.ok) throw new Error();
            const d = await r.json();
            if (d.config && typeof d.config === 'object') {
              cfg = sanear(d.config);
              vazio = false;
              inicial = JSON.stringify(cfg);
            }
          } catch (e) { erroCarregar = true; }
        }
      
        // ---------- Abas: g = [rótulo, chave, tipo, lista|quantidade, enquadramento da miniatura] ----------
        const ABAS = [
          { i: 'smiley', t: 'Pele e rosto', s: 'Pele', g: [['Tom da pele', 'pele', 'cor', PELES], ['Formato do rosto', 'formato', 'peca', FACES.length, '50 30 100 110'], ['Detalhes da pele', 'detalhe', 'peca', DETALHES.length, '56 60 88 80']] },
          { i: 'eye', t: 'Olhos e boca', s: 'Rosto', g: [['Olhos', 'olhos', 'peca', OLHOS.length, '58 66 84 60'], ['Sobrancelhas', 'sobrancelha', 'peca', SOBRANCELHAS.length, '58 62 84 50'], ['Boca', 'boca', 'peca', BOCAS.length, '70 90 60 50']] },
          { i: 'scissors', t: 'Cabelo e barba', s: 'Cabelo', g: [['Estilo', 'cabelo', 'peca', CABELOS.length, '14 8 172 172'], ['Cor', 'corCabelo', 'cor', CORES_CABELO], ['Estampa do lenço', 'estampa', 'peca', 4, '14 8 172 172'], ['Barba e bigode', 'barba', 'peca', BARBAS.length, '56 76 88 90']] },
          { i: 'eyeglasses', t: 'Óculos', s: 'Óculos', g: [['Óculos', 'oculos', 'peca', OCULOS.length, '56 66 88 50']] },
          { i: 'headphones', t: 'Acessórios', s: 'Extras', g: [['Acessório', 'acess', 'peca', ACESS.length, '20 5 160 170']] },
          { i: 't-shirt', t: 'Roupa', s: 'Roupa', g: [['Estilo', 'roupa', 'peca', ROUPAS.length, '25 100 150 100'], ['Cor', 'corRoupa', 'cor', CORES_ROUPA]] },
          { i: 'waves', t: 'Cenário', s: 'Cenário', g: [['Cenário', 'fundo', 'peca', FUNDOS.length, '0 0 200 200']] },
          { i: 'camera', t: 'Usar uma foto', s: 'Foto', foto: true }
        ];
      
        function atualizar() {
            const st = $('stage'), mudou = !vazio && JSON.stringify(cfg) !== inicial;
            if (fotoCanvas) st.innerHTML = `<img alt="Sua foto" src="${fotoData}">`;
            else if (vazio) st.innerHTML = `<div class="ed-vazio"><i class="ph ph-user-circle"></i><span>Seu avatar ainda está vazio.<br>Escolha uma peça para começar.</span></div>`;
            else st.innerHTML = svgAvatar(cfg);
            st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop');
            $('salvar').disabled = !(fotoCanvas || mudou);
            $('status').textContent = (fotoCanvas || mudou) ? '● Mudanças não salvas' : '';
          }
      
          function desenharAbas() {
            const nav = $('tabs');
            nav.innerHTML = '';
            nav.setAttribute('role', 'tablist');
            ABAS.forEach((a, n) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'ed-tab' + (n === abaAtual ? ' active' : '');
              b.title = a.t;
              b.setAttribute('role', 'tab');
              b.setAttribute('aria-selected', n === abaAtual);
              b.setAttribute('aria-label', a.t);
              b.innerHTML = `<i class="ph ph-${a.i}"></i><span>${a.s}</span>`;
              b.onclick = () => { abaAtual = n; desenharAbas(); desenharCorpo(); };
              nav.appendChild(b);
            });
          }
      
        function desenharCorpo() {
            const el = $('corpo'), rolagem = el.scrollTop, aba = ABAS[abaAtual];
            el.innerHTML = '';
        
            if (aba.foto) {
              el.innerHTML = `<div class="ed-group"><h3>Usar uma foto</h3>
                <button type="button" class="ed-upload" id="btnFoto"><i class="ph ph-upload-simple"></i><strong>Escolher imagem</strong>
                <span>PNG, JPG ou WEBP, até 8 MB. A foto é recortada no centro.</span></button></div>`;
              $('btnFoto').onclick = () => $('fotoInput').click();
              return;
            }
        
            aba.g.forEach(([rotulo, chave, tipo, a, vb]) => {
              const grupo = document.createElement('div');
              grupo.className = 'ed-group';
              grupo.innerHTML = `<h3>${rotulo}</h3><div class="ed-grid"></div>`;
              const grade = grupo.lastChild;
              (tipo === 'cor' ? a : Array.from({ length: a })).forEach((cor, i) => {
                const nome = (NOMES[chave] && NOMES[chave][i]) || `${rotulo} ${i + 1}`;
                const ativo = cfg[chave] === i && !fotoCanvas && !vazio;
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'ed-opt' + (ativo ? ' sel' : '');
                b.title = nome;
                b.setAttribute('aria-label', nome);
                b.setAttribute('aria-pressed', ativo);
                b.innerHTML = tipo === 'cor' ? `<div class="sw" style="background:${cor}"></div>` : svgAvatar(chave === 'estampa' ? { ...cfg, estampa: i, cabelo: LENCOS.has(cfg.cabelo) ? cfg.cabelo : 10 } : { ...cfg, [chave]: i }, vb);
                b.onclick = () => { cfg[chave] = i; vazio = false; fotoCanvas = null; atualizar(); desenharCorpo(); };
                grade.appendChild(b);
              });
              el.appendChild(grupo);
            });
            el.scrollTop = rolagem;
          }
      
        // ---------- Foto própria (recorte quadrado no centro) ----------
        $('fotoInput').addEventListener('change', e => {
          const file = e.target.files && e.target.files[0];
          e.target.value = '';
          if (!file) return;
          if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { alert('Use uma imagem PNG, JPG ou WEBP.'); return; }
          if (file.size > 8 * 1024 * 1024) { alert('A imagem é grande demais (máximo 8 MB).'); return; }
          const img = new Image();
          img.onload = () => {
            const lado = Math.min(img.width, img.height), c = document.createElement('canvas');
            c.width = c.height = 400;
            c.getContext('2d').drawImage(img, (img.width - lado) / 2, (img.height - lado) / 2, lado, lado, 0, 0, 400, 400);
            fotoCanvas = c;
            fotoData = c.toDataURL('image/png');
            atualizar();
            desenharCorpo();
          };
          img.onerror = () => alert('Não consegui ler essa imagem. Tente outro arquivo.');
          img.src = URL.createObjectURL(file);
        });
      
        // ---------- Surpreenda-me ----------
        $('aleatorio').onclick = () => {
          cfg = Object.fromEntries(Object.entries(LIM).map(([k, n]) => [k, Math.floor(Math.random() * n)]));
          cfg.barba = Math.random() < .75 ? 0 : cfg.barba;      // barba só de vez em quando
          cfg.detalhe = Math.random() < .6 ? 0 : cfg.detalhe;
          cfg.oculos = Math.random() < .5 ? 0 : cfg.oculos;
          cfg.acess = Math.random() < .45 ? 0 : cfg.acess;      // acessório também
          vazio = false;
          fotoCanvas = null;
          atualizar();
          desenharCorpo();
        };
      
        // ---------- Voltar ----------
        $('voltar').onclick = () => {
            const destino = '../html/perfil.html';
            if ($('salvar').disabled) { location.href = destino; return; }
        
            const fundo = document.createElement('div');
            fundo.className = 'ed-modal-fundo';
            fundo.innerHTML = `<div class="ed-modal" role="dialog" aria-modal="true" aria-labelledby="edModalTitulo">
              <h2 id="edModalTitulo">Quer mesmo sair?</h2>
              <p>Você vai perder todo o progresso que fez no seu avatar.</p>
              <button type="button" class="ed-modal-continuar">Continuar a editar o avatar</button>
              <button type="button" class="ed-modal-sair">Sair do editor de avatar</button>
            </div>`;
            document.body.appendChild(fundo);
        
            const esc = e => { if (e.key === 'Escape') fechar(); };
            const fechar = () => { fundo.remove(); document.removeEventListener('keydown', esc); };
            document.addEventListener('keydown', esc);
        
            const continuar = fundo.querySelector('.ed-modal-continuar');
            continuar.onclick = fechar;
            fundo.querySelector('.ed-modal-sair').onclick = () => { location.href = destino; };
            fundo.onclick = e => { if (e.target === fundo) fechar(); };
            continuar.focus();
          };
      
        // ---------- Salvar ----------
        const svgParaCanvas = svg => new Promise((ok, erro) => {
          const img = new Image();
          img.onload = () => {
            const c = document.createElement('canvas');
            c.width = c.height = 400;
            c.getContext('2d').drawImage(img, 0, 0, 400, 400);
            ok(c);
          };
          img.onerror = () => erro(new Error('Não foi possível gerar a imagem do avatar.'));
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
        });
      
        $('salvar').onclick = async () => {
          const btn = $('salvar');
          if (!token()) { alert('Entre na sua conta para salvar o avatar.'); return; }
          btn.disabled = true;
          btn.textContent = 'Salvando…';
          try {
            const canvas = fotoCanvas || await svgParaCanvas(svgAvatar(cfg));
            const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
            if (!blob) throw new Error('Não foi possível preparar a imagem.');
      
            const fd = new FormData();
            fd.append('foto', blob, 'avatar.png');
            let r;
            try {
              r = await fetch(API_BASE + '/usuarios/me/foto', { method: 'PUT', headers: { Authorization: 'Bearer ' + token() }, body: fd });
            } catch (e) {
              throw new Error('Não foi possível falar com o servidor. Verifique se ele está ligado.');
            }
            const d = await r.json().catch(() => ({}));
            if (r.status === 401) throw new Error('Sua sessão expirou. Entre de novo para salvar o avatar.');
            if (!r.ok) throw new Error(d.erro || 'Não foi possível salvar o avatar.');
      
            const url = fotoUrl(d.foto);
            ls.setItem(CHAVE_FOTO, url);
      
            if (!fotoCanvas) {
              const rc = await fetch(API_BASE + '/perfil/me/avatar', {
                method: 'PUT',
                headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ config: cfg })
              }).catch(() => null);
              if (!rc || !rc.ok) throw new Error('A imagem foi salva, mas não consegui guardar as escolhas do avatar. Tente de novo.');
            }
            window.dispatchEvent(new CustomEvent('nw-avatar', { detail: { url } }));
      
            $('status').textContent = 'Avatar salvo!';
            btn.textContent = 'Pronto';
            setTimeout(() => { location.href = '../html/perfil.html'; }, 700);
          } catch (e) {
            alert(e.message);
            btn.disabled = false;
            btn.textContent = 'Pronto';
          }
        };
      
        // ---------- Legenda do preview ----------
        if (!document.getElementById('nw-legenda-css')) {
          const st = document.createElement('style');
          st.id = 'nw-legenda-css';
          st.textContent = '.ed-legenda{position:absolute;z-index:3;left:50%;bottom:62px;transform:translateX(-50%);padding:9px 20px;border-radius:999px;background:#fff;color:#4b3f8f;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 8px 20px rgba(0,51,153,.18)}'
            + '.dark-mode .ed-legenda{background:var(--card-bg);color:var(--text-main)}'
            + '.dark-mode .ed-legenda{background:var(--card-bg);color:var(--text-main)}'
            + '.ed-vazio{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%;height:100%;color:#8b84b8;text-align:center;font-size:14px;font-weight:600;padding:20px}'
            + '.ed-vazio i{font-size:84px;opacity:.55}';
          document.head.appendChild(st);
        }
        const previa = $('stage').parentElement;
        if (previa && !previa.querySelector('.ed-legenda')) {
          const leg = document.createElement('div');
          leg.className = 'ed-legenda';
          leg.textContent = '100% você. 100% NoteWave.';
          previa.appendChild(leg);
        }
      
        $('salvar').disabled = true;
        $('status').textContent = 'Carregando seu avatar…';
        carregarDaConta().then(() => {
          desenharAbas();
          desenharCorpo();
          atualizar();
          if (erroCarregar) $('status').textContent = 'Não foi possível carregar seu avatar salvo.';
        });
      });