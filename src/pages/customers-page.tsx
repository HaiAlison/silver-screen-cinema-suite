import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Crown, Loader2, Pencil, Plus, Search, Trash2, UserRound, X } from "lucide-react";

import { AsyncDataView } from "@/components/common/async-data-view";
import { CinemaShell } from "@/components/layout/cinema-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  useCustomerBookings,
  useCustomerMutations,
  useCustomerOverview,
  useCustomers,
} from "@/hooks/customer-queries";
import { cn } from "@/lib/utils";
import { StatusBadge, formatCurrency, formatDateTime } from "@/pages/dashboard-page";
import type {
  CreateUserDTO,
  MembershipTier,
  UpdateUserDTO,
  User,
  UserListParams,
  UserOverview,
  UserRole,
} from "@/types/user.types";

const PAGE_SIZE = 20;

const tierStyle: Record<MembershipTier, string> = {
  standard: "border-border bg-muted text-muted-foreground",
  vip: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  vvip: "border-fuchsia-500/40 bg-fuchsia-500/10 text-fuchsia-400",
};

const sortOptions: Array<{ value: string; label: string }> = [
  { value: "created_at:DESC", label: "Newest accounts" },
  { value: "total_spent:DESC", label: "Top spenders" },
  { value: "cgv_points:DESC", label: "Most points" },
  { value: "last_booking_at:DESC", label: "Recently booked" },
  { value: "name:ASC", label: "Name A–Z" },
];

function money(value: string | number | null | undefined): string {
  return formatCurrency(Number(value ?? 0));
}

function dateOnly(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? value
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "short" }).format(parsed);
}

export function TierBadge({ tier }: { tier: MembershipTier | null }) {
  if (!tier) return <span className="text-xs text-muted-foreground">No card</span>;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold uppercase",
        tierStyle[tier],
      )}
    >
      {tier !== "standard" && <Crown className="size-3" />}
      {tier}
    </span>
  );
}

function ActiveBadge({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-xs font-medium",
        active
          ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
          : "border-border bg-muted text-muted-foreground",
      )}
    >
      {active ? "Active" : "Inactive"}
    </span>
  );
}

export function CustomersPage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"all" | UserRole>("customer");
  const [tier, setTier] = useState<"all" | MembershipTier>("all");
  const [active, setActive] = useState<"all" | "true" | "false">("all");
  const [province, setProvince] = useState("");
  const [sort, setSort] = useState("created_at:DESC");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formState, setFormState] = useState<
    | { mode: "create" }
    | {
        mode: "edit";
        user: Pick<User, "id" | "name" | "phone" | "province" | "is_active" | "email">;
      }
    | null
  >(null);

  // Debounce the search box so every keystroke does not hit the API.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const params = useMemo<UserListParams>(() => {
    const [sortBy, sortDir] = sort.split(":") as [
      NonNullable<UserListParams["sort_by"]>,
      "ASC" | "DESC",
    ];
    return {
      offset: page,
      limit: PAGE_SIZE,
      sort_by: sortBy,
      sort_dir: sortDir,
      ...(search ? { search_string: search } : {}),
      ...(role !== "all" ? { role } : {}),
      ...(tier !== "all" ? { tier } : {}),
      ...(active !== "all" ? { is_active: active === "true" } : {}),
      ...(province.trim() ? { province: province.trim() } : {}),
    };
  }, [page, search, role, tier, active, province, sort]);

  const query = useCustomers(params);

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("customer");
    setTier("all");
    setActive("all");
    setProvince("");
    setSort("created_at:DESC");
    setPage(1);
  };

  const withReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  return (
    <CinemaShell title="Customers" eyebrow="MEMBERS">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <p className="max-w-xl text-sm text-muted-foreground">
          Customer accounts, membership cards, loyalty points and spending. Changes run through the
          database procedures, so email, phone, age and delete rules are enforced there.
        </p>
        <Button onClick={() => setFormState({ mode: "create" })}>
          <Plus className="mr-2 size-4" /> New customer
        </Button>
      </div>

      <div className="mb-4 grid gap-3 border-y border-border py-4 sm:grid-cols-2 xl:grid-cols-6">
        <div className="relative xl:col-span-2">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Name, email, phone or code"
            aria-label="Search customers"
          />
        </div>
        <Select value={role} onValueChange={withReset((v: string) => setRole(v as typeof role))}>
          <SelectTrigger aria-label="Filter by role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            <SelectItem value="customer">Customers</SelectItem>
            <SelectItem value="staff">Staff</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
        <Select value={tier} onValueChange={withReset((v: string) => setTier(v as typeof tier))}>
          <SelectTrigger aria-label="Filter by membership tier">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tiers</SelectItem>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="vip">VIP</SelectItem>
            <SelectItem value="vvip">VVIP</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={active}
          onValueChange={withReset((v: string) => setActive(v as typeof active))}
        >
          <SelectTrigger aria-label="Filter by account status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any status</SelectItem>
            <SelectItem value="true">Active</SelectItem>
            <SelectItem value="false">Inactive</SelectItem>
          </SelectContent>
        </Select>
        <Input
          value={province}
          onChange={(event) => withReset(setProvince)(event.target.value)}
          placeholder="Province"
          aria-label="Filter by province"
        />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {query.data ? `${query.data.totalItems} accounts` : ""}
        </p>
        <div className="flex items-center gap-2">
          <Select value={sort} onValueChange={withReset(setSort)}>
            <SelectTrigger className="h-8 w-44 text-xs" aria-label="Sort customers">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sortOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" onClick={resetFilters}>
            <X className="mr-2 size-3.5" /> Clear filters
          </Button>
        </div>
      </div>

      <AsyncDataView
        data={query.data?.results}
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => void query.refetch()}
        emptyTitle="No customers found"
        emptyDescription="Accounts matching these filters will appear here."
      >
        {(rows) => (
          <div className="overflow-x-auto border-b border-border">
            <table className="w-full min-w-[1040px] text-left">
              <thead>
                <tr className="border-y border-border text-xs uppercase text-muted-foreground">
                  <th className="py-3 font-medium">Customer</th>
                  <th className="py-3 font-medium">Contact</th>
                  <th className="py-3 font-medium">Membership</th>
                  <th className="py-3 text-right font-medium">Points</th>
                  <th className="py-3 text-right font-medium">Paid bookings</th>
                  <th className="py-3 text-right font-medium">Total spent</th>
                  <th className="py-3 font-medium">Last booking</th>
                  <th className="py-3 text-center font-medium">Status</th>
                  <th className="py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((user) => (
                  <tr key={user.id} className="border-b border-border last:border-0">
                    <td className="py-4 text-sm">
                      <p className="font-medium">{user.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                        {user.code}
                        {user.role !== "customer" ? ` · ${user.role}` : ""}
                      </p>
                    </td>
                    <td className="py-4 text-sm">
                      <p>{user.email}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {user.phone} · {user.province}
                      </p>
                    </td>
                    <td className="py-4 text-sm">
                      <TierBadge tier={user.tier} />
                      {user.member_code && (
                        <p className="mt-1 font-mono text-xs text-muted-foreground">
                          {user.member_code}
                        </p>
                      )}
                    </td>
                    <td className="py-4 text-right text-sm tabular-nums">
                      {user.cgv_points.toLocaleString("vi-VN")}
                    </td>
                    <td className="py-4 text-right text-sm tabular-nums">
                      {user.confirmed_bookings}
                    </td>
                    <td className="py-4 text-right text-sm font-medium tabular-nums">
                      {money(user.total_spent)}
                    </td>
                    <td className="py-4 text-sm text-muted-foreground">
                      {user.last_booking_at ? formatDateTime(user.last_booking_at) : "—"}
                    </td>
                    <td className="py-4 text-center">
                      <ActiveBadge active={user.is_active} />
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="outline" size="sm" onClick={() => setSelectedId(user.id)}>
                          Profile
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${user.name}`}
                          onClick={() => setFormState({ mode: "edit", user })}
                        >
                          <Pencil className="size-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AsyncDataView>

      {query.data && query.data.totalPages > 1 && (
        <div className="flex items-center justify-between py-4">
          <p className="text-xs text-muted-foreground">
            Page {page} of {query.data.totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= query.data.totalPages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      <CustomerProfileSheet
        userId={selectedId}
        onClose={() => setSelectedId(null)}
        onEdit={(user) => setFormState({ mode: "edit", user })}
      />

      {formState && <CustomerFormDialog state={formState} onClose={() => setFormState(null)} />}
    </CinemaShell>
  );
}

// ---------------------------------------------------------------------------
// Profile sheet
// ---------------------------------------------------------------------------

function CustomerProfileSheet({
  userId,
  onClose,
  onEdit,
}: {
  userId: string | null;
  onClose: () => void;
  onEdit: (user: UserOverview) => void;
}) {
  const overview = useCustomerOverview(userId);
  const [bookingPage, setBookingPage] = useState(1);
  const bookings = useCustomerBookings(userId, bookingPage);
  const { update, remove } = useCustomerMutations();
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => setBookingPage(1), [userId]);

  const user = overview.data;

  return (
    <Sheet open={Boolean(userId)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>Customer profile</SheetTitle>
          <SheetDescription>Account, membership card, spending and history.</SheetDescription>
        </SheetHeader>

        {overview.isLoading ? (
          <div className="mt-6 space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : overview.error || !user ? (
          <div
            role="alert"
            className="mt-6 space-y-3 border border-destructive/30 bg-destructive/5 p-4"
          >
            <p className="text-sm">{overview.error?.message ?? "Could not load this customer."}</p>
            <Button size="sm" variant="outline" onClick={() => void overview.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-6 px-1 pb-6">
            <header className="flex items-start gap-4">
              <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-muted">
                <UserRound className="size-7 text-muted-foreground" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">{user.name}</h2>
                  <ActiveBadge active={user.is_active} />
                </div>
                <p className="font-mono text-xs text-muted-foreground">
                  {user.code} · {user.role}
                </p>
                <p className="mt-1 text-sm">{user.email}</p>
                <p className="text-sm text-muted-foreground">
                  {user.phone} · {user.province}
                </p>
              </div>
            </header>

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => onEdit(user)}>
                <Pencil className="mr-2 size-3.5" /> Edit
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={update.isPending}
                onClick={() =>
                  update.mutate({ id: user.id, payload: { is_active: !user.is_active } })
                }
              >
                {user.is_active ? "Deactivate" : "Activate"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="text-destructive"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="mr-2 size-3.5" /> Delete
              </Button>
            </div>

            <section className="grid grid-cols-2 gap-3 text-sm">
              <Stat label="Total spent" value={money(user.stats.total_spent)} />
              <Stat label="Paid bookings" value={String(user.stats.confirmed_bookings)} />
              <Stat label="All bookings" value={String(user.stats.total_bookings)} />
              <Stat
                label="Loyalty voucher"
                value={
                  user.loyalty_voucher_percent === null ? "—" : `${user.loyalty_voucher_percent}%`
                }
              />
            </section>

            <section className="rounded-md border border-border p-4 text-sm">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold">Membership</h3>
                <TierBadge tier={user.membership?.tier ?? null} />
              </div>
              {user.membership ? (
                <dl className="space-y-1.5">
                  <Row label="Member code" value={user.membership.member_code} />
                  <Row
                    label="CGV points"
                    value={user.membership.cgv_points.toLocaleString("vi-VN")}
                  />
                  <Row
                    label="Points earned (lifetime)"
                    value={user.membership.total_points_earned.toLocaleString("vi-VN")}
                  />
                  <Row label="Tier expires" value={dateOnly(user.membership.tier_expiry_date)} />
                  <Row label="Member since" value={dateOnly(user.membership.created_at)} />
                </dl>
              ) : (
                <p className="text-muted-foreground">
                  No membership card. Cards are created for customer accounts only.
                </p>
              )}
            </section>

            <section className="text-sm">
              <h3 className="mb-2 font-semibold">Account</h3>
              <dl className="space-y-1.5">
                <Row label="Date of birth" value={dateOnly(user.dob)} />
                <Row label="Created" value={formatDateTime(user.created_at)} />
                <Row
                  label="Last login"
                  value={user.last_login ? formatDateTime(user.last_login) : "Never"}
                />
              </dl>
            </section>

            <section className="text-sm">
              <h3 className="mb-2 font-semibold">Bookings</h3>
              {bookings.isLoading ? (
                <Skeleton className="h-24 w-full" />
              ) : bookings.error ? (
                <p className="text-destructive">{bookings.error.message}</p>
              ) : !bookings.data || bookings.data.results.length === 0 ? (
                <p className="text-muted-foreground">No bookings yet.</p>
              ) : (
                <>
                  <ul className="divide-y divide-border border-y border-border">
                    {bookings.data.results.map((booking) => (
                      <li key={booking.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0">
                          <Link
                            to="/booking/orders/$bookingId"
                            params={{ bookingId: booking.id }}
                            className="font-mono text-xs font-semibold hover:underline"
                          >
                            {booking.booking_code}
                          </Link>
                          <p className="truncate">{booking.movie_title}</p>
                          <p className="text-xs text-muted-foreground">
                            {booking.cinema_name} · {formatDateTime(booking.show_time)}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="tabular-nums">{money(booking.final_amount)}</p>
                          <StatusBadge status={booking.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  {bookings.data.totalPages > 1 && (
                    <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                      <span>
                        Page {bookingPage} of {bookings.data.totalPages}
                      </span>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={bookingPage <= 1}
                          onClick={() => setBookingPage((p) => p - 1)}
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={bookingPage >= bookings.data.totalPages}
                          onClick={() => setBookingPage((p) => p + 1)}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section className="text-sm">
              <h3 className="mb-2 font-semibold">Point history</h3>
              {user.point_transactions.length === 0 ? (
                <p className="text-muted-foreground">No point transactions.</p>
              ) : (
                <ul className="divide-y divide-border border-y border-border">
                  {user.point_transactions.map((tx) => {
                    const negative = tx.type === "redeem" || tx.type === "expire";
                    return (
                      <li key={tx.id} className="flex items-center justify-between gap-3 py-2">
                        <div>
                          <p className="capitalize">{tx.type}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateTime(tx.created_at)}
                            {tx.note ? ` · ${tx.note}` : ""}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "font-medium tabular-nums",
                            negative ? "text-destructive" : "text-emerald-400",
                          )}
                        >
                          {negative ? "−" : "+"}
                          {Math.abs(tx.points)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {user?.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                The account and its membership card are soft-deleted. The database refuses if the
                customer still has pending or paid bookings, or unused CGV points.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (!user) return;
                  remove.mutate(user.id, { onSuccess: onClose });
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}

// ---------------------------------------------------------------------------
// Create / edit dialog
// ---------------------------------------------------------------------------

type EditableUser = Pick<User, "id" | "name" | "phone" | "province" | "is_active" | "email">;

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^[0-9]{10,11}$/;

function ageOn(dob: string): number {
  const birth = new Date(dob);
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    now.getMonth() < birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() < birth.getDate());
  if (beforeBirthday) age -= 1;
  return age;
}

/** Mirrors sp_insert_user / sp_update_user checks so errors show before the request. */
function validate(values: Record<string, string>, mode: "create" | "edit"): Record<string, string> {
  const errors: Record<string, string> = {};
  if ((values["name"] ?? "").trim().length < 2) errors["name"] = "At least 2 characters.";
  if (!PHONE_RE.test(values["phone"] ?? "")) errors["phone"] = "10–11 digits.";
  if (!(values["province"] ?? "").trim()) errors["province"] = "Required.";
  if (mode === "create") {
    if (!(values["code"] ?? "").trim()) errors["code"] = "Required.";
    if (!EMAIL_RE.test(values["email"] ?? "")) errors["email"] = "Invalid email.";
    if ((values["password"] ?? "").length < 6) errors["password"] = "At least 6 characters.";
    const dob = values["dob"];
    if (dob && ageOn(dob) < 13) errors["dob"] = "Must be at least 13 years old.";
  }
  return errors;
}

function CustomerFormDialog({
  state,
  onClose,
}: {
  state: { mode: "create" } | { mode: "edit"; user: EditableUser };
  onClose: () => void;
}) {
  const { create, update } = useCustomerMutations();
  const editing = state.mode === "edit" ? state.user : null;
  const [values, setValues] = useState<Record<string, string>>(() =>
    editing
      ? { name: editing.name, phone: editing.phone, province: editing.province }
      : { role: "customer" },
  );
  const [isActive, setIsActive] = useState(editing?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const pending = create.isPending || update.isPending;

  const set = (key: string) => (event: { target: { value: string } }) =>
    setValues((current) => ({ ...current, [key]: event.target.value }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found = validate(values, state.mode);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (editing) {
      const payload: UpdateUserDTO = {
        name: (values["name"] ?? "").trim(),
        phone: (values["phone"] ?? "").trim(),
        province: (values["province"] ?? "").trim(),
        is_active: isActive,
      };
      update.mutate({ id: editing.id, payload }, { onSuccess: onClose });
    } else {
      const payload: CreateUserDTO = {
        code: (values["code"] ?? "").trim(),
        name: (values["name"] ?? "").trim(),
        email: (values["email"] ?? "").trim(),
        phone: (values["phone"] ?? "").trim(),
        province: (values["province"] ?? "").trim(),
        password: values["password"] ?? "",
        role: (values["role"] as UserRole) ?? "customer",
        ...(values["dob"] ? { dob: values["dob"] } : {}),
      };
      create.mutate(payload, { onSuccess: onClose });
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${editing.name}` : "New customer"}</DialogTitle>
          <DialogDescription>
            {editing
              ? `${editing.email} · email and account code cannot be changed.`
              : "Customer accounts get a Standard membership card automatically."}
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit} noValidate>
          {!editing && (
            <Field label="Account code" error={errors["code"]}>
              <Input value={values["code"] ?? ""} onChange={set("code")} placeholder="KH0001" />
            </Field>
          )}
          <Field label="Full name" error={errors["name"]} wide={Boolean(editing)}>
            <Input value={values["name"] ?? ""} onChange={set("name")} />
          </Field>
          {!editing && (
            <Field label="Email" error={errors["email"]}>
              <Input type="email" value={values["email"] ?? ""} onChange={set("email")} />
            </Field>
          )}
          <Field label="Phone" error={errors["phone"]}>
            <Input inputMode="numeric" value={values["phone"] ?? ""} onChange={set("phone")} />
          </Field>
          <Field label="Province" error={errors["province"]}>
            <Input value={values["province"] ?? ""} onChange={set("province")} />
          </Field>
          {!editing && (
            <>
              <Field label="Date of birth" error={errors["dob"]}>
                <Input type="date" value={values["dob"] ?? ""} onChange={set("dob")} />
              </Field>
              <Field label="Role">
                <Select
                  value={values["role"] ?? "customer"}
                  onValueChange={(value) => setValues((c) => ({ ...c, role: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="customer">Customer</SelectItem>
                    <SelectItem value="staff">Staff</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Password" error={errors["password"]}>
                <Input
                  type="password"
                  autoComplete="new-password"
                  value={values["password"] ?? ""}
                  onChange={set("password")}
                />
              </Field>
            </>
          )}
          {editing && (
            <div className="flex items-center justify-between rounded-md border border-border p-3 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Active account</p>
                <p className="text-xs text-muted-foreground">Inactive accounts cannot sign in.</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>
          )}
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {editing ? "Save changes" : "Create account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  error,
  wide,
  children,
}: {
  label: string;
  error?: string | undefined;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", wide && "sm:col-span-2")}>
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{value}</dd>
    </div>
  );
}
