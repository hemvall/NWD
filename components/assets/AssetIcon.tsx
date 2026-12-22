import { Bitcoin, Building2, CircleDollarSign, Coins, House, Landmark, Layers3, PiggyBank, TrendingUp } from 'lucide-react'
import { assetIdentity, type AssetIdentity } from '@/lib/asset-identity'
import type { AssetCategory } from '@/lib/types'
import type { ReactNode } from 'react'

type Props = {
  name: string
  symbol?: string | null
  category: AssetCategory
}

type Badge = { background: string; color: string; glyph: ReactNode }

const glyph = (text: string, style = 'text-[17px] font-bold tracking-tight') =>
  <span className={style}>{text}</span>

// Small, self-contained monograms and currency marks. No external logo
// services or image requests, so these also work in the installed PWA.
const BADGES: Record<AssetIdentity, Badge> = {
  btc: {background:'linear-gradient(150deg,#ffb348,#f7931a 56%,#d86f09)',color:'#fff',glyph:<Bitcoin size={23} strokeWidth={2.5} className="rotate-[12deg]"/>},
  sol: {background:'linear-gradient(150deg,#24232d,#08090c)',color:'#fff',glyph:
    <span className="flex flex-col gap-[3px] w-[21px]">
      <span className="block h-[5px] rounded-[1px] -skew-x-[28deg] bg-gradient-to-r from-[#9945ff] to-[#14f195]"/>
      <span className="block h-[5px] rounded-[1px] skew-x-[28deg] bg-gradient-to-r from-[#9945ff] to-[#14f195]"/>
      <span className="block h-[5px] rounded-[1px] -skew-x-[28deg] bg-gradient-to-r from-[#9945ff] to-[#14f195]"/>
    </span>},
  eth: {background:'linear-gradient(145deg,#8b9cfb,#5266d3)',color:'#fff',glyph:
    <span className="relative w-[16px] h-[25px]">
      <span className="absolute inset-0 bg-white/95" style={{clipPath:'polygon(50% 0, 100% 58%, 50% 74%, 0 58%)'}}/>
      <span className="absolute inset-0 bg-white/75" style={{clipPath:'polygon(0 65%, 50% 81%, 100% 65%, 50% 100%)'}}/>
      <span className="absolute inset-0 bg-[#303f9b]/35" style={{clipPath:'polygon(50% 0, 100% 58%, 50% 74%)'}}/>
    </span>},
  usd: {background:'linear-gradient(150deg,#55a985,#19764f)',color:'#fff',glyph:glyph('$','text-[25px] leading-none font-semibold')},
  eur: {background:'linear-gradient(150deg,#758bdf,#3652a7)',color:'#fff',glyph:glyph('€','text-[22px] leading-none font-semibold')},
  usdc: {background:'linear-gradient(145deg,#559bea,#2775ca)',color:'#fff',glyph:<CircleDollarSign size={25} strokeWidth={2}/>},
  usdt: {background:'linear-gradient(145deg,#52c6a9,#269984)',color:'#fff',glyph:glyph('₮','text-[24px] leading-none font-bold')},
  xrp: {background:'#252433',color:'#f9fafb',glyph:glyph('X','text-[21px] leading-none font-medium')},
  ada: {background:'#2252aa',color:'#f9fafb',glyph:glyph('ADA','text-[10px] font-bold tracking-tight')},
  avax: {background:'#eb4149',color:'#fff',glyph:glyph('A','text-[23px] leading-none font-bold')},
  doge: {background:'#c5a54e',color:'#fff',glyph:glyph('Ð','text-[25px] leading-none font-bold')},
  revolut: {background:'linear-gradient(145deg,#f9fafb,#cbd0d9)',color:'#14151a',glyph:glyph('R','text-[26px] font-black italic leading-none tracking-[-0.09em] -translate-x-[1px]')},
  n26: {background:'#173e3c',color:'#fff',glyph:glyph('N26','text-[11px] font-semibold')},
  boursobank: {background:'#33338e',color:'#fff',glyph:glyph('B','text-[20px] font-black')},
  'trade-republic': {background:'#e7e8eb',color:'#18191c',glyph:glyph('TR','text-[13px] font-bold tracking-tight')},
  nvidia: {background:'#182b17',color:'#b0df78',glyph:glyph('NV','text-[13px] font-black tracking-tight')},
  google: {background:'#f1f3f6',color:'#4285f4',glyph:glyph('G','text-[23px] font-bold')},
  apple: {background:'linear-gradient(145deg,#6b7079,#24272c)',color:'#fff',glyph:glyph('A')},
  microsoft: {background:'#f1f3f6',color:'#18191c',glyph:
    <span className="grid grid-cols-2 gap-[2px] w-[20px] h-[20px]">
      <span className="bg-[#f25022]"/><span className="bg-[#7fba00]"/>
      <span className="bg-[#00a4ef]"/><span className="bg-[#ffb900]"/>
    </span>},
  amazon: {background:'#252f3d',color:'#ffb03a',glyph:glyph('a','text-[25px] leading-none font-black')},
  bnp: {background:'#1c8462',color:'#fff',glyph:glyph('BNP','text-[10px] font-bold')},
}

const fallback = {
  cash: Landmark, crypto: Coins, stocks: TrendingUp, real_estate: House,
  retirement: PiggyBank, collection: Layers3, other: Building2,
}

export default function AssetIcon(props: Props) {
  const identity = assetIdentity(props)
  const badge = identity && BADGES[identity]
  const Icon = fallback[props.category]
  return (
    <span aria-hidden="true"
      className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[13px] border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_3px_9px_rgba(0,0,0,0.18)]"
      style={badge ? {background:badge.background,color:badge.color} : {background:'rgba(255,255,255,0.06)',color:'rgba(255,255,255,0.68)'}}>
      {badge ? badge.glyph : <Icon size={19} strokeWidth={1.8}/>}
    </span>
  )
}
