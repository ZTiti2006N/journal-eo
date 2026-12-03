export const POPULAR_TRADE_SYMBOLS = [
  'XAUUSD',
  'EURUSD',
  'GBPUSD',
  'USDJPY',
  'AUDUSD',
  'USDCAD',
  'NZDUSD',
  'BTCUSD',
  'ETHUSD',
  'US30',
  'NAS100',
  'GER40',
  'USOIL',
] as const;

export function normalizeTradeSymbol(symbol: string): string {
  return symbol.replace(/\s+/g, '').toUpperCase();
}
