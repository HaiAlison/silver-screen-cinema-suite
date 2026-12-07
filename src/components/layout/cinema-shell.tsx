import { useState, useEffect, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  Armchair,
  BarChart3,
  Clapperboard,
  Film,
  LayoutDashboard,
  LogOut,
  LogIn,
  Menu,
  Popcorn,
  Ticket,
  TicketCheck,
  User as UserIcon,
  Users,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { authService } from "@/services/auth.service";
import type { SystemUser } from "@/types";

const navigation = [
  { label: "Overview", path: "/", icon: LayoutDashboard },
  { label: "Book tickets", path: "/booking", icon: Ticket },
  { label: "Movies", path: "/movies", icon: Film },
  { label: "Showtimes", path: "/showtimes", icon: Clapperboard },
  { label: "Rooms", path: "/rooms", icon: Armchair },
  { label: "Bookings", path: "/bookings", icon: TicketCheck },
  { label: "Customers", path: "/users", icon: Users },
  { label: "Concessions", path: "/combos", icon: Popcorn },
  { label: "Reports", path: "/reports", icon: BarChart3 },
];

export function CinemaShell({
  children,
  title,
  eyebrow,
}: {
  children: ReactNode;
  title: string;
  eyebrow: string;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<SystemUser | null>(null);
  const currentPath = useRouterState({ select: (router) => router.location.pathname });
  const navigate = useNavigate();

  useEffect(() => {
    setCurrentUser(authService.getStoredUser());
  }, [currentPath]);

  const handleLogout = async () => {
    try {
      await authService.logout();
      setCurrentUser(null);
      toast.success("Signed out successfully", {
        description: "Your session and refresh token cookies have been cleared.",
      });
      navigate({ to: "/login" });
    } catch {
      authService.clearSession();
      setCurrentUser(null);
      navigate({ to: "/login" });
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-sidebar-border bg-sidebar transition-[width] duration-200 md:flex md:flex-col ${collapsed ? "w-[76px]" : "w-[250px]"}`}
      >
        <Brand collapsed={collapsed} />
        <Navigation currentPath={currentPath} collapsed={collapsed} />

        {/* User profile / session area in sidebar */}
        <div className="border-t border-sidebar-border p-3 space-y-2">
          {currentUser ? (
            <div
              className={`flex items-center gap-2.5 rounded-lg bg-sidebar-accent/50 p-2 ${collapsed ? "justify-center" : ""}`}
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary font-bold text-xs">
                {currentUser.name ? (
                  currentUser.name.slice(0, 2).toUpperCase()
                ) : (
                  <UserIcon className="size-4" />
                )}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold leading-tight text-sidebar-foreground">
                    {currentUser.name}
                  </p>
                  <p className="truncate text-[10px] text-muted-foreground">{currentUser.role}</p>
                </div>
              )}
              {!collapsed && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={handleLogout}
                  title="Sign out"
                >
                  <LogOut className="size-3.5" />
                </Button>
              )}
            </div>
          ) : (
            <div className="flex justify-center">
              {!collapsed ? (
                <Button asChild variant="outline" size="sm" className="w-full text-xs">
                  <Link to="/login">
                    <LogIn className="size-3.5 mr-1.5" />
                    Sign In
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="ghost" size="icon" className="size-8" title="Sign In">
                  <Link to="/login">
                    <LogIn className="size-4" />
                  </Link>
                </Button>
              )}
            </div>
          )}

          <Button
            variant="ghost"
            size="sm"
            className={`w-full justify-${collapsed ? "center" : "between"} text-sidebar-foreground hover:bg-sidebar-accent`}
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          >
            {!collapsed && <span className="text-xs text-muted-foreground">Cinema operations</span>}
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </Button>
        </div>
      </aside>

      <div
        className={`min-h-screen transition-[margin] duration-200 ${collapsed ? "md:ml-[76px]" : "md:ml-[250px]"}`}
      >
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur md:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  className="md:hidden"
                  aria-label="Open navigation"
                >
                  <Menu className="size-4" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] p-0 flex flex-col">
                <div className="flex items-center justify-between border-b border-sidebar-border px-5 py-4">
                  <SheetTitle className="sr-only">Cinema navigation</SheetTitle>
                  <Brand collapsed={false} />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Close navigation"
                    onClick={() => setMobileOpen(false)}
                  >
                    <X className="size-4" />
                  </Button>
                </div>
                <Navigation
                  currentPath={currentPath}
                  collapsed={false}
                  onNavigate={() => setMobileOpen(false)}
                />
                <div className="mt-auto border-t border-sidebar-border p-4">
                  {currentUser ? (
                    <div className="flex items-center justify-between">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{currentUser.name}</p>
                        <p className="truncate text-[10px] text-muted-foreground">
                          {currentUser.email}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setMobileOpen(false);
                          handleLogout();
                        }}
                      >
                        <LogOut className="size-4 text-destructive mr-1" />
                        Exit
                      </Button>
                    </div>
                  ) : (
                    <Button asChild size="sm" className="w-full">
                      <Link to="/login" onClick={() => setMobileOpen(false)}>
                        <LogIn className="size-4 mr-1.5" />
                        Sign In
                      </Link>
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
            <div className="min-w-0">
              <p className="text-[10px] font-semibold uppercase text-primary">{eyebrow}</p>
              <h1 className="truncate text-lg font-semibold">{title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex flex-col items-end text-right">
                  <span className="text-xs font-semibold">{currentUser.name}</span>
                  <Badge variant="secondary" className="text-[10px] py-0 px-1.5 font-normal">
                    {currentUser.role}
                  </Badge>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                  className="text-xs text-muted-foreground hover:text-destructive hover:border-destructive/40"
                >
                  <LogOut className="size-3.5 mr-1 sm:mr-1.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </Button>
              </div>
            ) : (
              <Button asChild size="sm" variant="outline" className="text-xs">
                <Link to="/login">
                  <LogIn className="size-3.5 mr-1 sm:mr-1.5" />
                  Sign In
                </Link>
              </Button>
            )}
            <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex border-l border-border pl-3">
              <span className="size-2 rounded-full bg-chart-2" /> Operations console
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1500px] px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      to="/"
      className={`flex h-[68px] items-center gap-3 border-b border-sidebar-border px-5 ${collapsed ? "justify-center px-0" : ""}`}
      aria-label="Screening Room home"
    >
      <span className="flex size-9 shrink-0 items-center justify-center bg-primary text-primary-foreground">
        <Film className="size-5" />
      </span>
      {!collapsed && (
        <span className="min-w-0">
          <span className="block text-sm font-bold">SCREENING ROOM</span>
          <span className="block text-[10px] text-muted-foreground">CINEMA MANAGEMENT</span>
        </span>
      )}
    </Link>
  );
}

function Navigation({
  currentPath,
  collapsed,
  onNavigate,
}: {
  currentPath: string;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Main navigation">
      <p
        className={`mb-3 px-3 text-[10px] font-semibold uppercase text-muted-foreground ${collapsed ? "sr-only" : ""}`}
      >
        Workspace
      </p>
      {navigation.map(({ label, path, icon: Icon }) => {
        const active = currentPath === path;
        return (
          <Link
            key={path}
            to={path}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? label : undefined}
            className={`flex h-10 items-center gap-3 border-l-2 px-3 text-sm transition-colors ${active ? "border-primary bg-sidebar-accent font-medium text-sidebar-foreground" : "border-transparent text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground"} ${collapsed ? "justify-center px-0" : ""}`}
          >
            <Icon className={`size-4 shrink-0 ${active ? "text-primary" : ""}`} />
            {!collapsed && <span>{label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
