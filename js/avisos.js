function mostrarAviso(mensagem, tipo = 'info', duracao = 5000) {
    const recipiente = document.getElementById("toastContainer");
    if (!recipiente) return;
    const aviso = document.createElement("div");
    aviso.className = `toast ${tipo}`;
    aviso.textContent = mensagem;

    const barraProgresso = document.createElement("div");
    barraProgresso.className = "toast-progress";
    aviso.appendChild(barraProgresso);

    recipiente.appendChild(aviso);

    setTimeout(() => aviso.classList.add("show"), 50);

    barraProgresso.style.transition = `width ${duracao}ms linear`;
    setTimeout(() => barraProgresso.style.width = "0%", 50);

    const removerAviso = () => {
        aviso.classList.remove("show");
        setTimeout(() => {
            if (recipiente.contains(aviso)) recipiente.removeChild(aviso);
        }, 500);
    };

    aviso.addEventListener('click', removerAviso);
    setTimeout(removerAviso, duracao);
}
