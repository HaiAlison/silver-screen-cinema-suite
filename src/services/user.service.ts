import { apiClient, normalizePage } from "@/services/api.client";
import type { Booking } from "@/types/booking.types";
import type { PaginatedResponse } from "@/types/common.types";
import type {
  CreateUserDTO,
  UpdateUserDTO,
  User,
  UserListParams,
  UserOverview,
} from "@/types/user.types";

/**
 * Customer accounts (`/users`, admin only). Create / update / delete go through the
 * stored procedures (sp_insert_user, sp_update_user, sp_delete_user) so the database
 * validates email, phone, age and the delete rules (no open bookings, no points left).
 */
export const userService = {
  async list(params: UserListParams): Promise<PaginatedResponse<User>> {
    const page = params.offset ?? 1;
    const limit = params.limit ?? 20;
    const response = await apiClient.get<PaginatedResponse<User> | User[]>("/users", {
      ...params,
      offset: page,
      limit,
    });
    return normalizePage<User>(response, page, limit);
  },

  getOverview(id: string): Promise<UserOverview> {
    return apiClient.get<UserOverview>(`/users/${encodeURIComponent(id)}/overview`);
  },

  create(payload: CreateUserDTO): Promise<{ message: string }> {
    return apiClient.post<{ message: string }>("/users/procedure/create", payload);
  },

  update(id: string, payload: UpdateUserDTO): Promise<{ message: string }> {
    return apiClient.patch<{ message: string }>(
      `/users/procedure/${encodeURIComponent(id)}`,
      payload,
    );
  },

  remove(id: string): Promise<void> {
    return apiClient.delete(`/users/procedure/${encodeURIComponent(id)}`);
  },

  async listBookings(userId: string, page: number, limit = 5): Promise<PaginatedResponse<Booking>> {
    const response = await apiClient.get<PaginatedResponse<Booking> | Booking[]>("/bookings", {
      user_id: userId,
      offset: page,
      limit,
      sort_by: "booking_time",
      sort_dir: "DESC",
    });
    return normalizePage<Booking>(response, page, limit);
  },
};
