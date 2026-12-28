let neoPousando = false;
const NEO_SAIDA = 700;

function soltarFumaca(x, y, quantidade) {
    const areaRoleta = document.getElementById('wheelContainer');
    for (let indice = 0; indice < quantidade; indice++) {
        const tamanho = aleatorio(30, 64);
        const el = document.createElement('div');
        el.className = 'fumaca';
        el.style.cssText = `left:${x - tamanho / 2}px; top:${y - tamanho / 2}px; width:${tamanho}px; height:${tamanho}px`;
        areaRoleta.appendChild(el);

        const lado = quantidade > 1 ? (indice / (quantidade - 1) - 0.5) * 2 : 0;
        const deslocamentoX = lado * aleatorio(50, 120);
        const deslocamentoY = -aleatorio(10, 70);
        el.animate([
            { transform: 'translate(0, 0) scale(0.4)', opacity: 0.85 },
            { transform: `translate(${deslocamentoX}px, ${deslocamentoY}px) scale(${aleatorio(1.8, 2.8)})`, opacity: 0 }
        ], { duration: aleatorio(700, 1100), easing: 'ease-out' }).onfinish = () => el.remove();
    }
}

function ondaDeChoque(x, y, raio) {
    const areaRoleta = document.getElementById('wheelContainer');
    [0, 110].forEach((atraso) => {
        const el = document.createElement('div');
        el.className = 'onda-choque';
        el.style.left = x + 'px';
        el.style.top = y + 'px';
        areaRoleta.appendChild(el);
        const base = 'translate(-50%, -50%) perspective(300px) rotateX(70deg)';
        el.animate([
            { transform: `${base} scale(0.2)`, opacity: 0.9 },
            { transform: `${base} scale(${(raio * 2) / 40})`, opacity: 0 }
        ], { duration: 700, delay: atraso, easing: 'ease-out', fill: 'backwards' }).onfinish = () => el.remove();
    });
}

function tremerRoleta() {
    document.getElementById('wheelContainer').animate([
        { transform: 'translate(0, 0)' },
        { transform: 'translate(-3px, 4px)' },
        { transform: 'translate(3px, -3px)' },
        { transform: 'translate(0, 0)' }
    ], { duration: 220 });
}

window.animarBoneco = function(inicio) {
    const boneco = document.getElementById('boneco');
    if (!boneco || !boneco.animate || participantes.length === 0 || neoPousando) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    neoVoador.getAnimations().forEach(animacao => animacao.cancel());
    const areaRoleta = document.getElementById('wheelContainer');
    const larguraBoneco = boneco.offsetWidth;
    const alturaBoneco = boneco.offsetHeight;
    const larguraRoleta = telaRoleta.offsetWidth;
    const areaTela = areaRoleta.getBoundingClientRect();

    const x = Math.max(telaRoleta.offsetLeft - larguraBoneco * 0.55, 6 - areaTela.left);
    const yPouso = telaRoleta.offsetTop + larguraRoleta * 0.8 - alturaBoneco;
    const yTopo = yPouso - Math.max(260, larguraRoleta * 0.6);
    const xFim = x + larguraRoleta * 0.5;
    const yFim = -areaTela.top - alturaBoneco - 60;
    const pesX = x + larguraBoneco / 2;
    const pesY = yPouso + alturaBoneco;

    const total = ATRASO_BONECO + NEO_SAIDA;
    const decorrido = Math.min(Math.max(ATRASO_BONECO - (inicio - agora()), 0), ATRASO_BONECO);
    const pose = (posicaoX, posicaoY, escalaX, escalaY, rotacao = 0) => `translate(${posicaoX}px, ${posicaoY}px) rotate(${rotacao}deg) scale(${escalaX}, ${escalaY})`;
    const fracaoDoTempo = (milissegundos) => milissegundos / total;

    const quadros = [
        { offset: 0, transform: pose(x, yTopo, 1, 1.15), opacity: 0, easing: 'ease-in' },
        { offset: fracaoDoTempo(60), transform: pose(x, yTopo + (yPouso - yTopo) * 0.05, 1, 1.15), opacity: 1, easing: 'ease-in' },
        { offset: fracaoDoTempo(300), transform: pose(x, yPouso, 1, 1.15), opacity: 1, easing: 'ease-out' },
        { offset: fracaoDoTempo(380), transform: pose(x, yPouso, 1.2, 0.8), opacity: 1 },
        { offset: fracaoDoTempo(450), transform: pose(x, yPouso, 1, 1), opacity: 1 },
        { offset: fracaoDoTempo(ATRASO_BONECO - 150), transform: pose(x, yPouso, 1, 1), opacity: 1 },
        { offset: fracaoDoTempo(ATRASO_BONECO), transform: pose(x, yPouso, 1.12, 0.78), opacity: 1 },
        { offset: fracaoDoTempo(ATRASO_BONECO + 80), transform: pose(x, yPouso - larguraRoleta * 0.05, 0.85, 1.25), opacity: 1, easing: 'ease-in' },
        { offset: 1, transform: pose(xFim, yFim, 0.5, 0.5, 35), opacity: 0 }
    ];

    neoPousando = true;
    const animacao = boneco.animate(quadros, { duration: total, easing: 'linear' });
    animacao.currentTime = decorrido;
    animacao.onfinish = animacao.oncancel = () => {
        neoPousando = false;
        boneco.classList.remove('empurrando', 'decolando');
    };

    const agendar = (milissegundos, acao) => { if (milissegundos >= decorrido) setTimeout(acao, milissegundos - decorrido); };
    agendar(300, () => { soltarFumaca(pesX, pesY, 9); tremerRoleta(); });
    agendar(450, () => boneco.classList.add('empurrando'));
    agendar(ATRASO_BONECO, () => {
        boneco.classList.remove('empurrando');
        boneco.classList.add('decolando');
        ondaDeChoque(pesX, pesY, larguraRoleta * 0.9);
        soltarFumaca(pesX, pesY, 12);
        tremerRoleta();
    });
};

const botaoGirar = document.getElementById('spinBtn');
if (botaoGirar) botaoGirar.addEventListener('click', () => window.girar());

window.entrarModoEspectador = function() {
    window.ehEspectador = true;
    document.body.classList.add('viewer');
    giro = null;
    prepararModoEspectador();
    atualizarBotao();
};
