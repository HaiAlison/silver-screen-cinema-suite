import { BaseCrudService } from "@/services/base-crud.service";
import type { Room, CreateRoomDTO, UpdateRoomDTO } from "@/types/room.types";

export const roomService = new BaseCrudService<Room, CreateRoomDTO, UpdateRoomDTO>("rooms");
