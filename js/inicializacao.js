window.onload = () => {
    if (window.ehEspectador) {
        mostrarAviso("🔊 Toque na tela para ativar o som.", "info", 6000);
        return;
    }

    carregarNomesDoEndereco();
};

if (window.ehEspectador === false) {
    const campoNomes = document.getElementById('names');
    if (campoNomes) campoNomes.addEventListener('input', () => window.configurarRoleta(campoNomes.value));

    window.configurarRoleta('');
}

requestAnimationFrame(renderizarQuadro);
