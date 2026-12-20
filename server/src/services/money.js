// R3: the server decides the money. price = package price × quantity; deposit = 30% rounded to the đồng.
export function pricing(packagePrice, quantity) {
  const price = packagePrice * quantity;
  const deposit = Math.round(price * 0.3);
  return { price, deposit, remaining: price - deposit };
}

export function paymentStatus(paid, price) {
  if (paid <= 0) return 'Chưa thanh toán';
  return paid >= price ? 'Đã thanh toán đủ' : 'Đã cọc 30%';
}

// 1260000 → "1.260.000đ"
export const vnd = (n) => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;
