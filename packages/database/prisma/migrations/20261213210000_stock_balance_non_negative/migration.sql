-- Garante no banco que o saldo de estoque nunca fique negativo.
ALTER TABLE "stock_balances"
  ADD CONSTRAINT "stock_balances_quantity_non_negative"
  CHECK ("quantity" >= 0);
