// Passo a passo de uso: abre sozinho na primeira visita do anfitrião e pode ser revisto pelo botão "?"
(function () {
    if (window.isViewer) return;

    const CHAVE = 'roleta_tour_visto';
    const embutida = window.self !== window.top;   // aberta dentro de outra tela (modal da Daily)

    const passos = [
        { titulo: 'Como funciona a roleta', texto: 'Em poucos passos você aprende a conduzir a reunião.' },
        { alvo: '#names', titulo: 'Quem participa', texto: 'Um nome por linha (ou separados por vírgula). Apague quem faltou ou inclua quem chegou.' },
        { alvo: '#timerBox', titulo: 'Tempo da reunião', texto: 'Clique em Iniciar se a reunião começar com recados, antes do primeiro giro.' },
        { alvo: '#wheelContainer', titulo: 'Sortear', texto: 'Clique em "Clique para Girar" no centro da roleta. O botão aparece quando há nomes informados.' },
        { titulo: 'Depois do sorteio', exemplo: true, texto: 'Clique em [ OK ] para iniciar o tempo de quem foi sorteado.\n[ PRÓXIMO ] encerra a fala e tira o nome da roleta.\nNo último, [ ENCERRAR ] mostra o resumo da reunião.' },
        { alvo: '#openConfig', titulo: 'Configurações', texto: 'Ajuste o tempo do giro, a quantidade de foguetes e a exibição do timer.' },
        { alvo: '#shareViewerBtn', titulo: 'Para quem está assistindo', texto: 'Copia um link somente leitura: os colegas acompanham o sorteio em tempo real.' }
    ];
    if (embutida) {
        passos.push({ titulo: 'Ver os chamados', texto: 'Use Minimizar, na barra acima, para consultar o quadro. Clique na roleta pequena para voltar. Fechar encerra a rodada.' });
    }

    const criar = (tag, classe, texto) => {
        const el = document.createElement(tag);
        if (classe) el.className = classe;
        if (texto) el.textContent = texto;
        return el;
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
    // Desenho da janela do sorteado, para mostrar onde clicar
    const exemplo = criar('div', 'tour-exemplo');
    exemplo.setAttribute('aria-hidden', 'true');
    exemplo.append(criar('small', '', '> ACESSO CONCEDIDO'), criar('strong', '', 'Nome sorteado'), criar('span', 'tour-ok', '[ OK ]'));
    const acoes = criar('div', 'tour-acoes');
    const pular = criar('button', 'tour-pular', 'Pular');
    const voltar = criar('button', '', 'Voltar');
    const proximo = criar('button', 'tour-proximo');
    [pular, voltar, proximo].forEach(b => { b.type = 'button'; });
    acoes.append(pular, voltar, proximo);
    cartao.append(contador, titulo, exemplo, texto, acoes);
    fundo.append(foco, cartao);
    fundo.hidden = true;
    document.body.appendChild(fundo);

    let atual = 0;
    let vigia = null;

    // Elemento escondido (ex.: timer desligado) vira um passo centralizado
    function areaDoAlvo(seletor) {
        const el = seletor && document.querySelector(seletor);
        if (!el || !el.getClientRects().length) return null;
        el.scrollIntoView({ block: 'nearest' });
        return el.getBoundingClientRect();
    }

    function posicionar() {
        const area = areaDoAlvo(passos[atual].alvo);
        const margem = 12;
        const larg = cartao.offsetWidth;
        const alt = cartao.offsetHeight;
        const limitar = (v, max) => Math.max(margem, Math.min(v, max - margem));
        let x = (window.innerWidth - larg) / 2;
        let y = (window.innerHeight - alt) / 2;

        foco.classList.toggle('vazio', !area);
        if (area) {
            Object.assign(foco.style, { left: area.left - 6 + 'px', top: area.top - 6 + 'px', width: area.width + 12 + 'px', height: area.height + 12 + 'px' });
            x = area.left + (area.width - larg) / 2;
            if (area.bottom + alt + margem * 2 <= window.innerHeight) y = area.bottom + margem * 1.5;
            else if (area.top - alt - margem * 2 >= 0) y = area.top - alt - margem * 1.5;
            else {   // alvo alto: ao lado dele
                y = area.top + (area.height - alt) / 2;
                if (area.left - larg - margem * 2 >= 0) x = area.left - larg - margem * 1.5;
                else if (area.right + larg + margem * 2 <= window.innerWidth) x = area.right + margem * 1.5;
                else y = window.innerHeight - alt - margem;
            }
        } else {
            foco.removeAttribute('style');
        }
        cartao.style.left = limitar(x, window.innerWidth - larg) + 'px';
        cartao.style.top = limitar(y, window.innerHeight - alt) + 'px';
    }

    function mostrar(i) {
        atual = i;
        contador.textContent = `${i + 1} de ${passos.length}`;
        titulo.textContent = passos[i].titulo;
        texto.textContent = passos[i].texto;
        exemplo.hidden = !passos[i].exemplo;
        voltar.hidden = i === 0;
        pular.hidden = i === passos.length - 1;
        proximo.textContent = i === passos.length - 1 ? 'Começar' : 'Próximo';
        posicionar();
        proximo.focus();
    }

    function abrir() {
        if (window.isViewer) return;
        fundo.hidden = false;
        mostrar(0);
        // Se já houver outro anfitrião, a página vira espectador depois de carregada
        vigia = setInterval(() => { if (window.isViewer) { fechar(false); ajuda.hidden = true; } }, 500);
    }

    function fechar(marcarVisto) {
        fundo.hidden = true;
        clearInterval(vigia);
        if (!marcarVisto) return;
        try { localStorage.setItem(CHAVE, '1'); } catch (e) { /* sem armazenamento: aparece de novo */ }
    }

    ajuda.addEventListener('click', abrir);
    pular.addEventListener('click', () => fechar(true));
    voltar.addEventListener('click', () => mostrar(atual - 1));
    proximo.addEventListener('click', () => (atual === passos.length - 1 ? fechar(true) : mostrar(atual + 1)));
    window.addEventListener('resize', () => { if (!fundo.hidden) posicionar(); });
    document.addEventListener('keydown', (e) => {
        if (fundo.hidden) return;
        if (e.key === 'Escape') fechar(true);
        else if (e.key === 'ArrowRight' && atual < passos.length - 1) mostrar(atual + 1);
        else if (e.key === 'ArrowLeft' && atual > 0) mostrar(atual - 1);
    });

    window.addEventListener('load', () => setTimeout(() => {
        let visto = false;
        try { visto = localStorage.getItem(CHAVE) === '1'; } catch (e) { /* segue mostrando */ }
        ajuda.hidden = !!window.isViewer;
        if (!visto) abrir();
    }, 1200));
})();
