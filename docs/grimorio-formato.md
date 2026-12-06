# Formato Grimório — importar e exportar campanhas (Imperiall World)

Este documento descreve o formato de texto que o **Grimório do Mestre** (menu *Ao Mestre → Criar Histórias*)
aceita no botão **Importar** e produz no botão **Exportar**. Foi pensado para que uma IA (ou qualquer pessoa)
escreva uma campanha fora do site e a traga pronta, com capítulos, cenas, diálogos e vínculos com NPCs,
monstros, personagens, itens, locais e dungeons já cadastrados.

> Dentro do site, o botão **Manual para IA** (topo da página Criar Histórias) gera esta mesma explicação
> **acrescida da lista de nomes cadastrados no mundo**. Prefira aquela versão para dar à IA: ela evita
> vínculos com nomes errados. Nada é gravado fora do site — a importação acontece pelo próprio botão.

---

## 1. Visão geral

```
# Campanha: Nome da campanha          ← 1 por arquivo
cor: azul                             ← opcional
sinopse: Uma frase.                   ← opcional
publica: não                          ← opcional (sim/não)

## Capítulo: Título                   ← 1 ou mais; a ordem do arquivo é a ordem do livro

### Cena: Título                      ← Tipo: Cena | Diálogo | Encontro | Local | Pista
npc: Nome; Outro nome                 ← vínculos (opcionais), logo abaixo do ###, sem linha em branco
monstro: Nome
personagem: Nome
item: Nome
local: Nome
dungeon: Nome
leva a: Título de outra cena          ← ligação para cena do MESMO capítulo

Texto da cena, em parágrafos          ← após UMA linha em branco, até o próximo ### ou ##
separados por linha em branco.
```

## 2. Regras detalhadas

### Campanha (`#`)
- A **primeira linha útil** do arquivo deve ser `# Campanha: Nome` (o prefixo `Campanha:` é opcional, mas recomendado).
- Só pode existir **uma** campanha por arquivo. Nome com até 80 caracteres.
- Logo abaixo, linhas opcionais `chave: valor`:
  - `cor:` — uma de `âmbar`, `azul`, `verde`, `roxo`, `vermelho`, `rosa`, `cinza` (cor da capa). Padrão: âmbar.
  - `sinopse:` — uma linha (até 400 caracteres). Linhas soltas antes do primeiro `##` também viram sinopse.
  - `publica:` — `sim` compartilha na Comunidade; padrão `não`.

### Capítulo (`##`)
- `## Capítulo: Título` (prefixos aceitos: Capítulo, Cap, Sessão, Ato, Parte — ou nenhum).
- Um ou mais. Título até 120 caracteres. Capítulo sem cenas gera apenas um aviso.

### Cena (`###`)
- `### Tipo: Título`. **Tipo** é um destes (sinônimos entre parênteses):
  - **Cena** (Nota, Narração, Texto) — narração geral, descrição, segredos do mestre.
  - **Diálogo** (Fala) — só a fala do personagem; o site mostra o retrato do primeiro NPC vinculado.
  - **Encontro** (Combate, Batalha) — combates; vincule os monstros.
  - **Local** (Lugar) — descrição de um lugar; vincule o local do mapa.
  - **Pista** (Segredo, Gancho) — informação que os jogadores podem descobrir.
- Se o tipo for omitido ou desconhecido, vira **Cena** (com aviso).
- Título obrigatório, até 120 caracteres, **único dentro do capítulo** (é o que `leva a` usa).

### Cabeçalho da cena (vínculos)
- Linhas `chave: valor` **imediatamente** abaixo do `###`, sem linha em branco entre elas.
- Chaves aceitas (singular/plural): `npc`, `monstro` (bestiário, criatura), `personagem` (pj, jogador), `item` (objeto), `local` (lugar), `dungeon` (masmorra), `leva a` (segue para, conecta com, próxima).
- Vários valores na mesma chave separados por **ponto e vírgula** `;` (vírgula faz parte de nomes como "Garrick, o taverneiro").
- Os nomes são comparados com o cadastro do site **ignorando maiúsculas e acentos**; se houver um único cadastro cujo nome contém o texto, também serve. Nome não encontrado → **aviso** e a cena entra sem aquele vínculo.
- `leva a:` deve citar o título de outra cena **do mesmo capítulo**; cria a seta "→ leva a" (e o "vem de" na cena destino).
- Qualquer outra `chave: valor` no cabeçalho é tratada como texto (com aviso).

### Texto da cena
- Começa depois de **uma linha em branco** após o cabeçalho e vai até o próximo `###`, `##` ou fim do arquivo.
- Parágrafos separados por linha em branco. Texto simples; sem tabelas, imagens, HTML ou títulos `####`.
- Em **Diálogo**, escreva só a fala (primeira pessoa), sem "Fulano diz:".

### O que é recusado (erro) e o que só avisa
| Situação | Resultado |
|---|---|
| Falta `# Campanha` / duas campanhas no arquivo | erro |
| Nenhum `## Capítulo` | erro |
| `####` ou mais profundo | erro |
| Cena sem título | erro |
| Texto solto antes do `#` | erro |
| Tipo de cena desconhecido, cor desconhecida | aviso (usa padrão) |
| Vínculo com nome inexistente, `leva a` sem alvo | aviso (ignora aquele item) |
| Capítulo sem cenas, cena antes de qualquer capítulo | aviso (cria "Capítulo 1") |
| Arquivo inteiro dentro de cercas ```` ``` ```` | aceito (as cercas são removidas) |

### Alternativa: JSON
O importador também aceita o JSON bruto de uma campanha (o mesmo que o site grava), começando por `{`:
`{ "nomeCampanha": "...", "sinopse": "...", "cor": "#38bdf8", "isPublic": false, "capitulos": [ { "titulo": "...", "notas": [ { "tipo": "post-it|dialogo|encontro|local|pista", "titulo": "...", "conteudo": "...", "vinculos": { "lista": [ { "tipo": "npc", "id": "...", "nome": "..." } ] } } ], "conexoes": [ { "origem": "idNota", "destino": "idNota" } ] } ] }`.
Use só quando já tiver os ids (por exemplo, exportado de outro lugar). Para IA, prefira o Markdown.

## 3. Exemplo completo

```
# Campanha: A Queda de Ravena
cor: azul
sinopse: Uma cidade portuária afunda em segredos enquanto o culto do Corvo Branco prepara o retorno de um deus esquecido.

## Capítulo: A Chegada

### Cena: A taverna do Corvo
npc: Garrick, o taverneiro
local: Ravena
leva a: Garrick recebe o grupo

A chuva castiga o porto de Ravena quando o grupo chega. Na taverna do Corvo,
marinheiros cochicham sobre barcos que voltam sem tripulação.

Segredo do mestre: o taverneiro Garrick é informante do culto.

### Diálogo: Garrick recebe o grupo
npc: Garrick, o taverneiro
leva a: Emboscada no cais

Vocês não deviam ter vindo. Ravena não é mais lugar para forasteiros… mas se
insistem, o quarto dos fundos está livre. Por um preço.

### Encontro: Emboscada no cais
monstro: Lobo Cinzento; Cultista do Corvo
leva a: O medalhão partido

Três lobos cinzentos saem das sombras dos barris. Se o grupo fizer barulho,
dois cultistas se juntam na 2ª rodada.

### Pista: O medalhão partido
item: Medalhão do Corvo

Entre os destroços, metade de um medalhão com o símbolo do Corvo Branco.

## Capítulo: Sob a Catedral

### Local: A cripta inundada
dungeon: Catacumbas do Corvo

Água até os joelhos, velas que não apagam e um altar sem imagem.
```

## 4. Passo a passo para importar no site (humano ou IA operando o navegador)

1. Abrir **`https://imperiallworld.com/?grimorio=importar`** (no staging: `https://staging.imperiallworld.com/?grimorio=importar`).
2. Se aparecer a tela de login, entrar com a conta Google do Mestre. Após o login o site abre sozinho em **Ao Mestre → Criar Histórias** com a janela **Importar campanha**.
   - Se a janela não abrir: menu superior **Ao Mestre** → ícone **Criar Histórias** → botão **Importar** (ao lado de **Nova**, no topo da coluna *Estante*).
3. Colar o arquivo inteiro no campo **Texto da campanha** (`id="gr-importar-texto"`). Também é possível usar **Arquivo…** para escolher um `.md`/`.txt`/`.json`.
4. Em **O que fazer** (`id="gr-importar-modo"`): **Criar nova campanha** (padrão) ou **Substituir: <nome>** para sobrescrever uma campanha existente (capítulos, nome, sinopse e cor são trocados; visibilidade e autor permanecem).
5. Clicar **Pré-visualizar** (`id="gr-importar-previa"`). O bloco **Resultado** (`id="gr-importar-resultado"`) mostra:
   - **Erros** (vermelho) — impedem a importação; o botão Importar fica desabilitado. Corrija e pré-visualize de novo.
   - **Avisos** (amarelo) — não impedem; em geral são vínculos não encontrados ou tipos desconhecidos.
   - Resumo: capítulos, cenas, ligações, vínculos encontrados/não encontrados, e a lista de capítulos com suas cenas.
6. Clicar **Importar campanha** (`id="gr-importar-confirmar"`). Aguardar a mensagem **"Campanha importada com sucesso"** (`id="gr-importar-sucesso"`) com os totais.
7. Clicar **Abrir campanha** para conferir no sumário. Qualquer edição no texto depois disso é salva automaticamente.

Observações para agentes automatizados:
- Todos os controles têm `id` fixo (listados acima) e rótulos em português; não há `iframe`.
- Após qualquer alteração no texto ou no modo, é preciso **pré-visualizar de novo** antes de importar (o botão volta a ficar desabilitado de propósito).
- Não crie, edite ou exclua nada além do pedido. Se algo inesperado aparecer, pare e descreva a tela ao Mestre.

## 5. Exportar (ida e volta)

No sumário de uma campanha, **Exportar** gera o texto neste mesmo formato (com os nomes atuais dos vínculos),
para copiar ou baixar como `.md`. Envie para a IA revisar ou ampliar e depois use **Importar → Substituir: <campanha>**
para trazer de volta. Como os títulos de cena viram as referências de `leva a`, mantenha-os estáveis ao editar.
