const FRASES_INVASAO = [
    'Conectando ao servidor 192.168.0.{n}...',
    'Autenticando usuário root...',
    'Decodificando lista de participantes...',
    'Ignorando firewall corporativo...',
    'Calculando probabilidades quânticas...',
    'Compilando algoritmo de sorteio...',
    'Verificando integridade dos dados... OK',
    'Acesso concedido.',
    'Criptografando resultado com AES-256...',
    'Sincronizando com satélite...',
    'Bypass de segurança em andamento...',
    'Escaneando portas... {n} abertas',
    'Injetando payload no kernel...',
    'Redirecionando tráfego de rede...',
    'Hash: 0x{hex}',
    'Download concluído: sorteio.exe',
    'Reiniciando protocolo de sorteio...',
    'Acessando banco de dados secreto...',
];

const MAXIMO_JANELAS_INVASAO = 3;
const ESPACO_LATERAL_MINIMO = 160;

let invasaoAtiva = false;
let temporizadorInvasao = null;

function sortearFraseInvasao() {
    const modelo = FRASES_INVASAO[Math.floor(Math.random() * FRASES_INVASAO.length)];
    return modelo
        .replace('{n}', Math.floor(Math.random() * 999))
        .replace('{hex}', Math.floor(Math.random() * 0xFFFFFF).toString(16).toUpperCase().padStart(6, '0'));
}

function iniciarEfeitoInvasao() {
    if (invasaoAtiva) return;
    invasaoAtiva = true;
    repetirJanelasInvasao();
}

function pararEfeitoInvasao() {
    invasaoAtiva = false;
    clearTimeout(temporizadorInvasao);
    document.querySelectorAll('.hack-window').forEach(fecharJanelaInvasao);
}

function repetirJanelasInvasao() {
    if (!invasaoAtiva) return;

    const recipiente = document.getElementById('hackingContainer');
    if (recipiente.children.length < MAXIMO_JANELAS_INVASAO) {
        abrirJanelaInvasao();
    }

    temporizadorInvasao = setTimeout(repetirJanelasInvasao, 700 + Math.random() * 900);
}

function abrirJanelaInvasao() {
    const areaNomes = document.getElementById('inputArea');
    const areaRoleta = document.getElementById('wheelContainer');

    const referenciaEsquerda = (areaNomes && areaNomes.offsetParent !== null) ? areaNomes : areaRoleta;
    const espacoEsquerdo = referenciaEsquerda ? referenciaEsquerda.getBoundingClientRect().left : 0;
    const espacoDireito = areaRoleta ? window.innerWidth - areaRoleta.getBoundingClientRect().right : 0;

    const lados = [];
    if (espacoEsquerdo >= ESPACO_LATERAL_MINIMO) lados.push({ side: 'left', space: espacoEsquerdo });
    if (espacoDireito >= ESPACO_LATERAL_MINIMO) lados.push({ side: 'right', space: espacoDireito });
    if (lados.length === 0) return;

    const escolhido = lados[Math.floor(Math.random() * lados.length)];
    const larguraJanela = Math.min(260, escolhido.space - 24);

    const recipiente = document.getElementById('hackingContainer');
    const janela = document.createElement('div');
    janela.className = 'hack-window';
    janela.style.width = larguraJanela + 'px';
    janela.style[escolhido.side] = '12px';
    janela.style.top = (10 + Math.random() * 60) + 'vh';

    janela.innerHTML =
        '<div class="hack-titlebar">' +
        '<span class="hack-dot"></span><span class="hack-dot"></span><span class="hack-dot"></span>' +
        '<span>root@sorteio:~#</span>' +
        '</div>' +
        '<div class="hack-body"></div>';
    recipiente.appendChild(janela);

    const quantidadeFrases = 3 + Math.floor(Math.random() * 3);
    const frases = Array.from({ length: quantidadeFrases }, sortearFraseInvasao);

    digitarFrasesInvasao(janela.querySelector('.hack-body'), frases, () => {
        setTimeout(() => fecharJanelaInvasao(janela), 1200 + Math.random() * 800);
    });
}

function digitarFrasesInvasao(corpo, frases, aoConcluir) {
    let indiceFrase = 0;

    function digitarProximaFrase() {
        if (indiceFrase >= frases.length) {
            aoConcluir();
            return;
        }

        const frase = frases[indiceFrase];
        const elementoFrase = document.createElement('div');
        corpo.appendChild(elementoFrase);
        let indiceCaractere = 0;

        (function digitarCaractere() {
            if (!elementoFrase.isConnected) return;
            if (indiceCaractere <= frase.length) {
                elementoFrase.textContent = frase.slice(0, indiceCaractere);
                indiceCaractere++;
                setTimeout(digitarCaractere, 15 + Math.random() * 25);
            } else {
                indiceFrase++;
                setTimeout(digitarProximaFrase, 150 + Math.random() * 200);
            }
        })();
    }

    digitarProximaFrase();
}

function fecharJanelaInvasao(janela) {
    if (!janela || janela.classList.contains('closing')) return;
    janela.classList.add('closing');
    janela.addEventListener('animationend', () => janela.remove(), { once: true });
}
