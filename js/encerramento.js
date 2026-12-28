let resumoLocal = null;
let resumoVisivel = false;

function formatarDuracaoReuniao(segundos) {
    const minutos = Math.floor(segundos / 60);
    const segundosRestantes = segundos % 60;
    const partes = [];
    if (minutos > 0) partes.push(minutos === 1 ? '1 minuto' : `${minutos} minutos`);
    if (segundosRestantes > 0 || minutos === 0) partes.push(segundosRestantes === 1 ? '1 segundo' : `${segundosRestantes} segundos`);
    return partes.join(' e ');
}

function definirResumo(resumo) {
    const janelaResumo = document.getElementById('resumo');
    if (!resumo) {
        if (resumoVisivel) {
            resumoVisivel = false;
            janelaResumo.style.display = 'none';
        }
        return;
    }
    if (resumoVisivel) return;
    resumoVisivel = true;

    const segundos = Math.max(0, Math.round(resumo.segundos || 0));
    const pessoas = resumo.pessoas || 0;
    document.getElementById('resumoDuracao').textContent = 'A reunião durou ' + formatarDuracaoReuniao(segundos);
    document.getElementById('resumoDetalhe').textContent =
        `Tempo total: ${formatarTempo(segundos)} · ${pessoas} ${pessoas === 1 ? 'pessoa falou' : 'pessoas falaram'}`;
    document.getElementById('resumoOk').classList.toggle('somente-leitura', !!window.ehEspectador);

    janelaResumo.style.display = 'flex';
    if (!reduzirMovimento) {
        document.getElementById('resumoConteudo').animate(
            [{ transform: 'scale(0.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
            { duration: 350, easing: 'ease-out' }
        );
    }
}

function abrirResumo() {
    resumoLocal = {
        segundos: segundosDe(cronometro, agora()),
        pessoas: cronometro.historico.length + (cronometro.pessoa.nome ? 1 : 0)
    };
    definirResumo(resumoLocal);
}

document.getElementById('resumoOk').addEventListener('click', () => {
    if (window.ehEspectador || !resumoLocal) return;
    resumoLocal = null;
    definirResumo(null);
    encerrarReuniao();
});

let encerramentoPublicado = null;
let encerramentoAtual = null;
let encerramentoVisivel = false;
let tunelAtivo = false;
let sonsTocados = {};
let reinicioFeito = false;
let horaExibida = '';

const telaEncerramento = document.getElementById('encerramento');
const painelEncerramento = document.getElementById('encPainel');
const linhaTitulo = document.getElementById('encLinha1');
const linhaDespedida = document.getElementById('encLinha2');
const telaTunel = document.getElementById('encTunel');
const contextoTunel = telaTunel.getContext('2d');
const iconeVoador = document.getElementById('encVoo');
const monitor = document.getElementById('encMonitor');
const telaMonitor = document.getElementById('encTela');
const claraoEncerramento = document.getElementById('encFlash');
const atalhoRoleta = document.getElementById('deskRoleta');
const iconeAtalho = atalhoRoleta.querySelector('.app-icone');
const relogioDesktop = document.getElementById('deskRelogio');

const TAMANHO_ICONE = 96;
const FIM_MENSAGEM = 2800;
const FIM_COLAPSO = 3600;
const FIM_TUNEL = 6600;
const FIM_PLACA = 7600;
const FIM_VOLTA = 3500;

function encerrarReuniao() {
    if (encerramentoAtual) return;
    encerramentoPublicado = { t0: agora() + 300 };
    encerramentoAtual = { t0: encerramentoPublicado.t0, volta: null };
    sonsTocados = {};
    reinicioFeito = false;
    publicar();
}

function reabrirDoDesktop() {
    if (window.ehEspectador || !encerramentoAtual || encerramentoAtual.volta) return;
    if (agora() - encerramentoAtual.t0 < FIM_PLACA) return;
    encerramentoAtual.volta = agora();
    encerramentoPublicado = { t0: encerramentoAtual.t0, volta: encerramentoAtual.volta };
    publicar();
}
atalhoRoleta.addEventListener('click', reabrirDoDesktop);
atalhoRoleta.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        reabrirDoDesktop();
    }
});

function resetarAposEncerramento() {
    if (reinicioFeito) return;
    reinicioFeito = true;
    if (window.ehEspectador) return;
    cronometro = { ...criarCronometroPadrao(), mostrar: cronometro.mostrar };
    carregarNomesDoEndereco();
    encerramentoPublicado = null;
    publicar();
}

function ajustarTunel() {
    telaTunel.width = window.innerWidth;
    telaTunel.height = window.innerHeight;
    tunelAtivo = false;
}
window.addEventListener('resize', () => { if (encerramentoVisivel) ajustarTunel(); });

function mostrarEnc() {
    encerramentoVisivel = true;
    telaEncerramento.hidden = false;
    document.querySelector('.container').inert = true;
    ajustarTunel();
}

function esconderEnc() {
    encerramentoVisivel = false;
    telaEncerramento.hidden = true;
    telaEncerramento.style.opacity = '0';
    document.querySelector('.container').inert = false;
    monitor.style.transformOrigin = '';
    [painelEncerramento, monitor, telaMonitor].forEach((elemento) => { elemento.style.transform = ''; elemento.style.opacity = ''; elemento.style.filter = ''; });
    iconeVoador.style.opacity = '0';
    telaTunel.style.opacity = '0';
    claraoEncerramento.style.opacity = '0';
    iconeAtalho.style.visibility = '';
    atalhoRoleta.classList.remove('sel');
    linhaTitulo.textContent = '';
    linhaDespedida.textContent = '';
    tunelAtivo = false;
}

function tocarChime90s() {
    try {
        const audio = obterContextoAudio();
        const inicioSom = audio.currentTime + 0.02;
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, indice) => {
            const instante = inicioSom + indice * 0.16;
            const oscilador = audio.createOscillator();
            const volume = audio.createGain();
            oscilador.type = 'triangle';
            oscilador.frequency.value = freq;
            volume.gain.setValueAtTime(0.001, instante);
            volume.gain.exponentialRampToValueAtTime(0.07, instante + 0.02);
            volume.gain.exponentialRampToValueAtTime(0.001, instante + 0.5);
            oscilador.connect(volume);
            volume.connect(audio.destination);
            oscilador.start(instante);
            oscilador.stop(instante + 0.52);
        });
    } catch {}
}

function desenharTunel(tempoMs, progresso, fator, alfa) {
    const contexto = contextoTunel;
    const largura = telaTunel.width;
    const altura = telaTunel.height;
    if (!tunelAtivo) {
        contexto.fillStyle = '#000';
        contexto.fillRect(0, 0, largura, altura);
        tunelAtivo = true;
    }
    telaTunel.style.opacity = alfa.toFixed(3);
    contexto.fillStyle = 'rgba(0, 0, 0, 0.3)';
    contexto.fillRect(0, 0, largura, altura);

    const centroX = largura / 2;
    const centroY = altura / 2;
    const rMax = Math.hypot(largura, altura) * 0.62;
    const colunas = 30;
    const aneis = 16;
    const avanco = (tempoMs / 1000) * (0.35 + 0.9 * progresso) * fator;
    contexto.textAlign = 'center';
    contexto.textBaseline = 'middle';

    for (let anel = 0; anel < aneis; anel++) {
        const proximidade = (anel / aneis + avanco) % 1;
        const raioAnel = rMax * proximidade * proximidade;
        contexto.font = `bold ${(6 + 40 * proximidade * proximidade).toFixed(1)}px monospace`;
        const transparencia = 0.15 + 0.85 * proximidade;
        contexto.fillStyle = proximidade > 0.85 ? `rgba(190, 255, 220, ${transparencia})` : `rgba(0, 255, 136, ${transparencia})`;
        for (let coluna = 0; coluna < colunas; coluna++) {
            const anguloColuna = (coluna / colunas) * Math.PI * 2 + proximidade * 1.4 + tempoMs * 0.00012;
            const digito = ((coluna * 7 + anel * 13 + Math.floor(tempoMs / 140)) & 1) ? '1' : '0';
            contexto.fillText(digito, centroX + Math.cos(anguloColuna) * raioAnel, centroY + Math.sin(anguloColuna) * raioAnel);
        }
    }
}

function textoComCursor(texto, digitando, piscando) {
    return texto + (digitando || piscando ? '█' : '');
}

function quadroIda(tempo) {
    telaEncerramento.style.opacity = limitarEntreZeroEUm(tempo / 500).toFixed(3);
    digitarMensagemFinal(tempo);
    encolherPainelEmIcone(tempo);
    animarTunelDeIda(tempo);
    ligarMonitor(tempo);
    levarIconeAoDesktop(tempo);
    atualizarRelogioDesktop();
}

function digitarMensagemFinal(tempo) {
    const titulo = '> REUNIÃO ENCERRADA';
    const despedida = 'Até a próxima!';
    const letrasTitulo = Math.max(0, Math.min(titulo.length, Math.floor((tempo - 300) / 45)));
    const letrasDespedida = Math.max(0, Math.min(despedida.length, Math.floor((tempo - 1300) / 55)));
    const piscando = Math.floor(tempo / 500) % 2 === 0;
    definirTexto(linhaTitulo, textoComCursor(titulo.slice(0, letrasTitulo), letrasTitulo < titulo.length, false));
    definirTexto(linhaDespedida, letrasTitulo < titulo.length ? '' : textoComCursor(despedida.slice(0, letrasDespedida), letrasDespedida < despedida.length, piscando && letrasDespedida === despedida.length));
}

function encolherPainelEmIcone(tempo) {
    if (tempo < FIM_MENSAGEM) {
        painelEncerramento.style.transform = '';
        painelEncerramento.style.opacity = '1';
        linhaTitulo.style.opacity = linhaDespedida.style.opacity = '1';
        iconeVoador.style.opacity = '0';
        return;
    }
    if (tempo >= FIM_COLAPSO) {
        painelEncerramento.style.opacity = '0';
        return;
    }
    const progresso = suavizar((tempo - FIM_MENSAGEM) / (FIM_COLAPSO - FIM_MENSAGEM));
    const largura = painelEncerramento.offsetWidth || 1;
    const altura = painelEncerramento.offsetHeight || 1;
    painelEncerramento.style.transform = `scale(${interpolar(1, TAMANHO_ICONE / largura, progresso)}, ${interpolar(1, TAMANHO_ICONE / altura, progresso)})`;
    linhaTitulo.style.opacity = linhaDespedida.style.opacity = String(1 - limitarEntreZeroEUm(progresso * 2.2));
    painelEncerramento.style.opacity = String(1 - limitarEntreZeroEUm((progresso - 0.7) / 0.3));
    iconeVoador.style.opacity = String(limitarEntreZeroEUm((progresso - 0.35) / 0.65));
    iconeVoador.style.transform = 'scale(1)';
}

function animarTunelDeIda(tempo) {
    if (tempo < FIM_COLAPSO || tempo >= FIM_TUNEL + 400) {
        telaTunel.style.opacity = '0';
        tunelAtivo = false;
        return;
    }
    const tempoTunel = tempo - FIM_COLAPSO;
    const progresso = limitarEntreZeroEUm(tempoTunel / (FIM_TUNEL - FIM_COLAPSO));
    const alfa = tempo < FIM_COLAPSO + 300 ? (tempo - FIM_COLAPSO) / 300 : tempo > FIM_TUNEL ? 1 - (tempo - FIM_TUNEL) / 400 : 1;
    desenharTunel(tempoTunel, progresso, 1, limitarEntreZeroEUm(alfa));
    if (!sonsTocados.tunel && tempo < FIM_COLAPSO + 600) {
        sonsTocados.tunel = true;
        tocarSaidaDaMatrix();
    }
}

function ligarMonitor(tempo) {
    const clarao = tempo < 6500 ? 0 : tempo < 6600 ? (tempo - 6500) / 100 * 0.9 : tempo < 7000 ? 0.9 * (1 - (tempo - 6600) / 400) : 0;
    claraoEncerramento.style.opacity = clarao.toFixed(3);

    if (tempo < 6700) {
        monitor.style.opacity = '0';
        return;
    }
    monitor.style.opacity = '1';
    const ligando = desacelerarSaida(limitarEntreZeroEUm((tempo - 6750) / 350));
    telaMonitor.style.transform = ligando < 1 ? `scale(1, ${interpolar(0.02, 1, ligando).toFixed(3)})` : '';
    telaMonitor.style.filter = ligando < 1 ? `brightness(${interpolar(4, 1, ligando).toFixed(2)})` : '';
}

function levarIconeAoDesktop(tempo) {
    const noDesktop = tempo >= FIM_PLACA;
    iconeAtalho.style.visibility = noDesktop ? 'visible' : 'hidden';
    atalhoRoleta.classList.remove('sel');

    if (tempo >= FIM_COLAPSO && !noDesktop) {
        posicionarIconeVoador(tempo);
    } else if (noDesktop) {
        iconeVoador.style.opacity = '0';
    }
}

function posicionarIconeVoador(tempo) {
    const INICIO_POUSO = 7100;
    let escala;
    let deslocamentoX = 0;
    let deslocamentoY = 0;
    if (tempo < INICIO_POUSO) {
        escala = interpolar(1, 0.12, acelerarEntrada(limitarEntreZeroEUm((tempo - FIM_COLAPSO) / (FIM_TUNEL - FIM_COLAPSO))));
    } else {
        const area = iconeAtalho.getBoundingClientRect();
        const progresso = desacelerarSaida(limitarEntreZeroEUm((tempo - INICIO_POUSO) / (FIM_PLACA - INICIO_POUSO)));
        escala = interpolar(0.12, area.width / TAMANHO_ICONE, progresso);
        deslocamentoX = (area.left + area.width / 2 - window.innerWidth / 2) * progresso;
        deslocamentoY = (area.top + area.height / 2 - window.innerHeight / 2) * progresso;
        if (!sonsTocados.chime) {
            sonsTocados.chime = true;
            tocarChime90s();
        }
    }
    iconeVoador.style.opacity = '1';
    iconeVoador.style.transform = `translate(${deslocamentoX.toFixed(1)}px, ${deslocamentoY.toFixed(1)}px) scale(${escala.toFixed(3)})`;
}

function atualizarRelogioDesktop() {
    const hora = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    if (hora !== horaExibida) {
        horaExibida = hora;
        relogioDesktop.textContent = hora;
    }
}

function quadroVolta(tempoVolta) {
    telaEncerramento.style.opacity = tempoVolta > 3000 ? String(1 - limitarEntreZeroEUm((tempoVolta - 3000) / 500)) : '1';
    painelEncerramento.style.opacity = '0';
    linhaTitulo.textContent = linhaDespedida.textContent = '';
    iconeAtalho.style.visibility = 'visible';
    atalhoRoleta.classList.toggle('sel', tempoVolta < 900);

    if (tempoVolta < 900) {
        const progresso = suavizar(limitarEntreZeroEUm((tempoVolta - 250) / 650));
        monitor.style.transform = '';
        const area = iconeAtalho.getBoundingClientRect();
        monitor.style.transformOrigin = `${area.left + area.width / 2}px ${area.top + area.height / 2}px`;
        monitor.style.transform = `scale(${interpolar(1, 7, progresso).toFixed(3)})`;
        monitor.style.opacity = String(1 - limitarEntreZeroEUm((progresso - 0.55) / 0.45));
        iconeVoador.style.opacity = '0';
        telaTunel.style.opacity = '0';
        tunelAtivo = false;
    } else {
        monitor.style.opacity = '0';
        const tempoTunel = tempoVolta - 900;
        const progresso = limitarEntreZeroEUm(tempoTunel / 2100);
        const alfa = tempoVolta < 1200 ? (tempoVolta - 900) / 300 : tempoVolta > 2700 ? 1 - (tempoVolta - 2700) / 300 : 1;
        desenharTunel(tempoTunel, progresso, 1.8, limitarEntreZeroEUm(alfa));
        iconeVoador.style.opacity = '1';
        iconeVoador.style.transform = `scale(${interpolar(0.12, 1.6, acelerarEntrada(progresso)).toFixed(3)})`;
        if (!sonsTocados.volta && tempoVolta < 1500) {
            sonsTocados.volta = true;
            tocarSaidaDaMatrix();
        }
    }

    const flash = tempoVolta < 2700 ? 0 : tempoVolta < 3000 ? (tempoVolta - 2700) / 300 * 0.9 : 0.9 * (1 - limitarEntreZeroEUm((tempoVolta - 3000) / 500));
    claraoEncerramento.style.opacity = flash.toFixed(3);

    if (tempoVolta >= 2900) resetarAposEncerramento();
}

function atualizarEncerramento(now) {
    const encerramento = encerramentoAtual;
    if (!encerramento) {
        if (encerramentoVisivel) esconderEnc();
        return;
    }
    const tempo = now - encerramento.t0;
    if (tempo < 0) return;
    if (!encerramentoVisivel) mostrarEnc();

    if (encerramento.volta && now >= encerramento.volta) {
        const tempoVolta = now - encerramento.volta;
        if (reduzirMovimento || tempoVolta >= FIM_VOLTA) {
            resetarAposEncerramento();
            encerramentoAtual = null;
            esconderEnc();
            return;
        }
        quadroVolta(tempoVolta);
    } else {
        quadroIda(reduzirMovimento && tempo > FIM_MENSAGEM ? Math.max(tempo, FIM_PLACA) : tempo);
    }
}

function aplicarEncerramentoRemoto(encerramento) {
    if (encerramento && encerramento.t0) {
        if (!encerramentoAtual || encerramentoAtual.t0 !== encerramento.t0) {
            encerramentoAtual = { t0: encerramento.t0, volta: encerramento.volta || null };
            sonsTocados = {};
            reinicioFeito = false;
        } else if (encerramento.volta && !encerramentoAtual.volta) {
            encerramentoAtual.volta = encerramento.volta;
        }
    } else if (encerramentoAtual && !encerramentoAtual.volta) {
        encerramentoAtual = null;
    }
}
