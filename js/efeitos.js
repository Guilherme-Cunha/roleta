const camadaEfeitos = document.getElementById('efeitos');
const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CARACTERES_EFEITO = '01010101アイウエオカキクケコサシスセソ<>{}[]/\\|=+*#$%&'.split('');

function ondaNoBotao(botao, x, y) {
    const area = botao.getBoundingClientRect();
    const diametro = Math.max(area.width, area.height) * 2;
    const onda = document.createElement('span');
    onda.className = 'ripple';
    onda.style.cssText = `width:${diametro}px; height:${diametro}px; left:${x - area.left - diametro / 2}px; top:${y - area.top - diametro / 2}px`;
    botao.appendChild(onda);
    onda.addEventListener('animationend', () => onda.remove(), { once: true });
}

function explosaoCodigo(x, y, quantidade) {
    if (camadaEfeitos.childElementCount > 80) return;
    for (let indice = 0; indice < quantidade; indice++) {
        const faisca = document.createElement('span');
        faisca.className = 'faisca';
        faisca.textContent = CARACTERES_EFEITO[Math.floor(Math.random() * CARACTERES_EFEITO.length)];
        faisca.style.cssText = `left:${x}px; top:${y}px; font-size:${aleatorio(11, 20)}px`;
        camadaEfeitos.appendChild(faisca);

        const anguloFaisca = Math.random() * Math.PI * 2;
        const dist = aleatorio(30, 90);
        faisca.animate([
            { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(anguloFaisca) * dist}px), calc(-50% + ${Math.sin(anguloFaisca) * dist + 25}px)) scale(0.4)`, opacity: 0 }
        ], { duration: aleatorio(450, 800), easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' }).onfinish = () => faisca.remove();
    }
}

let ultimoRastro = 0;
function criarRastro(x, y) {
    if (camadaEfeitos.childElementCount > 80) return;
    const rastro = document.createElement('span');
    rastro.className = 'rastro';
    rastro.textContent = CARACTERES_EFEITO[Math.floor(Math.random() * CARACTERES_EFEITO.length)];
    rastro.style.cssText = `left:${x + aleatorio(-6, 6)}px; top:${y + aleatorio(-6, 6)}px`;
    camadaEfeitos.appendChild(rastro);
    rastro.animate([
        { transform: 'translate(-50%, -50%)', opacity: 0.85 },
        { transform: 'translate(-50%, calc(-50% + 22px))', opacity: 0 }
    ], { duration: 650, easing: 'ease-out' }).onfinish = () => rastro.remove();
}

function pressionarBotao(botao) {
    if (!botao || reduzirMovimento) return;
    botao.classList.remove('pressionado');
    void botao.offsetWidth;
    botao.classList.add('pressionado');
    setTimeout(() => botao.classList.remove('pressionado'), 400);
    const area = botao.getBoundingClientRect();
    ondaNoBotao(botao, area.left + area.width / 2, area.top + area.height / 2);
    explosaoCodigo(area.left + area.width / 2, area.top + area.height / 2, 10);
}

function piscarTela() {
    if (reduzirMovimento) return;
    const clarao = document.createElement('div');
    clarao.className = 'flash-tela';
    camadaEfeitos.appendChild(clarao);
    clarao.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 0 }], { duration: 500, easing: 'ease-out' }).onfinish = () => clarao.remove();
}

function decodificarTexto(elemento, final, milissegundos, aindaValido) {
    const alvos = Array.isArray(elemento) ? elemento : [elemento];
    const definir = (texto) => alvos.forEach((alvo) => { alvo.textContent = texto; });
    if (reduzirMovimento || !final) {
        definir(final);
        return;
    }
    const simbolos = '01#$%&@*+=<>/\\|?ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const inicio = performance.now();
    (function passo() {
        if (!aindaValido()) return;
        const progresso = Math.min(1, (performance.now() - inicio) / milissegundos);
        const fixas = Math.floor(final.length * progresso);
        let texto = '';
        for (let indice = 0; indice < final.length; indice++) {
            texto += (indice < fixas || final[indice] === ' ') ? final[indice] : simbolos[Math.floor(Math.random() * simbolos.length)];
        }
        definir(texto);
        if (progresso < 1) setTimeout(passo, 35);
        else definir(final);
    })();
}

if (!reduzirMovimento) {
    document.addEventListener('pointerdown', (evento) => {
        const botao = evento.target.closest ? evento.target.closest('button') : null;
        const ativo = botao && !botao.disabled && !botao.classList.contains('somente-leitura');
        if (ativo) ondaNoBotao(botao, evento.clientX, evento.clientY);
        explosaoCodigo(evento.clientX, evento.clientY, ativo ? 12 : 8);
    });

    document.addEventListener('pointermove', (evento) => {
        if (evento.pointerType !== 'mouse') return;
        const instante = performance.now();
        if (instante - ultimoRastro < 45) return;
        ultimoRastro = instante;
        criarRastro(evento.clientX, evento.clientY);
    });
}

function prepararModoEspectador() {
    const campo = document.getElementById('names');
    if (campo) {
        campo.placeholder = 'Aguardando o anfitrião informar os nomes...';
        campo.readOnly = true;
    }
}
if (window.ehEspectador) prepararModoEspectador();
