// Carrossel das medalhas no celular. Serve para duas páginas, sem mexer no HTML:
//   - Medalhas: grade .grid-medalhas com cards .card-medalha
//   - Perfil:   grade .badges-grid com itens .badge-item (criados pelo perfil.js)
(() => {
    const grid = document.querySelector('.grid-medalhas, .badges-grid');
    if (!grid) return;
  
    const SELETOR_ITEM = '.card-medalha, .badge-item';
  
    const wrap = document.createElement('div');
    wrap.className = 'car-wrap';
    grid.parentNode.insertBefore(wrap, grid);
    wrap.appendChild(grid);
  
    const mkSeta = (cls, rotulo, icone) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'car-seta ' + cls;
      b.setAttribute('aria-label', rotulo);
      b.innerHTML = `<i class="ph ph-${icone}" aria-hidden="true"></i>`;
      return b;
    };
    const ant = mkSeta('car-seta--ant', 'Medalha anterior', 'caret-left');
    const prox = mkSeta('car-seta--prox', 'Próxima medalha', 'caret-right');
    const pontos = document.createElement('div');
    pontos.className = 'car-pontos';
    wrap.append(ant, prox, pontos);
  
    const itens = () => [...grid.querySelectorAll(SELETOR_ITEM)];
    const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
    // qual item está mais perto do centro da grade
    function atual() {
      const centro = grid.scrollLeft + grid.clientWidth / 2;
      let melhor = 0, dist = Infinity;
      itens().forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centro);
        if (d < dist) { dist = d; melhor = i; }
      });
      return melhor;
    }
  
    function irPara(i) {
      const lista = itens();
      const c = lista[Math.max(0, Math.min(lista.length - 1, i))];
      if (!c) return;
      grid.scrollTo({
        left: c.offsetLeft - (grid.clientWidth - c.offsetWidth) / 2,
        behavior: reduzir() ? 'auto' : 'smooth'
      });
    }
  
    function desenharPontos() {
      pontos.textContent = '';
      itens().forEach((c, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'car-ponto';
        b.setAttribute('aria-label', 'Ir para a medalha ' + (i + 1));
        b.onclick = () => irPara(i);
        pontos.appendChild(b);
      });
    }
  
    function atualizar() {
      const i = atual(), n = itens().length;
      [...pontos.children].forEach((p, k) => p.classList.toggle('ativo', k === i));
      ant.disabled = i <= 0;
      prox.disabled = i >= n - 1;
    }
  
    ant.onclick = () => irPara(atual() - 1);
    prox.onclick = () => irPara(atual() + 1);
    grid.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
    window.addEventListener('resize', atualizar);
  
    // No Perfil, o perfil.js (re)cria as medalhas depois que a página carrega:
    // quando a lista mudar, refaz as bolinhas.
    new MutationObserver(() => { desenharPontos(); atualizar(); })
      .observe(grid, { childList: true });
  
    desenharPontos();
    atualizar();
  })();