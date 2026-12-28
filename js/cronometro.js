const segundosDe = (contador, instante) => contador.base + (contador.rodando ? Math.max(0, Math.floor((instante - contador.desde) / 1000)) : 0);
const formatarTempo = (total) => `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

function iniciarContador(contador) {
    if (contador.rodando) return;
    contador.rodando = true;
    contador.desde = agora();
}

function pararContador(contador) {
    if (!contador.rodando) return;
    contador.base = segundosDe(contador, agora());
    contador.rodando = false;
}

function iniciarCronometro() {
    iniciarContador(cronometro);
}

function pausarCronometro() {
    pararContador(cronometro);
    pararContador(cronometro.pessoa);
}

function iniciarFalaDe(nome, desde = agora(), giroId = '') {
    iniciarCronometro();
    cronometro.pessoa = { nome, rodando: true, base: 0, desde, giroId };
}

const caixaCronometro = document.getElementById('timerBox');
const tempoGeral = document.getElementById('speechTimer');
const botaoCronometro = document.getElementById('timerToggle');
const botaoConfirmar = document.getElementById('okBtn');
const caixaPessoas = document.getElementById('personTimer');
let pessoaAssinatura = '';
let tempoPessoaAtual = null;

function definirTexto(elemento, texto) {
    if (elemento.textContent !== texto) elemento.textContent = texto;
}
function definirDisplay(elemento, valor) {
    if (elemento.style.display !== valor) elemento.style.display = valor;
}

function reconstruirListaPessoas() {
    const linhas = cronometro.historico.map(registro => ({ nome: registro.nome, tempo: formatarTempo(registro.segundos), atual: false }));
    if (cronometro.pessoa.nome) linhas.push({ nome: cronometro.pessoa.nome, tempo: '00:00', atual: true });

    tempoPessoaAtual = null;
    caixaPessoas.replaceChildren(...linhas.map((item) => {
        const linha = document.createElement('div');
        linha.className = 'pessoa-linha' + (item.atual ? ' atual' : '');
        const nome = document.createElement('span');
        nome.className = 'nome';
        nome.textContent = item.nome;
        const tempo = document.createElement('span');
        tempo.className = 'tempo';
        tempo.textContent = item.tempo;
        linha.append(nome, tempo);
        if (item.atual) tempoPessoaAtual = tempo;
        return linha;
    }));
    definirDisplay(caixaPessoas, linhas.length ? 'flex' : 'none');
    caixaPessoas.scrollTop = caixaPessoas.scrollHeight;
}

function atualizarTelaCronometro(instante) {
    definirDisplay(caixaCronometro, cronometro.mostrar ? 'flex' : 'none');
    definirTexto(tempoGeral, formatarTempo(segundosDe(cronometro, instante)));

    const pessoa = cronometro.pessoa;
    const assinatura = cronometro.historico.map(registro => registro.nome + '|' + registro.segundos).join(';') + '#' + pessoa.nome;
    if (assinatura !== pessoaAssinatura) {
        pessoaAssinatura = assinatura;
        reconstruirListaPessoas();
    }
    if (tempoPessoaAtual) definirTexto(tempoPessoaAtual, formatarTempo(segundosDe(pessoa, instante)));

    const rotulo = cronometro.rodando ? '⏸ Pausar' : (cronometro.base > 0 ? '▶ Continuar' : '▶ Iniciar');
    definirTexto(botaoCronometro, rotulo);

    if (vencedorId) {
        const falaIniciada = !!giro && pessoa.giroId === giro.id;
        definirTexto(botaoConfirmar, !falaIniciada ? '[ OK ]' : (participantes.length === 1 ? '[ ENCERRAR ]' : '[ PRÓXIMO ]'));
    }
}

botaoCronometro.addEventListener('click', () => {
    if (window.ehEspectador) return;
    if (cronometro.rodando) {
        pausarCronometro();
    } else {
        iniciarCronometro();
        if (cronometro.pessoa.nome) iniciarContador(cronometro.pessoa);
    }
    publicar();
});
