function criarChuvaMatrix(tela, fonte = 14) {
    const contexto = tela.getContext('2d', { alpha: false });
    let gotas = [];
    let timer = null;

    function ajustar() {
        const area = tela.parentElement.getBoundingClientRect();
        tela.width = Math.max(1, Math.round(area.width));
        tela.height = Math.max(1, Math.round(area.height));
        gotas = Array.from({ length: Math.floor(tela.width / fonte) }, () => Math.floor(Math.random() * tela.height / fonte));
        contexto.fillStyle = '#000';
        contexto.fillRect(0, 0, tela.width, tela.height);
    }

    function quadro() {
        contexto.fillStyle = 'rgba(0, 0, 0, 0.08)';
        contexto.fillRect(0, 0, tela.width, tela.height);
        contexto.fillStyle = '#0F0';
        contexto.font = fonte + 'px monospace';
        for (let indice = 0; indice < gotas.length; indice++) {
            contexto.fillText(caracteresMatrix[Math.floor(Math.random() * caracteresMatrix.length)], indice * fonte, gotas[indice] * fonte);
            if (gotas[indice] * fonte > tela.height || Math.random() > 0.975) gotas[indice] = 0;
            gotas[indice]++;
        }
    }

    return {
        iniciar() {
            ajustar();
            if (!timer) timer = setInterval(quadro, 60);
        },
        parar() {
            clearInterval(timer);
            timer = null;
        }
    };
}

const chuvaConfig = criarChuvaMatrix(document.getElementById('configChuva'));

const janelaConfiguracoes = document.getElementById("configModal");
const botaoAbrirConfiguracoes = document.getElementById("openConfig");
const botaoFecharConfiguracoes = document.getElementById("closeModal");
const botaoSalvarConfiguracoes = document.getElementById("saveConfig");

if (botaoAbrirConfiguracoes) {
    botaoAbrirConfiguracoes.onclick = () => {
        document.getElementById("fireworksCount").value = configFoguetes;
        document.getElementById("spinTime").value = configDuracao / 1000;
        document.getElementById('toggleSpeechTimer').checked = cronometro.mostrar;
        janelaConfiguracoes.style.display = "flex";
        chuvaConfig.iniciar();
    };
}

if (botaoFecharConfiguracoes) {
    botaoFecharConfiguracoes.onclick = () => {
        const quantidadeFoguetes = parseInt(document.getElementById("fireworksCount").value);
        const duracaoGiro = parseInt(document.getElementById("spinTime").value) * 1000;

        const houveAlteracao = quantidadeFoguetes !== configFoguetes
            || duracaoGiro !== configDuracao
            || document.getElementById('toggleSpeechTimer').checked !== cronometro.mostrar;

        if (houveAlteracao && !confirm("Alterações não salvas, tem certeza que deseja fechar?")) return;
        janelaConfiguracoes.style.display = "none";
        chuvaConfig.parar();
    };
}

if (botaoSalvarConfiguracoes) {
    botaoSalvarConfiguracoes.onclick = () => {
        const quantidadeFoguetes = parseInt(document.getElementById("fireworksCount").value);
        const duracaoGiro = parseInt(document.getElementById("spinTime").value) * 1000;
        const caixaMarcacao = document.getElementById('toggleSpeechTimer');

        if (!quantidadeFoguetes || quantidadeFoguetes < 1 || quantidadeFoguetes > 20) {
            mostrarAviso("⚠️ Número de foguetes deve estar entre 1 e 20!", "warning");
            return false;
        }

        if (!duracaoGiro || duracaoGiro < 1000) {
            mostrarAviso("⚠️ O tempo de execução deve ser de pelo menos 1 (um) segundo!", "warning");
            return false;
        }

        cronometro.mostrar = caixaMarcacao.checked;
        configFoguetes = quantidadeFoguetes;
        configDuracao = duracaoGiro;

        publicar();
        mostrarAviso("✅ Configurações salvas!", "success");
        janelaConfiguracoes.style.display = "none";
        chuvaConfig.parar();
    };
}

const camposNumericos = document.querySelectorAll('#fireworksCount, #spinTime');
camposNumericos.forEach(campo => {
    campo.addEventListener('input', () => {
        campo.value = campo.value.replace(/\D/g, '');
    });
});

document.addEventListener('contextmenu', function (evento) {
    evento.preventDefault();
});
