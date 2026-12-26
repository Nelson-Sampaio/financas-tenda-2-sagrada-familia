# Lançamento — Finanças Tenda 2 Sagrada Família

Checklist para colocar o app no ar, na ordem. Escrito em 26/12/2026.
O app é pequeno de propósito: cerca de 20 casais, uso leve uma vez por
mês. A combinação recomendada custa **US$ 0/mês** nesse tamanho.

## Combinação recomendada

| Peça | Serviço | Por quê |
| --- | --- | --- |
| Deploy (Next.js) | **Vercel Hobby** | Importa o repo do GitHub e publica a cada push; HTTPS automático |
| Banco PostgreSQL | **Neon Free** | Não pausa por inatividade; só "dorme" e acorda na primeira consulta |
| Comprovantes | **Vercel Blob, store privada** | Já integrado no código; arquivo nunca ganha URL pública |

### Limites e custos (consultados em 26/12/2026)

- **Vercel Hobby — US$ 0.** Inclui por mês 100 GB de transferência,
  1 milhão de requisições/invocações e 4 horas de CPU ativa, muito
  acima do uso de 20 casais. Atenção à regra: Hobby é para uso
  **pessoal ou não comercial**. Grupo de igreja sem fins lucrativos,
  sem cobrar pelo app, se encaixa; se um dia o app for vendido ou
  cobrado de outros grupos, o plano certo passa a ser o **Pro,
  US$ 20/mês**. Estourar limite no Hobby não gera fatura: o recurso
  pausa até passar a janela de 30 dias.
  Fontes: https://vercel.com/storage/blob (tabela Hobby/Pro) e
  https://vercel.com/i/serverless-computing-platforms
- **Neon Free — US$ 0, sem cartão e sem prazo.** Por projeto: 1 GB de
  banco, 100 CU-horas/mês de computação e 5 GB de transferência.
  O banco desse app (20 casais, 1 pagamento por mês) usa uma fração
  disso por anos. Depois de 5 minutos parado ele dorme; a primeira
  abertura do mês pode demorar alguns segundos a mais. Se crescer, o
  plano Launch é pago por uso, sem mensalidade mínima: US$ 0,106 por
  CU-hora e US$ 0,35 por GB-mês de armazenamento.
  Fonte: https://neon.com/faqs/postgres-services-free-to-production
- **Vercel Blob no Hobby — incluído.** 1 GB de armazenamento, 10 GB de
  transferência, 10 mil operações simples e 2 mil avançadas por mês.
  Conta de padaria: 20 comprovantes/mês de ~500 KB = ~10 MB/mês, ou
  seja, o 1 GB dura anos. No Pro, armazenamento a partir de
  US$ 0,023/GB-mês. Store **privada** é obrigatória aqui: comprovante
  só é lido pela rota protegida do app, depois de conferir login e dono.
  Fonte: https://vercel.com/storage/blob
- **Por que não Supabase Free?** Ele também é US$ 0 (500 MB de banco,
  1 GB de arquivos, 5 GB de egress), mas **pausa o projeto após 1
  semana de pouca atividade** — exatamente o padrão de uso mensal
  deste app. Restaurar é manual e o grupo ficaria sem acesso até
  alguém perceber. O Pro custa a partir de US$ 25/mês.
  Fontes: https://supabase.com/pricing e
  https://supabase.com/docs/guides/platform/free-project-pausing

Limite de upload do comprovante: **4 MB** (JPG, PNG, WebP ou PDF),
para caber no limite de corpo das Vercel Functions (4,5 MB).

## Passo a passo

### 1. Publicar o código no GitHub (push)

Os commits do desenvolvimento estão locais. Para o push sair desta
máquina, adicione a chave SSH **pública** dela na sua conta GitHub:

1. GitHub → foto do perfil → **Settings** → **SSH and GPG keys** →
   **New SSH key**.
2. Título: `Muse (máquina do Nelson)` ou similar. Cole a chave pública
   (peça ao Muse para mostrar; ela fica em `~/.ssh/id_ed25519.pub`,
   fingerprint `SHA256:Xcz8vebw3zuAPH1kck12vQ2oaAB9Y3YIN4nBoG/7/Es`).
   **Nunca** cole a chave privada (`id_ed25519`, sem `.pub`) em lugar
   nenhum, nem senha ou token em chat.
3. Depois disso o Muse troca o remoto para SSH e faz o push, ou você
   mesmo roda no seu computador: `git push origin main`.

Confira em https://github.com/Nelson-Sampaio/financas-tenda-2-sagrada-familia
se os commits apareceram.

### 2. Criar as contas (você, com seu e-mail)

1. **Vercel**: crie a conta entrando com o GitHub (plano Hobby).
2. **Neon**: crie a conta e um projeto Postgres (plano Free). Copie a
   **connection string** que ele mostra; ela é a `DATABASE_URL`.
   Guarde como senha: não cole em chat nem commite.

### 3. Importar o repositório na Vercel

1. Vercel → **Add New → Project** → importe
   `financas-tenda-2-sagrada-familia`. O Next.js é detectado sozinho.
2. **Antes do primeiro deploy**, cadastre as variáveis (passo 4) e a
   store de Blob (passo 5). Se já tiver publicado, tudo bem: ajuste e
   faça **Redeploy**.

### 4. Variáveis de ambiente na Vercel

Em Project Settings → Environment Variables (Production):

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | connection string do Neon |
| `SESSION_SECRET` | segredo aleatório com 32+ caracteres (`openssl rand -base64 48`); sem ele o app falha de propósito |

As variáveis do Blob entram sozinhas no passo 5. Lista completa e
comentada em `.env.example`.

### 5. Criar a store privada de comprovantes

1. Na Vercel, abra o projeto → **Storage** → **Create Database/Store**
   → **Blob**.
2. Escolha acesso **Private** (nunca Public: comprovante é documento
   do casal) e conecte ao projeto.
3. A Vercel injeta `BLOB_STORE_ID` automaticamente. O código detecta
   e passa a salvar/ler os comprovantes no Blob privado; sem isso, em
   produção o upload falha com erro claro em vez de gravar em disco
   temporário.

### 6. Criar as tabelas no banco

Com a `DATABASE_URL` do Neon no seu `.env` local (nunca commitado):

```bash
npm install
npx prisma migrate dev --name init   # primeira vez: cria tabelas + migração
```

Isso gera a pasta `prisma/migrations/`, que deve ser commitada e
enviada (`git add`, `git commit`, `git push`). Nas próximas mudanças
de modelo, em produção roda-se `npm run db:migrate:deploy`.

> Nunca rode `npm run db:seed` em produção: ele cria casais fictícios
> de demonstração. O seed real é o do passo 7.

### 7. Criar os administradores reais

Você e o integrante que hoje controla o caixa serão os dois admins.
Com a `DATABASE_URL` de produção no ambiente:

```bash
ADMIN1_NOME="Seu nome" ADMIN1_EMAIL="seu@email" ADMIN1_SENHA="senha-forte-com-10+" \
ADMIN2_NOME="Nome dele" ADMIN2_EMAIL="email@dele" ADMIN2_SENHA="outra-senha-forte" \
npm run db:seed:admins
```

Senha demo ou com menos de 10 caracteres é recusada. A senha é
gravada só como hash e nunca é impressa.

### 8. Deploy e primeiro teste (só você)

1. Faça o deploy (push na `main` ou Redeploy na Vercel) e abra a URL.
2. Entre como admin. Cadastre **um casal de teste** (pode ser você
   mesmo com outro e-mail) em `/admin/casais/novo`.
3. Saia, entre como esse casal, envie um comprovante de teste.
4. Volte como admin, confira o comprovante, confirme e veja o saldo
   subir R$ 50,00 uma única vez. Lance uma despesa de teste e confira
   o saldo de novo. Apague a despesa de teste depois.
5. Confirme que sem login ninguém abre `/painel`, `/admin` nem o link
   do comprovante.

### 9. Cadastrar os casais de verdade

1. Como admin, cadastre cada casal com nome, e-mail de login (um por
   casal) e uma senha inicial combinada com eles.
2. Entregue a cada casal, pessoalmente ou por mensagem individual:
   link do app, e-mail de login e senha inicial. Peça para não
   compartilhar a senha com outros casais.

### 10. Mês piloto (em paralelo ao controle manual)

1. Rode **um mês inteiro em paralelo**: o controle manual atual
   continua valendo, e o app registra os mesmos pagamentos.
2. No fechamento do mês, confira **centavo a centavo**: arrecadado,
   despesa da babá e saldo do app contra o controle manual. Divergiu?
   Ache o motivo antes de abrir para o grupo.
3. Bateu certo: apresente na reunião, mostre o painel no celular de
   um casal voluntário e só então o app vira o controle oficial.
   O controle manual pode aposentar no mês seguinte.

## Depois do lançamento

- **Backup**: o Neon Free guarda 6 horas de histórico de restauração.
  Uma vez por mês, exporte os dados (Neon Console ou `pg_dump`) e
  guarde fora da nuvem. Comprovantes ficam no Blob privado.
- **Uso comercial**: se o app passar a ser cobrado de outros grupos,
  migrar a Vercel para o Pro (US$ 20/mês) antes de cobrar.
- **Recuperação de senha** ainda não existe: quem esquecer, o admin
  redefine cadastrando de novo/atualizando — trate como próximo bloco
  se virar problema.
- Lembrete do grupo: o dinheiro arrecadado é só para a babá e
  necessidades de todos; lanche é livre escolha de cada casal,
  combinado por fora, e nunca entra no saldo.
