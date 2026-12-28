window.ehEspectador = new URLSearchParams(window.location.search).get('role') === 'viewer';
document.body.classList.toggle('viewer', window.ehEspectador);

let deslocamentoServidor = 0;
window.definirOffsetServidor = (ms) => { deslocamentoServidor = ms || 0; };
const agora = () => Date.now() + deslocamentoServidor;

const aleatorio = (min, max) => min + Math.random() * (max - min);
const interpolar = (origem, destino, progresso) => origem + (destino - origem) * progresso;
const desacelerarSaida = (progresso) => 1 - Math.pow(1 - progresso, 3);
const acelerarEntrada = (progresso) => progresso * progresso * progresso;
const limitarEntreZeroEUm = (valor) => Math.min(1, Math.max(0, valor));
const suavizar = (progresso) => progresso * progresso * (3 - 2 * progresso);
