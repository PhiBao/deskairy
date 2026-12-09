// Nansen verdict summarizer. Pure, defensive. Human lines, NOT raw dumps. Honest unknown. NOT advice. NOT copy guarantee.

function num(v: unknown): number | undefined { const n = Number(v); return Number.isFinite(n) ? n : undefined; }
function asArray(x: unknown): any[] {
  if (Array.isArray(x)) return x;
  if (x && typeof x === "object") {
    const o: any = x;
    if (Array.isArray(o.data)) return o.data;
    if (Array.isArray(o.items)) return o.items;
    if (Array.isArray(o.results)) return o.results;
  }
  return [];
}
export function truncAddr(s: unknown): string | undefined {
  const v = String(s ?? "").trim(); if (!v) return undefined;
  return v.length > 12 ? `${v.slice(0, 6)}…${v.slice(-4)}` : v;
}
function pickAddr(o: any): string | undefined {
  if (!o) return undefined;
  if (typeof o === "string") return truncAddr(o);
  return truncAddr(o.address || o.wallet_address || o.funder || o.first_funder || o.from || o.address_label || o.label);
}

export interface NansenVerdict {
  tokenInfo?: { name?: string; symbol?: string; deploymentDate?: string; marketCapUsd?: number; spot?: { buyVolumeUsd?: number; sellVolumeUsd?: number; buys?: number; sells?: number; uniqueBuyers?: number; uniqueSellers?: number; totalHolders?: number } };
  topTraders: { address?: string; label?: string; boughtUsd?: number; soldUsd?: number; netUsd?: number }[];
  flows?: { smartTraderNetUsd?: number; smartTraderWalletCount?: number; whaleNetUsd?: number; topPnlNetUsd?: number; publicFigureNetUsd?: number; exchangeNetUsd?: number; freshNetUsd?: number; warnings?: string[] };
  holdersCount?: number;
  funding: { firstFunder?: string; relatedCount: number; counterpartiesCount: number };
  labelsCount: number;
  note: string;
}

export function buildNansenVerdict(input: {
  tokenInfo?: any; whoBoughtSold?: any; flows?: any; holders?: any;
  firstFunder?: any; relatedWallets?: any; counterparties?: any; labels?: any;
}): NansenVerdict {
  const ti: any = input.tokenInfo?.data ?? input.tokenInfo ?? {};
  const spot = ti.spot_metrics || {};
  const det = ti.token_details || {};
  const wbs = asArray(input.whoBoughtSold?.data ?? input.whoBoughtSold);
  const flowRow = asArray(input.flows?.data ?? input.flows)[0] || {};
  const holdersArr = asArray(input.holders?.data ?? input.holders);
  const totalHolders = num(spot.total_holders) ?? (holdersArr.length || undefined);

  return {
    tokenInfo: (ti.name || ti.symbol || spot) ? {
      name: ti.name, symbol: ti.symbol, deploymentDate: det.token_deployment_date,
      marketCapUsd: num(det.market_cap_usd),
      spot: {
        buyVolumeUsd: num(spot.buy_volume_usd), sellVolumeUsd: num(spot.sell_volume_usd),
        buys: num(spot.total_buys), sells: num(spot.total_sells),
        uniqueBuyers: num(spot.unique_buyers), uniqueSellers: num(spot.unique_sellers),
        totalHolders: num(spot.total_holders),
      },
    } : undefined,
    topTraders: wbs.slice(0, 3).map((r: any) => ({
      address: truncAddr(r.address),
      label: r.address_label || undefined,
      boughtUsd: num(r.bought_volume_usd), soldUsd: num(r.sold_volume_usd), netUsd: num(r.net_volume_usd),
    })),
    flows: (flowRow && Object.keys(flowRow).length) ? {
      smartTraderNetUsd: num(flowRow.smart_trader_net_flow_usd), smartTraderWalletCount: num(flowRow.smart_trader_wallet_count),
      whaleNetUsd: num(flowRow.whale_net_flow_usd),
      topPnlNetUsd: num(flowRow.top_pnl_net_flow_usd),
      publicFigureNetUsd: num(flowRow.public_figure_net_flow_usd),
      exchangeNetUsd: num(flowRow.exchange_net_flow_usd),
      freshNetUsd: num(flowRow.fresh_wallets_net_flow_usd),
      warnings: Array.isArray(input.flows?.warnings) ? input.flows.warnings.map(String) : undefined,
    } : undefined,
    holdersCount: totalHolders,
    funding: {
      firstFunder: pickAddr(input.firstFunder?.data ?? input.firstFunder),
      relatedCount: asArray(input.relatedWallets?.data ?? input.relatedWallets).length,
      counterpartiesCount: asArray(input.counterparties?.data ?? input.counterparties).length,
    },
    labelsCount: asArray(input.labels?.data ?? input.labels).length,
    note: "Nansen verdict lines summarise labeled onchain data. NOT advice; NOT copy-trade guarantee; NOT profit; NOT CoinGecko endorsement; honest unknown where empty/timeout; exchange_wallet_count warning preserved when present.",
  };
}
