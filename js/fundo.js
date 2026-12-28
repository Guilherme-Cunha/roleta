const telaMatrix = document.getElementById("matrixCanvas");
const contextoMatrix = telaMatrix.getContext("2d", { alpha: false });

let particulas = [];
let animacaoFogos = null;

telaMatrix.height = window.innerHeight;
telaMatrix.width = window.innerWidth;

const caracteresMatrix = "イエス・キリストは昨日も今日も永遠に同じである".split("");
const TAMANHO_FONTE_MATRIX = 14;
const gotasMatrix = Array(Math.floor(telaMatrix.width / TAMANHO_FONTE_MATRIX)).fill(1);

function redimensionarTelaMatrix() {
    telaMatrix.width = window.innerWidth;
    telaMatrix.height = window.innerHeight;

    const targetColumns = Math.floor(telaMatrix.width / TAMANHO_FONTE_MATRIX);
    if (targetColumns > gotasMatrix.length) {
        while (gotasMatrix.length < targetColumns) gotasMatrix.push(1);
    } else {
        gotasMatrix.length = targetColumns;
    }
}

window.addEventListener('resize', redimensionarTelaMatrix);

function desenharMatrix() {
    if (document.hidden) return;
    contextoMatrix.fillStyle = "rgba(0, 0, 0, 0.05)";
    contextoMatrix.fillRect(0, 0, telaMatrix.width, telaMatrix.height);

    contextoMatrix.fillStyle = "#0F0";
    contextoMatrix.font = TAMANHO_FONTE_MATRIX + "px monospace";

    for (let indice = 0; indice < gotasMatrix.length; indice++) {
        const text = caracteresMatrix[Math.floor(Math.random() * caracteresMatrix.length)];
        contextoMatrix.fillText(text, indice * TAMANHO_FONTE_MATRIX, gotasMatrix[indice] * TAMANHO_FONTE_MATRIX);
        if (gotasMatrix[indice] * TAMANHO_FONTE_MATRIX > telaMatrix.height || Math.random() > 0.975) {
            gotasMatrix[indice] = 0;
        }
        gotasMatrix[indice]++;
    }
}

setInterval(desenharMatrix, 50);

let brilhos = [];

function criarBrilhos() {
    brilhos = [];
    const quantidade = 24;
    for (let indice = 0; indice < quantidade; indice++) {
        brilhos.push({
            desvioAngulo: (Math.PI * 2 / quantidade) * indice + Math.random() * 0.15,
            desvioRaio: Math.random() * 16 - 8,
            raio: Math.random() * 2 + 1,
            opacidade: Math.random(),
            variacaoOpacidade: Math.random() * 0.015 + 0.008
        });
    }
}

function desenharBrilhos() {
    if (brilhos.length === 0) return;
    const centro = tamanhoRoleta / 2;
    const raioBorda = centro - 4;

    for (const brilho of brilhos) {
        const angulo = anguloRoleta + brilho.desvioAngulo;
        const raioBrilho = raioBorda + brilho.desvioRaio;
        const x = centro + Math.cos(angulo) * raioBrilho;
        const y = centro + Math.sin(angulo) * raioBrilho;

        contextoRoleta.beginPath();
        contextoRoleta.fillStyle = `rgba(0, 255, 136, ${brilho.opacidade * 0.25})`;
        contextoRoleta.arc(x, y, brilho.raio * 2.5, 0, Math.PI * 2);
        contextoRoleta.fill();
        contextoRoleta.beginPath();
        contextoRoleta.fillStyle = `rgba(0, 255, 136, ${brilho.opacidade})`;
        contextoRoleta.arc(x, y, brilho.raio, 0, Math.PI * 2);
        contextoRoleta.fill();

        brilho.opacidade += brilho.variacaoOpacidade;
        if (brilho.opacidade >= 1 || brilho.opacidade <= 0.15) brilho.variacaoOpacidade *= -1;
    }
}

const telaFogos = document.getElementById('fireworksCanvas');
const contextoFogos = telaFogos.getContext('2d');
telaFogos.width = window.innerWidth;
telaFogos.height = window.innerHeight;

window.addEventListener('resize', () => {
    telaFogos.width = window.innerWidth;
    telaFogos.height = window.innerHeight;
});
