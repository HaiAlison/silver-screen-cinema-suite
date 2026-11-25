export interface Promotion {
  id: string;
  code: string;
  discountPercent: number;
  maxDiscount: number;
  startDate: string;
  endDate: string;
  minSpend: number;
}

export type CreatePromotionDTO = Omit<Promotion, "id">;
export type UpdatePromotionDTO = Partial<CreatePromotionDTO>;
