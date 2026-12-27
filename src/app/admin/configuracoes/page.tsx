import { FeedbackAdmin } from "@/components/admin-ui";
import { AvisoDemonstracao, CabecalhoTela } from "@/components/painel-ui";
import { salvarContaAction } from "@/app/admin/actions";
import { exigirSessao } from "@/lib/auth-server";
import { demoDevAtivo } from "@/lib/auth-server";
import { carregarContaRecebedora } from "@/lib/conta-server";
import { ROTULO_TIPO_CHAVE, type TipoChavePix } from "@/lib/conta-recebedora";

const campo =
  "min-h-12 w-full rounded-lg border border-line bg-surface px-3 text-ink focus-visible:outline-2 focus-visible:outline-accent";
const rotulo = "block text-sm font-bold text-ink";

/** Configurações do admin: conta que recebe os depósitos Pix. */
export default async function AdminConfiguracoesPage({
  searchParams,
}: {
  searchParams: Promise<{ msg?: string; erro?: string }>;
}) {
  await exigirSessao("/admin/configuracoes");
  const [conta, params] = await Promise.all([
    carregarContaRecebedora(),
    searchParams,
  ]);

  return (
    <main className="space-y-6">
      <CabecalhoTela titulo="Conta recebedora" />
      <FeedbackAdmin msg={params.msg} erro={params.erro} />
      {!process.env.DATABASE_URL && demoDevAtivo() ? (
        <AvisoDemonstracao />
      ) : null}

      <form action={salvarContaAction} className="space-y-4">
        <div>
          <label htmlFor="tipoChave" className={rotulo}>
            Tipo da chave Pix
          </label>
          <select
            id="tipoChave"
            name="tipoChave"
            defaultValue={conta?.tipoChave ?? "EMAIL"}
            className={`${campo} mt-1`}
          >
            {(Object.keys(ROTULO_TIPO_CHAVE) as TipoChavePix[]).map(
              (tipo) => (
                <option key={tipo} value={tipo}>
                  {ROTULO_TIPO_CHAVE[tipo]}
                </option>
              ),
            )}
          </select>
        </div>
        <div>
          <label htmlFor="chavePix" className={rotulo}>
            Chave Pix
          </label>
          <input
            id="chavePix"
            name="chavePix"
            required
            defaultValue={conta?.chavePix ?? ""}
            autoComplete="off"
            className={`${campo} mt-1`}
          />
        </div>
        <div>
          <label htmlFor="nomeRecebedor" className={rotulo}>
            Nome do recebedor
          </label>
          <input
            id="nomeRecebedor"
            name="nomeRecebedor"
            required
            defaultValue={conta?.nomeRecebedor ?? ""}
            autoComplete="off"
            className={`${campo} mt-1`}
          />
        </div>
        <div>
          <label htmlFor="banco" className={rotulo}>
            Banco
          </label>
          <input
            id="banco"
            name="banco"
            required
            defaultValue={conta?.banco ?? ""}
            autoComplete="off"
            className={`${campo} mt-1`}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="agencia" className={rotulo}>
              Agência <span className="font-normal text-muted">(opcional)</span>
            </label>
            <input
              id="agencia"
              name="agencia"
              defaultValue={conta?.agencia ?? ""}
              autoComplete="off"
              className={`${campo} mt-1`}
            />
          </div>
          <div>
            <label htmlFor="conta" className={rotulo}>
              Conta <span className="font-normal text-muted">(opcional)</span>
            </label>
            <input
              id="conta"
              name="conta"
              defaultValue={conta?.conta ?? ""}
              autoComplete="off"
              className={`${campo} mt-1`}
            />
          </div>
        </div>
        <button
          type="submit"
          className="min-h-12 w-full rounded-lg bg-primary px-4 font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Salvar conta recebedora
        </button>
      </form>
    </main>
  );
}
