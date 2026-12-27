# Finanças Tenda 2 Sagrada Família

Transparência financeira para grupos pequenos, sem planilha e sem depender de uma pessoa só para saber quanto tem no caixa.

## O problema

Um grupo de casais reúne cerca de 20 casais com filhos. Cada casal contribui com R$ 50,00 por mês para pagar a babá que cuida das crianças durante as reuniões.

Hoje, uma pessoa recebe os Pix e os comprovantes e controla tudo sozinha. Ela faz o trabalho, mas o restante do grupo não sabe o saldo real nem se o próprio pagamento do mês foi confirmado.

O Finanças Tenda 2 Sagrada Família resolve isso com um painel simples: quanto entrou, quanto saiu, qual é o saldo e qual é o status do pagamento de cada casal — visível apenas para o próprio casal.

## MVP

- Cadastro dos casais participantes, com um login por casal
- Mensalidade por mês de referência, sem vencimento rígido
- Envio do comprovante Pix pelo casal
- Confirmação ou recusa do comprovante pelo administrador, com motivo em caso de recusa
- Lançamento da despesa da babá
- Painel de transparência com arrecadado, despesas e saldo do mês
- Administração compartilhada por dois administradores
- Tela de lanche ilustrativa, para cada casal anotar o que vai levar
- **v2 (26/12/2026)**: login com área da imagem da Sagrada Família e troca
  da senha do primeiro acesso; perfil do casal com nome/foto dos dois
  (um login por casal, dados de apresentação); sino de notificações para
  todos; Pix com valor digitado e alerta acima/abaixo (só o valor definido
  pelo admin é aceito), revisão antes de enviar; transparência acumulada
  com navegação entre meses fechados e barras do ano; cesta de lanche por
  categorias com publicação e aviso de alergia; admin com
  Card do Mês, Card do Ano, remover/reativar casal e despesas por mês de
  referência

Cada casal vê somente o próprio pagamento. Os totais do grupo são visíveis para todos os participantes; nome, status e comprovante de outro casal, não.

## Regras de negócio

- O valor arrecadado é destinado **apenas à babá e a outras necessidades de todos** do grupo.
- O **lanche é de livre escolha e pessoal**: cada casal define o que vai levar, combinado por fora. Ele não entra no saldo, não é vaquinha e não tem pagamento nem confirmação no app.
- Um pagamento confirmado entra no saldo **uma única vez**. Pagamento aguardando confirmação ou recusado não entra.

```text
saldo = soma dos pagamentos confirmados − soma das despesas
```

Essa regra é testada antes da interface: é ela que garante que o painel merece confiança.

## Stack

- Next.js e React
- TypeScript
- Tailwind CSS, com os tokens do design system
- Prisma e PostgreSQL (modelo no Bloco 2; banco gerenciado entra no deploy)
- Autenticação própria: senha com hash scrypt, sessão assinada em cookie httpOnly, perfis admin/casal
- Upload de comprovante validado no servidor: tipo conferido pelo conteúdo real do arquivo (JPG, PNG, WebP ou PDF, até 4 MB), nome aleatório, fora da pasta pública e leitura só do próprio casal ou do admin
- Vitest nas regras de negócio
- Ícones: [Phosphor](https://phosphoricons.com) em duotone
  (`@phosphor-icons/react`, licença MIT), escolha de 27/12/2026 depois
  de comparar com Lucide; centralizados em `src/components/icones.tsx`
  (menu 24px, ações/categorias 26–28px, inline 18–20px, verde/âmbar do
  design system, decorativos com `aria-hidden`)

## Design

- Figma: [Finanças Tenda 2 — Design System e Fluxo](https://www.figma.com/design/sfUVpMeVMQO2N6mP72rwjo)
- Notion — design system: [Finanças Tenda 2 — Design System (documentação)](https://app.notion.com/p/44095d2a759981ce81ecd1543f2d8e7b?pvs=204)
- Notion — telas: [Finanças Tenda 2 — Telas (referência visual)](https://app.notion.com/p/44095d2a7599813899c5cff52ac28f1b?pvs=204)
- Notion — planejamento: [Finanças Tenda 2 — Planejamento de desenvolvimento](https://app.notion.com/p/44295d2a759981b68b3eef3787ef2907?pvs=204)

Tokens principais: primary `#125947`, primaryDark `#0A3D30`, accent `#D9942E`, bg `#FAF7F0`, fonte Inter.

## Como rodar

Pré-requisito: Node.js 20 ou superior.

```bash
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000) no navegador.

Outros comandos:

```bash
npm run build      # build de produção
npm run lint       # ESLint
npm run typecheck  # TypeScript sem emitir arquivos
npm test           # Vitest: as 12 regras de negócio
```

## Banco de dados e testes

O modelo fica em `prisma/schema.prisma` (PostgreSQL, dinheiro em
centavos) e as regras puras em `src/lib/regras.ts`, testadas sem banco
em `src/lib/regras.test.ts`:

```bash
npm test
```

Para usar um PostgreSQL local ou gerenciado, copie `.env.example` para
`.env`, ajuste `DATABASE_URL` e rode:

```bash
npm run db:generate   # gera o Prisma Client
npm run db:migrate    # cria/atualiza as tabelas (desenvolvimento)
npm run db:seed       # dados fictícios de desenvolvimento, sem dados reais
```

O seed cria 1 admin fictício, 5 casais fictícios, a mensalidade do mês
atual em R$ 50,00, pagamentos em cada status, 1 despesa de babá fictícia
e 1 anotação de lanche de exemplo.

## Autenticação e login demo (desenvolvimento)

Um login por casal, mais administradores. Senha guardada só como hash
scrypt; sessão em cookie `httpOnly` (7 dias, `secure` em produção),
assinada com `SESSION_SECRET` — obrigatório em produção, ver
`.env.example`. Erro de login é sempre genérico ("E-mail ou senha
incorretos."), sem revelar se o e-mail existe. Casal acessa `/painel`;
admin acessa `/admin` e `/painel`; sem sessão, volta ao login.

Enquanto não há banco conectado, `npm run dev` aceita usuários demo
100% fictícios, **somente em desenvolvimento** (nunca em produção):

| Perfil | E-mail | Senha |
| --- | --- | --- |
| Admin | `admin@exemplo.local` | `admin123` |
| Casal | `casal@exemplo.local` | `casal123` |

Com `DATABASE_URL` configurada, o login usa os usuários do banco
(o seed grava as mesmas senhas demo, só como hash).

## Comprovante Pix

Em `/painel/enviar-pix` o casal digita o valor da contribuição e anexa o
comprovante do mês. O sistema informa se o valor está acima ou abaixo do
definido pelo administrador e, nesta versão, só aceita o valor definido
(aceitar outro valor fica para uma versão futura). Antes de enviar há uma
tela de revisão do comprovante. O servidor confere o tipo real do arquivo
pelos primeiros bytes — executável renomeado é recusado —, o limite de
4 MB e guarda o arquivo fora da pasta pública (Vercel Blob em store
privada em produção; `.data/comprovantes/` ou `COMPROVANTES_DIR`
no desenvolvimento), com nome aleatório. A leitura é
só pela rota protegida `/api/comprovante/[ref]`: sem sessão, de outro
casal ou referência inválida responde 404.

Ao enviar, o status vira **aguardando** e o saldo não muda; só a
confirmação do administrador mexe no saldo. Dá para
substituir enquanto não confirmado; pagamento confirmado bloqueia novo
envio; recusado pode reenviar e volta a aguardando, mantendo o motivo
anterior visível até a nova decisão. Sem banco em desenvolvimento, o
estado é uma demonstração fictícia em memória.

## Área do administrador

Em `/admin` (só perfil admin; casal é barrado) ficam o resumo do mês
e os comprovantes aguardando, com link para ver cada comprovante pela
rota protegida. **Confirmar** entra no saldo uma vez só, mesmo
confirmando de novo, e registra quem confirmou e quando. **Recusar**
pede confirmação e motivo obrigatório: o casal vê o motivo e pode
reenviar. Sem nenhum aguardando, a tela mostra "tudo confirmado".

- `/admin` — **Card do Mês** (mês de referência, saldo do mês, total de
  casais e quantos faltam) e **Card do Ano** (ano, saldo acumulado e
  despesas pagas acumuladas), além dos comprovantes aguardando.
- `/admin/casais` — casais do mês com status, contadores
  pagos/aguardando/pendentes/recusados, busca por nome ou e-mail,
  cadastrar casal e **remover casal** com confirmação. Remover desativa:
  sai da contagem do mês e o acesso é barrado, mas o histórico financeiro
  é mantido; dá para reativar.
- `/admin/casais/novo` — cadastrar casal com nome, e-mail único, senha
  inicial (guardada só como hash, nunca exibida depois) e
  ativo/inativo.
- `/admin/despesas` — lançar a despesa da babá e outras despesas do
  grupo com **mês de referência**, descrição, valor em R$ convertido para
  centavos e data do pagamento (**Lançar Despesa**); listar as despesas
  do mês escolhido e excluir com confirmação. O saldo recalcula na hora
  e reflete no painel do casal.

Editar despesa ficou para depois: por enquanto, excluir e lançar de
novo. Sem banco em desenvolvimento, a demonstração fictícia é
compartilhada entre admin e painel, então confirmar, recusar,
cadastrar e lançar despesa aparecem dos dois lados.

## Lanche da reunião

Em `/painel/lanche` cada casal monta sua **cesta de lanche** por
categorias clicáveis (salgados, doces, frutas, bebidas, pães, saudável):
adiciona itens um a um, eles ficam pré-adicionados e entram na cesta com
**Adicionar a Cesta**. A cesta fica aguardando finalização entre
categorias; ao **Publicar Cesta de Lanche**, os outros casais são
notificados no sino (a notificação abre a área do lanche). Só o casal que
publicou edita a própria cesta. Outro casal pode avisar sobre **alergia
dos filhos** por botão na cesta; a mensagem fica visível ao casal
responsável e ao administrador.

Como definido pelo grupo: o lanche é **livre escolha e pessoal**,
combinado por fora. Não tem preço, carrinho, cobrança, vaquinha nem
confirmação no app, e **nunca entra no saldo** — o arrecadado é só
para a babá e necessidades de todos. Por pedido do Nelson na limpeza
de layout de 27/12/2026, esse aviso **não aparece mais em nenhuma
tela**; a regra continua valendo no sistema.

**Navegação (27/12/2026):** a troca do botão central Pix → **Lanche**
é **só no perfil admin**, porque o admin não faz Pix para ele mesmo.
Casal mantém como estava: Início/Lanche/**Pix**/Transparência/Perfil,
com a cesta acessada somente pelo ícone Lanche do menu e o histórico
no link "Ver histórico" da Home. Admin: Início/Casais/**Lanche**/
Despesas/Cesta — o centro abre a escala, e o menu do admin se mantém
mesmo ao abrir a cesta.

**Escala do lanche (27/12/2026):** em `/admin/lanche` o admin define
a ordem dos casais responsáveis por cada **quarta-feira** do mês
(4 ou 5, conforme o calendário), mês a mês, com seletor por data
(salvar/limpar) e botão **Preencher em rodízio**, que completa as
quartas vazias seguindo quem já foi escalado — ninguém repete antes
de todos passarem (janeiro, fevereiro e assim sucessivamente); o
admin ajusta manualmente depois. Um casal por data; casal inativo
mantém as datas passadas e não é atribuído de novo. Os casais **não
veem a lista completa**: só o casal da vez recebe notificação no
sino na segunda ("Essa semana é sua vez…"), na terça ("Lembre-se…")
e na quarta ("E aí, {nome}? Já selecionou as guloseimas…"), uma por
dia, sumindo depois da quarta.

**Como testar na demonstração:** suba `npm run dev`, entre como admin
(`admin@exemplo.local` / `admin123`) e abra o botão central Lanche (só o admin tem essa troca; o casal mantém o Pix no centro)
para ver/montar a escala deste mês e do próximo (já vem preenchida
em rodízio com casais fictícios). Entre como casal
(`casal@exemplo.local` / `casal123`): Maria e Carlos estão escalados
para a próxima quarta-feira, então o sino mostra a notificação da
vez na segunda, terça e quarta dessa semana.

## Conta recebedora

Em `/admin/configuracoes` (link "Conta recebedora" na Home do admin)
o admin configura a conta que recebe os depósitos: **chave Pix**,
**tipo da chave** (CPF/CNPJ, e-mail, telefone ou aleatória, com
validação básica por tipo), **nome do recebedor**, **banco** e,
opcionalmente, agência e conta. É um registro único, editável só
pelo admin. Na tela de enviar comprovante, o casal vê para onde
depositar — recebedor, banco e chave Pix com botão **Copiar**; se o
admin ainda não configurou, aparece um aviso curto para falar com o
admin, sem bloquear o envio. Na demonstração a conta vem com dados
fictícios de exemplo (`tenda2@exemplo.local`).

## Lançamento

Combinação recomendada para ~20 casais: **Vercel Hobby + Neon Free +
Vercel Blob privado**, US$ 0/mês nesse tamanho. Variáveis em
`.env.example`; passo a passo completo (push, contas, variáveis,
tabelas, admins reais, mês piloto) em
[docs/LANCAMENTO.md](docs/LANCAMENTO.md).

Em produção o app exige `DATABASE_URL` e `SESSION_SECRET` forte
(32+ caracteres) e armazenamento persistente de comprovantes;
usuários demo nunca são aceitos fora do desenvolvimento.

## PWA — instalar no celular (sem lojas)

Desde 27/12/2026 o app é um PWA: instala pela tela inicial, sem
aprovação nem taxa das lojas da Apple/Google, e toda atualização
publicada chega na hora para todos.

- **Android (Chrome)**: abrir o link do app e tocar em Instalar
  quando o navegador oferecer, ou usar o botão "Instalar app" na
  tela Ajuda.
- **iPhone (Safari)**: Compartilhar → Adicionar à Tela de Início.
- Ícone: recorte quadrado da Sagrada Família
  (`sagr.familia4.png`), legível em tamanho pequeno; tema verde
  `#125947`, fundo creme `#FAF7F0`, tela cheia (standalone).
- Service worker próprio (`public/sw.js`), sem dependência:
  cache só da página offline, dos ícones e de assets estáticos
  versionados. **Nunca** cacheia páginas autenticadas, API,
  comprovantes, fotos de perfil ou dados financeiros; navegação é
  rede primeiro, com a página "Sem conexão" se cair a internet.
- Limites: saldo, comprovante e demais dados precisam de
  internet; notificações push no iPhone só do iOS 16.4 para cima
  e com o app instalado (push segue como versão futura).
- Testar: PWA exige HTTPS (a Vercel já entrega) ou `localhost`.
  Localmente, `npm run build && npm run start` e conferir no
  DevTools → Application → Manifest/Service Workers; em
  desenvolvimento (`npm run dev`) o service worker não registra,
  de propósito, para não guardar versão velha.

## v2 — decisões e pendências

Decisões de 26/12/2026: um login por casal mantido, com nome/foto do
usuário e do cônjuge como dados de apresentação (a saudação puxa o
perfil); Pix só aceita o valor definido pelo admin, com input e alerta
acima/abaixo; sino de notificações dentro do app para todos os usuários
(sem push no celular nesta versão); imagem da Sagrada Família gerada
pelo Nelson.

Ficou para depois:

- **Imagem da Sagrada Família** (aplicada em 27/12/2026): as 4 imagens
  do Nelson estão em `src/assets/`; o login usa a aquarela mais nítida
  (`sagr.familia.png`) fundida ao background por máscara de
  desvanecimento e degradês verde/âmbar/creme, com a pintura difusa
  (`sagr.familia3.png`) desfocada como textura atrás. As outras duas
  (`sagr.familia2.png`, `sagr.familia4.png`) ficam guardadas para usos
  futuros.
- **Spotify**: vincular fica para uma versão futura (sem
  implementação; o card saiu do perfil na limpeza de layout).
- **Push no celular** e aceitar valor de Pix diferente do definido:
  versões futuras.
- **Push dos commits da v2**: feito pelo notebook do Nelson e
  verificado no GitHub em 27/12/2026. O schema ganhou modelos novos
  (cesta, alergia,
  notificações, perfil); no lançamento, rodar a migração inicial com a
  `DATABASE_URL` real (ver docs/LANCAMENTO.md) — o Prisma Client é
  regenerado no `npm install`.

## Status

Projeto em construção, desenvolvido em blocos. Bloco 0 (repositório), fundação do Bloco 1 (Next.js, Tailwind com tokens, layout mobile), Bloco 2 (modelo Prisma/PostgreSQL, regras puras e testes) e Bloco 3 (autenticação e perfis, login ligado, áreas protegidas `/painel` e `/admin`) Bloco 4 (painel do casal, transparência do mês e histórico em leitura, com demonstração fictícia em desenvolvimento) Bloco 5 (envio do comprovante Pix com upload validado e rota protegida) Bloco 6 (área do administrador: confirmar/recusar, casais do mês, cadastro e despesas) Bloco 7 (tela de lanche ilustrativa, anotação livre fora do saldo), Bloco 8 (polimento de segurança, Vercel Blob privado e checklist de lançamento) e a **v2 de 26/12/2026** (login/perfil, notificações, Pix com valor digitado, transparência acumulada, cesta de lanche e admin com cards do mês/ano) estão prontos e publicados no GitHub (push da v2 verificado em 27/12/2026), com ícones Phosphor duotone em todo o app. Falta executar o lançamento: contas e mês piloto, ver docs/LANCAMENTO.md.

## Fora do MVP

Cobrança automática, lembretes por WhatsApp, vários grupos, valor variável por casal, relatórios e exportação ficam para depois da primeira entrega.
