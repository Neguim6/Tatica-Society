# Tática Society 3D

Prancheta tática **em 3D** para society 7 (1 goleiro + 6), feita para funcionar no **computador e no celular** (mouse, toque, pinça e tela cheia). Reúne, em um único app, as melhores ideias de quatro pranchetas open source:

| Referência | O que foi incorporado |
| --- | --- |
| **hnkatze/TacticBoard** | Campo society nas proporções corretas (60 × 40 m), jogadores arrastáveis com número e nome, setas sólidas e tracejadas, salvamento no navegador e exportação em imagem. |
| **gljubojevic/tactics-board** | Animação por quadros-chave, cones e obstáculos, salvamento/abertura em JSON e exportação PNG. |
| **Jorgardos-Tactics-Board** | Animações fluidas de movimentação com interpolação suave, velocidade ajustável e arquivos leves para compartilhar com a equipe. |
| **spyderkam/Tactics-Board** | Compartilhamento em tempo real: celular e tablet veem as peças e a movimentação simultaneamente (WebRTC, sem servidor próprio). |

## Como rodar

### Opção 1 — servidor local (opcional)

```bash
node server.js
```

Abra `http://localhost:8080`.

Para usar no celular, prefira o **GitHub Pages** (HTTPS) ou um túnel HTTPS. O endereço de rede local `http://192.168.0.10:8080` **não** é considerado uma página segura pelo navegador, então a senha (PBKDF2) e a criptografia AES-GCM não funcionam nele. Se a página não abrir, libere a porta 8080 no firewall do Windows.

Também é possível definir outra porta:

```bash
set PORT=3000 && node server.js     # Windows (cmd)
$env:PORT=3000; node server.js      # PowerShell
PORT=3000 node server.js            # macOS / Linux
```

### Opção 2 — abrir direto

Dê dois cliques em `index.html`. O arquivo é autocontido (CSS e JavaScript embutidos), então o app abre igual mesmo sem servidor. No computador, tudo funciona (3D, salvar, exportar, animar). O compartilhamento ao vivo usa internet nos dois aparelhos; para o modo offline completo (PWA e senha), use o GitHub Pages.

### Opção 3 — celular (recomendado)

1. Publique no GitHub Pages seguindo a seção abaixo.
2. Abra o endereço `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/` no celular.
3. No menu do navegador, escolha **Adicionar à tela inicial** / **Instalar aplicativo**.
4. Depois da primeira carga, o app funciona offline pelo service worker.

Alternativa sem GitHub: mantenha o `server.js` rodando no computador e exponha por um túnel HTTPS, por exemplo `cloudflared tunnel --url http://localhost:8080`. Abra no celular o endereço `https://…` gerado pelo túnel. Copiar apenas a pasta para o celular **não** é recomendado.

### Instalar como aplicativo (PWA)

Servindo por `http://localhost` ou HTTPS, o navegador oferece **"Instalar aplicativo"**. O service worker mantém o app disponível offline depois da primeira visita.

### Publicar no GitHub Pages

O app é 100% estático e já vem com um workflow pronto em `.github/workflows/pages.yml`.

1. Crie um repositório no GitHub e envie o conteúdo desta pasta — o `.github` inclusive. Para o site funcionar basta o **`index.html`** (ele já vem com todo o CSS e JavaScript dentro), mais `manifest.webmanifest`, `sw.js`, `icon.svg` e `.nojekyll`.
2. No repositório, abra **Settings → Pages** e escolha **Source: GitHub Actions**.
3. Faça um `push` na branch `main` (ou `master`). O workflow **Publicar no GitHub Pages** monta e publica o site.
4. O endereço fica no formato `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/`.

Se aparecer **“Atualize ou torne este repositório público para habilitar as Páginas”**, o repositório está **privado** e o seu plano do GitHub não inclui Pages em repositório privado. Escolha uma opção:

- **Tornar o repositório público:** Settings → General → Danger Zone → Change repository visibility → **Public**. Depois volte em Pages.
- **Continuar privado:** use Netlify, Cloudflare Pages ou Vercel (aceitam repositório privado no plano gratuito), ou arraste a pasta em `app.netlify.com/drop`.
- **Plano pago:** GitHub Pro/Enterprise libera Pages em repositório privado.

Depois de tornar público, se o workflow não aparecer, use **Source: Deploy from a branch → branch `main` → pasta `/ (root)`**. O app é estático e funciona igual.

O service worker e o PWA continuam funcionando no Pages porque o site é servido por HTTPS. O compartilhamento ao vivo usa **WebRTC (PeerJS)** e também funciona no Pages: os dois aparelhos precisam de internet e o app deve continuar aberto no aparelho que criou a sala. Não é preciso `server.js` para isso.

Se o repositório for público, qualquer pessoa vê o código e o hash da senha de abertura. O app foi feito para uso pessoal/comissão: não publique dados sensíveis no repositório. Para GitHub Pages em repositório privado, é necessário um plano GitHub compatível.

### Senha de acesso

Ao abrir, o app pede uma senha antes de carregar a prancheta. A senha não fica gravada em texto: `js/lock.js` guarda apenas um hash **PBKDF2-SHA-256** com salt. A liberação vale para a aba atual; ao fechar a aba ou usar **Menu → Bloquear app**, a senha é pedida novamente.

Como o app roda inteiramente no navegador, essa senha é uma barreira de **acesso casual**. Ela não impede alguém com acesso ao código-fonte e ao devtools de alterar a verificação. Para proteção real contra terceiros, use um backend com autenticação.

A senha também protege a chave do Gemini: ao clicar no **olho**, o app pede a senha e só então revela a chave. A chave é cifrada com **AES-256-GCM** e guardada no aparelho assim que você cola (com a opção **Guardar a chave neste aparelho** marcada por padrão), voltando sozinha ao abrir o app de novo. A chave de criptografia fica no próprio navegador: no IndexedDB como `CryptoKey` não exportável quando o navegador permite; se não permitir, o app usa uma semente aleatória no `localStorage`. O botão **Salvar esta chave** grava na hora, e sair do campo, fechar a janela ou trocar de app também salva.

Como o app é client-side, isso protege contra leitura casual do armazenamento, não contra alguém com controle total do aparelho e do código. Limpar os dados do site (ou usar navegação privada) apaga a chave; nesse caso é só colar de novo.

## O que dá para fazer

- **Campo society 3D** com gramado texturizado, faixas de corte, linhas oficiais, traves e placas.
- **Esquemas táticos** para society 7 (1 goleiro + 6): 2-3-1, 2-2-2, 3-2-1, 3-1-2, 1-4-1, 1-3-2, 2-1-3 e os modernos 3-3-0, 1-2-1-2 e 2-4-0. Ao escolher, o esquema é aplicado sozinho nos dois times.
- **Times com nome e cor** (Taquarussu e adversário por padrão), **nome do técnico** e **editor de elenco** para numerar e nomear todo mundo.
- **Escalação, banco e comissão técnica**: titulares em campo, reservas no banco, substituição em dois toques (Entrar → Sai) e a comissão com função e nome, tudo salvo no treino.
- **Plano do técnico**: objetivo do esquema, força, risco, instruções por fase (construção, ataque, pressão e defesa), princípios e setas prontas que entram no quadro atual.
- **Analisar com IA (Gemini)**: aceita **até 4 fontes** — vídeos locais em **qualquer formato** (MP4, MOV, AVI, MKV, WMV, WebM, FLV, MPEG, 3GP…) e/ou links públicos do YouTube. O navegador tenta extrair quadros; se não conseguir decodificar o formato, o vídeo é enviado direto ao Gemini pelo Files API. A IA lê o momento do jogo, escolhe o esquema do Taquarussu, posiciona os jogadores, desenha as movimentações, cria quadros animados e monta um relatório tático. Ao terminar, o app **monta automaticamente o plano**: tática a usar, leitura do jogo, o que fazer agora, como atacar, como defender e como pressionar, com botões para desenhar as setas no quadro.
- **Cores do clube**: os botões usam a cor da camisa do Taquarussu (amarelo/dourado) e acompanham a cor escolhida para o time da casa; a cor do adversário é escolhida pelo usuário.
- **Arrastar jogadores** com o mouse ou o dedo, com nome, número, time e indicação de goleiro. As peças têm espaço mínimo garantido: ao soltar, o app afasta qualquer jogador que ficaria sobreposto.
- **Guia para leigos**: na primeira abertura o app mostra o guia "o que cada botão faz", com explicação de cada botão, atalhos e dicas de celular. O botão **?** reabre a qualquer momento.
- **Adicionar bola, cones e obstáculos** para estações de treino.
- **Desenhar movimentações** com setas sólidas ou tracejadas à mão livre.
- **Animar jogadas** com quadros-chave: capture a formação, mova os jogadores, capture de novo e use o play. A câmera continua livre durante a animação.
- **Câmeras**: vista 3D, vista tática e vista de topo. Arraste o fundo para orbitar, use a roda ou a pinça para zoom.
- **Salvar treinos** no navegador, exportar/importar **JSON** e gerar **PNG em alta resolução** com o nome do treino e do técnico.
- **Apresentação** em tela cheia para mostrar à equipe.
- **Compartilhar ao vivo**: crie a sala no celular, toque em **Convidar tablet**, abra o link no tablet e trabalhe nos dois aparelhos com a mesma prancheta.
- **Desfazer/refazer**, atalhos de teclado, tema dia/noite, sombras e nomes opcionais.

## Análise de vídeo com IA

1. Acesse [aistudio.google.com/apikey](https://aistudio.google.com/apikey) e entre com sua conta Google.
2. Aceite os termos. O AI Studio cria um projeto padrão automaticamente; se você já usa Google Cloud, importe o projeto em **Dashboard → Projects → Import projects**.
3. Clique em **Create API key** (Criar chave de API), copie a chave gerada e trate como senha. Desde 28/05/2026 as chaves novas são chaves de autorização; chaves padrão sem restrição são recusadas pela API. Se uma chave antiga estiver bloqueada ou dormente, gere uma nova.
4. No app, toque em **Analisar vídeo** (barra superior, menu ou cartão “Times e esquema”).
5. Na janela **Análise de vídeo com IA**, cole a chave no campo **Chave da API Gemini**. Escolha o vídeo e toque em **Analisar vídeo com IA**.
6. A IA devolve o esquema, as posições dos dois times, a bola, as setas, de 3 a 5 quadros animados e um relatório com pontos fortes, riscos, recomendações e linhas de passe. O relatório também lista as coordenadas de cada jogador e da bola em 0–1 e em metros.
7. Use **Exportar coordenadas (JSON)** para baixar todas as posições em coordenadas normalizadas (0–1) e em metros (campo de 60 × 40 m), além das setas.

O modelo padrão é `gemini-4-hydrogen`. No campo **Modelo Gemini** você pode trocar por `gemini-4-neon`, `gemini-4-carbon`, `gemini-3.8-flash` ou `gemini-3.5-flash-lite`. Modelos antigos como `gemini-2.0-flash` foram desligados; `gemini-2.5-flash` e `gemini-2.5-pro` estão descontinuados e redirecionam para os substitutos atuais.

Se aparecer **“Modelo não encontrado (…)”**, confira se o campo **Modelo Gemini** mostra `gemini-4-hydrogen`. O app converte automaticamente modelos antigos salvos, mas uma versão antiga em cache pode continuar aparecendo: recarregue com `Ctrl+Shift+R` (ou feche e abra o app duas vezes no celular). Em um app instalado, também vale limpar os dados do site. Se o erro continuar com `gemini-4-hydrogen`, tente `gemini-3.8-flash` ou `gemini-3.5-flash-lite` — a disponibilidade pode variar conforme a chave e a cota.

A chave aparece sempre mascarada. O botão de olho pede a senha do app antes de revelar. A chave é cifrada com **AES-256-GCM** e guardada no aparelho assim que você cola, voltando sozinha ao abrir o app. A chave de criptografia fica no navegador (IndexedDB como `CryptoKey` não exportável, com fallback para uma semente aleatória no `localStorage`). Chaves antigas gravadas em XOR ou derivadas da senha são migradas automaticamente para o selo do aparelho. Como o app é client-side, alguém com controle total do aparelho e do código pode contornar a interface; para segurança máxima, use uma chave restrita no Google AI Studio e clique em **Limpar chave** ao terminar. Se a chave vazar, revogue-a no AI Studio e crie outra.

O vídeo completo não é enviado: apenas os quadros escolhidos vão para o Google Gemini. É necessário estar conectado à internet e, de preferência, rodar o app por `http://localhost:8080`. A análise cria quadros novos e substitui os quadros atuais do treino; use `Ctrl+Z` para desfazer. Nenhum esquema é “infalível”: a IA gera uma sugestão profissional e você pode ajustar tudo no campo.

## Atalhos

| Tecla | Ação |
| --- | --- |
| `V` | Selecionar / mover |
| `A` | Seta sólida |
| `D` | Seta tracejada |
| `E` | Borracha |
| `Espaço` | Reproduzir / parar |
| `Del` | Remover seleção |
| `Ctrl+Z` | Desfazer |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Refazer |
| `Ctrl+S` | Salvar |
| `Esc` | Fechar modal / sair da apresentação |
| `+` / `-` | Zoom |

## Celular

- Um dedo no fundo gira a câmera; dois dedos fazem zoom; toque direto no jogador para arrastar.
- A barra de ferramentas fica na parte inferior, com rolagem horizontal.
- O painel de propriedades abre pelo botão de ajustes (engrenagem) ou pelo selo de seleção.
- Para mais conforto, use o aparelho na horizontal. O app também se adapta à vertical.
- Em **Modo apresentação**, a interface some e sobram apenas os controles de reprodução, câmera e saída.

## Estrutura

```
index.html            app pronto para publicar (gerado pelo build: HTML + CSS + JS embutidos)
src/index.html        fonte da interface (é aqui que se edita)
css/app.css           estilos responsivos
js/app.js             estado, cena 3D, animação, exportação, colaboração e análise de vídeo com IA
js/lock.js            tela de senha (hash PBKDF2-SHA-256)
js/three.min.js       Three.js r160 (vendorizado, funciona offline)
build.js              junta fonte + CSS + JS em um único index.html
server.js             servidor estático + salas SSE (sem dependências)
manifest.webmanifest  PWA
sw.js                 cache offline
icon.svg              ícone do app
```

### Build (arquivo único)

O `index.html` da raiz é **gerado** e autocontido: leva dentro dele o CSS, o Three.js, a tela de senha e o app. Assim o deploy precisa de um arquivo só — nada de pastas `css/` e `js/` se perdendo no upload — e o mesmo arquivo abre por duplo clique, por `file://` ou enviado por WhatsApp.

```bash
node build.js
```

Edite sempre `src/index.html`, `css/app.css` e `js/*.js`; depois rode o build para atualizar o `index.html` publicado.

## Notas técnicas

- A cena usa **Three.js** com sombras, texturas geradas em canvas e tokens 3D com nome/número. Nada de imagens externas.
- A animação interpola posições entre quadros e faz crossfade das setas. A duração é ajustável em 0,5×, 1×, 1,5× e 2×.
- O salvamento usa `localStorage`; o JSON é a fonte portátil para backup e envio.
- O compartilhamento ao vivo usa **WebRTC via PeerJS**: o aparelho que cria a sala é o anfitrião e retransmite o estado (jogadores, itens, desenhos e quadros) para os convidados. O PeerJS Cloud entra só como sinalizador; a prancheta trafega direto entre os aparelhos. Sem internet nos dois lados, use exportar/importar JSON.
- O PNG é renderizado em resolução ampliada e recebe uma tarja com o nome do treino e a data.
- A análise de vídeo usa a API `generateContent` do Google Gemini com os quadros extraídos em canvas. A resposta é validada e convertida para o mesmo formato de quadro do app (jogadores, bola e setas).
- Para trocar as cores dos times, use o cartão **Times e esquema** no painel. Para mudar o tamanho do campo, edite `FIELD` (as marcações do gramado se ajustam).
