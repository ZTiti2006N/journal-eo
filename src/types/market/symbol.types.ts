export type SymbolCategory = 'Forex' | 'Commodity' | 'Crypto' | 'Index' | 'Stock';

export interface MarketSymbol {
  name: string;
  description: string;
  category: SymbolCategory;
  exchange?: string;
  source?: string;
}
