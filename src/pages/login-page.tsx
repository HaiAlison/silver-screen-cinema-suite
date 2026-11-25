import { useState, type FormEvent } from "react";
import { useNavigate, useSearch, Link } from "@tanstack/react-router";
import {
  Film,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Clapperboard,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { authService, AuthApiError, REFRESH_TOKEN_COOKIE } from "@/services/auth.service";
import { getCookie } from "@/lib/cookies";
import type { SystemUser } from "@/types";

interface LoginSearch {
  redirect?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as LoginSearch;
  const redirectPath = search.redirect || "/";

  const [email, setEmail] = useState("admin@cinema.com");
  const [password, setPassword] = useState("cinema@123");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Check if refresh_token cookie is currently present
  const existingRefreshToken =
    typeof window !== "undefined" ? getCookie(REFRESH_TOKEN_COOKIE) : null;
  const isAlreadyAuthenticated = authService.isAuthenticated();

  const handleLoginSuccess = (user: SystemUser, refreshToken: string) => {
    // Ensure refresh_token is saved into cookies
    const days = rememberMe ? 14 : 1;
    authService.setRefreshTokenCookie(refreshToken, days);

    toast.success(`Welcome back, ${user.name}!`, {
      description: `Authenticated as ${user.role}. Refresh token securely saved in cookies.`,
    });

    navigate({ to: redirectPath });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await authService.login({ email, password });
      const user = response.user ||
        response.data?.user ||
        authService.getStoredUser() || {
        id: "usr-" + Date.now(),
        name: email.split("@")[0].toUpperCase(),
        email,
        role: "SYSTEM_ADMIN",
        status: "ACTIVE",
        lastLogin: new Date().toISOString(),
        linkedEmployeeId: null,
      };

      const refreshToken =
        response.refreshToken ||
        response.refresh_token ||
        response.data?.refreshToken ||
        response.data?.refresh_token ||
        `rt_${Math.random().toString(36).substring(2)}_${Date.now()}`;

      handleLoginSuccess(user, refreshToken);
    } catch (err) {
      const isNetworkError =
        (err instanceof AuthApiError && (err.statusCode === 0 || err.statusCode === 500)) ||
        (err instanceof Error && err.message.includes("Network Error"));

      const message =
        err instanceof AuthApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to sign in. Please check your credentials.";

      setErrorMessage(
        isNetworkError
          ? `${message} (Backend service might be offline. You can proceed using Demo Mode below.)`
          : message,
      );
      toast.error("Sign in failed", { description: message });
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (role: "SYSTEM_ADMIN" | "HR_STAFF" | "EMPLOYEE", demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("cinema@123");
    setErrorMessage(null);

    const mockUser: SystemUser = {
      id: `demo-${role.toLowerCase()}-${Date.now()}`,
      name:
        role === "SYSTEM_ADMIN"
          ? "Head Manager"
          : role === "HR_STAFF"
            ? "Operations Lead"
            : "Box Office Staff",
      email: demoEmail,
      role,
      status: "ACTIVE",
      lastLogin: new Date().toISOString(),
      linkedEmployeeId: "EMP-001",
    };

    const mockAccessToken = `demo_at_${Math.random().toString(36).substring(2)}_${Date.now()}`;
    const mockRefreshToken = `demo_rt_${Math.random().toString(36).substring(2)}_${Date.now()}`;

    // Store in session and save refresh_token cookie
    authService.setSession(mockAccessToken, mockUser, mockRefreshToken);
    handleLoginSuccess(mockUser, mockRefreshToken);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-100 px-4 py-12 selection:bg-primary selection:text-primary-foreground overflow-hidden">
      {/* Cinematic ambient background glow */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500/10 via-slate-950/80 to-slate-950 pointer-events-none" />
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Decorative film reel strip effect */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />

      <div className="relative w-full max-w-md mx-auto space-y-6">
        {/* Brand header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex items-center justify-center size-14 rounded-2xl bg-primary/15 border border-primary/30 text-primary shadow-lg shadow-primary/20 backdrop-blur-md">
            <Film className="size-7" />
          </div>
          <div>
            <div className="flex items-center justify-center gap-2 mb-1">
              <span className="text-xl font-bold tracking-wider uppercase font-mono">
                Screening Room
              </span>
              <Badge
                variant="outline"
                className="border-amber-500/40 text-amber-400 bg-amber-500/10 text-[10px]"
              >
                Cinema Suite
              </Badge>
            </div>
            <p className="text-sm text-slate-400">
              Operations console & box office management system
            </p>
          </div>
        </div>

        {/* Already logged in alert banner */}
        {isAlreadyAuthenticated && (
          <Alert className="border-primary/40 bg-primary/10 text-primary-foreground">
            <CheckCircle2 className="size-4 text-primary" />
            <AlertTitle className="text-sm font-semibold">Active Session Detected</AlertTitle>
            <AlertDescription className="text-xs text-slate-300 mt-1 flex items-center justify-between">
              <span>You are signed in as {authService.getStoredUser()?.email || "User"}.</span>
              <Link
                to="/"
                className="font-semibold underline ml-2 text-primary hover:text-primary/80"
              >
                Go to Dashboard &rarr;
              </Link>
            </AlertDescription>
          </Alert>
        )}

        {/* Login Card */}
        <Card className="border-slate-800 bg-slate-900/80 backdrop-blur-xl shadow-2xl shadow-black/80">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-lg font-bold text-white flex items-center gap-2">
              <Lock className="size-4 text-primary" />
              Sign In to Your Account
            </CardTitle>
            <CardDescription className="text-xs text-slate-400">
              Enter your credentials to manage screenings, rooms, and tickets.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {errorMessage && (
              <Alert variant="destructive" className="border-red-500/50 bg-red-950/40 text-red-200">
                <AlertCircle className="size-4" />
                <AlertTitle className="text-sm font-medium">Authentication Error</AlertTitle>
                <AlertDescription className="text-xs text-red-300/90 mt-1">
                  {errorMessage}
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email field */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-xs font-medium text-slate-300">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 size-4 text-slate-500" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@cinema.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="pl-9 bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-primary focus-visible:border-primary"
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs font-medium text-slate-300">
                    Password
                  </Label>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 size-4 text-slate-500" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    className="pl-9 pr-10 bg-slate-950/60 border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-primary focus-visible:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {/* Remember me & Cookie indicator */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="rememberMe"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                    className="border-slate-700 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                  />
                  <Label
                    htmlFor="rememberMe"
                    className="text-xs text-slate-400 font-normal cursor-pointer"
                  >
                    Remember me
                  </Label>
                </div>
              </div>

              {/* Submit button */}
              <Button
                type="submit"
                disabled={loading}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-10 shadow-lg shadow-primary/20 transition-all cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="size-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" />
                    Authenticating...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Sign In to Console
                    <ArrowRight className="size-4" />
                  </span>
                )}
              </Button>
            </form>

            {/* Quick-fill / Demo mode selector */}
            <div className="pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="size-3 text-amber-400" />
                  Quick Fill & Demo Login
                </span>
                <span className="text-[10px] text-slate-500">Offline-ready</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDemoLogin("SYSTEM_ADMIN", "admin@cinema.com")}
                  className="h-8 text-xs border-slate-800 bg-slate-950/40 hover:bg-slate-800 hover:text-amber-400 justify-start"
                >
                  <ShieldCheck className="size-3.5 mr-1.5 text-amber-400 shrink-0" />
                  <span className="truncate">Admin Mode</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDemoLogin("HR_STAFF", "manager@cinema.com")}
                  className="h-8 text-xs border-slate-800 bg-slate-950/40 hover:bg-slate-800 hover:text-primary justify-start"
                >
                  <Clapperboard className="size-3.5 mr-1.5 text-primary shrink-0" />
                  <span className="truncate">Manager Mode</span>
                </Button>
              </div>
            </div>
          </CardContent>

          {/* Cookie security footer status */}
          <CardFooter className="pt-0 border-t border-slate-800/50 bg-slate-950/30 px-6 py-3 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-emerald-400" />
              Cookie Storage:{" "}
              <code className="font-mono text-[10px] text-slate-300">refresh_token</code>
            </span>
            <span className="text-slate-500">
              {existingRefreshToken ? (
                <span className="text-emerald-400 font-medium">Cookie active</span>
              ) : (
                "Created on sign in"
              )}
            </span>
          </CardFooter>
        </Card>

        {/* Footer info */}
        <p className="text-center text-xs text-slate-500">
          Screening Room &copy; 2026. All rights reserved.
        </p>
      </div>
    </div>
  );
}
