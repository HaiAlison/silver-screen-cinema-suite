/** Room formats accepted by the API (`room.room_type`). */
export type RoomType = "standard" | "imax" | "4dx";

export interface Room {
  id: string;
  cinema_id: string;
  cinema_name: string;
  name: string;
  total_seats: number;
  room_type: RoomType;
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

/** `POST /rooms`: the seat count follows from the seats added later. */
export type CreateRoomDTO = Pick<Room, "name" | "cinema_id" | "room_type">;
export type UpdateRoomDTO = Partial<CreateRoomDTO>;
