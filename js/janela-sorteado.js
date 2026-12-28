let idAnimacaoJanela = 0;
let janelaFechando = false;

function origemGenio(areaJanela) {
    const areaPonteiro = document.getElementById('pointer').getBoundingClientRect();
    const centroX = areaPonteiro.left + areaPonteiro.width / 2;
    const centroY = areaPonteiro.top + areaPonteiro.height / 2;
    if (centroY < areaJanela.top - 10) return { x: centroX, y: centroY, acima: true };
    return { x: window.innerWidth / 2, y: window.innerHeight + 10, acima: false };
}

function removerGenio() {
    const camada = document.getElementById('genio');
    if (camada) camada.remove();
}

const TOTAL_FAIXAS = 44;
const TOTAL_QUADROS = 20;
const DURACAO_GENIO = 900;

function abrirComGenio(aoTerminar) {
    const fundoJanela = document.getElementById('modal');
    const alvo = document.getElementById('modalContent');
    fundoJanela.getAnimations().forEach((animacao) => animacao.cancel());
    alvo.getAnimations().forEach((animacao) => animacao.cancel());
    janelaFechando = false;
    alvo.style.visibility = '';
    removerGenio();
    if (reduzirMovimento) {
        if (aoTerminar) aoTerminar();
        return;
    }

    const idDestaAnimacao = ++idAnimacaoJanela;
    const areaJanela = alvo.getBoundingClientRect();

    fundoJanela.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    alvo.style.visibility = 'hidden';

    const { camada, faixas } = criarFaixasGenio(alvo, areaJanela);
    const quadros = calcularQuadrosGenio(areaJanela, origemGenio(areaJanela));
    const animacoes = faixas.map((faixa, indice) => faixa.animate(quadros[indice], { duration: DURACAO_GENIO, easing: 'linear', fill: 'both' }));
    animacoes[0].onfinish = () => {
        camada.remove();
        if (idDestaAnimacao !== idAnimacaoJanela) return;
        alvo.style.visibility = '';
        alvo.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 120 });
        if (aoTerminar) aoTerminar();
    };
}

function criarFaixasGenio(alvo, areaJanela) {
    const alturaFaixa = areaJanela.height / TOTAL_FAIXAS;
    const camada = document.createElement('div');
    camada.id = 'genio';
    camada.className = 'genio';
    document.body.appendChild(camada);

    const faixas = [];
    for (let indice = 0; indice < TOTAL_FAIXAS; indice++) {
        const faixa = document.createElement('div');
        faixa.className = 'genio-faixa';
        faixa.style.cssText = `left:${areaJanela.left}px; top:${areaJanela.top + indice * alturaFaixa}px; width:${areaJanela.width}px; height:${alturaFaixa + 0.6}px`;
        const copia = alvo.cloneNode(true);
        copia.style.cssText = `position:absolute; left:0; top:${-indice * alturaFaixa}px; width:${areaJanela.width}px; height:${areaJanela.height}px; margin:0; max-width:none; visibility:visible`;
        faixa.appendChild(copia);
        camada.appendChild(faixa);
        faixas.push(faixa);
    }
    return { camada, faixas };
}

function calcularQuadrosGenio(areaJanela, origem) {
    const alturaFaixa = areaJanela.height / TOTAL_FAIXAS;
    const centroJanelaX = areaJanela.left + areaJanela.width / 2;
    const centroDaFaixaY = (indice) => areaJanela.top + (indice + 0.5) * alturaFaixa;
    const proximidade = (indice) => (origem.acima ? indice : TOTAL_FAIXAS - 1 - indice) / (TOTAL_FAIXAS - 1);
    const quadros = Array.from({ length: TOTAL_FAIXAS }, () => []);

    for (let quadro = 0; quadro < TOTAL_QUADROS; quadro++) {
        const progresso = quadro / (TOTAL_QUADROS - 1);
        const alturas = [];
        const centros = [];
        const larguras = [];
        for (let indice = 0; indice < TOTAL_FAIXAS; indice++) {
            const avanco = suavizar(limitarEntreZeroEUm((progresso - 0.35 * (1 - proximidade(indice))) / 0.65));
            alturas.push(interpolar(origem.y, centroDaFaixaY(indice), avanco));
            centros.push(interpolar(origem.x, centroJanelaX, avanco));
            larguras.push(interpolar(0.03, 1, Math.pow(avanco, 2.2)));
        }
        for (let indice = 0; indice < TOTAL_FAIXAS; indice++) {
            const vizinho = indice < TOTAL_FAIXAS - 1 ? alturas[indice + 1] - alturas[indice] : alturas[indice] - alturas[indice - 1];
            const escalaY = Math.max(0.15, Math.abs(vizinho) / alturaFaixa);
            quadros[indice].push({
                transform: `translate(${(centros[indice] - centroJanelaX).toFixed(1)}px, ${(alturas[indice] - centroDaFaixaY(indice)).toFixed(1)}px) scale(${larguras[indice].toFixed(3)}, ${escalaY.toFixed(3)})`,
                opacity: Math.min(1, progresso / 0.12),
                offset: progresso
            });
        }
    }
    return quadros;
}

function escalaFechar(fundoJanela, conteudo) {
    const areaJanela = conteudo.getBoundingClientRect();
    const origem = origemGenio(areaJanela);
    const deslocamentoX = origem.x - (areaJanela.left + areaJanela.width / 2);
    const deslocamentoY = origem.y - (areaJanela.top + areaJanela.height / 2);
    const id = ++idAnimacaoJanela;
    janelaFechando = true;

    fundoJanela.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in', fill: 'forwards' });
    conteudo.animate([
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: `translate(${deslocamentoX}px, ${deslocamentoY}px) scale(0.05)`, opacity: 0 }
    ], { duration: 260, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
        if (id !== idAnimacaoJanela) return;
        janelaFechando = false;
        fundoJanela.getAnimations().forEach((animacao) => animacao.cancel());
        conteudo.getAnimations().forEach((animacao) => animacao.cancel());
        fundoJanela.style.display = 'none';
    };
}
