export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

/**
 * Single source of truth for coffee inventory status across English and French catalogs.
 * Toggle any slug here between 'in_stock', 'low_stock', and 'out_of_stock'.
 */
export const PRODUCT_STOCK_STATUS: Record<string, StockStatus> = {
  'honduras-el-izote': 'in_stock',
  'ethiopia-yirgacheffe-aricha': 'in_stock',
  'mexico-chiapas-nantic': 'in_stock',
  'honduras-la-familia-madrid': 'in_stock',
  'peru-cajamarca-fto': 'in_stock',
  'ethiopia-yirgacheffe-edido': 'in_stock',
  'guatemala-huehuetenango-fto': 'in_stock',
  'guatemala-antigua': 'in_stock',
  'colombia-huila-supremo': 'in_stock',
  'brazil-cerrado': 'in_stock',
  'kenya-nyeri-seasonal': 'out_of_stock',
  'flat-burr-grinder-gear': 'in_stock',
};

export function getProductStockStatus(slug: string): StockStatus {
  return PRODUCT_STOCK_STATUS[slug] ?? 'in_stock';
}
