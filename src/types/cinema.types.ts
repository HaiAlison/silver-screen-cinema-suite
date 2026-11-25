export interface Cinema {
  id: string;
  name: string;
  address: string;
  city: string;
}

export type CreateCinemaDTO = Omit<Cinema, "id">;
export type UpdateCinemaDTO = Partial<CreateCinemaDTO>;
