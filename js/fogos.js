function soltarFogos() {
    const cores = gerarCoresDistintas(10);
    const quantidadeFoguetes = configFoguetes;

    const intervalo = 300;
    for (let indice = 0; indice < quantidadeFoguetes; indice++) {
        setTimeout(() => {
            const xInicial = Math.random() * telaFogos.width * 0.8 + telaFogos.width * 0.1;
            const yInicial = telaFogos.height + 10;
            const yMaximo = Math.random() * telaFogos.height * 0.4 + telaFogos.height * 0.1;
            lancarFoguete(xInicial, yInicial, yMaximo, cores);
        }, indice * intervalo);
    }
}

function lancarFoguete(x, y, yMaximo, cores) {
    const corFoguete = cores[Math.floor(Math.random() * cores.length)];
    const foguete = {
        x, y, yMaximo,
        explodiu: false,
        color: corFoguete,
        raio: 2 + Math.random() * 2,
        oscilacao: Math.random() * 2 + 1,
        sentidoOscilacao: Math.random() < 0.5 ? -1 : 1
    };

    tocarLaserFoguete();

    const temporizadorFoguete = setInterval(() => {
        if (!foguete.explodiu) {
            foguete.y += -4 - Math.random() * 4;
            foguete.x += foguete.sentidoOscilacao * Math.random() * 1.5;
            if (Math.abs(foguete.x - x) > foguete.oscilacao) foguete.sentidoOscilacao *= -1;

            foguete.raio = 1 + Math.sin((foguete.y / yMaximo) * Math.PI) * 3;

            if (foguete.y <= foguete.yMaximo) {
                foguete.explodiu = true;
                criarExplosao(foguete.x, foguete.y, cores);
                tocarAudio(document.getElementById('explosionSound'), 0.5);
                clearInterval(temporizadorFoguete);
            } else {
                particulas.push({
                    x: foguete.x,
                    y: foguete.y,
                    vx: 0,
                    vy: 0,
                    color: foguete.color,
                    vida: 10,
                    raio: 2
                });
            }
        }
    }, 30);

    animarFogos();
}

function criarExplosao(x, y, cores) {
    const quantidadeParticulas = 50 + Math.floor(Math.random() * 50);
    for (let indice = 0; indice < quantidadeParticulas; indice++) {
        const angulo = Math.random() * 2 * Math.PI;
        const velocidade = Math.random() * 5 + 2;
        const color = cores[Math.floor(Math.random() * cores.length)];
        particulas.push({
            x: x,
            y: y,
            vx: Math.cos(angulo) * velocidade,
            vy: Math.sin(angulo) * velocidade,
            color: color,
            vida: 50 + Math.random() * 30,
            raio: 2 + Math.random() * 3,
            encolhimento: 0.05 + Math.random() * 0.05,
            desvanecimento: 0.02 + Math.random() * 0.02
        });
    }
}

function sortearInteiro(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function animarFogos() {
    if (animacaoFogos) return;
    animacaoFogos = setInterval(() => {
        contextoFogos.clearRect(0, 0, telaFogos.width, telaFogos.height);

        for (let indice = particulas.length - 1; indice >= 0; indice--) {
            let numeroAleatorio = sortearInteiro(1, 10);
            const particula = particulas[indice];
            contextoFogos.beginPath();
            contextoFogos.fillStyle = particula.color;
            contextoFogos.arc(particula.x, particula.y, numeroAleatorio, 0, Math.PI * 2);
            contextoFogos.fill();

            particula.x += particula.vx;
            particula.y += particula.vy;
            particula.vy += 0.05;
            particula.vida--;

            if (particula.vida <= 0) {
                particulas.splice(indice, 1);
            }
        }

        if (particulas.length === 0) {
            clearInterval(animacaoFogos);
            animacaoFogos = null;
            contextoFogos.clearRect(0, 0, telaFogos.width, telaFogos.height);
        }
    }, 30);
}
