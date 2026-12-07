/**
 * Customer / account contracts for the NestJS `/users` API (admin only).
 * Field names mirror the API; money values come back as decimal strings.
 */

export type UserRole = "customer" | "staff" | "admin";
export type MembershipTier = "standard" | "vip" | "vvip";

/** `GET /users` item: account + membership card + paid-booking stats. */
export interface User {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  dob: string | null;
  province: string;
  sex: boolean | null;
  avatar: string | null;
  role: UserRole;
  is_active: boolean;
  last_login: string | null;
  created_at: string;
  updated_at: string | null;
  membership_id: string | null;
  member_code: string | null;
  tier: MembershipTier | null;
  cgv_points: number;
  total_points_earned: number;
  tier_expiry_date: string | null;
  confirmed_bookings: number;
  total_spent: string;
  last_booking_at: string | null;
}

export interface UserListParams {
  offset?: number;
  limit?: number;
  search_string?: string;
  role?: UserRole;
  is_active?: boolean;
  tier?: MembershipTier;
  province?: string;
  sort_by?: "name" | "created_at" | "cgv_points" | "total_spent" | "last_booking_at";
  sort_dir?: "ASC" | "DESC";
}

export interface Membership {
  id: string;
  member_code: string;
  tier: MembershipTier;
  cgv_points: number;
  total_points_earned: number;
  tier_expiry_date: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PointTransaction {
  id: string;
  type: "earn" | "redeem" | "bonus" | "expire" | (string & {});
  points: number;
  balance_after: number;
  reference_id: string | null;
  note: string | null;
  expire_at: string | null;
  created_at: string;
}

/** `GET /users/:id/overview`. */
export interface UserOverview extends Omit<
  User,
  | "membership_id"
  | "member_code"
  | "tier"
  | "cgv_points"
  | "total_points_earned"
  | "tier_expiry_date"
  | "confirmed_bookings"
  | "total_spent"
  | "last_booking_at"
> {
  membership: Membership | null;
  stats: {
    total_bookings: number;
    confirmed_bookings: number;
    total_spent: string;
    last_booking_at: string | null;
    by_status: Record<string, { count: number; amount: string; last_at: string | null }>;
  };
  /** % voucher from fn_calculate_user_loyalty_voucher; null when the function failed. */
  loyalty_voucher_percent: number | null;
  point_transactions: PointTransaction[];
}

/** `POST /users/procedure/create` (sp_insert_user). */
export interface CreateUserDTO {
  code: string;
  name: string;
  email: string;
  phone: string;
  dob?: string;
  province: string;
  password: string;
  role?: UserRole;
}

/** `PATCH /users/procedure/:id` (sp_update_user). */
export interface UpdateUserDTO {
  name?: string;
  phone?: string;
  province?: string;
  is_active?: boolean;
}
