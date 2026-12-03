/* Notinha Runner — botão de tela cheia (computador e celular) */
(function () {
    'use strict';
    const palco = document.getElementById('nwr-palco');
    if (!palco) return;
    const raiz = document.documentElement;
  
    const estilo = document.createElement('style');
    estilo.textContent = `
      #nw-runner .nwr-btn-cheia {
        position: absolute; left: 50%; bottom: 1.5cqw; transform: translateX(-50%);
        z-index: 20; min-height: 36px; padding: 6px 14px; cursor: pointer;
        border: 2px solid #fff; border-radius: 999px;
        background: rgba(11, 36, 89, .88); color: #fff;
        font: 700 13px 'Fredoka', system-ui, sans-serif; white-space: nowrap;
      }
      html.nwr-cheia, html.nwr-cheia body { overflow: hidden !important; }
      html.nwr-cheia #nwMenu { display: none !important; }
  
      html.nwr-cheia #nw-runner .nwr-palco {
        position: fixed !important; left: 50% !important; top: 50% !important;
        z-index: 9000; margin: 0 !important;
        width: min(100vw, calc(100vh * 16 / 9)) !important;
        width: min(100dvw, calc(100dvh * 16 / 9)) !important;
        height: auto !important; min-width: 0 !important; min-height: 0 !important;
        aspect-ratio: 16 / 9 !important;
        transform: translate(-50%, -50%);
        border: 0; border-radius: 0;
        box-shadow: 0 0 0 100vmax #050d26;
      }
  
      /* celular em pé: gira o jogo para a horizontal */
      @media (orientation: portrait) and (pointer: coarse) {
        html.nwr-cheia #nw-runner .nwr-palco {
          width: min(100vh, calc(100vw * 16 / 9)) !important;
          width: min(100dvh, calc(100dvw * 16 / 9)) !important;
          transform: translate(-50%, -50%) rotate(90deg);
        }
      }
    `;
    document.head.appendChild(estilo);
  
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'nwr-btn-cheia';
    botao.textContent = '⛶ Tela cheia';
    palco.appendChild(botao);
  
    function atualizar(ligado) {
      raiz.classList.toggle('nwr-cheia', ligado);
      botao.textContent = ligado ? '✕ Sair da tela cheia' : '⛶ Tela cheia';
      window.dispatchEvent(new Event('resize'));
    }
  
    async function entrar() {
      atualizar(true);
      try {
        if (raiz.requestFullscreen) await raiz.requestFullscreen();
        if (matchMedia('(pointer: coarse)').matches) await screen.orientation.lock('landscape');
      } catch (e) { /* sem suporte: o CSS acima já preenche e gira */ }
    }
  
    function sair() {
      atualizar(false);
      try { screen.orientation.unlock(); } catch (e) {}
      if (document.fullscreenElement) document.exitFullscreen().catch(function () {});
    }
  
    botao.addEventListener('click', function () {
      botao.blur();
      raiz.classList.contains('nwr-cheia') ? sair() : entrar();
    });
  
    // saiu com Esc ou com o botão "voltar" do celular
    document.addEventListener('fullscreenchange', function () {
      if (!document.fullscreenElement) sair();
    });
  })();