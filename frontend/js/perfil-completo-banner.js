/* NoteWave – banner adaptativo + interações. Carregue DEPOIS do perfil-completo.js.
   O perfil-completo.js chama window.nwPerfilDesenhado(perfil, api) no fim de desenhar(). */
   (function () {
    const $ = id => document.getElementById(id);
    const ls = window.localStorage;
    const COR_PADRAO_FOTO = '#2a5298';
    const COR_PADRAO_AVATAR = '#f3d9ff';
    const CORES = ['#2a5298', '#38bdf8', '#7c3aed', '#ec4899', '#ef4444', '#f97316', '#eab308', '#10b981', '#0f766e', '#334155'];
    let contou = false;
  
    // Ajuste aqui se o seu backend marcar de outro jeito se a imagem é avatar ou foto enviada
    const ehAvatar = p => p.fotoTipo ? p.fotoTipo === 'avatar' : /avatar/i.test(p.foto || '');
  
    function corSalva(p) {
      if (p.bannerCor) return p.bannerCor;
      if (p.souEu) { try { return ls.getItem('nw_banner_cor'); } catch (e) {} }
      return null;
    }
  
    function aplicarCor(banner, cor) { banner.style.setProperty('--c', cor); }
  
    // Número do cenário que a pessoa escolheu no editor de avatar
    function indiceFundo(p) {
      if (Number.isInteger(p.avatarFundo)) return p.avatarFundo;                       // vindo do servidor (vale para qualquer perfil)
      if (p.souEu) { try { const c = JSON.parse(ls.getItem('noteWave_avatarConfig')); if (c && Number.isInteger(c.fundo)) return c.fundo; } catch (e) {} }
      return null;
    }
  
    // Fundo do banner no modo avatar: o cenário redesenhado em largura de banner (continuação exata).
    // Se não souber o cenário, usa a borda da própria imagem esticada (plano B).
    function fundoAvatar(banner, avatar, src, idx) {
      const svg = avatar && window.nwFundoSvg && Number.isInteger(idx) ? window.nwFundoSvg(idx) : '';
      let w = banner.querySelector('.pc-bgsvg');
      if (!svg) { if (w) w.remove(); }
      else {
        if (!w) { w = document.createElement('div'); w.className = 'pc-bgsvg'; banner.insertBefore(w, banner.firstChild); }
        if (w.dataset.i !== String(idx)) { w.innerHTML = svg; w.dataset.i = idx; }
      }
      ['esq', 'dir'].forEach(l => {
        let d = banner.querySelector('.pc-bgx.' + l);
        if (!avatar || svg) { if (d) d.remove(); return; }
        if (!d) { d = document.createElement('div'); d.className = 'pc-bgx ' + l; banner.insertBefore(d, banner.firstChild); }
        d.style.backgroundImage = 'url("' + src + '")';
      });
    }
  
    function contar() {
      if (contou) return;
      contou = true;
      ['pcSeq', 'pcMoedas', 'pcRecorde', 'pcSeqDesafios', 'pcMedalhas'].forEach(id => {
        const el = $(id), alvo = parseInt(el.textContent, 10);
        if (!alvo || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const ini = performance.now(), dur = 700 + Math.min(alvo, 300) * 2;
        (function passo(t) {
          const k = Math.min(1, (t - ini) / dur);
          el.textContent = Math.round(alvo * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(passo);
        })(ini);
      });
    }
  
    function notinhas(e, banner) {
      const r = banner.getBoundingClientRect();
      ['♪', '♫', '♩', '♬', '♪', '♫'].forEach((n, i) => {
        const s = document.createElement('span');
        s.className = 'pc-nota'; s.textContent = n;
        s.style.left = (e.clientX - r.left - 8 + (Math.random() * 40 - 20)) + 'px';
        s.style.top = (e.clientY - r.top - 8) + 'px';
        s.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
        s.style.setProperty('--rot', (Math.random() * 60 - 30) + 'deg');
        s.style.animationDelay = i * 40 + 'ms';
        banner.appendChild(s);
        setTimeout(() => s.remove(), 1400);
      });
    }
  
    function montarPaleta(banner, perfil, api) {
      let btn = $('pcPaletaBtn');
      if (!perfil.souEu || ehAvatar(perfil)) { if (btn) btn.hidden = true; const o = $('pcPaleta'); if (o) o.remove(); return; }
      if (!btn) {
        btn = document.createElement('button');
        btn.id = 'pcPaletaBtn'; btn.type = 'button'; btn.className = 'pc-paleta-btn';
        btn.title = 'Cor do banner'; btn.setAttribute('aria-label', 'Mudar cor do banner');
        btn.innerHTML = '<i class="ph ph-palette"></i>';
        banner.appendChild(btn);
        btn.addEventListener('click', e => { e.stopPropagation(); abrir(); });
        document.addEventListener('click', e => { const p = $('pcPaleta'); if (p && !p.contains(e.target)) p.remove(); });
      }
      btn.hidden = false;
  
      function escolher(cor) {
        aplicarCor(banner, cor);
        perfil.bannerCor = cor;
        try { ls.setItem('nw_banner_cor', cor); } catch (e) {}
        api('/me/banner', { method: 'PUT', body: JSON.stringify({ cor }) }).catch(() => {});  // se o servidor ainda não tiver a rota, fica só no aparelho
        document.querySelectorAll('.pc-cor').forEach(b => b.classList.toggle('ativa', b.dataset.cor === cor));
      }
      function abrir() {
        if ($('pcPaleta')) { $('pcPaleta').remove(); return; }
        const atual = (perfil.bannerCor || corSalva(perfil) || COR_PADRAO_FOTO).toLowerCase();
        const box = document.createElement('div');
        box.id = 'pcPaleta'; box.className = 'pc-paleta';
        box.innerHTML = '<p>Cor do banner</p><div class="pc-cores"></div>' +
          '<label class="pc-cor-livre">Outra cor<input type="color" value="' + (/^#[0-9a-f]{6}$/.test(atual) ? atual : COR_PADRAO_FOTO) + '"></label>';
        const grade = box.querySelector('.pc-cores');
        CORES.forEach(c => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'pc-cor' + (c === atual ? ' ativa' : ''); b.dataset.cor = c;
          b.style.setProperty('--k', c); b.setAttribute('aria-label', 'Cor ' + c);
          b.addEventListener('click', () => escolher(c));
          grade.appendChild(b);
        });
        box.querySelector('input').addEventListener('input', e => escolher(e.target.value));
        box.addEventListener('click', e => e.stopPropagation());
        banner.appendChild(box);
      }
    }
  
    function montarCompartilhar(perfil) {
      const botoes = document.querySelector('.pc-info .pc-botoes:not(.pc-bio-edit .pc-botoes):not(.pc-gostos-edit .pc-botoes)');
      let b = $('pcBtnCompartilhar');
      if (perfil.restrito) { if (b) b.hidden = true; return; }
      if (!b && botoes) {
        b = document.createElement('button');
        b.id = 'pcBtnCompartilhar'; b.type = 'button'; b.className = 'btn-secondary pc-compartilhar';
        b.innerHTML = '<i class="ph ph-share-network"></i><span>Compartilhar perfil</span>';
        b.addEventListener('click', async () => {
          const url = new URL('perfil-completo.html?u=' + encodeURIComponent(perfil.id), location.href).href;
          const rot = b.querySelector('span'), orig = 'Compartilhar perfil';
          try { if (navigator.share) { await navigator.share({ title: 'NoteWave - ' + perfil.nome, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
          try { await navigator.clipboard.writeText(url); rot.textContent = 'Link copiado! ✓'; }
          catch (e) { window.prompt('Copie o link do perfil:', url); }
          setTimeout(() => { rot.textContent = orig; }, 2000);
        });
        botoes.appendChild(b);
      }
      if (b) b.hidden = false;
    }
  
    window.nwPerfilDesenhado = function (perfil, api) {
      const banner = document.querySelector('.pc-banner');
      if (!banner) return;
      const avatar = ehAvatar(perfil);
      banner.classList.toggle('modo-avatar', avatar);
      banner.classList.toggle('modo-foto', !avatar);
      aplicarCor(banner, avatar ? (perfil.bannerCor || COR_PADRAO_AVATAR) : (corSalva(perfil) || COR_PADRAO_FOTO));
  
      fundoAvatar(banner, avatar, $('pcFoto').src, indiceFundo(perfil));
      montarPaleta(banner, perfil, api);
      montarCompartilhar(perfil);
  
      const av = banner.querySelector('.pc-avatar');
      if (av && !av.dataset.vivo) {
        av.dataset.vivo = '1';
        av.addEventListener('click', e => notinhas(e, banner));
      }
      if (!perfil.restrito) contar();
    };
  })();