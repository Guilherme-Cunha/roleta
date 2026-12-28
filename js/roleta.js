const telaRoleta = document.getElementById('wheel');
const contextoRoleta = telaRoleta.getContext('2d');

let participantes = [];
let tamanhoRoleta = telaRoleta.clientWidth || 600;

function redimensionarRoleta() {
    const tamanho = telaRoleta.clientWidth;
    if (!tamanho) return;
    tamanhoRoleta = tamanho;
    const densidadeTela = window.devicePixelRatio || 1;
    telaRoleta.width = tamanhoRoleta * densidadeTela;
    telaRoleta.height = tamanhoRoleta * densidadeTela;
    contextoRoleta.setTransform(densidadeTela, 0, 0, densidadeTela, 0, 0);
    desenharRoleta(vencedorId, 1);
}

const elementoPonteiro = document.getElementById('pointer');

function piscarPonteiro() {
    elementoPonteiro.animate([
        { transform: 'translateX(-50%) rotate(180deg) scale(1)', filter: 'drop-shadow(0 0 10px var(--accent-color))' },
        { transform: 'translateX(-50%) rotate(180deg) scale(1.35)', filter: 'drop-shadow(0 0 22px var(--accent-color))' },
        { transform: 'translateX(-50%) rotate(180deg) scale(1)', filter: 'drop-shadow(0 0 10px var(--accent-color))' }
    ], { duration: 120, easing: 'ease-out' });
}

const ANGULO_PONTEIRO = Math.PI * 3 / 2;
const VELOCIDADE_REPOUSO = 0.002 / 30;
const ATRASO_BONECO = 1200;

let anguloRoleta = 0;
let anguloFatia = 0;
let repouso = { angulo: 0, desde: agora() };
let giro = null;
let giroConcluidoId = null;
let giroEfeitosId = null;
let vencedorId = null;
let anguloUltimoTique = 0;
let ultimoDesenho = 0;

let configFoguetes = 5;
let configDuracao = 10000;
const criarCronometroPadrao = () => ({
    mostrar: true, rodando: false, base: 0, desde: 0,
    pessoa: { nome: '', rodando: false, base: 0, desde: 0, giroId: '' },
    historico: []
});
let cronometro = criarCronometroPadrao();

redimensionarRoleta();
window.addEventListener('resize', redimensionarRoleta);
if (window.ResizeObserver) new ResizeObserver(redimensionarRoleta).observe(telaRoleta);

function gerarCoresDistintas(quantidade) {
    const cores = [];
    const saturacao = 70;
    const luminosidade = 60;
    for (let indice = 0; indice < quantidade; indice++) {
        const matiz = Math.floor((360 / quantidade) * indice);
        cores.push(`hsl(${matiz}, ${saturacao}%, ${luminosidade}%)`);
    }
    for (let indice = cores.length - 1; indice > 0; indice--) {
        const outroIndice = Math.floor(Math.random() * (indice + 1));
        [cores[indice], cores[outroIndice]] = [cores[outroIndice], cores[indice]];
    }
    return cores;
}

function atualizarBotao() {
    const botaoGirarRoleta = document.getElementById('spinBtn');
    const campoNomes = document.getElementById('names');
    const botaoTempo = document.getElementById('timerToggle');
    const emGiro = !!giro;

    if (botaoGirarRoleta) {
        botaoGirarRoleta.style.display = (participantes.length === 0 || usandoListaPadrao) ? 'none' : 'block';
        botaoGirarRoleta.disabled = emGiro;
        botaoGirarRoleta.classList.toggle('somente-leitura', !!window.ehEspectador);
    }
    if (botaoTempo) botaoTempo.classList.toggle('somente-leitura', !!window.ehEspectador);
    if (campoNomes) {
        campoNomes.readOnly = !!window.ehEspectador || emGiro;
        campoNomes.classList.toggle('bloqueado', emGiro);
    }
}

window.obterEstado = function() {
    return {
        entries: participantes.map(({ id, name, color }) => ({ id, name, color })),
        repouso: { angulo: repouso.angulo, desde: repouso.desde },
        giro: giro ? { ...giro } : null,
        foguetes: configFoguetes,
        timer: JSON.parse(JSON.stringify(cronometro)),
        nomes: textoNomes,
        padrao: usandoListaPadrao,
        neoVoo: neoVooAtual,
        enc: encerramentoPublicado,
        resumo: resumoLocal
    };
};

function publicar(opcoes) {
    if (!window.ehEspectador && typeof window.publicarEstado === 'function') {
        window.publicarEstado(opcoes);
    }
}

let usandoListaPadrao = true;
let textoNomes = '';
const NOMES_PADRAO = ["Aeronauta Barata", "Agrícola Beterraba Areia", "Agrícola da Terra Fonseca", "Alce Barbuda", "Amado Amoroso", "Amável Pinto", "Ravi", "Helena", "Igor", "Juliana"];

function nomesDoEndereco() {
    return (new URLSearchParams(window.location.hash.slice(1)).get('nomes') || '').split(',').join('\n');
}

function carregarNomesDoEndereco() {
    const texto = nomesDoEndereco();
    const campo = document.getElementById('names');
    if (campo) campo.value = texto;
    window.configurarRoleta(texto);
}

window.configurarRoleta = function(texto = '') {
    if (window.ehEspectador || giro) return;
    textoNomes = texto;

    const digitados = texto
        .split(/[\n,]+/)
        .map(nome => nome.trim().slice(0, 60))
        .filter(nome => nome);
    const nomes = digitados.length ? digitados : NOMES_PADRAO;
    usandoListaPadrao = digitados.length === 0;

    const coresSorteadas = gerarCoresDistintas(nomes.length);
    const lote = Date.now().toString(36);
    participantes = nomes.map((nome, indice) => ({
        id: `${lote}-${indice}`,
        name: nome,
        color: coresSorteadas[indice]
    }));

    anguloFatia = participantes.length ? Math.PI * 2 / participantes.length : 0;
    repouso = { angulo: 0, desde: agora() };
    anguloRoleta = 0;
    criarBrilhos();
    desenharRoleta();
    atualizarBotao();
    publicar({ adiar: true });
};

window.aplicarEstadoRemoto = function(estado) {
    if (!window.ehEspectador) return;
    const novo = estado || {};
    const rodandoAntes = cronometro.rodando;
    const falaAntes = cronometro.pessoa.giroId;
    const jaRecebido = estadoRemotoRecebido;

    usandoListaPadrao = novo.padrao !== false;
    const campoNomes = document.getElementById('names');
    const texto = novo.nomes || '';
    if (campoNomes && campoNomes.value !== texto) campoNomes.value = texto;

    const lista = Array.isArray(novo.entries) ? novo.entries : Object.values(novo.entries || {});
    const novas = lista.filter(Boolean);
    const mudou = novas.length !== participantes.length || novas.some((participante, indice) => participante.id !== participantes[indice].id);

    participantes = novas;
    anguloFatia = participantes.length ? Math.PI * 2 / participantes.length : 0;
    repouso = novo.repouso || { angulo: 0, desde: agora() };
    configFoguetes = novo.foguetes || 5;
    const tempoRemoto = novo.timer || {};
    cronometro = {
        ...criarCronometroPadrao(),
        ...tempoRemoto,
        pessoa: { ...criarCronometroPadrao().pessoa, ...(tempoRemoto.pessoa || {}) },
        historico: (Array.isArray(tempoRemoto.historico) ? tempoRemoto.historico : Object.values(tempoRemoto.historico || {})).filter(Boolean)
    };
    if (mudou) criarBrilhos();
    if (estadoRemotoRecebido && rodandoAntes !== cronometro.rodando) pressionarBotao(document.getElementById('timerToggle'));
    estadoRemotoRecebido = true;

    const novoGiro = novo.giro || null;
    if (!novoGiro) {
        giro = null;
        giroConcluidoId = null;
        giroEfeitosId = null;
        pararEfeitoInvasao();
        esconderModalVencedor();
    } else if (!giro || giro.id !== novoGiro.id) {
        pararEfeitoInvasao();
        esconderModalVencedor();
        giro = novoGiro;
        giroConcluidoId = null;
        giroEfeitosId = null;
        if (agora() >= giro.startTime + giro.duration + 1500) {
            giroConcluidoId = giro.id;
            const participante = participantes.find(participante => participante.id === giro.winnerId);
            if (participante) mostrarVencedor(participante, true);
        } else {
            iniciarGiroLocal();
            if (agora() < giro.startTime + 400) pressionarBotao(document.getElementById('spinBtn'));
        }
    }

    if (jaRecebido && giro && cronometro.pessoa.giroId === giro.id && falaAntes !== giro.id) pressionarBotao(document.getElementById('okBtn'));
    aplicarVooRemoto(novo.neoVoo);
    definirResumo(novo.resumo || null);
    aplicarEncerramentoRemoto(novo.enc);

    atualizarBotao();
};
let estadoRemotoRecebido = false;

let cacheRoleta = null;
let chaveCacheRoleta = '';

function montarCacheRoleta() {
    const densidadeTela = window.devicePixelRatio || 1;
    const chave = `${tamanhoRoleta}|${densidadeTela}|${participantes.map(participante => participante.id).join(',')}`;
    if (cacheRoleta && chave === chaveCacheRoleta) return;
    chaveCacheRoleta = chave;

    cacheRoleta = document.createElement('canvas');
    cacheRoleta.width = Math.round(tamanhoRoleta * densidadeTela);
    cacheRoleta.height = Math.round(tamanhoRoleta * densidadeTela);
    const contexto = cacheRoleta.getContext('2d');
    contexto.setTransform(densidadeTela, 0, 0, densidadeTela, 0, 0);

    const centro = tamanhoRoleta / 2;
    const raio = centro - 4;
    const fontSize = Math.max(10, Math.round(tamanhoRoleta / 33));
    contexto.font = `bold ${fontSize}px "Courier New", monospace`;

    for (let indice = 0; indice < participantes.length; indice++) {
        const participante = participantes[indice];
        const angulo = indice * anguloFatia;

        contexto.fillStyle = participante.color;
        contexto.beginPath();
        contexto.moveTo(centro, centro);
        contexto.arc(centro, centro, raio, angulo, angulo + anguloFatia, false);
        contexto.lineTo(centro, centro);
        contexto.fill();

        contexto.save();
        contexto.fillStyle = '#000';
        contexto.translate(
            centro + Math.cos(angulo + anguloFatia / 2) * raio * 0.6,
            centro + Math.sin(angulo + anguloFatia / 2) * raio * 0.6
        );
        contexto.rotate(angulo + anguloFatia / 2);
        contexto.fillText(participante.name, -contexto.measureText(participante.name).width / 2, 0);
        contexto.restore();
    }
}

function desenharRoleta(idPiscante = null, opacidade = 1) {
    contextoRoleta.clearRect(0, 0, tamanhoRoleta, tamanhoRoleta);
    if (participantes.length === 0) return;

    montarCacheRoleta();

    const centro = tamanhoRoleta / 2;
    contextoRoleta.save();
    contextoRoleta.translate(centro, centro);
    contextoRoleta.rotate(anguloRoleta);
    contextoRoleta.drawImage(cacheRoleta, -centro, -centro, tamanhoRoleta, tamanhoRoleta);

    if (idPiscante) {
        const posicao = participantes.findIndex(participante => participante.id === idPiscante);
        if (posicao >= 0) {
            contextoRoleta.beginPath();
            contextoRoleta.moveTo(0, 0);
            contextoRoleta.arc(0, 0, centro - 4, posicao * anguloFatia, (posicao + 1) * anguloFatia, false);
            contextoRoleta.fillStyle = `rgba(0,0,0,${(1 - opacidade).toFixed(3)})`;
            contextoRoleta.fill();
        }
    }
    contextoRoleta.restore();
}
