export interface CurrencyConfig {
  code: string;
  symbol: string;
  locale: string;
}

export const defaultCurrency: CurrencyConfig = {
  code: "USD",
  symbol: "$",
  locale: "en-US",
};

export function formatPrice(amount: number, currency: CurrencyConfig = defaultCurrency) {
  return new Intl.NumberFormat(currency.locale, {
    style: "currency",
    currency: currency.code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
