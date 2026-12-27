/**
 * Ícones do app: Phosphor duotone (escolha do Nelson em 27/12/2026,
 * depois de comparar com Lucide). Import pelo subpath /dist/ssr,
 * recomendado pelo pacote para Server Components e SSR; funciona
 * também nos Client Components. Só os ícones usados são importados
 * (tree-shaking). Padrão: duotone, decorativo (aria-hidden), cor
 * herdada do contexto (currentColor) — verde #125947 principal,
 * âmbar #D9942E de destaque, muted inativo, branco sobre verde/âmbar.
 */
import {
  ArrowLeftIcon,
  BabyIcon,
  BasketIcon,
  BellIcon,
  BreadIcon,
  CakeIcon,
  CalendarBlankIcon,
  CameraIcon,
  CarrotIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ChartBarIcon,
  CheckCircleIcon,
  CheckIcon,
  CircleDashedIcon,
  ClockCounterClockwiseIcon,
  CoffeeIcon,
  EnvelopeSimpleIcon,
  CopyIcon,
  FileArrowUpIcon,
  FirstAidKitIcon,
  HamburgerIcon,
  GearIcon,
  HandCoinsIcon,
  HandHeartIcon,
  HeartIcon,
  HourglassIcon,
  HouseIcon,
  InfoIcon,
  KeyIcon,
  LeafIcon,
  ListChecksIcon,
  LockKeyIcon,
  MagnifyingGlassIcon,
  OrangeSliceIcon,
  PaperPlaneTiltIcon,
  PencilSimpleIcon,
  PiggyBankIcon,
  PixLogoIcon,
  PlusCircleIcon,
  PlusIcon,
  QuestionIcon,
  ReceiptIcon,
  SealCheckIcon,
  SignOutIcon,
  TrashIcon,
  TrendUpIcon,
  UploadSimpleIcon,
  UserCheckIcon,
  UserCircleIcon,
  UserMinusIcon,
  UserPlusIcon,
  UsersIcon,
  WarningIcon,
  XCircleIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react/dist/lib/types";
import type { StatusPagamento } from "@/lib/regras";

export interface IconeProps {
  /** Tamanho em px: menu 24, ações/categorias 26–28, inline 18–20. */
  tamanho?: number;
  className?: string;
}

function duotone(IconePhosphor: Icon) {
  return function IconeDuotone({ tamanho = 24, className }: IconeProps) {
    return (
      <IconePhosphor
        size={tamanho}
        weight="duotone"
        aria-hidden
        focusable={false}
        className={className}
      />
    );
  };
}

export const IconeInicio = duotone(HouseIcon);
export const IconeHistorico = duotone(ClockCounterClockwiseIcon);
export const IconeTransparencia = duotone(ChartBarIcon);
export const IconePerfil = duotone(UserCircleIcon);
export const IconeCasais = duotone(UsersIcon);
export const IconeDespesas = duotone(ReceiptIcon);
export const IconeConfirmar = duotone(CheckCircleIcon);
export const IconePix = duotone(PixLogoIcon);
export const IconeCesta = duotone(BasketIcon);
export const IconeSino = duotone(BellIcon);
export const IconeAjuda = duotone(QuestionIcon);
export const IconeVoltar = duotone(ArrowLeftIcon);
export const IconeAnterior = duotone(CaretLeftIcon);
export const IconeProximo = duotone(CaretRightIcon);
export const IconeAvancar = duotone(CaretRightIcon);
export const IconeBuscar = duotone(MagnifyingGlassIcon);
export const IconeAdicionar = duotone(PlusIcon);
export const IconeAdicionarCirculo = duotone(PlusCircleIcon);
export const IconeCadastrarCasal = duotone(UserPlusIcon);
export const IconeRemoverCasal = duotone(UserMinusIcon);
export const IconeReativarCasal = duotone(UserCheckIcon);
export const IconeExcluir = duotone(TrashIcon);
export const IconeEditar = duotone(PencilSimpleIcon);
export const IconeEnviar = duotone(PaperPlaneTiltIcon);
export const IconeUpload = duotone(UploadSimpleIcon);
export const IconeArquivo = duotone(FileArrowUpIcon);
export const IconeFoto = duotone(CameraIcon);
export const IconeSenha = duotone(KeyIcon);
export const IconeCadeado = duotone(LockKeyIcon);
export const IconeEmail = duotone(EnvelopeSimpleIcon);
export const IconeSair = duotone(SignOutIcon);
export const IconeCoracao = duotone(HeartIcon);
export const IconeCuidar = duotone(HandHeartIcon);
export const IconeInfo = duotone(InfoIcon);
export const IconeAlerta = duotone(WarningIcon);
export const IconeAlergia = duotone(FirstAidKitIcon);
export const IconeCalendario = duotone(CalendarBlankIcon);
export const IconeArrecadado = duotone(HandCoinsIcon);
export const IconeSaldo = duotone(PiggyBankIcon);
export const IconeTendencia = duotone(TrendUpIcon);
export const IconeBaba = duotone(BabyIcon);
export const IconeLista = duotone(ListChecksIcon);
export const IconeCheck = duotone(CheckIcon);
export const IconeSelo = duotone(SealCheckIcon);
export const IconeConfiguracoes = duotone(GearIcon);
export const IconeCopiar = duotone(CopyIcon);
export const IconeFechar = duotone(XIcon);

/** Status de pagamento: forma + cor, sem depender só da cor. */
const ICONE_STATUS: Record<StatusPagamento, ReturnType<typeof duotone>> = {
  CONFIRMADO: duotone(CheckCircleIcon),
  AGUARDANDO: duotone(HourglassIcon),
  PENDENTE: duotone(CircleDashedIcon),
  RECUSADO: duotone(XCircleIcon),
};

export function IconeStatus({
  status,
  tamanho = 18,
  className,
}: IconeProps & { status: StatusPagamento }) {
  const Icone = ICONE_STATUS[status];
  return <Icone tamanho={tamanho} className={className} />;
}

/** Categorias do lanche da reunião. */
const ICONE_CATEGORIA: Record<string, ReturnType<typeof duotone>> = {
  Salgados: duotone(HamburgerIcon),
  Doces: duotone(CakeIcon),
  Frutas: duotone(OrangeSliceIcon),
  Bebidas: duotone(CoffeeIcon),
  Pães: duotone(BreadIcon),
  Saudável: duotone(CarrotIcon),
};

export function IconeCategoriaLanche({
  categoria,
  tamanho = 28,
  className,
}: IconeProps & { categoria: string }) {
  const Icone = ICONE_CATEGORIA[categoria] ?? IconeCesta;
  return <Icone tamanho={tamanho} className={className} />;
}

export const IconeSaudavel = duotone(LeafIcon);
