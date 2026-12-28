function desacelerar(progresso) {
    return 1 - Math.pow(1 - progresso, 3);
}

function calcularAngulo(instante) {
    if (giro) {
        const progresso = Math.min(Math.max((instante - giro.startTime) / Math.max(1, giro.duration), 0), 1);
        return giro.from + (giro.to - giro.from) * desacelerar(progresso);
    }
    return repouso.angulo + VELOCIDADE_REPOUSO * Math.max(0, instante - repouso.desde);
}

window.girar = function() {
    if (window.ehEspectador || participantes.length === 0 || usandoListaPadrao || giro) return;

    liberarAudio();
    iniciarCronometro();
    if (cronometro.pessoa.nome) {
        cronometro.historico.push({ nome: cronometro.pessoa.nome, segundos: segundosDe(cronometro.pessoa, agora()) });
    }
    cronometro.pessoa = criarCronometroPadrao().pessoa;

    const instante = agora();
    const indice = Math.floor(Math.random() * participantes.length);
    const dentroDaFatia = anguloFatia * (0.1 + Math.random() * 0.8);
    const base = ANGULO_PONTEIRO - (indice * anguloFatia + dentroDaFatia);
    const from = calcularAngulo(instante);
    const minimo = from + (5 + Math.floor(Math.random() * 5)) * Math.PI * 2;
    const anguloFinal = base + Math.PI * 2 * Math.ceil((minimo - base) / (Math.PI * 2));

    const ultimo = participantes.length === 1;
    giro = {
        id: `${instante}-${Math.floor(Math.random() * 1e6)}`,
        startTime: ultimo ? instante : instante + ATRASO_BONECO,
        duration: ultimo ? 0 : configDuracao,
        from,
        to: ultimo ? from : anguloFinal,
        winnerId: participantes[indice].id
    };
    giroConcluidoId = null;
    giroEfeitosId = null;

    iniciarGiroLocal();
    atualizarBotao();
    publicar();
};

function iniciarGiroLocal() {
    anguloUltimoTique = giro.from;
    if (giro.duration > 0) window.animarBoneco(giro.startTime);
}

function processarGiro(instante) {
    if (giro.id === giroConcluidoId) return;

    if (instante >= giro.startTime) {
        const latencia = obterLatenciaAudio();
        const anguloFuturo = calcularAngulo(instante + latencia);

        if (giroEfeitosId !== giro.id) {
            giroEfeitosId = giro.id;
            anguloUltimoTique = calcularAngulo(giro.startTime);
            iniciarEfeitoInvasao();
        }

        const fatiasCruzadas = Math.floor((anguloFuturo + Math.PI / 2) / anguloFatia) - Math.floor((anguloUltimoTique + Math.PI / 2) / anguloFatia);
        if (fatiasCruzadas !== 0) {
            tocarTiques(Math.abs(fatiasCruzadas));
            setTimeout(piscarPonteiro, latencia);
            anguloUltimoTique = anguloFuturo;
        }
    }

    if (instante >= giro.startTime + giro.duration) {
        concluirGiro();
    }
}

function concluirGiro() {
    giroConcluidoId = giro.id;
    pararEfeitoInvasao();

    const participante = participantes.find(participante => participante.id === giro.winnerId);
    if (participante) mostrarVencedor(participante, false);

}

function confirmarVencedor() {
    if (window.ehEspectador || !giro) return;

    pararContador(cronometro.pessoa);

    participantes = participantes.filter(participante => participante.id !== giro.winnerId);
    anguloFatia = participantes.length ? Math.PI * 2 / participantes.length : 0;
    giro = null;
    giroConcluidoId = null;
    giroEfeitosId = null;
    repouso = { angulo: 0, desde: agora() };
    anguloRoleta = 0;

    esconderModalVencedor();
    if (participantes.length === 0) {
        pausarCronometro();
        const campoNomes = document.getElementById('names');
        if (campoNomes) campoNomes.value = '';
        window.configurarRoleta('');
        abrirResumo();
    }

    atualizarBotao();
    publicar();
}

function esconderModalVencedor() {
    vencedorId = null;
    if (janelaFechando) return;
    idAnimacaoJanela++;
    removerGenio();
    const fundoJanela = document.getElementById('modal');
    const conteudo = document.getElementById('modalContent');
    conteudo.style.visibility = '';
    if (reduzirMovimento || getComputedStyle(fundoJanela).display === 'none') {
        fundoJanela.style.display = 'none';
        return;
    }
    escalaFechar(fundoJanela, conteudo);
}

function mostrarVencedor(participante, silencioso) {
    vencedorId = participante.id;

    idAnimacaoJanela++;
    janelaFechando = false;
    document.getElementById('modal').getAnimations().forEach((animacao) => animacao.cancel());
    document.getElementById('modalContent').getAnimations().forEach((animacao) => animacao.cancel());

    const elementoVencedor = document.getElementById('winner');
    elementoVencedor.classList.remove('glitch');
    void elementoVencedor.offsetWidth;
    const strong = document.createElement('strong');
    elementoVencedor.replaceChildren(strong);
    elementoVencedor.classList.add('glitch');

    document.getElementById('modal').style.display = 'flex';

    const botaoOk = document.getElementById('okBtn');
    if (botaoOk) {
        botaoOk.textContent = '[ OK ]';
        botaoOk.style.display = 'inline-block';
        botaoOk.classList.toggle('somente-leitura', !!window.ehEspectador);
    }

    if (silencioso) {
        strong.textContent = participante.name;
        return;
    }

    strong.textContent = participante.name;
    strong.style.visibility = 'hidden';
    abrirComGenio(() => {
        if (vencedorId !== participante.id) return;
        strong.style.visibility = '';
        decodificarTexto(strong, participante.name, 700, () => vencedorId === participante.id);
        piscarTela();
        tremerRoleta();
    });
    tocarSaidaDaMatrix();
    soltarFogos();
}

function aoClicarOk() {
    if (window.ehEspectador || !giro || giro.id !== giroConcluidoId) return;
    if (cronometro.pessoa.giroId !== giro.id) {
        const participante = participantes.find(participante => participante.id === giro.winnerId);
        iniciarFalaDe(participante ? participante.name : '', agora(), giro.id);
        publicar();
        return;
    }
    confirmarVencedor();
    window.girar();
}
document.getElementById('okBtn').addEventListener('click', aoClicarOk);

function renderizarQuadro() {
    const instante = agora();
    anguloRoleta = calcularAngulo(instante);

    atualizarTelaCronometro(instante);
    atualizarEncerramento(instante);
    if (giro) processarGiro(instante);

    const perf = performance.now();
    if (giro || vencedorId || perf - ultimoDesenho >= 50) {
        ultimoDesenho = perf;
        if (participantes.length > 0) {
            const opacidade = vencedorId ? 0.7 + 0.3 * Math.sin(perf / 500) : 1;
            desenharRoleta(vencedorId, opacidade);
            desenharBrilhos();
        }
        if (!giro) {
            telaRoleta.style.transform = `perspective(1000px) rotateY(${Math.sin(anguloRoleta) * 5}deg) rotateX(${Math.cos(anguloRoleta) * 5}deg)`;
        }
    }

    requestAnimationFrame(renderizarQuadro);
}
