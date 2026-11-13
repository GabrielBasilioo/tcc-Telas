const SUPABASE_URL = 'https://blpueqrzgqypkabjnvlu.supabase.co';

const SUPABASE_ANON_KEY =
    'sb_publishable_b3ObyBNc_RiI5yoq8klo-Q_aSfOYVAg';

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

/*
 * Colunas da tabela "profiles" onde a busca será feita.
 * Se sua tabela tiver uma coluna de nome (ex.: 'nome' ou 'full_name'),
 * adicione aqui para pesquisar por ela também:
 * const COLUNAS_BUSCA = ['username', 'nome'];
 */
const COLUNAS_BUSCA = ['username'];

const LIMITE_RESULTADOS = 30;
const ATRASO_DIGITACAO = 300; // ms

const input = document.getElementById('searchInput');
const searchBox = document.querySelector('.search-box');
const resultados = document.getElementById('resultados');
const limparBtn = document.getElementById('limparBtn');
const voltarBtn = document.getElementById('voltarBtn');

let temporizador = null;
let buscaAtual = 0;
let usuarioId = null;

/* =========================
   HISTÓRICO DE PESQUISAS
   (salvo no navegador, separado por usuário)
========================= */

const MAX_HISTORICO = 15;

function chaveHistorico() {
    return `pettok_historico_${usuarioId}`;
}

function lerHistorico() {
    try {
        return JSON.parse(
            localStorage.getItem(chaveHistorico())
        ) || [];
    } catch (error) {
        return [];
    }
}

function salvarHistorico(lista) {
    try {
        localStorage.setItem(
            chaveHistorico(),
            JSON.stringify(lista)
        );
    } catch (error) {
        console.error('Erro ao salvar histórico:', error);
    }
}

function adicionarAoHistorico(perfil) {
    const item = {
        id: perfil.id,
        username: perfil.username,
        avatar_url: perfil.avatar_url,
        nome: perfil.nome || perfil.full_name || perfil.name || null
    };

    // Remove duplicado e coloca no topo
    const lista = lerHistorico().filter(p => p.id !== perfil.id);

    lista.unshift(item);

    salvarHistorico(lista.slice(0, MAX_HISTORICO));
}

function removerDoHistorico(id) {
    salvarHistorico(
        lerHistorico().filter(p => p.id !== id)
    );

    mostrarHistorico();
}

function limparHistorico() {
    salvarHistorico([]);
    mostrarHistorico();
}

function mostrarHistorico() {
    const lista = lerHistorico();

    if (lista.length === 0) {
        mostrarMensagem('🐾', 'Digite para encontrar contas');
        return;
    }

    resultados.innerHTML = '';

    const cabecalho = document.createElement('div');
    cabecalho.className = 'history-header';

    const titulo = document.createElement('h3');
    titulo.textContent = 'Recentes';

    const limparTudo = document.createElement('button');
    limparTudo.type = 'button';
    limparTudo.className = 'history-clear-all';
    limparTudo.textContent = 'Limpar tudo';
    limparTudo.addEventListener('click', limparHistorico);

    cabecalho.appendChild(titulo);
    cabecalho.appendChild(limparTudo);
    resultados.appendChild(cabecalho);

    lista.forEach(perfil =>
        resultados.appendChild(criarResultado(perfil, true))
    );
}

async function verificarUsuario() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error || !data.session) {
        window.location.href = 'login.html';
        return false;
    }

    usuarioId = data.session.user.id;

    return true;
}

function mostrarMensagem(icone, texto) {
    resultados.innerHTML = '';

    const div = document.createElement('div');
    div.className = 'search-message';

    const ico = document.createElement('span');
    ico.className = 'search-message-icon';
    ico.textContent = icone;

    div.appendChild(ico);
    div.appendChild(document.createTextNode(texto));

    resultados.appendChild(div);
}

function criarResultado(perfil, noHistorico = false) {
    const item = document.createElement('div');
    item.className = 'search-item';

    const avatar = document.createElement('img');
    avatar.className = 'search-avatar';
    avatar.src = perfil.avatar_url || 'IMG/avatar-default.png';
    avatar.alt = perfil.username || 'Usuário';
    avatar.addEventListener('error', () => {
        avatar.src = 'IMG/avatar-default.png';
    });

    const nomes = document.createElement('div');
    nomes.className = 'search-names';

    const username = perfil.username || 'usuario';

    // Usa uma coluna de nome se existir; senão, repete o username
    const nomeExibicao =
        perfil.nome || perfil.full_name || perfil.name || username;

    const nome = document.createElement('span');
    nome.className = 'search-name';
    nome.textContent = nomeExibicao;

    const arroba = document.createElement('span');
    arroba.className = 'search-username';
    arroba.textContent = '@' + username;

    nomes.appendChild(nome);
    nomes.appendChild(arroba);

    item.appendChild(avatar);
    item.appendChild(nomes);

    if (noHistorico) {
        const remover = document.createElement('button');
        remover.type = 'button';
        remover.className = 'history-remove';
        remover.title = 'Remover do histórico';
        remover.textContent = '×';

        remover.addEventListener('click', (event) => {
            event.stopPropagation();
            removerDoHistorico(perfil.id);
        });

        item.appendChild(remover);
    }

    item.addEventListener('click', () => {
        adicionarAoHistorico(perfil);

        window.location.href =
            `perfil.html?id=${encodeURIComponent(perfil.id)}`;
    });

    return item;
}

async function pesquisar(termo) {
    const idBusca = ++buscaAtual;

    // Remove caracteres que têm significado especial no filtro
    const limpo = termo
        .replace(/^@/, '')
        .replace(/[%_,()*\\]/g, '')
        .trim();

    if (!limpo) {
        mostrarHistorico();
        return;
    }

    const filtro = COLUNAS_BUSCA
        .map(coluna => `${coluna}.ilike.%${limpo}%`)
        .join(',');

    const { data, error } = await supabaseClient
        .from('profiles')
        .select('*')
        .or(filtro)
        .limit(LIMITE_RESULTADOS);

    // Ignora respostas antigas (usuário já digitou outra coisa)
    if (idBusca !== buscaAtual) {
        return;
    }

    if (error) {
        console.error('Erro ao pesquisar contas:', error);
        mostrarMensagem('⚠️', 'Erro ao pesquisar. Tente novamente.');
        return;
    }

    if (!data || data.length === 0) {
        mostrarMensagem('🔍', 'Nenhuma conta encontrada');
        return;
    }

    // Contas que começam com o termo aparecem primeiro
    const minusculo = limpo.toLowerCase();

    data.sort((a, b) => {
        const aInicio = (a.username || '').toLowerCase().startsWith(minusculo);
        const bInicio = (b.username || '').toLowerCase().startsWith(minusculo);

        if (aInicio !== bInicio) {
            return aInicio ? -1 : 1;
        }

        return (a.username || '').localeCompare(b.username || '');
    });

    resultados.innerHTML = '';
    data.forEach(perfil => resultados.appendChild(criarResultado(perfil)));
}

input.addEventListener('input', () => {
    searchBox.classList.toggle('has-text', input.value.length > 0);

    clearTimeout(temporizador);
    temporizador = setTimeout(() => pesquisar(input.value), ATRASO_DIGITACAO);
});

limparBtn.addEventListener('click', () => {
    input.value = '';
    searchBox.classList.remove('has-text');
    buscaAtual++;
    mostrarHistorico();
    input.focus();
});

voltarBtn.addEventListener('click', () => {
    if (document.referrer) {
        history.back();
    } else {
        window.location.href = 'feed.html';
    }
});

(async function iniciar() {
    const logado = await verificarUsuario();

    if (logado) {
        mostrarHistorico();
        input.focus();
    }
})();