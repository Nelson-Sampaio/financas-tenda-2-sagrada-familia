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

Em `/painel/enviar-pix` o casal anexa o comprovante do mês (valor fixo
de R$ 50,00, sem digitar). O servidor confere o tipo real do arquivo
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

- `/admin/casais` — casais do mês com status, contadores
  pagos/aguardando/pendentes/recusados e busca por nome ou e-mail.
- `/admin/casais/novo` — cadastrar casal com nome, e-mail único, senha
  inicial (guardada só como hash, nunca exibida depois) e
  ativo/inativo.
- `/admin/despesas` — lançar a despesa da babá e outras despesas do
  grupo (descrição, valor em R$ convertido para centavos, data),
  listar as do mês e excluir com confirmação. O saldo recalcula na
  hora e reflete no painel do casal.

Editar despesa ficou para depois: por enquanto, excluir e lançar de
novo. Sem banco em desenvolvimento, a demonstração fictícia é
compartilhada entre admin e painel, então confirmar, recusar,
cadastrar e lançar despesa aparecem dos dois lados.

## Lanche da reunião

Em `/painel/lanche` cada casal anota livremente o que vai levar para a
reunião, com categorias de inspiração (salgados, doces, frutas,
bebidas, pães, saudável) e a lista do que os casais anotaram, para
combinar por fora e evitar repetição. O casal edita ou apaga só a
própria anotação; o administrador vê a lista, sem editar.

Como definido pelo grupo: o lanche é **livre escolha e pessoal**,
combinado por fora. Não tem preço, carrinho, cobrança, vaquinha nem
confirmação no app, e **nunca entra no saldo** — o arrecadado é só
para a babá e necessidades de todos. A tela mostra esse aviso.

## Lançamento

Combinação recomendada para ~20 casais: **Vercel Hobby + Neon Free +
Vercel Blob privado**, US$ 0/mês nesse tamanho. Variáveis em
`.env.example`; passo a passo completo (push, contas, variáveis,
tabelas, admins reais, mês piloto) em
[docs/LANCAMENTO.md](docs/LANCAMENTO.md).

Em produção o app exige `DATABASE_URL` e `SESSION_SECRET` forte
(32+ caracteres) e armazenamento persistente de comprovantes;
usuários demo nunca são aceitos fora do desenvolvimento.

## Status

Projeto em construção, desenvolvido em blocos. Bloco 0 (repositório), fundação do Bloco 1 (Next.js, Tailwind com tokens, layout mobile), Bloco 2 (modelo Prisma/PostgreSQL, regras puras e testes) e Bloco 3 (autenticação e perfis, login ligado, áreas protegidas `/painel` e `/admin`) Bloco 4 (painel do casal, transparência do mês e histórico em leitura, com demonstração fictícia em desenvolvimento) Bloco 5 (envio do comprovante Pix com upload validado e rota protegida) Bloco 6 (área do administrador: confirmar/recusar, casais do mês, cadastro e despesas) Bloco 7 (tela de lanche ilustrativa, anotação livre fora do saldo) e Bloco 8 (polimento de segurança, Vercel Blob privado e checklist de lançamento) estão prontos. Falta executar o lançamento: push, contas e mês piloto, ver docs/LANCAMENTO.md.

## Fora do MVP

Cobrança automática, lembretes por WhatsApp, vários grupos, valor variável por casal, relatórios e exportação ficam para depois da primeira entrega.
