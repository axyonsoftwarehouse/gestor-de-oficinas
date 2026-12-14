import { DiscountType, Prisma } from '@prisma/client';
import { getDb } from '../db/prisma';
import { BadRequestError } from '../http/errors';

export interface LineAmountInput {
  quantity: number;
  unitPrice: number;
  discountType?: DiscountType | null;
  discountValue: number;
  taxIds?: string[];
}

function round2(value: Prisma.Decimal): Prisma.Decimal {
  return value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}

/** Cálculo central de valores de linha (base, desconto, impostos e total). */
export async function calculateLine(input: LineAmountInput) {
  const quantity = new Prisma.Decimal(input.quantity);
  const unitPrice = new Prisma.Decimal(input.unitPrice);
  const gross = round2(quantity.mul(unitPrice));

  const discountValue = new Prisma.Decimal(input.discountValue);
  if (input.discountType === 'PERCENT' && discountValue.gt(100)) {
    throw new BadRequestError('Desconto percentual não pode exceder 100%');
  }
  const discount =
    input.discountType === 'PERCENT'
      ? round2(gross.mul(discountValue).div(100))
      : input.discountType === 'AMOUNT'
        ? round2(discountValue)
        : new Prisma.Decimal(0);

  const base = round2(gross.minus(discount));
  if (base.lt(0)) {
    throw new BadRequestError('Desconto não pode ser maior que o valor da linha');
  }

  const taxes = input.taxIds?.length
    ? await getDb().tax.findMany({
        where: { id: { in: input.taxIds }, isActive: true },
      })
    : [];

  let taxAmount = new Prisma.Decimal(0);
  const taxRows = taxes.map((tax) => {
    const rate = new Prisma.Decimal(tax.rate);
    const amount = round2(tax.type === 'PERCENT' ? base.mul(rate).div(100) : rate);
    taxAmount = taxAmount.plus(amount);
    return { taxId: tax.id, rate, base, amount };
  });

  taxAmount = round2(taxAmount);

  return {
    quantity,
    unitPrice,
    discountValue,
    base,
    taxAmount,
    total: round2(base.plus(taxAmount)),
    taxRows,
  };
}
