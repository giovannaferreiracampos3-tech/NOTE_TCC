/* NoteWave – Editor de avatar (versão com visual melhorado)
   - O personagem é um SVG montado em camadas (fundo, cabelo, corpo, rosto, acessórios)
   - Ao salvar, o SVG vira PNG e é enviado pela mesma rota da foto de perfil (PUT /usuarios/me/foto)
   - As escolhas ficam em localStorage ('noteWave_avatarConfig') para poder editar de novo
   - Itens novos foram sempre ADICIONADOS ao fim das listas, então avatares já salvos continuam com as mesmas escolhas
   - Mudanças desta versão: rosto com formato mais natural (queixo, orelhas, nariz, brilho),
     olhos fofinhos estilo desenho (2 novos: arco-íris e sonolento), bocas menores e mais simples,
     linha do cabelo limpa (sem quina na testa, orelhas à mostra), 2 cabelos novos, sobrancelhas mais suaves, legenda no preview,
     cabelos com brilho, 10 cabelos novos, 2 formatos de rosto, 3 sobrancelhas,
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
      
        const esp = s => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
        const par = s => s + esp(s);
        const fio = (c, d, w = 2) => `<path d="${d}" fill="none" stroke="${tom(c, -.3)}" stroke-opacity=".45" stroke-width="${w}" stroke-linecap="round"/>`;
        /* ---- CACHOS: cada cacho é um círculo com volume (espiral escura + brilho), assim o cabelo
           parece feito de cachos de verdade e não de bolas lisas. "bolas" agora usa esses cachos. ---- */
        const lumi = c => { const n = parseInt(c.slice(1), 16); return (n >> 16 & 255) * .3 + (n >> 8 & 255) * .6 + (n & 255) * .1; };
        const r1 = v => +v.toFixed(1);
        const curl = (x, y, r, c) => {
          const sw = lumi(c) < 80 ? tom(c, .34) : tom(c, -.3);   // cabelo escuro: espiral clara; claro: espiral escura
          return `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="${c}"/>`
            + `<path d="M${r1(x + r * .5)} ${r1(y - r * .1)}A${r1(r * .5)} ${r1(r * .5)} 0 1 1 ${r1(x - r * .1)} ${r1(y + r * .5)}" fill="none" stroke="${sw}" stroke-opacity=".6" stroke-width="${r1(Math.max(1.4, r * .17))}" stroke-linecap="round"/>`
            + `<path d="M${r1(x - r * .68)} ${r1(y + r * .02)}A${r1(r * .68)} ${r1(r * .68)} 0 0 1 ${r1(x - r * .02)} ${r1(y - r * .68)}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="${r1(Math.max(1.6, r * .2))}" stroke-linecap="round"/>`;
        };
        const curls = (c, pts) => pts.map(([x, y, r]) => curl(x, y, r, c)).join('');
        const bolas = curls;
        /* anel de cachos ao longo de um arco de elipse (ângulos em graus; 270 = topo da cabeça) */
        const anel = (c, cx, cy, rx, ry, n, r, a0, a1) => {
          let s = '';
          for (let i = 0; i < n; i++) {
            const a = (a0 + (a1 - a0) * i / (n - 1)) * Math.PI / 180;
            s += curl(cx + rx * Math.cos(a), cy + ry * Math.sin(a), r * (i % 2 ? 1.1 : .92), c);
          }
          return s;
        };
        /* cacho em espiral caindo (cada bolinha menor que a anterior, ziguezagueando) */
        const espiral = (c, x, y, n, r, dx = 4, dir = 1) => {
          let s = '';
          for (let i = 0; i < n; i++) s += curl(x + Math.sin(i * 1.3) * dx * dir, y + i * r * 1.2, r * (1 - i / (n * 1.7)), c);
          return s;
        };
        /* O cabelo é desenhado a partir do próprio contorno do rosto (f): preenchimento + borda grossa,
           recortados por uma região (A) que define a linha do cabelo e a costeleta. Assim ele cola na cabeça
           em qualquer formato de rosto. "vol" acrescenta volume por cima. */
        const hug = (id, c, f, A, w = 14, vol = '', op = 1) =>
          `<defs><clipPath id="nwh${id}"><path d="${A}"/></clipPath></defs><g clip-path="url(#nwh${id})"><g opacity="${op}" fill="${c}"><path d="${f}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>${vol ? `<path d="${vol}"/>` : ''}</g></g>`;
        /* regiões de cabelo (acima da linha do cabelo + costeletas) */
        const A_CURTO = 'M30 0H170V94H131C131 82 127 70 118 65C108 60 92 60 82 65C73 70 69 82 69 94H30Z';
        const A_LADO = 'M30 0H170V94H131C131 80 126 68 116 62C104 58 92 62 84 68C74 72 69 82 69 94H30Z';
        const A_MEIO = 'M30 0H170V94H131C131 80 126 68 116 62C108 60 102 64 100 70C98 64 92 60 84 62C74 68 69 80 69 94H30Z';
        const A_ALTO = 'M30 0H170V92H133C133 76 124 56 100 54C76 56 67 76 67 92H30Z';
        const A_RETA = 'M30 0H170V100H131V70Q100 64 69 70V100H30Z';
        const A_ANG = 'M30 0H170V96H133V74L124 62H76L67 74V96H30Z';
        const A_TOPO = 'M30 0H170V76H136C134 62 122 56 100 56C78 56 66 62 64 76H30Z';
        const A_FRANJA = 'M30 0H170V94H131C131 80 126 68 116 62C104 62 90 68 78 78C72 84 69 90 69 96H30Z';
        const FADE = (id, c, f) => hug(id + 'f', c, f, A_CURTO, 0, '', .32);
        const dread = (x, y, h, s, c, w = 9) => `<path d="M${x} ${y}C${x + s} ${y + h * .3} ${x - s} ${y + h * .65} ${x} ${y + h}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/><path d="M${x} ${y}C${x + s} ${y + h * .3} ${x - s} ${y + h * .65} ${x} ${y + h}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="1.4 9"/>`;
        const tranca = c => {
          let s = '';
          for (let i = 0; i < 9; i++) {
            const y = 104 + i * 9, x = 62 + (i % 2 ? -1.5 : 1.5), r = 9 - i * .45;
            s += `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="5.6" transform="rotate(${i % 2 ? 30 : -30} ${x} ${y})" fill="${c}" stroke="${tom(c, -.3)}" stroke-opacity=".5" stroke-width="1.3"/>`;
          }
          return `<circle cx="62" cy="98" r="5" fill="#ef4444"/>` + s + `<circle cx="62" cy="188" r="4.5" fill="#ef4444"/>`;
        };
        const mecha = (c, fim) => `<path d="M58 92C52 116 52 ${fim - 26} 58 ${fim}Q67 ${fim + 10} 79 ${fim}C74 ${fim - 22} 74 116 74 98L66 90Z" fill="${c}"/>`;
      
        /* massas (atrás do rosto) e franjas (na frente) em cor chapada */
        const M_CAP = 'M50 94C40 40 66 18 102 18C138 18 160 40 150 94C150 104 146 110 140 112H60C54 110 50 104 50 94Z';
        const M_BOB = 'M48 98C40 38 66 18 102 18C138 18 164 38 152 98C154 116 152 132 146 142Q136 150 122 142H78Q64 150 54 142C48 132 46 116 48 98Z';
        const M_MED = 'M48 98C40 38 66 18 102 18C138 18 164 38 152 98C154 122 156 144 158 158Q150 168 136 160H64Q50 168 42 158C44 144 46 122 48 98Z';
        const M_LONGO = 'M48 98C40 38 66 18 102 18C138 18 164 38 152 98C156 124 158 150 160 172Q152 184 136 178H64Q48 184 40 172C42 150 44 124 48 98Z';
        const M_ONDA = 'M48 98C38 40 66 18 102 18C138 18 166 40 152 98C162 120 148 140 158 162C162 178 148 190 134 184Q118 176 102 188Q86 176 70 184C54 190 40 178 44 162C54 140 38 120 48 98Z';
        const F_LADO = 'M50 86C42 40 70 20 102 20C134 20 158 40 150 86H137C137 72 126 60 106 58C90 56 78 62 72 74C68 80 65 86 64 86H50Z';
        const F_RETA = 'M50 96C42 40 70 20 102 20C134 20 158 40 150 96L142 96V76Q102 66 62 76V96Z';
        const F_ARCO = 'M54 84C44 40 70 20 102 20C134 20 158 40 150 84C142 66 126 56 102 56C78 56 62 66 54 84Z';
        const F_MEIO = esp('M48 96C40 44 68 20 100 20L100 38C86 46 72 62 68 86C66 92 64 96 62 98Z');
        const F_MEIO_FULL = 'M52 94C42 44 68 20 100 20C132 20 158 44 148 94C144 90 140 88 138 86C134 68 120 54 100 50C80 54 66 68 62 86C60 88 56 90 52 94Z';
        const F_LADO2 = 'M50 90C40 44 70 20 104 22C138 24 158 44 150 90H138C136 76 130 64 118 58C104 62 86 70 70 84C66 88 65 90 64 90H50Z';
        const trancaV = c => {
          let s = `<path d="M55 98H69L67 176Q62 184 57 176Z" fill="${c}"/>`;
          for (let i = 0; i < 7; i++) s += `<path d="M56 ${104 + i * 10}L62 ${111 + i * 10}L68 ${104 + i * 10}" fill="none" stroke="${tom(c, -.3)}" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
          return s + `<circle cx="62" cy="96" r="5" fill="#ef4444"/><circle cx="62" cy="180" r="4.5" fill="#ef4444"/>`;
        };
        const lockD = (x, y, h, c, t = 0) => `<rect x="${x - 5}" y="${y}" width="10" height="${h}" rx="5" fill="${t ? tom(c, -.1) : c}"/>`;
        const CABELOS = [
          { back: () => '', front: () => '' },
          /* 1 curto */
          { back: c => `<path d="${M_CAP}" fill="${c}"/>`, front: c => `<path d="${F_LADO}" fill="${c}"/>` },
          /* 2 liso médio */
          { back: c => `<path d="${M_MED}" fill="${c}"/>`, front: c => `<path d="${F_LADO}" fill="${c}"/>` },
          /* 3 black power */
          {
            back: c => `<ellipse cx="100" cy="74" rx="54" ry="48" fill="${tom(c, -.15)}"/>` + anel(c, 100, 74, 56, 50, 19, 15, 150, 390) + anel(c, 100, 78, 38, 34, 11, 15, 165, 375),
            front: c => bolas(c, [[72, 58, 11], [86, 50, 12], [100, 47, 12], [114, 50, 12], [128, 58, 11], [62, 72, 9], [138, 72, 9]])
          },
          /* 4 coque */
          { back: c => `<circle cx="100" cy="16" r="18" fill="${c}"/><path d="${M_CAP}" fill="${c}"/>`, front: c => `<path d="${F_ARCO}" fill="${c}"/><rect x="86" y="28" width="28" height="6" rx="3" fill="#ef4444"/>` },
          /* 5 maria-chiquinha */
          {
            back: c => par(`<path d="M62 80C40 80 28 108 34 134C38 152 54 160 62 148C68 136 70 108 68 90Z" fill="${c}"/>`) + `<path d="${M_CAP}" fill="${c}"/>`,
            front: c => `<path d="${F_LADO}" fill="${c}"/>` + par(`<circle cx="60" cy="88" r="7" fill="#ef4444"/>`)
          },
          /* 6 cacheado longo */
          {
            back: c => `<path d="${M_ONDA}" fill="${tom(c, -.14)}"/>` + anel(c, 100, 74, 56, 50, 15, 17, 155, 385) + espiral(c, 44, 108, 7, 14, 3, 1) + espiral(c, 156, 108, 7, 14, 3, -1),
            front: c => bolas(c, [[70, 60, 12], [84, 52, 13], [100, 49, 13], [116, 52, 13], [130, 60, 12], [64, 76, 10], [136, 76, 10]])
          },
          /* 7 tranças */
          { back: c => `<path d="${M_CAP}" fill="${c}"/>`, front: c => `<path d="${F_MEIO_FULL}" fill="${c}"/>` + par(trancaV(c)) },
          /* 8 dreads */
          {
            back: c => `<path d="${M_CAP}" fill="${c}"/>` + par(lockD(44, 80, 76, c, 1) + lockD(53, 70, 70, c, 1)),
            front: c => `<path d="${F_LADO}" fill="${c}"/>` + par(lockD(52, 90, 90, c) + lockD(62, 96, 74, c, 1))
          },
          /* 9 raspado */
          { back: () => '', front: (c, f) => hug(9, c, f, A_ALTO, 9, '', .92) },
          /* 10 hijab */
          {
            back: () => '',
            front: c => `<path fill-rule="evenodd" fill="${c}" d="M50 96C44 24 156 24 150 96C152 124 162 150 152 178Q100 192 48 178C38 150 48 124 50 96ZM68 90C68 62 82 54 100 54C118 54 132 62 132 90C132 112 120 126 100 128C80 126 68 112 68 90Z"/>`
              + `<path d="M68 90C68 62 82 54 100 54C118 54 132 62 132 90C132 112 120 126 100 128C80 126 68 112 68 90Z" fill="none" stroke="${tom(c, -.25)}" stroke-width="2"/>`
              + `<path d="M62 142Q100 166 138 142M70 158Q100 174 130 158" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>`
          },
          /* 11 turbante */
          {
            back: () => '',
            front: c => `<defs><clipPath id="nwTurb"><path d="M56 90C44 20 156 20 144 90C132 62 68 62 56 90Z"/></clipPath></defs><path d="M56 90C44 20 156 20 144 90C132 62 68 62 56 90Z" fill="${c}"/>`
              + `<g clip-path="url(#nwTurb)"><g fill="none" stroke-linecap="round" transform="translate(0 -9)"><path d="M60 84C84 66 120 62 142 74" stroke="#fff" stroke-opacity=".16" stroke-width="9"/><path d="M58 68C86 48 122 46 142 60" stroke="#fff" stroke-opacity=".16" stroke-width="9"/><path d="M64 52C86 38 112 38 130 46" stroke="#fff" stroke-opacity=".16" stroke-width="8"/>`
              + `<path d="M58 76C84 58 120 54 143 66" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/><path d="M57 60C86 40 124 38 143 52" stroke="#000" stroke-opacity=".18" stroke-width="2.5"/><path d="M70 66C86 82 114 84 136 68" stroke="#000" stroke-opacity=".14" stroke-width="2.5"/></g></g>`
              + `<g transform="translate(127 44) rotate(28)"><ellipse cx="-8" rx="10" ry="6.5" fill="${tom(c, -.1)}"/><ellipse cx="8" rx="10" ry="6.5" fill="${tom(c, -.1)}"/><circle r="5" fill="${tom(c, .2)}"/></g>`
          },
          /* 12 surfista */
          { back: c => `<path d="${M_BOB}" fill="${c}"/>`, front: c => `<path d="${F_LADO}" fill="${c}"/>` },
          /* 13 chanel com franja reta */
          { back: c => `<path d="${M_BOB}" fill="${c}"/>`, front: c => `<path d="${F_RETA}" fill="${c}"/>` },
          /* 14 longo liso */
          { back: c => `<path d="${M_LONGO}" fill="${c}"/>`, front: c => `<path d="${F_MEIO_FULL}" fill="${c}"/>` },
          /* 15 rabo de cavalo */
          {
            back: c => `<path d="M118 36C162 22 194 62 180 126C176 152 152 158 148 142C162 112 158 86 128 76Z" fill="${c}"/><path d="${M_CAP}" fill="${c}"/>`,
            front: c => `<path d="${F_ARCO}" fill="${c}"/><rect x="124" y="46" width="14" height="7" rx="3.5" fill="#ec4899" transform="rotate(-30 131 49)"/>`
          },
          /* 16 coques duplos */
          {
            back: c => par(`<circle cx="64" cy="34" r="19" fill="${c}"/>`) + `<path d="${M_CAP}" fill="${c}"/>`,
            front: c => `<path d="${F_ARCO}" fill="${c}"/>` + par(`<rect x="55" y="44" width="14" height="5" rx="2.5" fill="#ec4899" transform="rotate(-35 62 46)"/>`)
          },
          /* 17 topete */
          {
            back: () => '',
            front: (c, f) => hug(17, c, f, A_ALTO, 13, 'M56 86C40 44 62 8 108 10C150 12 158 48 142 86Z')
          },
          /* 18 cachos curtos */
          {
            back: c => bolas(c, [[68, 58, 22], [100, 44, 26], [132, 58, 22], [54, 88, 16], [146, 88, 16], [58, 108, 12], [142, 108, 12]]),
            front: c => bolas(c, [[74, 60, 12], [88, 52, 13], [104, 50, 13], [120, 55, 12], [130, 68, 10], [68, 72, 10]])
          },
          /* 19 franja de lado */
          { back: c => `<path d="${M_BOB}" fill="${c}"/>`, front: c => `<path d="${F_LADO2}" fill="${c}"/>` },
          /* 20 moicano */
          {
            back: () => '',
            front: (c, f) => FADE(20, c, f) + `<path d="M86 58L88 26L94 40L97 10L104 38L108 8L112 40L116 26L116 58Z" fill="${c}"/>`
          },
          /* 21 undercut */
          {
            back: () => '',
            front: (c, f) => FADE(21, c, f) + hug(21, c, f, A_TOPO, 14, 'M58 78C50 36 76 20 106 22C136 24 150 42 142 78Z')
          },
          /* 22 longo ondulado */
          {
            back: c => `<path d="${M_ONDA}" fill="${c}"/>`,
            front: c => `<path d="${F_MEIO_FULL}" fill="${c}"/>`
          },
          /* ---- masculinos e novos ---- */
          /* 23 social */
          { back: () => '', front: (c, f) => hug(23, c, f, A_LADO, 12, 'M60 78C54 40 78 30 104 30C130 30 148 40 140 78Z') + fio(c, 'M92 36Q97 48 102 60', 2.4) },
          /* 24 degradê */
          { back: () => '', front: (c, f) => FADE(24, c, f) + hug(24, c, f, A_TOPO, 12, 'M60 74C54 38 78 28 104 28C130 28 146 40 140 74Z') },
          /* 25 flat top */
          { back: () => '', front: (c, f) => FADE(25, c, f) + hug(25, c, f, A_TOPO, 12, 'M62 74V32Q62 22 72 22H128Q138 22 138 32V74Z') },
          /* 26 espetado */
          { back: () => '', front: (c, f) => hug(26, c, f, A_LADO, 12, 'M58 80L62 38L72 54L78 22L90 46L100 14L110 46L122 22L128 54L138 38L142 80Z') },
          /* 27 crespo curto */
          { back: () => '', front: (c, f) => hug(27, c, f, A_CURTO, 24) + bolas(c, [[70, 48, 10], [84, 40, 10], [100, 37, 10], [116, 40, 10], [130, 48, 10], [62, 62, 8], [138, 62, 8]]) },
          /* 28 rente com risco */
          { back: () => '', front: (c, f) => hug(28, c, f, A_ANG, 10, '', .95) },
          /* 29 para trás */
          { back: () => '', front: (c, f) => hug(29, c, f, A_ALTO, 13, 'M58 84C46 42 66 16 104 16C142 16 156 46 142 84Z') + fio(c, 'M84 58C80 44 82 32 90 24') + fio(c, 'M102 56C100 42 102 30 108 22') + fio(c, 'M118 58C120 46 124 34 130 28') },
          /* 30 coque masculino */
          {
            back: c => `<circle cx="100" cy="18" r="15" fill="${c}"/>`,
            front: (c, f) => FADE(30, c, f) + hug(30, c, f, A_TOPO, 12, 'M60 74C54 40 78 30 104 30C130 30 146 40 140 74Z') + `<rect x="90" y="26" width="20" height="5" rx="2.5" fill="#1f2937"/>`
          },
          /* 31 cacheado com degradê */
          { back: () => '', front: (c, f) => FADE(31, c, f) + hug(31, c, f, A_TOPO, 14) + bolas(c, [[72, 42, 12], [86, 34, 13], [102, 32, 13], [118, 34, 13], [130, 42, 12], [68, 56, 9], [134, 56, 9]]) },
          /* 32 franja francesa */
          { back: () => '', front: (c, f) => hug(32, c, f, 'M30 0H170V98H131V68Q100 62 69 68V98H30Z', 12, 'M60 78C54 42 78 32 104 32C130 32 148 42 140 78Z') },
          /* 33 mullet */
          {
            back: c => `<path d="M54 100C46 130 52 152 64 162Q100 172 136 162C148 152 154 130 146 100Z" fill="${c}"/>`,
            front: (c, f) => hug(33, c, f, A_LADO, 13, 'M60 78C54 38 78 28 104 28C130 28 148 38 140 78Z') + par(`<path d="M58 92C54 112 56 130 62 146Q68 150 74 142C71 128 72 112 72 96Z" fill="${c}"/>`)
          },
          /* 34 trancinhas rente */
          { back: () => '', front: (c, f) => hug(34, c, f, A_CURTO, 11) + fio(c, 'M80 62C78 54 80 46 85 40', 2.2) + fio(c, 'M92 60C91 52 92 44 96 38', 2.2) + fio(c, 'M104 60C105 52 106 44 110 38', 2.2) + fio(c, 'M116 62C118 54 120 46 124 42', 2.2) + fio(c, 'M70 76C68 64 70 54 76 46', 2.2) + fio(c, 'M130 76C132 64 130 54 124 46', 2.2) },
          /* 35 bagunçado */
          { back: () => '', front: (c, f) => hug(35, c, f, A_LADO, 13, 'M54 84C44 48 56 22 84 20L92 30L104 16L116 28L130 20C150 28 152 54 144 84Z') },
          /* 36 longo com coque alto */
          {
            back: c => `<circle cx="100" cy="14" r="19" fill="${c}"/><path d="${M_LONGO}" fill="${c}"/>`,
            front: c => `<path d="${F_LADO}" fill="${c}"/><rect x="87" y="25" width="26" height="6" rx="3" fill="#ec4899"/>`
          },
          /* 37 franja cortininha */
          {
            back: c => `<path d="${M_MED}" fill="${c}"/>`,
            front: c => `<path d="M50 90C42 40 70 20 102 20C134 20 158 40 150 90H138C138 84 134 78 126 76C116 74 108 62 100 52C92 62 84 74 74 76C66 78 62 84 62 90H50Z" fill="${c}"/>`
          },
          /* ---- cacheados novos (38-46) ---- */
          /* 38 cachos longos: coroa de cachos + cachos em espiral caindo nos ombros */
          {
            back: c => `<path d="${M_LONGO}" fill="${tom(c, -.14)}"/>` + anel(c, 100, 72, 56, 50, 15, 17, 158, 382) + espiral(c, 46, 100, 7, 13, 3, 1) + espiral(c, 154, 100, 7, 13, 3, -1),
            front: c => espiral(c, 55, 100, 8, 12, 3.5, 1) + espiral(c, 145, 100, 8, 12, 3.5, -1)
              + curls(c, [[66, 72, 10], [76, 60, 11], [89, 52, 12], [103, 49, 12], [117, 52, 12], [129, 60, 11], [136, 72, 10]])
          },
          /* 39 cacheado volumoso: cachos grandes até o queixo */
          {
            back: c => `<ellipse cx="100" cy="86" rx="58" ry="54" fill="${tom(c, -.14)}"/>` + anel(c, 100, 74, 58, 52, 14, 19, 150, 390)
              + par(curls(c, [[47, 104, 16], [44, 124, 15], [50, 140, 12]])),
            front: c => curls(c, [[70, 60, 12], [84, 52, 13], [100, 49, 13], [116, 52, 13], [130, 60, 12], [63, 78, 10], [137, 78, 10]])
          },
          /* 40 cacheado com franja de cachos */
          {
            back: c => `<path d="${M_BOB}" fill="${tom(c, -.14)}"/>` + anel(c, 100, 72, 54, 48, 13, 16, 160, 380) + par(curls(c, [[48, 106, 14], [46, 126, 13], [52, 142, 11]])),
            front: c => curls(c, [[72, 62, 10], [82, 58, 10.5], [92, 56, 10], [102, 55, 10.5], [112, 56, 10], [122, 58, 10.5], [132, 62, 10], [64, 76, 9], [136, 76, 9]])
          },
          /* 41 dois puffs */
          {
            back: c => `<path d="${M_CAP}" fill="${tom(c, -.14)}"/>` + par(curls(c, [[62, 30, 14], [49, 38, 10], [75, 36, 10], [57, 16, 10], [70, 17, 10], [62, 46, 9]])),
            front: c => `<path d="${F_ARCO}" fill="${c}"/>` + curls(c, [[80, 56, 7], [91, 53, 7], [102, 52, 7], [113, 53, 7], [124, 56, 7]])
              + par(`<rect x="52" y="40" width="20" height="6" rx="3" fill="#ec4899" transform="rotate(-20 62 43)"/>`)
          },
          /* 42 bob cacheado */
          {
            back: c => `<path d="${M_BOB}" fill="${tom(c, -.14)}"/>` + anel(c, 100, 72, 56, 50, 15, 16, 155, 385) + par(curls(c, [[46, 108, 15], [45, 128, 14], [51, 142, 12]])),
            front: c => curls(c, [[68, 70, 10], [78, 58, 11], [91, 52, 12], [104, 50, 12], [117, 53, 12], [129, 60, 11], [136, 72, 10]])
          },
          /* 43 cacheado de lado: um lado longo, o outro curto */
          {
            back: c => `<path d="${M_MED}" fill="${tom(c, -.14)}"/>` + anel(c, 100, 72, 56, 50, 15, 17, 155, 385) + espiral(c, 47, 104, 9, 13, 3.5, 1) + curls(c, [[153, 106, 14], [155, 124, 12]]),
            front: c => espiral(c, 57, 86, 5, 11, 3, 1) + curls(c, [[66, 70, 11], [76, 58, 12], [90, 51, 13], [106, 49, 13], [120, 53, 12], [132, 62, 11], [138, 76, 9]])
          },
          /* 44 rabo cacheado */
          {
            back: c => `<path d="${M_CAP}" fill="${tom(c, -.14)}"/>` + curls(c, [[152, 40, 15], [165, 56, 13], [156, 72, 13]]) + espiral(c, 164, 84, 7, 12, 4, -1),
            front: c => `<path d="${F_ARCO}" fill="${c}"/>` + curls(c, [[80, 56, 7], [91, 53, 7], [102, 52, 7], [113, 53, 7], [124, 56, 7]])
              + `<rect x="132" y="38" width="16" height="7" rx="3.5" fill="#ec4899" transform="rotate(-35 140 41)"/>`
          },
          /* 45 twist-out: cachos pequenos e definidos */
          {
            back: c => `<ellipse cx="100" cy="84" rx="54" ry="50" fill="${tom(c, -.14)}"/>` + anel(c, 100, 74, 55, 49, 20, 12, 150, 390) + anel(c, 100, 78, 40, 34, 12, 12, 160, 380),
            front: c => curls(c, [[70, 62, 9], [80, 55, 9], [90, 51, 9], [100, 49, 9], [110, 51, 9], [120, 55, 9], [130, 62, 9], [63, 78, 8], [137, 78, 8]])
          },
          /* 46 chiquinhas cacheadas */
          {
            back: c => `<path d="${M_CAP}" fill="${tom(c, -.14)}"/>` + par(curls(c, [[44, 90, 14], [37, 106, 12], [48, 108, 11]]) + espiral(c, 42, 116, 6, 12, 3, 1)),
            front: c => `<path d="${F_ARCO}" fill="${c}"/>` + curls(c, [[80, 56, 7], [91, 53, 7], [102, 52, 7], [113, 53, 7], [124, 56, 7]])
              + par(`<circle cx="52" cy="86" r="6" fill="#ec4899"/>`)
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
          `<path d="M62 67C58 20 142 20 138 67C120 62 80 62 62 67Z" fill="#ef4444" ${ctr}/><path d="M100 24V63M82 28C78 40 76 52 78 63M118 28C122 40 124 52 122 63" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="1.6"/><circle cx="100" cy="25" r="4.5" fill="#b91c1c"/><g transform="translate(100 46)">${notaMini('#fff', .7)}</g><path d="M52 66C70 58 130 58 148 66C144 72 56 72 52 66Z" fill="#b91c1c" ${ctr}/><path d="M60 65C78 60 122 60 140 65" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="2" stroke-linecap="round"/>`,
          /* 3 laço */
          `<g transform="translate(74 36) scale(1.15)"><path d="M0 0L-20 -11V11Z" fill="#ec4899" ${ctr}/><path d="M0 0L20 -11V11Z" fill="#ec4899" ${ctr}/><circle r="5.5" fill="#be185d"/></g>`,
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
          `<path d="M62 62C58 18 142 18 138 62Z" fill="#f97316" ${ctr}/>${[...Array(7)].map((_, k) => `<path d="M${72 + k * 9.4} 52l3.4-3.2l3.4 3.2l-3.4 3.2z" fill="#fff" fill-opacity=".75"/>`).join('')}<path d="M64 44Q100 34 136 44" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><rect x="57" y="56" width="86" height="13" rx="6.5" fill="#ea580c" ${ctr}/><path d="${[...Array(8)].map((_, k) => `M${68 + k * 9.2} 58.5V66.5`).join('')}" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.6" stroke-linecap="round"/><circle cx="100" cy="26" r="9" fill="#fed7aa" ${ctr}/>`,
          /* 13 headset com microfone */
          FONE + `<path d="M56 112Q58 132 84 128" fill="none" stroke="#1f2937" stroke-width="3" stroke-linecap="round"/><circle cx="87" cy="128" r="4.5" fill="#1f2937"/>`,
          /* 14 concha no cabelo */
          `<g transform="translate(72 54) rotate(-20)"><path d="M0 9L-10 -4Q0 -15 10 -4Z" fill="#fbcfe8" stroke="#f472b6" stroke-width="2" stroke-linejoin="round"/><path d="M0 9V-8M-5 6L-5 -6M5 6L5 -6" stroke="#f472b6" stroke-width="1.2"/></g>`,
          /* ---- novos ---- */
          /* 15 boina */
          `<path d="M50 64C44 30 78 14 108 18C140 22 152 46 144 64C120 69 74 69 50 64Z" fill="#be123c" ${ctr}/><path d="M52 62C76 67 122 67 142 62" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="2.6" stroke-linecap="round"/><path d="M92 28C100 24 112 24 118 30" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3.5" stroke-linecap="round"/><rect x="104" y="12" width="7" height="8" rx="3" fill="#9f1239"/>`,
          /* 16 chapéu bucket com notinha */
          `<path d="M64 62L68 28C84 20 116 20 132 28L136 62Z" fill="#38bdf8" ${ctr}/><path d="M64 54H136V62H64Z" fill="#0ea5e9"/><g transform="translate(100 40)">${notaMini('#fff', .8)}</g><path d="M72 36Q100 30 128 36" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2.4" stroke-linecap="round"/><path d="M46 66C58 56 142 56 154 66C150 72 138 68 100 68C62 68 50 72 46 66Z" fill="#0ea5e9" ${ctr}/>`,
          /* 17 faixa anos 80 */
          `<path d="M58 68C70 46 130 46 142 68" fill="none" stroke="#f472b6" stroke-width="9" stroke-linecap="round"/><path d="M58 68C70 46 130 46 142 68" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="1.6" transform="translate(0 -2.6)"/><path d="M58 68C70 46 130 46 142 68" fill="none" stroke="#fde047" stroke-width="1.6" transform="translate(0 2.6)"/>`,
          /* 18 notinhas voando */
          nota(42, 54, .85, '#ec4899', 1) + nota(160, 46, .9, '#38bdf8', 1) + nota(150, 20, .6, '#fde047', 1) + nota(50, 24, .6, '#a855f7', 1),
          /* 19 orelhas de gato */
          `<path d="M62 62C78 46 122 46 138 62" fill="none" stroke="#1f2937" stroke-width="5" stroke-linecap="round"/><path d="M62 56L60 24L86 42Z" fill="#1f2937" ${ctr}/><path d="M66 50L65 34L78 42Z" fill="#f9a8d4"/><path d="M138 56L140 24L114 42Z" fill="#1f2937" ${ctr}/><path d="M134 50L135 34L122 42Z" fill="#f9a8d4"/>`
        ];
      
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
          const cobre = CHAPEUS.includes(c.acess);
          const CLIP_CHAPEU = '<defs><clipPath id="nwSemChapeu"><path d="M0 200V96H42Q44 78 56 70H144Q156 78 158 96H200V200Z"/></clipPath></defs>';
          const sh = x => cobre ? `<g clip-path="url(#nwSemChapeu)">${x}</g>` : x;
          const orelha = x => `<circle cx="${x}" cy="94" r="8" fill="${p}"/><circle cx="${x}" cy="94" r="4" fill="#ff5a7a" fill-opacity=".22"/>`;
          return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">`
            + fundoSvg(c.fundo) + (cobre ? CLIP_CHAPEU : '') + sh(H.back(hc, FACES[c.formato]))
            + `<rect x="88" y="110" width="24" height="36" fill="${p}"/><ellipse cx="100" cy="129" rx="12" ry="7" fill="#000" fill-opacity=".14"/>`
            + ROUPAS[c.roupa](rc, p)
            + orelha(64) + orelha(136)
            + `<path d="${FACES[c.formato]}" fill="${p}"/>`
            + `<ellipse cx="86" cy="58" rx="11" ry="5" fill="#fff" fill-opacity=".13" transform="rotate(-18 86 58)"/>`
            + `<circle cx="76" cy="104" r="6.5" fill="#ff5a7a" fill-opacity=".22"/><circle cx="124" cy="104" r="6.5" fill="#ff5a7a" fill-opacity=".22"/>`
            + DETALHES[c.detalhe]()
            + `<path d="M101 93Q104 100 102 103" fill="none" stroke="#000" stroke-opacity=".16" stroke-width="2.2" stroke-linecap="round"/><path d="M96 104.5Q100 107.5 104 104.5" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2.2" stroke-linecap="round"/>`
            + `<g transform="translate(84 88)">${OLHOS[c.olhos](0)}</g><g transform="translate(116 88)">${OLHOS[c.olhos](1)}</g>`
            + `<g transform="translate(84 73)">${SOBRANCELHAS[c.sobrancelha]}</g><g transform="translate(116 73) scale(-1 1)">${SOBRANCELHAS[c.sobrancelha]}</g>`
            + BARBAS[c.barba](hc) + BOCAS[c.boca] + sh(H.front(hc, FACES[c.formato])) + OCULOS[c.oculos] + ACESS[c.acess]
            + '</svg>';
        }
      
        // ---------- Nomes (dicas ao passar o mouse e leitores de tela) ----------
        const NOMES = {
          formato: ['Redondo', 'Oval', 'Quadrado', 'Coração', 'Bochechudo'],
          detalhe: ['Nenhum', 'Sardas', 'Vitiligo', 'Sinal', 'Protetor colorido', 'Bochechas coradas', 'Covinhas', 'Estrelinhas', 'Glitter'],
          olhos: ['Clássico', 'Sorridente', 'Estrelinha', 'Bolinha', 'Piscadinha', 'Cílios', 'Chocolate', 'Apaixonado', 'Olhão', 'Arco-íris', 'Sonolento'],
          sobrancelha: ['Fina', 'Grossa', 'Arqueada', 'Sem sobrancelha', 'Surpresa', 'Reta', 'Triste', 'Brava'],
          boca: ['Sorriso', 'Aberta', 'Neutra', 'Cantando', 'Risadinha', 'Sorriso de lado', 'Beijinho', 'Língua de fora', 'Covinhas', 'Gargalhada'],
          cabelo: ['Careca', 'Curto', 'Liso médio', 'Black power', 'Coque', 'Maria-chiquinha', 'Cacheado longo', 'Tranças', 'Dreads', 'Raspado', 'Hijab', 'Turbante', 'Ondas de surfista',
            'Chanel', 'Longo liso', 'Rabo de cavalo', 'Coques duplos', 'Topete', 'Cachos curtos', 'Franja de lado', 'Moicano', 'Undercut', 'Longo ondulado',
            'Social', 'Degradê', 'Flat top', 'Espetado', 'Crespo curto', 'Rente com risco', 'Para trás', 'Coque masculino', 'Cacheado com fade', 'Franja francesa', 'Mullet', 'Trancinhas rente', 'Bagunçado', 'Longo com coque alto', 'Franja cortininha',
            'Cachos longos', 'Cacheado volumoso', 'Cacheado com franja', 'Dois puffs', 'Bob cacheado', 'Cacheado de lado', 'Rabo cacheado', 'Twist-out', 'Chiquinhas cacheadas'],
          barba: ['Sem barba', 'Bigode', 'Barba rala', 'Barba cheia', 'Cavanhaque', 'Costeletas', 'Barba longa'],
          oculos: ['Sem óculos', 'Redondo', 'Quadrado', 'Escuro', 'Sol azul-mar', 'Sol coração', 'Gatinho', 'Aviador', 'Hexagonal'],
          acess: ['Nenhum', 'Fone de música', 'Boné com notinha', 'Laço', 'Florzinha', 'Chapéu de palha', 'Hibisco', 'Colar de conchas', 'Aparelho auditivo',
            'Brincos de argola', 'Bandana', 'Coroa de flores', 'Gorro com pompom', 'Headset', 'Concha no cabelo',
            'Boina', 'Chapéu bucket', 'Faixa anos 80', 'Notinhas voando', 'Orelhas de gato'],
          roupa: ['Camiseta', 'Moletom', 'Gola alta retrô', 'Camisa', 'Camisa havaiana', 'Regata', 'Camiseta de música', 'Jaqueta jeans', 'Suéter listrado', 'Polo', 'Camiseta de surf', 'Macacão', 'Jaqueta de banda', 'Camiseta cassete', 'Fones no pescoço', 'Retrô anos 80', 'Cardigã'],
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
      
        // ---------- Legenda do preview ----------
        if (!document.getElementById('nw-legenda-css')) {
          const st = document.createElement('style');
          st.id = 'nw-legenda-css';
          st.textContent = '.ed-legenda{position:absolute;z-index:3;left:50%;bottom:62px;transform:translateX(-50%);padding:9px 20px;border-radius:999px;background:#fff;color:#4b3f8f;font-size:13px;font-weight:700;white-space:nowrap;box-shadow:0 8px 20px rgba(0,51,153,.18)}'
            + '.dark-mode .ed-legenda{background:var(--card-bg);color:var(--text-main)}';
          document.head.appendChild(st);
        }
        const previa = $('stage').parentElement;
        if (previa && !previa.querySelector('.ed-legenda')) {
          const leg = document.createElement('div');
          leg.className = 'ed-legenda';
          leg.textContent = '100% você. 100% NoteWave.';
          previa.appendChild(leg);
        }
      
        desenharAbas();
        desenharCorpo();
        atualizar();
      });