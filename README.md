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
- Prisma e PostgreSQL (próximos blocos)
- Autenticação segura e upload de comprovante validado no servidor (próximos blocos)
- Testes na regra de negócio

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
```

## Status

Projeto em construção, desenvolvido em blocos. Bloco 0 (repositório) e o início do Bloco 1 (fundação: Next.js, Tailwind com tokens, layout mobile e tela de login estática) estão prontos. A autenticação real, o modelo de dados e as regras testadas entram nos próximos blocos.

## Fora do MVP

Cobrança automática, lembretes por WhatsApp, vários grupos, valor variável por casal, relatórios e exportação ficam para depois da primeira entrega.
