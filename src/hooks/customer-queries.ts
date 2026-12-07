import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { cinemaQueryKeys } from "@/hooks/cinema-queries";
import { userService } from "@/services/user.service";
import type { CreateUserDTO, UpdateUserDTO, UserListParams } from "@/types/user.types";

export const customerKeys = {
  all: [...cinemaQueryKeys.entities("users")] as const,
  list: (params: UserListParams) => [...customerKeys.all, "list", params] as const,
  overview: (id: string) => [...customerKeys.all, "overview", id] as const,
  bookings: (id: string, page: number) => [...customerKeys.all, "bookings", id, page] as const,
};

export function useCustomers(params: UserListParams) {
  return useQuery({
    queryKey: customerKeys.list(params),
    queryFn: () => userService.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCustomerOverview(id: string | null) {
  return useQuery({
    queryKey: customerKeys.overview(id ?? ""),
    queryFn: () => userService.getOverview(id as string),
    enabled: Boolean(id),
  });
}

export function useCustomerBookings(id: string | null, page: number) {
  return useQuery({
    queryKey: customerKeys.bookings(id ?? "", page),
    queryFn: () => userService.listBookings(id as string, page),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });
}

export function useCustomerMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: customerKeys.all });
  const onError = (error: Error) => toast.error(error.message);

  return {
    create: useMutation({
      mutationFn: (payload: CreateUserDTO) => userService.create(payload),
      onSuccess: () => {
        toast.success("Đã tạo tài khoản.");
        void invalidate();
      },
      onError,
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: UpdateUserDTO }) =>
        userService.update(id, payload),
      onSuccess: () => {
        toast.success("Đã cập nhật tài khoản.");
        void invalidate();
      },
      onError,
    }),
    remove: useMutation({
      mutationFn: (id: string) => userService.remove(id),
      onSuccess: () => {
        toast.success("Đã xóa tài khoản.");
        void invalidate();
      },
      onError,
    }),
  };
}
