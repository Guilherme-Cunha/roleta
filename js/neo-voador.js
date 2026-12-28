const neoVoador = document.getElementById('bonecoVoador');
let neoEmVoo = false;
let neoAnimAtual = null;
let neoVooAtual = null;
let neoVooVisto = null;
const NEO_INTERVALO_MIN = 30000;
const NEO_INTERVALO_MAX = 150000;

function agendarNeo(ms = aleatorio(NEO_INTERVALO_MIN, NEO_INTERVALO_MAX)) {
    if (window.ehEspectador) return;
    setTimeout(voarNeo, ms);
}

function voarNeo() {
    if (window.ehEspectador) return;
    if (neoEmVoo || neoPousando || encerramentoAtual || document.hidden) {
        agendarNeo(500);
        return;
    }
    agendarNeo();

    const sorteio = Math.random();
    const tipo = sorteio < 0.25 ? 'mergulho' : sorteio < 0.45 ? 'subida' : sorteio < 0.75 ? 'paira' : 'direto';
    const paira = tipo === 'paira';
    const voo = {
        id: `${agora()}-${Math.floor(Math.random() * 1e6)}`,
        t0: agora(),
        dir: Math.random() < 0.5 ? 1 : -1,
        tipo,
        yIni: paira ? aleatorio(0.1, 0.4) : aleatorio(0.08, 0.8),
        yFim: paira ? aleatorio(0.1, 0.4) : aleatorio(0.05, 0.85),
        yParada: aleatorio(0.25, 0.65),
        duracao: Math.round(paira ? aleatorio(3000, 3600) : aleatorio(2200, 3000)),
        giro: !paira && Math.random() < 0.4 ? 360 : 0
    };
    neoVooAtual = voo;
    neoVooVisto = voo.id;
    executarVooNeo(voo, 0);
    publicar();
}

function executarVooNeo(voo, decorrido) {
    if (!neoVoador.animate || reduzirMovimento || neoEmVoo || neoPousando) return;

    const larguraTela = window.innerWidth;
    const alturaTela = window.innerHeight;
    const larg = neoVoador.offsetWidth || 160;
    const alturaNeo = neoVoador.offsetHeight || 70;
    const direcao = voo.dir;
    const xIni = direcao === 1 ? -larg - 10 : larguraTela + 10;
    const xFim = direcao === 1 ? larguraTela + 10 : -larg - 10;
    const yMax = Math.max(alturaTela - alturaNeo, alturaNeo);
    const paira = voo.tipo === 'paira';

    let yIni = voo.yIni * yMax;
    let yFim = voo.yFim * yMax;
    if (voo.tipo === 'mergulho') {
        yIni = -alturaNeo;
        yFim = yMax + alturaNeo * 0.5;
    } else if (voo.tipo === 'subida') {
        yIni = yMax + alturaNeo * 0.5;
        yFim = -alturaNeo;
    }

    const giro = voo.giro;
    const inclinacao = Math.atan2(yFim - yIni, Math.abs(xFim - xIni)) * 180 / Math.PI;
    const yParada = voo.yParada * yMax;
    const xParada = interpolar(xIni, xFim, 0.5);

    const posicao = (progresso) => {
        if (!paira) {
            return { x: interpolar(xIni, xFim, progresso), y: interpolar(yIni, yFim, progresso) + Math.sin(progresso * Math.PI * 2) * 25, rot: inclinacao + giro * progresso };
        }
        if (progresso < 0.35) {
            const trecho = desacelerarSaida(progresso / 0.35);
            return { x: interpolar(xIni, xParada, trecho), y: interpolar(yIni, yParada, trecho), rot: interpolar(inclinacao, 0, trecho) };
        }
        if (progresso < 0.65) {
            const trecho = (progresso - 0.35) / 0.3;
            return { x: xParada + direcao * trecho * 20, y: yParada + Math.sin(trecho * Math.PI * 2) * 10, rot: Math.sin(trecho * Math.PI * 2) * 4 };
        }
        const trecho = acelerarEntrada((progresso - 0.65) / 0.35);
        return { x: interpolar(xParada + direcao * 20, xFim, trecho), y: interpolar(yParada, yFim, trecho), rot: interpolar(0, inclinacao, trecho) };
    };

    const TOTAL_QUADROS = 48;
    const quadros = [];
    for (let indice = 0; indice <= TOTAL_QUADROS; indice++) {
        const progresso = indice / TOTAL_QUADROS;
        const { x, y, rot } = posicao(progresso);
        quadros.push({
            transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scaleX(${direcao}) rotate(${rot.toFixed(1)}deg)`,
            opacity: progresso < 0.06 ? progresso / 0.06 : progresso > 0.94 ? (1 - progresso) / 0.06 : 1,
            offset: progresso
        });
    }

    neoEmVoo = true;
    const animacao = neoVoador.animate(quadros, { duration: voo.duracao, easing: 'linear' });
    if (decorrido > 0) animacao.currentTime = decorrido;
    neoAnimAtual = animacao;
    animacao.onfinish = animacao.oncancel = () => { if (neoAnimAtual === animacao) neoEmVoo = false; };
}

function aplicarVooRemoto(voo) {
    if (!voo || !voo.id || voo.id === neoVooVisto) return;
    neoVooVisto = voo.id;
    const decorrido = agora() - voo.t0;
    if (decorrido >= 0 && decorrido < voo.duracao - 200) executarVooNeo(voo, decorrido);
}

if (!window.ehEspectador && neoVoador.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    agendarNeo(aleatorio(20000, 60000));
}
