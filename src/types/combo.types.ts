export interface Combo {
  id: string;
  name: string;
  price: number;
  description: string;
  imageUrl: string;
}

export type CreateComboDTO = Omit<Combo, "id">;
export type UpdateComboDTO = Partial<CreateComboDTO>;
