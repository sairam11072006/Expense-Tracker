// Currency utility functions

// Get currency symbol from localStorage
function getCurrency() {
    return localStorage.getItem('currency') || '$';
}

// Format amount with currency symbol
function formatCurrency(amount) {
    const currency = getCurrency();
    const formattedAmount = parseFloat(amount || 0).toFixed(2);
    return `${currency}${formattedAmount}`;
}

// Format currency for display (with negative sign if needed)
function formatCurrencyDisplay(amount, isNegative = false) {
    const currency = getCurrency();
    const formattedAmount = parseFloat(amount || 0).toFixed(2);
    const sign = isNegative ? '-' : '';
    return `${sign}${currency}${formattedAmount}`;
}
