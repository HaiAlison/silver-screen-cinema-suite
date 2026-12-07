import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Clapperboard, LayoutDashboard, LogIn, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { authService } from "@/services/auth.service";
import type { SystemUser } from "@/types";

/** Customer-facing shell for the booking flow: top bar only, no admin sidebar. */
export function BookingLayout({ children }: { children: ReactNode }) {
  const user = useStoredUser();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link to="/booking" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-sm bg-primary text-primary-foreground">
              <Clapperboard className="size-5" />
            </span>
            <span className="font-display text-xl font-bold uppercase tracking-wide">
              Screening Room
            </span>
          </Link>
          <nav className="ml-4 hidden items-center gap-5 text-sm font-medium sm:flex">
            <Link
              to="/booking"
              className="text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground" }}
              activeOptions={{ exact: true }}
            >
              Phim
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <>
                <span className="hidden items-center gap-2 text-sm text-muted-foreground md:flex">
                  <UserRound className="size-4" />
                  {user.name}
                </span>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/">
                    <LayoutDashboard className="mr-2 size-4" />
                    Quản trị
                  </Link>
                </Button>
              </>
            ) : (
              <Button asChild size="sm">
                <Link to="/login">
                  <LogIn className="mr-2 size-4" />
                  Đăng nhập
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6">{children}</main>
    </div>
  );
}

/** Reads the session from localStorage after mount (it is not available during SSR). */
export function useStoredUser(): SystemUser | null {
  const [user, setUser] = useState<SystemUser | null>(null);
  useEffect(() => {
    setUser(authService.getStoredUser());
  }, []);
  return user;
}
