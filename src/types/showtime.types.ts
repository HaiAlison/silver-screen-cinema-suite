export interface Showtime {
  id: string;
  movieId: string;
  roomId: string;
  startTime: string;
  endTime: string;
  price: number;
  formatId: string;
}

export type CreateShowtimeDTO = Omit<Showtime, "id">;
export type UpdateShowtimeDTO = Partial<CreateShowtimeDTO>;
