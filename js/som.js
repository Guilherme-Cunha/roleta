let contextoAudio = null;

function obterContextoAudio() {
    if (!contextoAudio) {
        const ClasseContextoAudio = window.AudioContext || window.webkitAudioContext;
        contextoAudio = new ClasseContextoAudio();
    }
    if (contextoAudio.state === 'suspended') {
        contextoAudio.resume().catch(() => {});
    }
    return contextoAudio;
}

function obterLatenciaAudio() {
    const audio = contextoAudio;
    const medida = audio ? ((audio.outputLatency || 0) + (audio.baseLatency || 0)) * 1000 : 0;
    return Math.min(120, Math.max(30, medida || 50));
}

function tocarTique(atrasoSegundos = 0) {
    const audio = obterContextoAudio();
    const inicio = audio.currentTime + atrasoSegundos;
    const duracao = 0.03;

    const tamanhoAmostra = Math.floor(audio.sampleRate * duracao);
    const amostra = audio.createBuffer(1, tamanhoAmostra, audio.sampleRate);
    const dados = amostra.getChannelData(0);
    for (let indice = 0; indice < tamanhoAmostra; indice++) {
        dados[indice] = (Math.random() * 2 - 1) * (1 - indice / tamanhoAmostra);
    }

    const ruido = audio.createBufferSource();
    ruido.buffer = amostra;

    const filtro = audio.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = 1800 + Math.random() * 800;
    filtro.Q.value = 1.2;

    const ganho = audio.createGain();
    ganho.gain.setValueAtTime(0.7, inicio);
    ganho.gain.exponentialRampToValueAtTime(0.001, inicio + duracao);

    ruido.connect(filtro);
    filtro.connect(ganho);
    ganho.connect(audio.destination);
    ruido.start(inicio);
    ruido.stop(inicio + duracao);
}

function tocarTiques(quantidade) {
    const quantidadeTiques = Math.min(quantidade, 8);
    for (let indice = 0; indice < quantidadeTiques; indice++) {
        tocarTique(indice * 0.015);
    }
}

const DURACAO_SUCCAO = 0.9;

function tocarSaidaDaMatrix() {
    try {
        const audio = obterContextoAudio();
        const inicioSom = audio.currentTime + 0.02;
        const instanteImpacto = inicioSom + DURACAO_SUCCAO;

        const volumeGeral = audio.createGain();
        volumeGeral.gain.value = 0.35;
        volumeGeral.connect(audio.destination);

        tocarVentoDeSuccao(audio, volumeGeral, inicioSom, instanteImpacto);
        tocarTomSubindo(audio, volumeGeral, inicioSom, instanteImpacto);
        tocarPancada(audio, volumeGeral, instanteImpacto);
        tocarCliqueSeco(audio, volumeGeral, instanteImpacto);
        tocarZumbidoDescendo(audio, volumeGeral, instanteImpacto);
    } catch {}
}

function criarRuido(audio, segundos) {
    const amostra = audio.createBuffer(1, Math.floor(audio.sampleRate * segundos), audio.sampleRate);
    const dados = amostra.getChannelData(0);
    for (let indice = 0; indice < dados.length; indice++) dados[indice] = Math.random() * 2 - 1;
    return amostra;
}

function tocarVentoDeSuccao(audio, saida, inicioSom, instanteImpacto) {
    const vento = audio.createBufferSource();
    vento.buffer = criarRuido(audio, DURACAO_SUCCAO + 0.1);
    const passaFaixa = audio.createBiquadFilter();
    passaFaixa.type = 'bandpass';
    passaFaixa.Q.value = 2.5;
    passaFaixa.frequency.setValueAtTime(180, inicioSom);
    passaFaixa.frequency.exponentialRampToValueAtTime(4200, instanteImpacto);
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0.04, inicioSom);
    volume.gain.exponentialRampToValueAtTime(0.5, instanteImpacto - 0.05);
    volume.gain.exponentialRampToValueAtTime(0.001, instanteImpacto + 0.03);
    vento.connect(passaFaixa);
    passaFaixa.connect(volume);
    volume.connect(saida);
    vento.start(inicioSom);
    vento.stop(instanteImpacto + 0.05);
}

function tocarTomSubindo(audio, saida, inicioSom, instanteImpacto) {
    const tom = audio.createOscillator();
    tom.type = 'sawtooth';
    tom.frequency.setValueAtTime(120, inicioSom);
    tom.frequency.exponentialRampToValueAtTime(1500, instanteImpacto);
    const vibrato = audio.createOscillator();
    const profundidadeVibrato = audio.createGain();
    vibrato.frequency.value = 14;
    profundidadeVibrato.gain.value = 40;
    vibrato.connect(profundidadeVibrato);
    profundidadeVibrato.connect(tom.frequency);
    const filtro = audio.createBiquadFilter();
    filtro.type = 'lowpass';
    filtro.frequency.value = 1800;
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0.01, inicioSom);
    volume.gain.exponentialRampToValueAtTime(0.12, instanteImpacto - 0.08);
    volume.gain.exponentialRampToValueAtTime(0.001, instanteImpacto + 0.02);
    tom.connect(filtro);
    filtro.connect(volume);
    volume.connect(saida);
    tom.start(inicioSom);
    vibrato.start(inicioSom);
    tom.stop(instanteImpacto + 0.03);
    vibrato.stop(instanteImpacto + 0.03);
}

function tocarPancada(audio, saida, instanteImpacto) {
    const pancada = audio.createOscillator();
    pancada.type = 'sine';
    pancada.frequency.setValueAtTime(140, instanteImpacto);
    pancada.frequency.exponentialRampToValueAtTime(38, instanteImpacto + 0.3);
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0.7, instanteImpacto);
    volume.gain.exponentialRampToValueAtTime(0.001, instanteImpacto + 0.34);
    pancada.connect(volume);
    volume.connect(saida);
    pancada.start(instanteImpacto);
    pancada.stop(instanteImpacto + 0.35);
}

function tocarCliqueSeco(audio, saida, instanteImpacto) {
    const clique = audio.createBufferSource();
    clique.buffer = criarRuido(audio, 0.03);
    const filtro = audio.createBiquadFilter();
    filtro.type = 'highpass';
    filtro.frequency.value = 1500;
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0.5, instanteImpacto);
    volume.gain.exponentialRampToValueAtTime(0.001, instanteImpacto + 0.03);
    clique.connect(filtro);
    filtro.connect(volume);
    volume.connect(saida);
    clique.start(instanteImpacto);
}

function tocarZumbidoDescendo(audio, saida, instanteImpacto) {
    const zumbido = audio.createOscillator();
    zumbido.type = 'sawtooth';
    zumbido.frequency.setValueAtTime(3000, instanteImpacto + 0.02);
    zumbido.frequency.exponentialRampToValueAtTime(200, instanteImpacto + 0.22);
    const volume = audio.createGain();
    volume.gain.setValueAtTime(0.001, instanteImpacto + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.08, instanteImpacto + 0.04);
    volume.gain.exponentialRampToValueAtTime(0.001, instanteImpacto + 0.24);
    zumbido.connect(volume);
    volume.connect(saida);
    zumbido.start(instanteImpacto + 0.02);
    zumbido.stop(instanteImpacto + 0.25);
}

function tocarLaserFoguete() {
    try {
        const audio = obterContextoAudio();
        const instante = audio.currentTime;
        const oscilador = audio.createOscillator();
        const ganho = audio.createGain();
        oscilador.type = 'sawtooth';
        oscilador.frequency.setValueAtTime(1400 * (0.93 + Math.random() * 0.14), instante);
        oscilador.frequency.exponentialRampToValueAtTime(120, instante + 0.18);
        ganho.gain.setValueAtTime(0.05, instante);
        ganho.gain.exponentialRampToValueAtTime(0.001, instante + 0.2);
        oscilador.connect(ganho);
        ganho.connect(audio.destination);
        oscilador.start(instante);
        oscilador.stop(instante + 0.2);
    } catch {}
}

function tocarAudio(elementoAudio, volume) {
    elementoAudio.volume = volume;
    elementoAudio.currentTime = 0;
    elementoAudio.play().catch(() => {});
}

let audioLiberado = false;
function liberarAudio() {
    if (audioLiberado) return;
    audioLiberado = true;
    obterContextoAudio();
    [document.getElementById('explosionSound')].forEach(som => {
        som.muted = true;
        som.play().then(() => {
            som.pause();
            som.currentTime = 0;
            som.muted = false;
        }).catch(() => { som.muted = false; });
    });
}
['pointerdown', 'touchstart', 'keydown'].forEach(nomeEvento => document.addEventListener(nomeEvento, liberarAudio, { once: true }));
