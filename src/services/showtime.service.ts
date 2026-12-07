import { BaseCrudService } from "@/services/base-crud.service";
import type { FilterParams, PaginatedResponse } from "@/types/common.types";
import type {
  Showtime,
  ShowtimeApiRecord,
  CreateShowtimeDTO,
  UpdateShowtimeDTO,
} from "@/types/showtime.types";

function toShowtime(record: ShowtimeApiRecord | Showtime): Showtime {
  return { ...record, id: record.showtime_id ?? (record as Showtime).id };
}

class ShowtimeService extends BaseCrudService<Showtime, CreateShowtimeDTO, UpdateShowtimeDTO> {
  constructor() {
    super("showtimes");
  }

  override async getAll(params?: FilterParams): Promise<PaginatedResponse<Showtime>> {
    const page = await super.getAll(params);
    return { ...page, results: page.results.map(toShowtime) };
  }

  override async getById(id: string): Promise<Showtime> {
    return toShowtime(await super.getById(id));
  }

  override async create(payload: CreateShowtimeDTO): Promise<Showtime> {
    return toShowtime(await super.create(payload));
  }

  override async update(id: string, payload: UpdateShowtimeDTO): Promise<Showtime> {
    return toShowtime(await super.update(id, payload));
  }
}

export const showtimeService = new ShowtimeService();
