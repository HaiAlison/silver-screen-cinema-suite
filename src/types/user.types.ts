export type UserRole = "ADMIN" | "STAFF" | "CUSTOMER";

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  points: number;
  membershipLevel: string;
}

export type CreateUserDTO = Omit<User, "id">;
export type UpdateUserDTO = Partial<CreateUserDTO>;
