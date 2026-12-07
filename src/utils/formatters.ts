export function formatCurrency(
  val: number,
  currency: 'USD' | 'KRW',
  targetCurrency: 'USD' | 'KRW' = 'USD',
  krwUsdRate: number = 1331.18
): string {
  if (currency === targetCurrency) {
    if (currency === 'KRW') {
      return `₩${Math.round(val).toLocaleString()}`;
    }
    return `$${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  // Convert
  if (currency === 'KRW' && targetCurrency === 'USD') {
    const inUsd = val / krwUsdRate;
    return `$${inUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  if (currency === 'USD' && targetCurrency === 'KRW') {
    const inKrw = val * krwUsdRate;
    return `₩${Math.round(inKrw).toLocaleString()}`;
  }

  return `$${val.toFixed(2)}`;
}

export function formatLargeNumber(valInBillions: number, targetCurrency: 'USD' | 'KRW' = 'USD', krwUsdRate: number = 1331.18): string {
  if (targetCurrency === 'KRW') {
    const inTrillionWon = (valInBillions * krwUsdRate) / 1000;
    return `₩${inTrillionWon.toFixed(1)}T`;
  }
  if (valInBillions >= 1000) {
    return `$${(valInBillions / 1000).toFixed(2)}T`;
  }
  return `$${valInBillions.toFixed(1)}B`;
}

export function formatPercent(val: number): string {
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

export function formatVolume(val: number): string {
  if (val >= 1000000) {
    return `${(val / 1000000).toFixed(1)}M`;
  }
  if (val >= 1000) {
    return `${(val / 1000).toFixed(0)}K`;
  }
  return val.toString();
}
