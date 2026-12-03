// Carrossel das medalhas no celular: envolve a grade existente, sem mexer no HTML.
(() => {
    const grid = document.querySelector('.grid-medalhas');
    if (!grid) return;
  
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
  
    const cards = () => [...grid.querySelectorAll('.card-medalha')];
    const reduzir = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  
    // qual card está mais perto do centro da grade
    function atual() {
      const centro = grid.scrollLeft + grid.clientWidth / 2;
      let melhor = 0, dist = Infinity;
      cards().forEach((c, i) => {
        const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - centro);
        if (d < dist) { dist = d; melhor = i; }
      });
      return melhor;
    }
  
    function irPara(i) {
      const lista = cards();
      const c = lista[Math.max(0, Math.min(lista.length - 1, i))];
      if (!c) return;
      grid.scrollTo({
        left: c.offsetLeft - (grid.clientWidth - c.offsetWidth) / 2,
        behavior: reduzir() ? 'auto' : 'smooth'
      });
    }
  
    function desenharPontos() {
      pontos.textContent = '';
      cards().forEach((c, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'car-ponto';
        b.setAttribute('aria-label', 'Ir para a medalha ' + (i + 1));
        b.onclick = () => irPara(i);
        pontos.appendChild(b);
      });
    }
  
    function atualizar() {
      const i = atual(), n = cards().length;
      [...pontos.children].forEach((p, k) => p.classList.toggle('ativo', k === i));
      ant.disabled = i <= 0;
      prox.disabled = i >= n - 1;
    }
  
    ant.onclick = () => irPara(atual() - 1);
    prox.onclick = () => irPara(atual() + 1);
    grid.addEventListener('scroll', () => requestAnimationFrame(atualizar), { passive: true });
    window.addEventListener('resize', atualizar);
  
    desenharPontos();
    atualizar();
  })();