// Formato de intercâmbio do Grimório do Mestre (Criar Histórias).
// Converte Markdown "Grimório" <-> objeto de campanha (mesma estrutura gravada em
// historias_mestre). Funções puras, sem DOM e sem banco — a UI está em criarHistorias.js.
// O manual do formato está em docs/grimorio-formato.md (e no botão "Manual para IA").

export const CORES = {
    ambar: '#f59e0b', amarelo: '#f59e0b', dourado: '#f59e0b', laranja: '#f59e0b',
    azul: '#38bdf8', verde: '#34d399', roxo: '#a78bfa', violeta: '#a78bfa',
    vermelho: '#f87171', rosa: '#f472b6', cinza: '#94a3b8', prata: '#94a3b8'
};
const COR_NOME = { '#f59e0b': 'âmbar', '#38bdf8': 'azul', '#34d399': 'verde', '#a78bfa': 'roxo', '#f87171': 'vermelho', '#f472b6': 'rosa', '#94a3b8': 'cinza' };

export const TIPOS = {
    cena: 'post-it', nota: 'post-it', narracao: 'post-it', texto: 'post-it',
    dialogo: 'dialogo', fala: 'dialogo',
    encontro: 'encontro', combate: 'encontro', batalha: 'encontro',
    local: 'local', lugar: 'local',
    pista: 'pista', segredo: 'pista', gancho: 'pista'
};
const TIPO_ROTULO = { 'post-it': 'Cena', dialogo: 'Diálogo', encontro: 'Encontro', local: 'Local', pista: 'Pista' };

const CHAVES_VINCULO = {
    npc: 'npc', npcs: 'npc',
    monstro: 'monstro', monstros: 'monstro', bestiario: 'monstro', criatura: 'monstro', criaturas: 'monstro',
    personagem: 'personagem', personagens: 'personagem', pj: 'personagem', pjs: 'personagem', jogador: 'personagem', jogadores: 'personagem',
    item: 'item', itens: 'item', objeto: 'item', objetos: 'item',
    local: 'local', locais: 'local', lugar: 'local', lugares: 'local',
    dungeon: 'dungeon', dungeons: 'dungeon', masmorra: 'dungeon', masmorras: 'dungeon'
};
const CHAVES_LIGACAO = new Set(['leva a', 'leva para', 'segue para', 'conecta', 'conecta com', 'conecta a', 'proxima', 'proxima cena', 'ligacao', 'ligacoes']);
const CHAVES_CAMPANHA = new Set(['cor', 'capa', 'sinopse', 'resumo', 'publica', 'publico', 'compartilhar']);

export function normalizar(s) {
    return String(s || '')
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/\s+/g, ' ').trim();
}

function semPrefixo(texto, prefixos) {
    const m = texto.match(/^([^:]{1,30}):\s*(.+)$/);
    if (m && prefixos.includes(normalizar(m[1]))) return m[2].trim();
    return texto.trim();
}

function tirarCercas(texto) {
    // Mantém a numeração das linhas: comentários e cercas viram linhas vazias em vez de sumir.
    const t = String(texto || '').replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, m => m.replace(/[^\n]/g, ''));
    const linhas = t.split('\n');
    const primeira = linhas.findIndex(l => l.trim());
    let ultima = linhas.length - 1;
    while (ultima > 0 && !linhas[ultima].trim()) ultima--;
    if (primeira >= 0 && primeira < ultima && /^```/.test(linhas[primeira]) && /^```\s*$/.test(linhas[ultima])) {
        linhas[primeira] = '';
        linhas[ultima] = '';
    }
    return linhas.join('\n');
}

function resolverNome(indice, nome) {
    const alvo = normalizar(nome);
    if (!alvo || !Array.isArray(indice)) return null;
    const exato = indice.find(x => x.norm === alvo);
    if (exato) return exato;
    const parciais = indice.filter(x => x.norm.includes(alvo) || alvo.includes(x.norm));
    return parciais.length === 1 ? parciais[0] : null;
}

/**
 * Converte texto (Markdown Grimório ou JSON) em campanha.
 * @param {string} texto
 * @param {object} opcoes { indices: { npc:[{id,nome}], monstro:[...], ... }, novoId: (prefixo)=>string }
 * @returns {{ campanha: object|null, erros: Array<{linha:number,msg:string}>, avisos: Array<{linha:number,msg:string}>, resumo: object }}
 */
export function parsearGrimorio(texto, opcoes = {}) {
    const novoId = opcoes.novoId || (p => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    const indices = {};
    Object.entries(opcoes.indices || {}).forEach(([tipo, lista]) => {
        indices[tipo] = (lista || []).filter(x => x && x.id).map(x => ({ id: x.id, nome: x.nome || '', norm: normalizar(x.nome) }));
    });

    const erros = [];
    const avisos = [];
    const limpo = tirarCercas(texto);

    if (/^\s*\{/.test(limpo)) return parsearJson(limpo, { novoId, erros, avisos });

    const linhas = limpo.split('\n');
    const camp = { nomeCampanha: '', sinopse: '', cor: CORES.ambar, isPublic: false, capitulos: [] };
    let cap = null;
    let cena = null;
    let zona = 'inicio';          // inicio | campanha | capitulo | cena-cabecalho | cena-texto
    let textoAtual = [];
    const pendentes = [];         // { cena, cap, tipo, nome, linha } vínculos a resolver
    const ligacoes = [];          // { cap, origem, destino: titulo, linha }

    const fecharCena = () => {
        if (!cena) return;
        cena.conteudo = textoAtual.join('\n').replace(/\n{3,}/g, '\n\n').trim();
        textoAtual = [];
        cena = null;
    };

    linhas.forEach((bruta, i) => {
        const n = i + 1;
        const linha = bruta.replace(/\s+$/, '');

        if (/^#{4,}\s/.test(linha)) { erros.push({ linha: n, msg: 'Use apenas #, ## e ### (campanha, capítulo, cena).' }); return; }

        const h1 = linha.match(/^#\s+(.+)$/);
        if (h1) {
            if (camp.nomeCampanha) { erros.push({ linha: n, msg: 'Só pode haver uma campanha (# ...) por arquivo.' }); return; }
            camp.nomeCampanha = semPrefixo(h1[1], ['campanha', 'historia', 'história', 'livro']).slice(0, 80);
            zona = 'campanha';
            return;
        }

        const h2 = linha.match(/^##\s+(.+)$/);
        if (h2) {
            fecharCena();
            cap = { idCapitulo: novoId('cap'), titulo: semPrefixo(h2[1], ['capitulo', 'capítulo', 'cap', 'sessao', 'sessão', 'ato', 'parte']).slice(0, 120), notas: [], conexoes: [] };
            camp.capitulos.push(cap);
            zona = 'capitulo';
            return;
        }

        const h3 = linha.match(/^###\s+(.+)$/);
        if (h3) {
            fecharCena();
            if (!cap) {
                cap = { idCapitulo: novoId('cap'), titulo: 'Capítulo 1', notas: [], conexoes: [] };
                camp.capitulos.push(cap);
                avisos.push({ linha: n, msg: 'Cena antes de qualquer "## Capítulo"; criei "Capítulo 1" automaticamente.' });
            }
            let tipo = 'post-it';
            let titulo = h3[1].trim();
            const m = titulo.match(/^([^:]{1,20}):\s*(.+)$/);
            if (m && TIPOS[normalizar(m[1])]) { tipo = TIPOS[normalizar(m[1])]; titulo = m[2].trim(); }
            else if (m) avisos.push({ linha: n, msg: `Tipo "${m[1].trim()}" desconhecido; usei "Cena". Tipos: Cena, Diálogo, Encontro, Local, Pista.` });
            if (!titulo) { erros.push({ linha: n, msg: 'Cena sem título.' }); titulo = 'Sem título'; }
            cena = { idNota: novoId('nota'), tipo, titulo: titulo.slice(0, 120), conteudo: '', vinculos: { npc: '', monstro: '', lista: [] } };
            cap.notas.push(cena);
            zona = 'cena-cabecalho';
            return;
        }

        const kv = linha.match(/^([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ ]{0,24})\s*:\s*(.*)$/);
        const chave = kv ? normalizar(kv[1]) : '';

        if (zona === 'campanha') {
            if (kv && CHAVES_CAMPANHA.has(chave)) {
                const v = kv[2].trim();
                if (chave === 'cor' || chave === 'capa') {
                    const cor = CORES[normalizar(v)];
                    if (cor) camp.cor = cor; else avisos.push({ linha: n, msg: `Cor "${v}" desconhecida; usei âmbar. Cores: âmbar, azul, verde, roxo, vermelho, rosa, cinza.` });
                } else if (chave === 'sinopse' || chave === 'resumo') camp.sinopse = v.slice(0, 400);
                else camp.isPublic = /^(sim|s|true|yes|1|publica|pública)$/i.test(v);
                return;
            }
            if (linha.trim()) { camp.sinopse = (camp.sinopse ? camp.sinopse + ' ' : '') + linha.trim(); camp.sinopse = camp.sinopse.slice(0, 400); }
            return;
        }

        if (zona === 'cena-cabecalho') {
            if (!linha.trim()) { zona = 'cena-texto'; return; }
            if (kv && (CHAVES_VINCULO[chave] || CHAVES_LIGACAO.has(chave))) {
                const valores = kv[2].split(';').map(s => s.trim()).filter(Boolean);
                if (CHAVES_VINCULO[chave]) valores.forEach(nome => pendentes.push({ cena, tipo: CHAVES_VINCULO[chave], nome, linha: n }));
                else valores.forEach(nome => ligacoes.push({ cap, origem: cena, destino: nome, linha: n }));
                return;
            }
            if (kv && chave.length <= 12 && !/[.!?…]$/.test(linha.trim())) {
                avisos.push({ linha: n, msg: `Chave "${kv[1].trim()}" não reconhecida no cabeçalho da cena; tratei como texto.` });
            }
            zona = 'cena-texto';
            textoAtual.push(linha);
            return;
        }

        if (zona === 'cena-texto') { textoAtual.push(linha); return; }

        if (linha.trim()) {
            if (zona === 'inicio') erros.push({ linha: n, msg: 'O arquivo deve começar com "# Campanha: Nome".' });
            else avisos.push({ linha: n, msg: 'Texto solto entre capítulo e cena foi ignorado (texto deve ficar dentro de uma "### Cena").' });
        }
    });
    fecharCena();

    if (!camp.nomeCampanha) erros.push({ linha: 1, msg: 'Falta o título da campanha: "# Campanha: Nome".' });
    if (!camp.capitulos.length) erros.push({ linha: 1, msg: 'Nenhum capítulo encontrado ("## Capítulo: Título").' });
    camp.capitulos.forEach(c => { if (!c.notas.length) avisos.push({ linha: 0, msg: `Capítulo "${c.titulo}" está sem cenas.` }); });

    // Vínculos por nome → ids do cadastro
    const vinculosOk = [];
    const vinculosFalhos = [];
    pendentes.forEach(p => {
        const achado = resolverNome(indices[p.tipo], p.nome);
        if (achado) {
            if (!p.cena.vinculos.lista.some(v => v.tipo === p.tipo && v.id === achado.id)) {
                p.cena.vinculos.lista.push({ tipo: p.tipo, id: achado.id, nome: achado.nome });
            }
            vinculosOk.push({ tipo: p.tipo, pedido: p.nome, nome: achado.nome });
        } else {
            vinculosFalhos.push({ tipo: p.tipo, nome: p.nome, linha: p.linha, cena: p.cena.titulo });
            avisos.push({ linha: p.linha, msg: `${p.tipo} "${p.nome}" não existe no cadastro; a cena entrou sem esse vínculo.` });
        }
    });
    camp.capitulos.forEach(c => c.notas.forEach(nt => {
        nt.vinculos.npc = nt.vinculos.lista.find(v => v.tipo === 'npc')?.id || '';
        nt.vinculos.monstro = nt.vinculos.lista.find(v => v.tipo === 'monstro')?.id || '';
    }));

    // Ligações por título dentro do capítulo
    ligacoes.forEach(l => {
        const alvo = normalizar(l.destino);
        const dest = l.cap.notas.find(nt => normalizar(nt.titulo) === alvo)
            || l.cap.notas.filter(nt => normalizar(nt.titulo).includes(alvo)).find((x, _, arr) => arr.length === 1);
        if (!dest || dest === l.origem) {
            avisos.push({ linha: l.linha, msg: `"leva a: ${l.destino}" não corresponde a nenhuma cena do capítulo "${l.cap.titulo}".` });
            return;
        }
        if (!l.cap.conexoes.some(c => c.origem === l.origem.idNota && c.destino === dest.idNota)) {
            l.cap.conexoes.push({ idConexao: novoId('con'), origem: l.origem.idNota, destino: dest.idNota });
        }
    });

    const resumo = {
        capitulos: camp.capitulos.length,
        cenas: camp.capitulos.reduce((s, c) => s + c.notas.length, 0),
        ligacoes: camp.capitulos.reduce((s, c) => s + c.conexoes.length, 0),
        vinculosOk, vinculosFalhos
    };
    return { campanha: erros.length ? null : camp, erros, avisos, resumo };
}

function parsearJson(texto, { novoId, erros, avisos }) {
    let obj;
    try { obj = JSON.parse(texto); } catch (e) { erros.push({ linha: 1, msg: 'JSON inválido: ' + e.message }); return { campanha: null, erros, avisos, resumo: {} }; }
    if (obj && obj.data && !obj.capitulos) obj = obj.data;
    if (!obj || typeof obj.nomeCampanha !== 'string' || !Array.isArray(obj.capitulos)) {
        erros.push({ linha: 1, msg: 'JSON precisa ter "nomeCampanha" (texto) e "capitulos" (lista).' });
        return { campanha: null, erros, avisos, resumo: {} };
    }
    const camp = {
        nomeCampanha: obj.nomeCampanha.slice(0, 80),
        sinopse: String(obj.sinopse || '').slice(0, 400),
        cor: Object.values(CORES).includes(obj.cor) ? obj.cor : (CORES[normalizar(obj.cor)] || CORES.ambar),
        isPublic: !!obj.isPublic,
        capitulos: obj.capitulos.map((c, i) => ({
            idCapitulo: typeof c.idCapitulo === 'string' ? c.idCapitulo : novoId('cap'),
            titulo: String(c.titulo || `Capítulo ${i + 1}`).slice(0, 120),
            notas: (Array.isArray(c.notas) ? c.notas : []).map(nt => ({
                idNota: typeof nt.idNota === 'string' ? nt.idNota : novoId('nota'),
                tipo: TIPO_ROTULO[nt.tipo] ? nt.tipo : (TIPOS[normalizar(nt.tipo)] || 'post-it'),
                titulo: String(nt.titulo || '').slice(0, 120),
                conteudo: String(nt.conteudo || ''),
                vinculos: {
                    npc: nt.vinculos?.npc || '', monstro: nt.vinculos?.monstro || '',
                    lista: Array.isArray(nt.vinculos?.lista) ? nt.vinculos.lista.filter(v => v && v.tipo && v.id) : []
                }
            })),
            conexoes: (Array.isArray(c.conexoes) ? c.conexoes : []).filter(x => x && x.origem && x.destino).map(x => ({ idConexao: x.idConexao || novoId('con'), origem: x.origem, destino: x.destino }))
        }))
    };
    if (!camp.capitulos.length) erros.push({ linha: 1, msg: 'A campanha não tem capítulos.' });
    const resumo = { capitulos: camp.capitulos.length, cenas: camp.capitulos.reduce((s, c) => s + c.notas.length, 0), ligacoes: camp.capitulos.reduce((s, c) => s + c.conexoes.length, 0), vinculosOk: [], vinculosFalhos: [] };
    return { campanha: erros.length ? null : camp, erros, avisos, resumo };
}

/** Campanha → Markdown Grimório. nomeDe(tipo, id, nomeSalvo) devolve o nome atual do cadastro. */
export function gerarMarkdown(camp, nomeDe = (t, id, nome) => nome) {
    const L = [];
    L.push(`# Campanha: ${camp.nomeCampanha || 'Sem nome'}`);
    L.push(`cor: ${COR_NOME[camp.cor] || 'âmbar'}`);
    if (camp.sinopse) L.push(`sinopse: ${String(camp.sinopse).replace(/\s*\n\s*/g, ' ')}`);
    L.push(`publica: ${camp.isPublic ? 'sim' : 'não'}`);
    (camp.capitulos || []).forEach(cap => {
        L.push('', `## Capítulo: ${cap.titulo || 'Capítulo'}`);
        const notas = cap.notas || [];
        notas.forEach(nt => {
            L.push('', `### ${TIPO_ROTULO[nt.tipo] || 'Cena'}: ${nt.titulo || 'Sem título'}`);
            const porTipo = {};
            (nt.vinculos?.lista || []).forEach(v => {
                const nome = nomeDe(v.tipo, v.id, v.nome) || v.nome;
                if (!nome) return;
                (porTipo[v.tipo] = porTipo[v.tipo] || []).push(nome);
            });
            ['npc', 'monstro', 'personagem', 'item', 'local', 'dungeon'].forEach(t => { if (porTipo[t]) L.push(`${t}: ${porTipo[t].join('; ')}`); });
            const destinos = (cap.conexoes || []).filter(c => c.origem === nt.idNota)
                .map(c => notas.find(x => x.idNota === c.destino)?.titulo).filter(Boolean);
            if (destinos.length) L.push(`leva a: ${destinos.join('; ')}`);
            L.push('', (nt.conteudo || '').trim());
        });
    });
    return L.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
}

/**
 * Manual completo para colar em uma IA: regras do formato, passo a passo no site e
 * lista de nomes cadastrados (para a IA usar os nomes certos nos vínculos).
 */
export function gerarManual({ nomes = {}, urlSite = 'https://imperiallworld.com' } = {}) {
    const bloco = (titulo, lista, limite = 400) => {
        if (!lista || !lista.length) return '';
        const ordenada = [...new Set(lista.filter(Boolean))].sort((a, b) => a.localeCompare(b));
        const corte = ordenada.slice(0, limite);
        return `\n### ${titulo} (${ordenada.length})\n${corte.join(' · ')}${ordenada.length > limite ? `\n(… lista parcial: mostrando ${limite} de ${ordenada.length}; se não tiver certeza do nome, omita o vínculo)` : ''}\n`;
    };
    return `# Manual — Importar campanha no Grimório do Mestre (Imperiall World)

Você é a assistente de um Mestre de RPG. Vamos escrever uma campanha juntos e, no fim,
você gera UM arquivo de texto no formato abaixo e o importa no site. Siga o formato à risca:
o site valida e recusa o que estiver fora do padrão.

## 1. Formato do arquivo (Markdown Grimório)

\`\`\`
# Campanha: Nome da campanha
cor: azul
sinopse: Uma frase sobre a campanha.

## Capítulo: Título do primeiro capítulo

### Cena: Título da cena
npc: Nome exato do NPC; Outro NPC
local: Nome exato do local
leva a: Título de outra cena deste capítulo

Texto da cena em parágrafos. O que acontece, o que os jogadores veem,
ganchos e segredos do mestre.

### Diálogo: Título do diálogo
npc: Nome exato do NPC

Só a fala do personagem, em primeira pessoa.

### Encontro: Título do encontro
monstro: Nome exato do monstro; Outro monstro
item: Nome exato do item

Como o combate começa, condições, reforços, recompensas.

## Capítulo: Segundo capítulo
...
\`\`\`

Regras:
- Linha 1 obrigatória: \`# Campanha: Nome\`. Só uma campanha por arquivo.
- Logo abaixo, opcionais: \`cor:\` (âmbar, azul, verde, roxo, vermelho, rosa, cinza), \`sinopse:\` (uma linha), \`publica:\` (sim/não).
- \`## Capítulo: Título\` — um ou mais. A ordem no arquivo é a ordem do livro.
- \`### Tipo: Título\` — Tipo é um destes: **Cena, Diálogo, Encontro, Local, Pista**. O título deve ser único dentro do capítulo.
- Logo abaixo do \`###\`, sem linha em branco, as linhas de vínculo \`chave: valor\`. Chaves aceitas: \`npc\`, \`monstro\`, \`personagem\`, \`item\`, \`local\`, \`dungeon\`, \`leva a\`. Vários valores separados por **ponto e vírgula** (;). Todas são opcionais.
- Depois de UMA linha em branco vem o texto da cena, até o próximo \`###\` ou \`##\`. Parágrafos separados por linha em branco.
- \`leva a:\` aponta para o título de outra cena do MESMO capítulo (ordem de leitura / ramificação).
- Nos vínculos use os nomes EXATAMENTE como na lista da seção 3. Nome que não existir é ignorado (a cena entra sem aquele vínculo). Se não tiver certeza, não vincule.
- Não use \`####\`, tabelas, imagens, HTML, negrito/itálico nos títulos, nem cercas de código ao redor do arquivo.
- Escreva em português do Brasil. Títulos curtos (até 60 caracteres).

## 2. Como importar no site (passo a passo)

1. Abra \`${urlSite}/?grimorio=importar\`.
2. Se aparecer a tela de login, entre com a conta Google do Mestre. Depois do login o site abre sozinho em **Ao Mestre → Criar Histórias** com a janela **Importar campanha**.
   - Se a janela não abrir: menu superior **Ao Mestre** → ícone **Criar Histórias** → botão **Importar** (ao lado de "Nova", no topo da coluna Estante).
3. Na janela, cole o arquivo inteiro no campo de texto **"Texto da campanha"** (id \`gr-importar-texto\`).
4. Em **"O que fazer"** deixe **Criar nova campanha** (ou escolha **Substituir** uma campanha existente, se o Mestre pediu para atualizar).
5. Clique em **Pré-visualizar** (id \`gr-importar-previa\`). Leia o resultado em **"Resultado"**:
   - *Erros* (vermelho) impedem a importação: corrija o texto e pré-visualize de novo.
   - *Avisos* (amarelo) não impedem: normalmente são nomes de vínculo não encontrados. Corrija se souber o nome certo; senão, siga.
6. Clique em **Importar campanha** (id \`gr-importar-confirmar\`). Aguarde a mensagem **"Campanha importada com sucesso"** com o total de capítulos e cenas.
7. Clique em **Abrir campanha** e confira o sumário. Informe ao Mestre o que foi importado e os avisos, se houver.

Não crie, edite ou exclua nada além disso. Não altere outras campanhas. Se algo inesperado acontecer, pare e descreva a tela ao Mestre.

## 3. Nomes cadastrados no mundo (use exatamente assim)
${bloco('NPCs', nomes.npc)}${bloco('Monstros (Bestiário)', nomes.monstro)}${bloco('Personagens dos jogadores', nomes.personagem)}${bloco('Locais', nomes.local)}${bloco('Dungeons', nomes.dungeon)}${bloco('Itens', nomes.item, 300)}
`;
}
