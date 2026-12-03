/* NoteWave – Medalhas (js/medalhas.js)
   Lógica da página medalhas.html: desbloqueio pelo progresso,
   janela de detalhes ao clicar e explosão de notas/bolhas. */

// Aplica o Modo Escuro automaticamente ao carregar
if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
}

// ---------- SONS (gerados no próprio navegador, sem arquivos de áudio) ----------
let audioCtx = null;

function contextoAudio() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    return audioCtx;
}

// Celulares só liberam o áudio depois de um toque. Aqui "acordamos" o áudio no
// primeiro toque em qualquer lugar da página (inclusive rolando o carrossel).
const EVENTOS_DESTRAVAR = ['touchstart', 'touchend', 'pointerdown', 'click'];
function destravarAudio() {
    const ctx = contextoAudio();
    if (!ctx) return;
    try {
        // toca 1 amostra em silêncio: é o que o iPhone exige para liberar o som
        const src = ctx.createBufferSource();
        src.buffer = ctx.createBuffer(1, 1, 22050);
        src.connect(ctx.destination);
        src.start(0);
    } catch (e) { /* segue */ }
    ctx.resume().then(() => {
        EVENTOS_DESTRAVAR.forEach(ev => document.removeEventListener(ev, destravarAudio));
    }).catch(() => {});
}
EVENTOS_DESTRAVAR.forEach(ev => document.addEventListener(ev, destravarAudio, { passive: true }));

// Só toca quando o áudio já estiver liberado (no celular, espera o "resume" terminar)
function comAudio(tocar) {
    const ctx = contextoAudio();
    if (!ctx) return;
    if (ctx.state === 'running') { tocar(ctx); return; }
    ctx.resume().then(() => tocar(ctx)).catch(() => {});
}

function tocarNota(ctx, freq, inicio, dur, tipo = 'triangle', vol = 0.18) {
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, inicio);
    ganho.gain.setValueAtTime(0.0001, inicio);
    ganho.gain.exponentialRampToValueAtTime(vol, inicio + 0.02);
    ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + dur);
    osc.connect(ganho);
    ganho.connect(ctx.destination);
    osc.start(inicio);
    osc.stop(inicio + dur + 0.05);
}

// Medalha conquistada: arpejo alegre subindo (dó-mi-sol-dó) e acorde final
function somConquista() {
    comAudio(ctx => {
        try {
            const t = ctx.currentTime + 0.02;
            const notas = [523.25, 659.25, 783.99, 1046.5];
            notas.forEach((f, i) => tocarNota(ctx, f, t + i * 0.11, 0.35));
            notas.forEach(f => tocarNota(ctx, f, t + 0.5, 0.9, 'sine', 0.1));
        } catch (e) { /* sem som: a página continua normal */ }
    });
}

// Medalha ainda bloqueada: três notas suaves descendo ("ainda não...")
function somBloqueada() {
    comAudio(ctx => {
        try {
            const t = ctx.currentTime + 0.02;
            [392, 329.63, 261.63].forEach((f, i) => tocarNota(ctx, f, t + i * 0.16, 0.3, 'sine', 0.16));
        } catch (e) { /* sem som: a página continua normal */ }
    });
}

// Atividades do Recife que precisam ter 3 estrelas para a medalha
const ATIVIDADES_RECIFE = ['ouvir', 'pauta', 'sobe', 'teoria'];

function estrelasDoRecife() {
    return ATIVIDADES_RECIFE.filter(id => Number(localStorage.getItem('status_mar_' + id)) === 3).length;
}

// Função para atualizar o status das medalhas com base no localStorage
function atualizarMedalhasPeloProgresso() {
    const cards = document.querySelectorAll('.card-medalha');
    const dadosProgresso = JSON.parse(localStorage.getItem('progressoModulos')) || {};
    let conquistadas = 0;

    cards.forEach(card => {
        const chave = card.dataset.chaveMedalha;
        const modulo = card.dataset.modulo;
        const statusTexto = card.querySelector('.status');

        const medalhaConcluida = localStorage.getItem(chave) === 'true';
        let moduloConcluido = dadosProgresso[modulo] === 100;

        // Mestre do Recife: 3 estrelas em cada uma das 4 atividades
        if (chave === 'medalha_recife') {
            moduloConcluido = estrelasDoRecife() === ATIVIDADES_RECIFE.length;
        }

        if (medalhaConcluida || moduloConcluido) {
            conquistadas++;
            card.classList.remove('bloqueada');
            card.classList.add('ativa');
            card.dataset.status = "desbloqueado";
            if (statusTexto) statusTexto.textContent = 'Desbloqueado';
        } else {
            card.classList.remove('ativa');
            card.classList.add('bloqueada');
            card.dataset.status = "bloqueado";
            if (statusTexto) statusTexto.textContent = 'Bloqueado';
        }
    });

    // Resumo no topo da página
    const resumoTexto = document.getElementById('resumoTexto');
    const resumoBarra = document.getElementById('resumoBarra');
    if (resumoTexto) {
        resumoTexto.textContent = `🏅 ${conquistadas} de ${cards.length} medalhas conquistadas`;
    }
    if (resumoBarra) {
        resumoBarra.style.width = (cards.length ? conquistadas / cards.length * 100 : 0) + '%';
    }
}

// Explosão de notas, bolhas e estrelas que SAI DO CARD que abriu (não da medalha)
function dispararExplosaoConquista(alvo) {
    const rect = alvo.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const alturaTela = window.innerHeight;

    const notas = ['♪', '♫', '♬', '♩'];
    const emojis = ['⭐', '✨', '💙', '🎵', '🎶'];
    const cores = ['#38bdf8', '#36d1d6', '#ffd43b', '#ffffff', '#7fe9ff', '#ff9ec4', '#a78bfa'];
    const quantidade = 70;

    for (let i = 0; i < quantidade; i++) {
        const particula = document.createElement('div');
        particula.classList.add('particula-explosao');

        const sorteio = Math.random();
        if (sorteio < 0.45) {
            particula.textContent = notas[Math.floor(Math.random() * notas.length)];
            particula.style.color = cores[Math.floor(Math.random() * cores.length)];
            particula.style.fontSize = `${20 + Math.random() * 22}px`;
        } else if (sorteio < 0.72) {
            particula.textContent = emojis[Math.floor(Math.random() * emojis.length)];
            particula.style.fontSize = `${16 + Math.random() * 16}px`;
        } else {
            const tamanho = 8 + Math.random() * 16;
            particula.classList.add('bolha');
            particula.style.width = `${tamanho}px`;
            particula.style.height = `${tamanho}px`;
        }

        // nasce em um ponto dentro do card, perto das bordas, e segue para fora
        const angulo = Math.random() * Math.PI * 2;
        const alcance = 0.55 + Math.random() * 0.45;
        const origemX = cx + Math.cos(angulo) * (rect.width / 2) * alcance;
        const origemY = cy + Math.sin(angulo) * (rect.height / 2) * alcance;

        const distancia = 140 + Math.random() * 220;
        const txMeio = Math.cos(angulo) * distancia;
        const tyMeio = Math.sin(angulo) * distancia - 90;
        const txFim = txMeio + (Math.random() * 180 - 90);
        const tyFim = alturaTela - origemY + 80;

        particula.style.left = `${origemX}px`;
        particula.style.top = `${origemY}px`;
        particula.style.setProperty('--tx-meio', `${txMeio}px`);
        particula.style.setProperty('--ty-meio', `${tyMeio}px`);
        particula.style.setProperty('--tx-fim', `${txFim}px`);
        particula.style.setProperty('--ty-fim', `${tyFim}px`);
        particula.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);

        const duracao = 1.4 + Math.random() * 0.9;
        particula.style.animationDuration = `${duracao}s`;

        document.body.appendChild(particula);
        setTimeout(() => particula.remove(), duracao * 1000 + 100);
    }

    // brilho dourado passando pelo card
    alvo.classList.remove('mc-flash');
    void alvo.offsetWidth;
    alvo.classList.add('mc-flash');
    setTimeout(() => alvo.classList.remove('mc-flash'), 1000);
}

// Monta o conteúdo do card que abre ao clicar na medalha
function estrelasHTML(qtd) {
    const caminho = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z';
    const estrela = i => `<svg class="mc-estrela ${i < qtd ? 'on' : 'off'}" style="--i:${i}" viewBox="0 0 24 24" aria-hidden="true"><path d="${caminho}"/></svg>`;
    return `<div class="mc-estrelas" role="img" aria-label="${qtd} de 3 estrelas">${[0, 1, 2].map(estrela).join('')}</div>`;
}

const NOTAS_FLUTUANTES = `
    <span class="mc-nota" style="--x:8%;--d:0s" aria-hidden="true">♪</span>
    <span class="mc-nota" style="--x:24%;--d:1.6s" aria-hidden="true">♫</span>
    <span class="mc-nota" style="--x:70%;--d:0.8s" aria-hidden="true">♬</span>
    <span class="mc-nota" style="--x:88%;--d:2.4s" aria-hidden="true">♩</span>
    <span class="mc-nota" style="--x:48%;--d:3.2s" aria-hidden="true">♪</span>`;

function montarCardConquistada(card) {
    const icone = card.querySelector('.icone-medalha').innerHTML;
    return `
        <div class="mc-banner">
            ${NOTAS_FLUTUANTES}
            <div class="mc-medalha">${icone}</div>
            <span class="mc-tag">Conquista desbloqueada</span>
            <h2>${card.dataset.titulo}</h2>
            <div class="mc-onda mc-onda--2"></div>
            <div class="mc-onda"></div>
        </div>
        <div class="mc-corpo">
            ${estrelasHTML(3)}
            <div class="mc-secao">
                <div class="mc-ico" aria-hidden="true">🏆</div>
                <div>
                    <h3>O que você conquistou?</h3>
                    <p>${card.dataset.conquistou || ''}</p>
                </div>
            </div>
            <div class="mc-secao">
                <div class="mc-ico" aria-hidden="true">🎼</div>
                <div>
                    <h3>O que você aprendeu?</h3>
                    <p>${card.dataset.aprendeu || ''}</p>
                </div>
            </div>
            <div class="mc-incentivo">
                <span class="mc-barco" aria-hidden="true">⛵</span>
                <p><strong>${card.dataset.incentivo || ''}</strong></p>
            </div>
        </div>`;
}

function montarCardBloqueada(card) {
    const icone = card.querySelector('.icone-medalha').innerHTML;
    const texto = card.dataset.bloqueado || 'Finalize a lição correspondente na trilha com aproveitamento superior a 50% para desbloqueá-la.';

    let progresso = '';
    if (card.dataset.chaveMedalha === 'medalha_recife') {
        const feitas = estrelasDoRecife();
        const total = ATIVIDADES_RECIFE.length;
        progresso = `
            <div class="mc-progresso">
                <div class="mc-progresso-topo">
                    <span>Atividades com 3 estrelas</span>
                    <span>${feitas} de ${total}</span>
                </div>
                <div class="mc-progresso-barra"><i style="width:${feitas / total * 100}%"></i></div>
            </div>`;
    }

    return `
        <div class="mc-banner mc-banner--lock">
            ${NOTAS_FLUTUANTES}
            <div class="mc-medalha">${icone}<span class="mc-cadeado" aria-hidden="true">🔒</span></div>
            <span class="mc-tag">Medalha bloqueada</span>
            <h2>${card.dataset.titulo}</h2>
            <div class="mc-onda mc-onda--2"></div>
            <div class="mc-onda"></div>
        </div>
        <div class="mc-corpo">
            ${estrelasHTML(0)}
            <div class="mc-secao">
                <div class="mc-ico" aria-hidden="true">🧭</div>
                <div>
                    <h3>Você ainda não conquistou esta medalha.</h3>
                    <p>${texto}</p>
                </div>
            </div>
            ${progresso}
        </div>`;
}

const cards = document.querySelectorAll(".card-medalha");
const modal = document.getElementById("modalConquista");
const modalBalao = modal.querySelector(".modal-balao");
const conteudoModal = document.getElementById("conteudoModal");
const btnFechar = document.getElementById("btnFecharModal");

// Gerenciamento dos cliques nos cards
cards.forEach(card => {
    card.addEventListener("click", () => {
        const desbloqueado = card.dataset.status === "desbloqueado";

        conteudoModal.innerHTML = desbloqueado
            ? montarCardConquistada(card)
            : montarCardBloqueada(card);

        modalBalao.scrollTop = 0;
        modal.classList.add("visivel");

        // a explosão sai do card que abriu (espera ele terminar de "pular" na tela)
        if (desbloqueado) {
            somConquista();
            setTimeout(() => dispararExplosaoConquista(modalBalao), 180);
        } else {
            somBloqueada();
        }
    });
});

btnFechar.addEventListener("click", () => modal.classList.remove("visivel"));
modal.addEventListener("click", (e) => { if (e.target === modal) modal.classList.remove("visivel"); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("visivel"); });

document.addEventListener('DOMContentLoaded', () => {
    atualizarMedalhasPeloProgresso();

    const params = new URLSearchParams(window.location.search);
    if (params.get('recompensa') === 'true' || params.get('destaque') === 'fa') {
        const tituloMedalha = params.get('titulo') || 'Clave de Fá';
        const cardPremiado = Array.from(document.querySelectorAll('.card-medalha')).find(c => c.dataset.titulo === tituloMedalha);

        if (cardPremiado) {
            cardPremiado.scrollIntoView({ behavior: 'smooth', block: 'center' });
            cardPremiado.style.transition = "all 0.5s ease";
            cardPremiado.style.borderColor = "#ffd43b";
            cardPremiado.style.boxShadow = "0 0 30px #ffd43b, 0 0 60px rgba(255,212,59,0.4)";

            setTimeout(() => {
                cardPremiado.click();
            }, 1000);
        }
    }
});