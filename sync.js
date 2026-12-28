import { initializeApp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-app.js";
import { getDatabase, ref, set, update, onValue, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.1.0/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyCdnTHJPV1Ce0T4wVVF9Lhy1yOmM8YHfwU",
    authDomain: "piloto-1526f.firebaseapp.com",
    databaseURL: "https://piloto-1526f.firebaseio.com",
    projectId: "piloto-1526f",
    storageBucket: "piloto-1526f.firebasestorage.app",
    messagingSenderId: "746437052107",
    appId: "1:746437052107:web:bb80ce75617bd321a2fd4e"
};

const aplicacao = initializeApp(firebaseConfig);
const banco = getDatabase(aplicacao);

const estadoRef = ref(banco, 'roleta/estado');
const hostRef = ref(banco, 'roleta/host');

const INTERVALO_PRESENCA_MS = 10000;
const ATRASO_ENVIO_MS = 250;

let idUsuario = null;
let anfitriaoAtivo = false;
let batimento = null;
let temporizadorEnvio = null;
let espectadorIniciado = false;

onValue(ref(banco, '.info/serverTimeOffset'), (registro) => {
    window.definirOffsetServidor(registro.val() || 0);
});

let marcarConectado;
const conectado = new Promise((resolver) => { marcarConectado = resolver; });

onValue(ref(banco, '.info/connected'), async (registro) => {
    if (!registro.val()) return;
    marcarConectado();
    if (anfitriaoAtivo) {
        try {
            await onDisconnect(hostRef).remove();
            await set(hostRef, dadosHost());
        } catch (erro) {
            perderAnfitriao(erro);
        }
    }
});

const dadosHost = () => ({ uid: idUsuario, lastSeen: serverTimestamp() });
const estadoSerializado = () => JSON.parse(JSON.stringify(window.obterEstado()));

function iniciarEspectador() {
    if (espectadorIniciado) return;
    espectadorIniciado = true;
    onValue(estadoRef, (registro) => window.aplicarEstadoRemoto(registro.val()));

    let anfitriaoPresente = null;
    onValue(hostRef, (registro) => {
        const presente = registro.exists();
        if (presente && anfitriaoPresente === false) {
            window.mostrarAviso('✅ Anfitrião conectado.', 'success');
        } else if (!presente && anfitriaoPresente !== false) {
            window.mostrarAviso('⏳ Aguardando o anfitrião iniciar a roleta...', 'info');
        }
        anfitriaoPresente = presente;
    });
}

window.publicarEstado = () => {};

async function iniciarAnfitriao() {
    try {
        const { getAuth, signInAnonymously } = await import("https://www.gstatic.com/firebasejs/13.1.0/firebase-auth.js");
        idUsuario = (await signInAnonymously(getAuth(aplicacao))).user.uid;
        await conectado;

        await update(ref(banco, 'roleta'), {
            host: dadosHost(),
            estado: estadoSerializado(),
            nomes: null,
            fecharModal: null
        });
        await onDisconnect(hostRef).remove();
    } catch (erro) {
        console.error('Falha ao assumir como anfitrião:', erro);
        window.mostrarAviso('⚠️ Não foi possível assumir como anfitrião (já existe outro ativo ou o acesso foi negado). Entrando como espectador.', 'warning', 8000);
        window.entrarModoEspectador();
        iniciarEspectador();
        return;
    }

    anfitriaoAtivo = true;

    window.publicarEstado = ({ adiar = false } = {}) => {
        if (!anfitriaoAtivo) return;
        clearTimeout(temporizadorEnvio);
        const enviar = () => set(estadoRef, estadoSerializado()).catch(perderAnfitriao);
        if (adiar) {
            temporizadorEnvio = setTimeout(enviar, ATRASO_ENVIO_MS);
        } else {
            enviar();
        }
    };

    batimento = setInterval(() => {
        set(hostRef, dadosHost()).catch(perderAnfitriao);
    }, INTERVALO_PRESENCA_MS);
}

function perderAnfitriao(erro) {
    if (!anfitriaoAtivo) return;
    console.error('Controle da roleta perdido:', erro);
    anfitriaoAtivo = false;
    clearInterval(batimento);
    clearTimeout(temporizadorEnvio);
    window.mostrarAviso('⚠️ Outro anfitrião assumiu a roleta. Você agora é espectador.', 'warning', 8000);
    window.entrarModoEspectador();
    iniciarEspectador();
}

if (window.ehEspectador) {
    iniciarEspectador();
} else {
    iniciarAnfitriao();
}

const botaoCompartilhar = document.getElementById('shareViewerBtn');
if (botaoCompartilhar) {
    botaoCompartilhar.addEventListener('click', async () => {
        const enderecoEspectador = `${window.location.origin}${window.location.pathname}?role=viewer`;
        try {
            await navigator.clipboard.writeText(enderecoEspectador);
            window.mostrarAviso('🔗 Link de espectador copiado! Envie para quem vai assistir.', 'success');
        } catch {
            window.prompt('Copie o link de espectador:', enderecoEspectador);
        }
    });
}
