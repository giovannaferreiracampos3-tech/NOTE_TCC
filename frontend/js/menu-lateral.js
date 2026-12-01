/* Menu NoteWave: marca a página atual, controla o botão "Mais" e mostra a foto/avatar no Perfil */
(function () {
    var menu = document.getElementById('nwMenu');
    if (!menu) return;
    var botao = menu.querySelector('.nw-more');
    var janela = menu.querySelector('.nw-popup');
  
    function nome(caminho) { return caminho.split('/').pop().replace(/\.html$/, ''); }
    var atual = nome(location.pathname);
  
    menu.querySelectorAll('a.nw-item, a.nw-link').forEach(function (a) {
      if (nome(a.getAttribute('href')) === atual) {
        a.classList.add('active');
        a.setAttribute('aria-current', 'page');
      }
    });
  
    /* se a página atual está dentro do "Mais", destaca o botão "Mais" */
    function marcarMais() {
      var ativo = menu.querySelector('.active');
      var visivelNaBarra = Array.prototype.some.call(
        menu.querySelectorAll('a.nw-item.active'),
        function (a) { return a.offsetParent !== null; });
      botao.classList.toggle('active', !!ativo && !visivelNaBarra);
    }
  
    function abrir(sim) {
      janela.hidden = !sim;
      botao.setAttribute('aria-expanded', String(sim));
    }
  
    botao.addEventListener('click', function () { abrir(janela.hidden); });
    document.addEventListener('click', function (e) {
      if (!botao.contains(e.target) && !janela.contains(e.target)) abrir(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !janela.hidden) { abrir(false); botao.focus(); }
    });
    menu.addEventListener('focusout', function (e) {
      if (e.relatedTarget && e.relatedTarget !== botao && !janela.contains(e.relatedTarget)) abrir(false);
    });
    window.addEventListener('resize', function () { abrir(false); marcarMais(); });
  
    /* ---------- ícones padronizados: bolinha colorida + desenho branco ---------- */
    function icone(cor, desenho) {
      return '<svg class="nw-ic" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' +
        '<circle cx="16" cy="16" r="15" fill="' + cor + '" stroke="#fff" stroke-width="1.5"/>' +
        '<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        desenho + '</g></svg>';
    }
  
    /* para mudar a cor de um ícone, troque o primeiro valor da linha dele */
    var ICONES = {
      'perfil': icone('#1c8fe0', '<circle cx="16" cy="12.5" r="4"/><path d="M8.5 24c1.3-4 4-5.5 7.5-5.5s6.2 1.5 7.5 5.5"/>'),
      'trilha_de_aulas': icone('#58cc02', '<path d="M16 11c-2-1.5-5-2-8-1.5v12c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-12c-3-.5-6 0-8 1.5z"/><path d="M16 11v12"/>'),
      'medalhas': icone('#f5a300', '<circle cx="16" cy="19" r="5"/><path d="M12.6 15 10 8M19.4 15 22 8"/>'),
      'caderno': icone('#a855e8', '<rect x="10" y="7.5" width="13" height="17" rx="2.5"/><path d="M13.5 12.5h6M13.5 16.5h6M7 12h3M7 16h3M7 20h3"/>'),
      'journal': icone('#ff7a1a', '<rect x="8" y="8.5" width="16" height="15" rx="2.5"/><path d="M12 13h8M12 16.5h8M12 20h4"/>'),
      'doacao': icone('#ff4f74', '<path d="M16 23.5C9 19 7.5 15.5 7.5 12.8A4.3 4.3 0 0 1 16 11.4a4.3 4.3 0 0 1 8.5 1.4c0 2.7-1.5 6.2-8.5 10.7z"/>'),
      'desafios': icone('#00b386', '<circle cx="16" cy="17" r="7"/><circle cx="16" cy="17" r="2.5"/><path d="M17.5 15.5 23.5 9.5M20.5 9.5h3v3"/>'),
      'notinha-runner': icone('#5b6cff', '<rect x="7" y="11" width="18" height="11" rx="5.5"/><path d="M12 14.5v4M10 16.5h4"/><circle cx="20" cy="15.5" r="1" fill="#fff" stroke="none"/><circle cx="22.5" cy="18" r="1" fill="#fff" stroke="none"/>'),
      'mais': icone('#7b8fb0', '<g fill="#fff" stroke="none"><circle cx="10" cy="16" r="2"/><circle cx="16" cy="16" r="2"/><circle cx="22" cy="16" r="2"/></g>')
    };
  
    function trocarIcones() {
      menu.querySelectorAll('a.nw-item, a.nw-link, button.nw-more').forEach(function (el) {
        var chave = el.classList.contains('nw-more') ? 'mais' : nome(el.getAttribute('href') || '');
        var velho = el.querySelector('svg.nw-ic');
        if (!ICONES[chave] || !velho) return;
        var caixa = document.createElement('div');
        caixa.innerHTML = ICONES[chave];
        velho.parentNode.replaceChild(caixa.firstChild, velho);
      });
    }
    trocarIcones();
  
    /* ---------- foto ou avatar do usuário no botão Perfil ---------- */
    var CHAVE = 'nwMenuFoto';
    var linkPerfil = menu.querySelector('a.nw-item[href$="perfil.html"]');
    var svgPerfil = linkPerfil && linkPerfil.querySelector('svg.nw-ic');
    var imgPerfil = linkPerfil && linkPerfil.querySelector('.nw-foto');
  
    function lerGuardada() {
      try { return localStorage.getItem(CHAVE); } catch (e) { return null; }
    }
    function guardar(src) {
      try { localStorage.setItem(CHAVE, src); } catch (e) {}
    }
    function esquecer() {
      try { localStorage.removeItem(CHAVE); } catch (e) {}
    }
    /* a imagem padrão (nota.png) não conta como foto do usuário */
    function ehPadrao(src) { return !src || /nota\.png/i.test(src); }
  
    function mostrar(src) {
      if (!imgPerfil || !svgPerfil) return;
      if (src) {
        imgPerfil.src = src;
        imgPerfil.hidden = false;
        svgPerfil.style.display = 'none';
      } else {
        imgPerfil.hidden = true;
        svgPerfil.style.display = '';
      }
    }
  
    if (imgPerfil) {
      /* se a imagem quebrar, volta o ícone genérico */
      imgPerfil.addEventListener('error', function () { mostrar(null); });
    }
  
    /* ao sair da conta, apaga a cópia da foto */
    var sair = menu.querySelector('.nw-logout');
    if (sair) sair.addEventListener('click', esquecer);
  
    function iniciarFoto() {
      /* começa mostrando a cópia guardada (se existir) */
      mostrar(lerGuardada());
  
      /* na página de Perfil, acompanha a foto/avatar que está aparecendo lá */
      var fonte = document.getElementById('avatarImage');
      if (!fonte) return;
  
      function atualizar() {
        var src = fonte.currentSrc || fonte.src;
        if (ehPadrao(src)) return;
        mostrar(src);
        guardar(src);
      }
      atualizar();
      fonte.addEventListener('load', atualizar);
      new MutationObserver(atualizar).observe(fonte, { attributes: true, attributeFilter: ['src'] });
    }
  
    /* este arquivo carrega antes do conteúdo da página, então espera o HTML terminar */
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', iniciarFoto);
    } else {
      iniciarFoto();
    }
  
    marcarMais();
    var item = menu.querySelector('.nw-list .active');
    if (item) item.scrollIntoView({ block: 'nearest' });
  })();