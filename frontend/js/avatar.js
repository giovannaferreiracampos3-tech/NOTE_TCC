/* NoteWave – Editor de avatar (versão com visual melhorado)
   - O personagem é um SVG montado em camadas (fundo, cabelo, corpo, rosto, acessórios)
   - Ao salvar, o SVG vira PNG e é enviado pela mesma rota da foto de perfil (PUT /usuarios/me/foto)
   - As escolhas ficam em localStorage ('noteWave_avatarConfig') para poder editar de novo
   - Itens novos foram sempre ADICIONADOS ao fim das listas, então avatares já salvos continuam com as mesmas escolhas
   - Mudanças desta versão: rosto com formato mais natural (queixo, orelhas, nariz, brilho),
     olhos com mais vida, cabelos com brilho, 10 cabelos novos, 2 formatos de rosto, 4 olhos, 3 sobrancelhas,
     4 bocas, 2 barbas, 4 detalhes de pele, 3 óculos, 6 acessórios, 5 roupas e 5 cenários */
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
        const OLHOS = [
          () => `<circle r="5.8" fill="${TINTA}"/><circle cx="-1.8" cy="-2" r="2" fill="#fff"/><circle cx="2" cy="2" r="1" fill="#fff" fill-opacity=".8"/>`,
          () => `<path d="M-7 2Q0 -8 7 2" fill="none" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round"/>`,
          () => `<circle r="7" fill="${TINTA}"/><path d="M0 -4.5L1.3 -1.3L4.5 0L1.3 1.3L0 4.5L-1.3 1.3L-4.5 0L-1.3 -1.3Z" fill="#fff"/>`,
          () => `<path d="M-6.5 0A6.5 6.5 0 0 0 6.5 0Z" fill="${TINTA}"/><path d="M-7 0H7" stroke="${TINTA}" stroke-width="2" stroke-linecap="round"/>`,
          s => s ? `<path d="M-7 2Q0 -8 7 2" fill="none" stroke="${TINTA}" stroke-width="3.5" stroke-linecap="round"/>` : `<circle r="5.8" fill="${TINTA}"/><circle cx="-1.8" cy="-2" r="2" fill="#fff"/><circle cx="2" cy="2" r="1" fill="#fff" fill-opacity=".8"/>`,
          /* novos */
          s => { const d = s ? 1 : -1; return `<circle r="5.5" fill="${TINTA}"/><circle cx="-1.6" cy="-1.8" r="1.9" fill="#fff"/><path d="M${d * 4.5} -3.5l${d * 5} -3.5M${d * 5.8} -0.5l${d * 6} -1.8" stroke="${TINTA}" stroke-width="2" stroke-linecap="round"/>`; },
          () => `<path d="M-8 0Q0 -8 8 0Q0 7 -8 0Z" fill="#fff"/><circle r="4.3" fill="#6b4226"/><circle r="2.2" fill="${TINTA}"/><circle cx="-1.3" cy="-1.5" r="1.2" fill="#fff"/><path d="M-8.5 0.5Q0 -9 8.5 0.5" fill="none" stroke="${TINTA}" stroke-width="2.2" stroke-linecap="round"/>`,
          () => `<path d="M0 6C-9 0 -8 -7 -3.5 -7C-1.5 -7 0 -5.5 0 -4C0 -5.5 1.5 -7 3.5 -7C8 -7 9 0 0 6Z" fill="#ef4444"/><circle cx="-3" cy="-3" r="1.5" fill="#fff" fill-opacity=".8"/>`,
          () => `<circle r="7.5" fill="${TINTA}"/><circle cx="-2.2" cy="-2.6" r="2.6" fill="#fff"/><circle cx="2.4" cy="2.4" r="1.3" fill="#fff"/>`
        ];
        const brow = (d, w) => `<path d="${d}" fill="none" stroke="${TINTA}" stroke-opacity=".75" stroke-width="${w}" stroke-linecap="round"/>`;
        const SOBRANCELHAS = [brow('M-8 2Q0 -3 8 0', 2.5), brow('M-8 1Q0 -3 8 -1', 4.5), brow('M-8 3Q-1 -5 8 1', 2.8), '', brow('M-8 -1Q0 -7 8 -3', 2.8),
          /* novas */ brow('M-8 0H8', 3), brow('M-8 4Q0 1 8 -3', 2.8), brow('M-8 -3Q0 -1 8 4', 3.2)];
      
        const BOCAS = [
          `<path d="M92 111Q100 119 108 111" fill="none" stroke="#7a3b2e" stroke-width="3" stroke-linecap="round"/>`,
          `<path d="M92 110Q100 125 108 110Z" fill="#7a2e2e"/><path d="M95 118Q100 113 105 118Q100 123 95 118Z" fill="#ff7a8a" fill-opacity=".8"/>`,
          `<path d="M94 114H106" stroke="#7a3b2e" stroke-width="3" stroke-linecap="round"/>`,
          `<ellipse cx="100" cy="113" rx="5" ry="6.5" fill="#7a2e2e"/>`, /* cantando */
          `<path d="M89 109Q100 126 111 109Z" fill="#7a2e2e"/><path d="M92 109H108Q106 114 100 114Q94 114 92 109Z" fill="#fff"/>`,
          `<path d="M92 113Q101 119 110 108" fill="none" stroke="#7a3b2e" stroke-width="3" stroke-linecap="round"/>`,
          /* novas */
          `<path d="M96 112Q100 107 104 112Q100 117 96 112Z" fill="#e0556d"/>`,
          `<path d="M91 109Q100 119 109 109Z" fill="#7a2e2e"/><path d="M96 113Q100 127 104 113Z" fill="#ff7a8a"/><path d="M100 114V120" stroke="#e0556d" stroke-width="1.2"/>`,
          `<path d="M91 110Q100 120 109 110" fill="none" stroke="#7a3b2e" stroke-width="3" stroke-linecap="round"/><path d="M89 108Q87 111 90 114M111 108Q113 111 110 114" fill="none" stroke="#7a3b2e" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/>`,
          `<path d="M88 107Q100 133 112 107Z" fill="#7a2e2e"/><path d="M91 107H109Q107 111 100 111Q93 111 91 107Z" fill="#fff"/><path d="M95 121Q100 115 105 121Q100 125 95 121Z" fill="#ff7a8a"/>`
        ];
      
        const RING = 'M64 96C64 142 90 144 100 144C110 144 136 142 136 96C136 116 120 128 100 128C80 128 64 116 64 96Z';
        const BIGODE = c => `<path d="M88 107Q94 101 100 105Q106 101 112 107Q106 110 100 109Q94 110 88 107Z" fill="${c}"/>`;
        const BARBAS = [
          () => '',
          BIGODE,
          c => `<path d="${RING}" fill="${c}" fill-opacity=".35"/>`,
          c => `<path d="${RING}" fill="${c}"/>` + BIGODE(c),
          c => BIGODE(c) + `<path d="M93 121Q100 140 107 121Q100 126 93 121Z" fill="${c}"/>`,
          /* novas */
          c => `<path d="M64 88L66 110Q69 120 77 118L73 90Z" fill="${c}"/><path d="M136 88L134 110Q131 120 123 118L127 90Z" fill="${c}"/>`,
          c => `<path d="M64 96C64 152 86 166 100 168C114 166 136 152 136 96C136 116 120 128 100 128C80 128 64 116 64 96Z" fill="${c}"/>` + BIGODE(c)
        ];
      
        const FRANJA = c => `<path d="M62 82C58 38 82 30 100 30C118 30 142 38 138 82C130 64 114 58 100 58C86 58 70 64 62 82Z" fill="${c}"/>` + BR('M76 64Q86 54 102 53');
        const trança = x => [0, 1, 2, 3, 4].map(i => `<circle cx="${x + (i % 2 ? 2 : -2)}" cy="${92 + i * 14}" r="${7 - i * .5}"/>`).join('');
        const CABELOS = [
          { back: () => '', front: () => '' },
          { back: () => '', front: FRANJA },
          { back: c => `<rect x="56" y="36" width="88" height="120" rx="36" fill="${c}"/>`, front: FRANJA },
          {
            back: c => `<g fill="${c}"><circle cx="68" cy="62" r="28"/><circle cx="100" cy="46" r="32"/><circle cx="132" cy="62" r="28"/><circle cx="56" cy="98" r="22"/><circle cx="144" cy="98" r="22"/><circle cx="60" cy="128" r="16"/><circle cx="140" cy="128" r="16"/></g>`,
            front: c => `<g fill="${c}"><circle cx="78" cy="58" r="17"/><circle cx="100" cy="52" r="18"/><circle cx="122" cy="58" r="17"/><circle cx="66" cy="76" r="12"/><circle cx="134" cy="76" r="12"/></g>` + BR('M84 46Q96 40 108 44')
          },
          { back: c => `<circle cx="100" cy="26" r="17" fill="${c}"/><circle cx="100" cy="26" r="8" fill="#000" fill-opacity=".1"/>`, front: FRANJA },
          { back: c => `<g fill="${c}"><circle cx="48" cy="104" r="17"/><circle cx="152" cy="104" r="17"/></g>`, front: c => FRANJA(c) + `<circle cx="58" cy="84" r="5" fill="#ef4444"/><circle cx="142" cy="84" r="5" fill="#ef4444"/>` },
          { /* cacheado longo */
            back: c => `<g fill="${c}"><rect x="52" y="40" width="96" height="90" rx="40"/><circle cx="54" cy="104" r="17"/><circle cx="146" cy="104" r="17"/><circle cx="54" cy="128" r="15"/><circle cx="146" cy="128" r="15"/><circle cx="60" cy="146" r="13"/><circle cx="140" cy="146" r="13"/></g>`,
            front: c => `<g fill="${c}"><circle cx="72" cy="66" r="13"/><circle cx="88" cy="56" r="14"/><circle cx="106" cy="54" r="14"/><circle cx="124" cy="60" r="14"/><circle cx="133" cy="76" r="10"/><circle cx="67" cy="80" r="9"/></g>`
          },
          { /* tranças */
            back: c => `<g fill="${c}"><rect x="60" y="38" width="80" height="60" rx="30"/>${trança(56)}${trança(144)}</g>`,
            front: FRANJA
          },
          { /* dreads */
            back: c => `<g fill="${c}"><rect x="60" y="38" width="80" height="60" rx="30"/>${[[50, 100], [58, 112], [66, 92], [134, 92], [142, 112], [150, 100]].map(([x, h]) => `<rect x="${x}" y="52" width="9" height="${h}" rx="4.5"/>`).join('')}</g>`,
            front: FRANJA
          },
          { back: () => '', front: c => `<path d="M64 78C62 50 80 40 100 40C120 40 138 50 136 78C132 62 118 54 100 54C82 54 68 62 64 78Z" fill="${c}" fill-opacity=".85"/>` },
          { /* hijab */
            back: () => '',
            front: c => `<path fill-rule="evenodd" fill="${c}" d="M48 100C42 28 158 28 152 100C152 142 140 164 100 172C60 164 48 142 48 100ZM70 92C70 62 84 54 100 54C116 54 130 62 130 92C130 118 118 128 100 128C82 128 70 118 70 92Z"/><path d="M60 140Q100 160 140 140" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>` + BR('M64 60Q80 40 104 40')
          },
          { /* turbante */
            back: () => '',
            front: c => `<path d="M60 80C52 28 148 28 140 80C124 66 76 66 60 80Z" fill="${c}"/><path d="M64 62C90 48 118 48 138 64M62 72C90 58 120 58 140 74" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="3"/><circle cx="132" cy="50" r="9" fill="${c}"/><circle cx="132" cy="50" r="4" fill="#000" fill-opacity=".15"/>`
          },
          { /* ondas de surfista */
            back: c => `<path d="M58 90C52 40 148 40 142 90C146 110 140 124 132 128L68 128C60 124 54 110 58 90Z" fill="${c}"/>`,
            front: c => `<path d="M60 84C54 40 96 24 124 34C146 42 144 66 138 84C134 66 118 52 96 54C78 56 66 66 60 84Z" fill="${c}"/>` + BR('M78 46Q96 34 118 40')
          },
          /* ---- novos ---- */
          { /* 13 chanel */
            back: c => `<path d="M54 100C46 30 154 30 146 100L148 130Q146 138 136 138H64Q54 138 52 130Z" fill="${c}"/>`,
            front: c => `<path d="M62 84C58 40 84 32 102 32C122 32 142 42 138 84C134 66 118 56 98 58C84 60 68 68 62 84Z" fill="${c}"/>` + BR('M74 62Q88 46 110 46')
          },
          { /* 14 longo liso, repartido ao meio */
            back: c => `<path d="M52 100C46 28 154 28 148 100L152 176Q150 190 138 190H62Q50 190 48 176Z" fill="${tom(c, -.12)}"/>`,
            front: c => `<path d="M100 36C78 38 62 54 62 94C70 72 86 58 100 55C114 58 130 72 138 94C138 54 122 38 100 36Z" fill="${c}"/><path d="M56 96L58 148Q57 168 68 176L77 170L71 96Z" fill="${c}"/><path d="M144 96L142 148Q143 168 132 176L123 170L129 96Z" fill="${c}"/>` + BR('M76 58Q84 48 94 44')
          },
          { /* 15 rabo de cavalo */
            back: c => `<path d="M128 46C168 36 188 70 174 120C170 142 152 144 150 132C160 104 156 78 128 68Z" fill="${tom(c, -.1)}"/>`,
            front: c => FRANJA(c) + `<circle cx="130" cy="54" r="5.5" fill="#ec4899"/>`
          },
          { /* 16 coques duplos */
            back: c => `<g fill="${c}"><circle cx="68" cy="36" r="17"/><circle cx="132" cy="36" r="17"/></g><g fill="#000" fill-opacity=".1"><circle cx="68" cy="36" r="7"/><circle cx="132" cy="36" r="7"/></g>`,
            front: FRANJA
          },
          { /* 17 topete */
            back: () => '',
            front: c => `<path d="M62 84C52 40 68 16 100 16C134 16 150 40 138 84C134 66 124 52 100 50C76 52 66 66 62 84Z" fill="${c}"/>` + BR('M74 40Q86 26 106 26')
          },
          { /* 18 cachos curtos */
            back: c => `<g fill="${c}"><circle cx="70" cy="60" r="20"/><circle cx="100" cy="46" r="24"/><circle cx="130" cy="60" r="20"/><circle cx="60" cy="86" r="14"/><circle cx="140" cy="86" r="14"/></g>`,
            front: c => `<g fill="${c}"><circle cx="76" cy="62" r="11"/><circle cx="90" cy="55" r="11"/><circle cx="106" cy="54" r="11"/><circle cx="121" cy="59" r="11"/><circle cx="130" cy="72" r="8"/><circle cx="70" cy="74" r="8"/></g>`
          },
          { /* 19 franja de lado */
            back: c => `<path d="M56 100C50 40 150 40 144 100L146 120Q140 130 130 124L70 124Q60 130 54 120Z" fill="${tom(c, -.1)}"/>`,
            front: c => `<path d="M58 100C50 40 84 28 106 32C130 36 146 52 138 84C134 68 124 58 112 56C106 74 82 84 64 100Z" fill="${c}"/>` + BR('M80 42Q98 32 120 40')
          },
          { /* 20 moicano */
            back: () => '',
            front: c => `<path d="M64 78C62 50 80 40 100 40C120 40 138 50 136 78C132 62 118 54 100 54C82 54 68 62 64 78Z" fill="${c}" fill-opacity=".3"/><path d="M88 54L90 16L97 38L102 6L108 38L114 16L112 54Z" fill="${c}"/>`
          },
          { /* 21 undercut */
            back: () => '',
            front: c => `<path d="M64 78C62 50 80 40 100 40C120 40 138 50 136 78C132 62 118 54 100 54C82 54 68 62 64 78Z" fill="${c}" fill-opacity=".3"/><path d="M62 70C58 44 78 28 104 28C130 28 146 44 138 70C132 56 122 46 104 44C84 44 70 54 62 70Z" fill="${c}"/>` + BR('M80 38Q96 30 116 34')
          },
          { /* 22 longo ondulado */
            back: c => `<path d="M52 96C44 28 156 28 148 96C158 120 140 140 150 168C152 180 140 190 128 186L72 186C60 190 48 180 50 168C60 140 42 120 52 96Z" fill="${tom(c, -.12)}"/>`,
            front: c => `<path d="M100 36C78 38 60 54 60 94C70 76 88 62 100 56C112 62 130 76 140 94C140 54 122 38 100 36Z" fill="${c}"/><g fill="${c}"><circle cx="56" cy="150" r="11"/><circle cx="144" cy="150" r="11"/><circle cx="60" cy="170" r="9"/><circle cx="140" cy="170" r="9"/><circle cx="54" cy="128" r="10"/><circle cx="146" cy="128" r="10"/></g>` + BR('M74 60Q82 48 94 44')
          }
        ];
      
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
      
        const FONE = `<path d="M60 92C56 18 144 18 140 92" fill="none" stroke="#1f2937" stroke-width="7" stroke-linecap="round"/><rect x="52" y="80" width="18" height="34" rx="8" fill="#003399"/><rect x="130" y="80" width="18" height="34" rx="8" fill="#003399"/><rect x="56" y="85" width="6" height="24" rx="3" fill="#38bdf8"/><rect x="138" y="85" width="6" height="24" rx="3" fill="#38bdf8"/>`;
        const ACESS = [
          '',
          FONE,
          `<path d="M62 70C60 20 140 20 138 70Z" fill="#ef4444"/><rect x="58" y="62" width="84" height="16" rx="8" fill="#b91c1c"/><circle cx="100" cy="22" r="9" fill="#fecaca"/>`,
          `<g transform="translate(74 42)"><path d="M0 0L-20 -11V11Z" fill="#ec4899"/><path d="M0 0L20 -11V11Z" fill="#ec4899"/><circle r="5.5" fill="#be185d"/></g>`,
          `<g transform="translate(124 46)" fill="#fb7185"><circle cy="-8" r="6.5"/><circle cx="7.6" cy="-2.5" r="6.5"/><circle cx="4.7" cy="6.5" r="6.5"/><circle cx="-4.7" cy="6.5" r="6.5"/><circle cx="-7.6" cy="-2.5" r="6.5"/><circle r="5" fill="#fde047"/></g>`,
          /* chapéu de palha */
          `<ellipse cx="100" cy="62" rx="64" ry="13" fill="#e9c46a"/><path d="M68 62C66 24 134 24 132 62Z" fill="#f4d58d"/><path d="M68 56Q100 64 132 56V63Q100 71 68 63Z" fill="#0ea5e9"/>`,
          /* hibisco */
          `<g transform="translate(70 54) rotate(-15)"><g fill="#ff5d73">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-9" rx="7.5" ry="10" transform="rotate(${a})"/>`).join('')}</g><circle r="4" fill="#fde047"/><path d="M0 0L9 -14" stroke="#fde047" stroke-width="2" stroke-linecap="round"/></g>`,
          /* colar de conchas */
          `<path d="M76 142Q100 174 124 142" fill="none" stroke="#fde68a" stroke-width="5" stroke-dasharray="0.1 8" stroke-linecap="round"/><path d="M100 172L91 160Q100 150 109 160Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="2" stroke-linejoin="round"/><path d="M100 172V158M95 169L96 158M105 169L104 158" stroke="#f472b6" stroke-width="1.2"/>`,
          /* aparelho auditivo */
          `<path d="M57 88C49 92 49 108 59 112" fill="none" stroke="#d4a373" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="108" r="3.5" fill="#64748b"/>`,
          /* novos: brincos de argola */
          `<g fill="none" stroke="#fbbf24" stroke-width="2.6"><circle cx="64" cy="105" r="5.5"/><circle cx="136" cy="105" r="5.5"/></g>`,
          /* bandana */
          `<path d="M63 68C72 56 128 56 137 68L137 78C128 70 72 70 63 78Z" fill="#ef4444"/><g fill="#fff" fill-opacity=".85"><circle cx="78" cy="66" r="2"/><circle cx="92" cy="62" r="2"/><circle cx="108" cy="62" r="2"/><circle cx="122" cy="66" r="2"/></g><path d="M136 72L150 66L146 80Z" fill="#dc2626"/>`,
          /* coroa de flores */
          `<g stroke="#15803d" stroke-width="3" fill="none"><path d="M64 64Q100 40 136 64"/></g>${[[68, 62, '#f472b6'], [82, 52, '#fde047'], [100, 47, '#fb7185'], [118, 52, '#fde047'], [132, 62, '#f472b6']].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g fill="${c}">${[0, 72, 144, 216, 288].map(a => `<circle cy="-4" r="3.4" transform="rotate(${a})"/>`).join('')}</g><circle r="2.2" fill="#fff"/></g>`).join('')}`,
          /* gorro de lã */
          `<path d="M62 70C58 20 142 20 138 70Z" fill="#f97316"/><rect x="59" y="58" width="82" height="14" rx="7" fill="#ea580c"/><circle cx="100" cy="21" r="9" fill="#fed7aa"/>`,
          /* headset com microfone */
          FONE + `<path d="M56 112Q58 132 84 128" fill="none" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/><circle cx="87" cy="128" r="4.5" fill="#1f2937"/>`,
          /* concha no cabelo */
          `<g transform="translate(72 54) rotate(-20)"><path d="M0 9L-10 -4Q0 -15 10 -4Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="2" stroke-linejoin="round"/><path d="M0 9V-8M-5 6L-5 -6M5 6L5 -6" stroke="#f472b6" stroke-width="1.2"/></g>`
        ];
      
        const CORPO = 'M36 200C38 152 64 140 100 140C136 140 162 152 164 200Z';
        const CLIP = `<defs><clipPath id="nwCorpo"><path d="${CORPO}"/></clipPath></defs>`;
        const ROUPAS = [
          (c, p) => `<path d="${CORPO}" fill="${c}"/><path d="M82 141Q100 160 118 141Z" fill="${p}"/>`,
          c => `<path d="${CORPO}" fill="${c}"/><path d="M72 144Q100 176 128 144L128 152Q100 184 72 152Z" fill="#000" fill-opacity=".2"/><path d="M92 165v18M108 165v18" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
          c => `<path d="${CORPO}" fill="${c}"/><rect x="84" y="128" width="32" height="24" rx="10" fill="${c}"/><path d="M88 138h24M88 144h24" stroke="#000" stroke-opacity=".15" stroke-width="2"/>`,
          c => `<path d="${CORPO}" fill="${c}"/><path d="M100 156L82 140L90 166ZM100 156L118 140L110 166Z" fill="#fff"/><path d="M100 160v40" stroke="#000" stroke-opacity=".2" stroke-width="2"/>`,
          /* camisa havaiana */
          c => `<path d="${CORPO}" fill="${c}"/><g fill="#fff" fill-opacity=".85"><circle cx="58" cy="172" r="5"/><circle cx="142" cy="178" r="5"/><circle cx="78" cy="190" r="4"/><circle cx="124" cy="192" r="4"/></g><g fill="#fde047"><circle cx="58" cy="172" r="1.8"/><circle cx="142" cy="178" r="1.8"/></g><path d="M104 176q14-2 20 8q-12 4-20-8zM96 182q-14-2-20 8q12 4 20-8z" fill="#16a34a" fill-opacity=".75"/><path d="M100 156L80 140L86 172ZM100 156L120 140L114 172Z" fill="#fff" fill-opacity=".92"/>`,
          /* regata */
          (c, p) => `<path d="${CORPO}" fill="${p}"/><path d="M70 200V160Q70 144 82 141Q100 156 118 141Q130 144 130 200Z" fill="${c}"/>`,
          /* camiseta de música */
          c => `<path d="${CORPO}" fill="${c}"/><g transform="translate(100 177)" fill="#fff" fill-opacity=".95"><ellipse cx="-6" cy="10" rx="6" ry="4.5" transform="rotate(-20 -6 10)"/><ellipse cx="9" cy="7" rx="6" ry="4.5" transform="rotate(-20 9 7)"/><rect x="-1.4" y="-12" width="2.4" height="22"/><rect x="13.4" y="-15" width="2.4" height="22"/><path d="M-1.4 -12L15.8 -15V-10L-1.4 -7Z"/></g>`,
          /* novas: jaqueta jeans */
          c => `<path d="${CORPO}" fill="${c}"/><path d="M84 141Q100 158 116 141L106 200H94Z" fill="#f1f5f9"/><path d="M94 200L84 141M106 200L116 141" stroke="#000" stroke-opacity=".25" stroke-width="2.5"/><rect x="58" y="170" width="18" height="14" rx="3" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/><rect x="124" y="170" width="18" height="14" rx="3" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="2"/>`,
          /* suéter listrado */
          c => `${CLIP}<path d="${CORPO}" fill="${c}"/><g clip-path="url(#nwCorpo)" fill="#fff" fill-opacity=".4"><rect y="156" width="200" height="6"/><rect y="170" width="200" height="6"/><rect y="184" width="200" height="6"/></g><path d="M80 141Q100 162 120 141" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="5"/>`,
          /* polo */
          c => `<path d="${CORPO}" fill="${c}"/><path d="M86 140L100 158L114 140L108 138Q100 146 92 138Z" fill="#fff" fill-opacity=".92"/><path d="M100 158V180" stroke="#000" stroke-opacity=".25" stroke-width="2"/><circle cx="100" cy="166" r="1.8" fill="#fff"/><circle cx="100" cy="174" r="1.8" fill="#fff"/>`,
          /* camiseta de surf */
          c => `<path d="${CORPO}" fill="${c}"/><path d="M78 186Q86 168 100 170Q112 172 110 182Q104 176 98 180Q92 184 94 190Q84 192 78 186Z" fill="#fff" fill-opacity=".9"/><path d="M70 196Q85 190 100 196T130 196" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/>`,
          /* macacão */
          c => `${CLIP}<path d="${CORPO}" fill="#f8fafc"/><g clip-path="url(#nwCorpo)"><rect x="30" y="160" width="140" height="42" fill="${c}"/></g><path d="M78 162L72 143M122 162L128 143" stroke="${c}" stroke-width="8" stroke-linecap="round"/><rect x="80" y="160" width="40" height="40" rx="4" fill="${c}"/><circle cx="78" cy="164" r="2.5" fill="#fde047"/><circle cx="122" cy="164" r="2.5" fill="#fde047"/>`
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
      
        // formatos de rosto (cabeça com queixo mais natural)
        const FACES = [
          'M64 84C64 54 80 42 100 42C120 42 136 54 136 84C136 110 120 126 100 126C80 126 64 110 64 84Z',
          'M65 80C65 52 82 42 100 42C118 42 135 52 135 80C135 108 122 128 100 130C78 128 65 108 65 80Z',
          'M64 70C64 48 78 42 100 42C122 42 136 48 136 70L136 100C136 118 122 126 100 126C78 126 64 118 64 100Z',
          /* novos */
          'M63 74C63 48 80 42 100 42C120 42 137 48 137 74C137 100 118 118 100 130C82 118 63 100 63 74Z',
          'M62 86C62 56 80 44 100 44C120 44 138 56 138 86C138 108 122 124 100 124C78 124 62 108 62 86Z'
        ];
      
        // ---------- Monta o avatar completo ----------
        function svgAvatar(c, vb = '0 0 200 200') {
          const p = PELES[c.pele], hc = CORES_CABELO[c.corCabelo], rc = CORES_ROUPA[c.corRoupa], H = CABELOS[c.cabelo];
          const orelha = x => `<circle cx="${x}" cy="94" r="8" fill="${p}"/><circle cx="${x}" cy="94" r="4" fill="#000" fill-opacity=".09"/>`;
          return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">`
            + fundoSvg(c.fundo) + H.back(hc)
            + `<rect x="88" y="110" width="24" height="36" fill="${p}"/><ellipse cx="100" cy="129" rx="12" ry="7" fill="#000" fill-opacity=".14"/>`
            + ROUPAS[c.roupa](rc, p)
            + orelha(64) + orelha(136)
            + `<path d="${FACES[c.formato]}" fill="${p}"/>`
            + `<ellipse cx="86" cy="58" rx="11" ry="5" fill="#fff" fill-opacity=".13" transform="rotate(-18 86 58)"/>`
            + `<circle cx="76" cy="104" r="6.5" fill="#ff5a7a" fill-opacity=".22"/><circle cx="124" cy="104" r="6.5" fill="#ff5a7a" fill-opacity=".22"/>`
            + DETALHES[c.detalhe]()
            + `<path d="M101 93Q104 100 102 103" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="2.2" stroke-linecap="round"/><path d="M96 104.5Q100 107.5 104 104.5" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2.2" stroke-linecap="round"/>`
            + `<g transform="translate(84 88)">${OLHOS[c.olhos](0)}</g><g transform="translate(116 88)">${OLHOS[c.olhos](1)}</g>`
            + `<g transform="translate(84 76)">${SOBRANCELHAS[c.sobrancelha]}</g><g transform="translate(116 76) scale(-1 1)">${SOBRANCELHAS[c.sobrancelha]}</g>`
            + BARBAS[c.barba](hc) + BOCAS[c.boca] + H.front(hc) + OCULOS[c.oculos] + ACESS[c.acess]
            + '</svg>';
        }
      
        // ---------- Nomes (dicas ao passar o mouse e leitores de tela) ----------
        const NOMES = {
          formato: ['Redondo', 'Oval', 'Quadrado', 'Coração', 'Bochechudo'],
          detalhe: ['Nenhum', 'Sardas', 'Vitiligo', 'Sinal', 'Protetor colorido', 'Bochechas coradas', 'Covinhas', 'Estrelinhas', 'Glitter'],
          olhos: ['Clássico', 'Sorridente', 'Brilhante', 'Tranquilo', 'Piscadinha', 'Cílios', 'Amendoado', 'Apaixonado', 'Olhão fofo'],
          sobrancelha: ['Fina', 'Grossa', 'Arqueada', 'Sem sobrancelha', 'Surpresa', 'Reta', 'Triste', 'Brava'],
          boca: ['Sorriso', 'Aberta', 'Neutra', 'Cantando', 'Sorriso aberto', 'Sorriso de lado', 'Beijinho', 'Língua de fora', 'Covinhas', 'Gargalhada'],
          cabelo: ['Careca', 'Curto', 'Liso médio', 'Black power', 'Coque', 'Maria-chiquinha', 'Cacheado longo', 'Tranças', 'Dreads', 'Raspado', 'Hijab', 'Turbante', 'Ondas de surfista',
            'Chanel', 'Longo liso', 'Rabo de cavalo', 'Coques duplos', 'Topete', 'Cachos curtos', 'Franja de lado', 'Moicano', 'Undercut', 'Longo ondulado'],
          barba: ['Sem barba', 'Bigode', 'Barba rala', 'Barba cheia', 'Cavanhaque', 'Costeletas', 'Barba longa'],
          oculos: ['Sem óculos', 'Redondo', 'Quadrado', 'Escuro', 'Sol azul-mar', 'Sol coração', 'Gatinho', 'Aviador', 'Hexagonal'],
          acess: ['Nenhum', 'Fone de música', 'Boné', 'Laço', 'Florzinha', 'Chapéu de palha', 'Hibisco', 'Colar de conchas', 'Aparelho auditivo',
            'Brincos de argola', 'Bandana', 'Coroa de flores', 'Gorro', 'Headset', 'Concha no cabelo'],
          roupa: ['Camiseta', 'Moletom', 'Gola alta', 'Camisa', 'Camisa havaiana', 'Regata', 'Camiseta de música', 'Jaqueta jeans', 'Suéter listrado', 'Polo', 'Camiseta de surf', 'Macacão'],
          fundo: ['Notas roxas', 'Ondas azuis', 'Verde-menta', 'Notas laranja', 'Areia', 'Notas rosa', 'Noite musical', 'Mar profundo', 'Pôr do sol', 'Mar calmo', 'Noite no mar', 'Palmeiras', 'Equalizador', 'Notas coral',
            'Arco-íris', 'Disco de vinil', 'Hora dourada', 'Nuvens', 'Aurora']
        };
      
        // ---------- Estado ----------
        const LIM = {
          pele: PELES.length, formato: FACES.length, detalhe: DETALHES.length, olhos: OLHOS.length, sobrancelha: SOBRANCELHAS.length, boca: BOCAS.length,
          cabelo: CABELOS.length, corCabelo: CORES_CABELO.length, barba: BARBAS.length, oculos: OCULOS.length, acess: ACESS.length,
          roupa: ROUPAS.length, corRoupa: CORES_ROUPA.length, fundo: FUNDOS.length
        };
        const PADRAO = { pele: 9, formato: 1, detalhe: 0, olhos: 0, sobrancelha: 0, boca: 0, cabelo: 1, corCabelo: 1, barba: 0, oculos: 0, acess: 0, roupa: 0, corRoupa: 0, fundo: 0 };
      
        function carregarCfg() {
          let salvo = {};
          try { salvo = JSON.parse(ls.getItem(CHAVE_CFG)) || {}; } catch (e) { /* sem avatar salvo */ }
          const cfg = { ...PADRAO };
          Object.keys(LIM).forEach(k => { if (Number.isInteger(salvo[k]) && salvo[k] >= 0 && salvo[k] < LIM[k]) cfg[k] = salvo[k]; });
          return cfg;
        }
      
        let cfg = carregarCfg();
        const inicial = JSON.stringify(cfg);
        let fotoCanvas = null, fotoData = '', abaAtual = 0;
      
        // ---------- Abas: g = [rótulo, chave, tipo, lista|quantidade, enquadramento da miniatura] ----------
        const ABAS = [
          { i: 'smiley', t: 'Pele e rosto', s: 'Pele', g: [['Tom da pele', 'pele', 'cor', PELES], ['Formato do rosto', 'formato', 'peca', FACES.length, '50 30 100 110'], ['Detalhes da pele', 'detalhe', 'peca', DETALHES.length, '56 60 88 80']] },
          { i: 'eye', t: 'Olhos e boca', s: 'Rosto', g: [['Olhos', 'olhos', 'peca', OLHOS.length, '58 66 84 60'], ['Sobrancelhas', 'sobrancelha', 'peca', SOBRANCELHAS.length, '58 62 84 50'], ['Boca', 'boca', 'peca', BOCAS.length, '70 90 60 50']] },
          { i: 'scissors', t: 'Cabelo e barba', s: 'Cabelo', g: [['Estilo', 'cabelo', 'peca', CABELOS.length, '14 8 172 172'], ['Cor', 'corCabelo', 'cor', CORES_CABELO], ['Barba e bigode', 'barba', 'peca', BARBAS.length, '56 76 88 90']] },
          { i: 'eyeglasses', t: 'Óculos', s: 'Óculos', g: [['Óculos', 'oculos', 'peca', OCULOS.length, '56 66 88 50']] },
          { i: 'headphones', t: 'Acessórios', s: 'Extras', g: [['Acessório', 'acess', 'peca', ACESS.length, '20 5 160 170']] },
          { i: 't-shirt', t: 'Roupa', s: 'Roupa', g: [['Estilo', 'roupa', 'peca', ROUPAS.length, '25 100 150 100'], ['Cor', 'corRoupa', 'cor', CORES_ROUPA]] },
          { i: 'waves', t: 'Cenário', s: 'Cenário', g: [['Cenário', 'fundo', 'peca', FUNDOS.length, '0 0 200 200']] },
          { i: 'camera', t: 'Usar uma foto', s: 'Foto', foto: true }
        ];
      
        function atualizar() {
          const st = $('stage'), mudou = JSON.stringify(cfg) !== inicial;
          st.innerHTML = fotoCanvas ? `<img alt="Sua foto" src="${fotoData}">` : svgAvatar(cfg);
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
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'ed-opt' + (cfg[chave] === i && !fotoCanvas ? ' sel' : '');
              b.title = nome;
              b.setAttribute('aria-label', nome);
              b.setAttribute('aria-pressed', cfg[chave] === i && !fotoCanvas);
              b.innerHTML = tipo === 'cor' ? `<div class="sw" style="background:${cor}"></div>` : svgAvatar({ ...cfg, [chave]: i }, vb);
              b.onclick = () => { cfg[chave] = i; fotoCanvas = null; atualizar(); desenharCorpo(); };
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
          fotoCanvas = null;
          atualizar();
          desenharCorpo();
        };
      
        // ---------- Voltar ----------
        $('voltar').onclick = () => {
          if (!$('salvar').disabled && !confirm('Sair sem salvar as mudanças no avatar?')) return;
          location.href = '../html/perfil.html';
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
            if (!fotoCanvas) ls.setItem(CHAVE_CFG, JSON.stringify(cfg));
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
      
        desenharAbas();
        desenharCorpo();
        atualizar();
      });