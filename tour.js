(function () {
    if (window.ehEspectador) return;

    const CHAVE = 'roleta_tour_visto';
    const embutida = window.self !== window.top;

    const passos = [
        { titulo: 'Como funciona a roleta', texto: 'Em poucos passos você aprende a conduzir a reunião.' },
        { alvo: '#names', titulo: 'Quem participa', texto: 'Um nome por linha (ou separados por vírgula). Apague quem faltou ou inclua quem chegou.' },
        { alvo: '#timerBox', titulo: 'Tempo da reunião', texto: 'Clique em Iniciar se a reunião começar com recados, antes do primeiro giro.' },
        { alvo: '#wheelContainer', titulo: 'Sortear', texto: 'Clique em "Clique para Girar" no centro da roleta. O botão aparece quando há nomes informados.' },
        { titulo: 'Depois do sorteio', exemplo: true, texto: 'Clique em [ OK ] para iniciar o tempo de quem foi sorteado.\n[ PRÓXIMO ] encerra a fala, tira o nome e já sorteia o próximo.\nNo último, [ ENCERRAR ] mostra o resumo da reunião.' },
        { alvo: '#openConfig', titulo: 'Configurações', texto: 'Ajuste o tempo do giro, a quantidade de foguetes e a exibição do timer.' },
        { alvo: '#shareViewerBtn', titulo: 'Para quem está assistindo', texto: 'Copia um link somente leitura: os colegas acompanham o sorteio em tempo real.' }
    ];
    if (embutida) {
        passos.push({ titulo: 'Ver os chamados', texto: 'Use Minimizar, na barra acima, para consultar o quadro. Clique na roleta pequena para voltar. Fechar encerra a rodada.' });
    }

    const criar = (marcacao, classe, texto) => {
        const elemento = document.createElement(marcacao);
        if (classe) elemento.className = classe;
        if (texto) elemento.textContent = texto;
        return elemento;
    };

    const ajuda = criar('button', 'gerar-btn tour-ajuda', '?');
    ajuda.type = 'button';
    ajuda.title = 'Como usar a roleta';
    ajuda.setAttribute('aria-label', 'Como usar a roleta');
    document.getElementById('openConfig').after(ajuda);

    const fundo = criar('div', 'tour');
    const foco = criar('div', 'tour-foco');
    const cartao = criar('div', 'tour-cartao');
    cartao.setAttribute('role', 'dialog');
    cartao.setAttribute('aria-modal', 'true');
    const contador = criar('div', 'tour-contador');
    const titulo = criar('h3');
    const texto = criar('p');
    const exemplo = criar('div', 'tour-exemplo');
    exemplo.setAttribute('aria-hidden', 'true');
    exemplo.append(criar('small', '', '> ACESSO CONCEDIDO'), criar('strong', '', 'Nome sorteado'), criar('span', 'tour-ok', '[ OK ]'));
    const acoes = criar('div', 'tour-acoes');
    const pular = criar('button', 'tour-pular', 'Pular');
    const voltar = criar('button', '', 'Voltar');
    const proximo = criar('button', 'tour-proximo');
    [pular, voltar, proximo].forEach(botao => { botao.type = 'button'; });
    acoes.append(pular, voltar, proximo);
    cartao.append(contador, titulo, exemplo, texto, acoes);
    fundo.append(foco, cartao);
    fundo.hidden = true;
    document.body.appendChild(fundo);

    let atual = 0;
    let vigia = null;

    function areaDoAlvo(seletor) {
        const elemento = seletor && document.querySelector(seletor);
        if (!elemento || !elemento.getClientRects().length) return null;
        elemento.scrollIntoView({ block: 'nearest' });
        return elemento.getBoundingClientRect();
    }

    function posicionar() {
        const area = areaDoAlvo(passos[atual].alvo);
        const margem = 12;
        const largura = cartao.offsetWidth;
        const altura = cartao.offsetHeight;
        const limitar = (valor, maximo) => Math.max(margem, Math.min(valor, maximo - margem));
        let x = (window.innerWidth - largura) / 2;
        let y = (window.innerHeight - altura) / 2;

        foco.classList.toggle('vazio', !area);
        if (area) {
            Object.assign(foco.style, { left: area.left - 6 + 'px', top: area.top - 6 + 'px', width: area.width + 12 + 'px', height: area.height + 12 + 'px' });
            x = area.left + (area.width - largura) / 2;
            if (area.bottom + altura + margem * 2 <= window.innerHeight) y = area.bottom + margem * 1.5;
            else if (area.top - altura - margem * 2 >= 0) y = area.top - altura - margem * 1.5;
            else {
                y = area.top + (area.height - altura) / 2;
                if (area.left - largura - margem * 2 >= 0) x = area.left - largura - margem * 1.5;
                else if (area.right + largura + margem * 2 <= window.innerWidth) x = area.right + margem * 1.5;
                else y = window.innerHeight - altura - margem;
            }
        } else {
            foco.removeAttribute('style');
        }
        cartao.style.left = limitar(x, window.innerWidth - largura) + 'px';
        cartao.style.top = limitar(y, window.innerHeight - altura) + 'px';
    }

    function mostrar(indice) {
        atual = indice;
        contador.textContent = `${indice + 1} de ${passos.length}`;
        titulo.textContent = passos[indice].titulo;
        texto.textContent = passos[indice].texto;
        exemplo.hidden = !passos[indice].exemplo;
        voltar.hidden = indice === 0;
        pular.hidden = indice === passos.length - 1;
        proximo.textContent = indice === passos.length - 1 ? 'Começar' : 'Próximo';
        posicionar();
        proximo.focus();
    }

    function abrir() {
        if (window.ehEspectador) return;
        fundo.hidden = false;
        mostrar(0);
        vigia = setInterval(() => { if (window.ehEspectador) { fechar(false); ajuda.hidden = true; } }, 500);
    }

    function fechar(marcarVisto) {
        fundo.hidden = true;
        clearInterval(vigia);
        if (!marcarVisto) return;
        try { localStorage.setItem(CHAVE, '1'); } catch (evento) {  }
    }

    ajuda.addEventListener('click', abrir);
    pular.addEventListener('click', () => fechar(true));
    voltar.addEventListener('click', () => mostrar(atual - 1));
    proximo.addEventListener('click', () => (atual === passos.length - 1 ? fechar(true) : mostrar(atual + 1)));
    window.addEventListener('resize', () => { if (!fundo.hidden) posicionar(); });
    document.addEventListener('keydown', (evento) => {
        if (fundo.hidden) return;
        if (evento.key === 'Escape') fechar(true);
        else if (evento.key === 'ArrowRight' && atual < passos.length - 1) mostrar(atual + 1);
        else if (evento.key === 'ArrowLeft' && atual > 0) mostrar(atual - 1);
    });

    window.addEventListener('load', () => setTimeout(() => {
        let visto = false;
        try { visto = localStorage.getItem(CHAVE) === '1'; } catch (evento) {  }
        ajuda.hidden = !!window.ehEspectador;
        if (!visto) abrir();
    }, 1200));
})();
