import { BaseCrudService } from "@/services/base-crud.service";
import type { User, CreateUserDTO, UpdateUserDTO } from "@/types/user.types";

export const userService = new BaseCrudService<User, CreateUserDTO, UpdateUserDTO>("users");
