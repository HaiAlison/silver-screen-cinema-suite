export type RoomType = "2D" | "3D" | "IMAX";

export interface Room {
  id: string;
  cinemaId: string;
  name: string;
  totalSeats: number;
  roomType: RoomType;
}

export interface SeatType {
  id: string;
  name: string;
  surcharge: number;
}

export interface Seat {
  id: string;
  roomId: string;
  seatRow: string;
  seatNumber: number;
  seatTypeId: string;
  seatType: SeatType;
}

export type CreateRoomDTO = Omit<Room, "id">;
export type UpdateRoomDTO = Partial<CreateRoomDTO>;
