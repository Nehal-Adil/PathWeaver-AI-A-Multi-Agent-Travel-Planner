import { useState, useMemo } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import {
  Loader2,
  Plane,
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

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

// Dynamic schema builder based on Sign In vs Sign Up mode
const createAuthSchema = (isSignUp: boolean) =>
  z
    .object({
      full_name: z.string().trim().optional(),
      email: z.email("Please enter a valid email address").trim(),
      password: z.string().min(4, "Password must be at least 4 characters"),
    })
    .refine(
      (data) => !isSignUp || (data.full_name && data.full_name.length >= 2),
      {
        path: ["full_name"],
        message: "Full name must be at least 2 characters",
      },
    )
    .refine((data) => !isSignUp || data.password.length >= 4, {
      path: ["password"],
      message: "Password must be at least 4 characters",
    })
    .refine(
      (data) =>
        !isSignUp ||
        (/[A-Z]/.test(data.password) && /[0-9]/.test(data.password)),
      {
        path: ["password"],
        message:
          "Password must include at least one uppercase letter and one number",
      },
    );

type AuthFormValues = z.infer<ReturnType<typeof createAuthSchema>>;

function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const { loginWithGoogle, loginWithEmail, signupWithEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect to the page the user originally tried to visit, or default to /chat
  const redirectTo =
    (location.state as { from?: { pathname?: string } })?.from?.pathname ||
    "/chat";

  const schema = useMemo(() => createAuthSchema(isSignUp), [isSignUp]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AuthFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
    },
  });

  const isBusy = isSubmitting || googleSubmitting;

  const handleModeToggle = () => {
    setIsSignUp((prev) => !prev);
    setServerError(null);
    setShowPassword(false);
    reset();
  };

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    if (!response.credential) {
      setServerError("Google did not return a valid credential.");
      return;
    }

    setServerError(null);
    setGoogleSubmitting(true);
    try {
      await loginWithGoogle(response.credential);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Google sign-in failed.",
      );
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const onEmailSubmit = async (values: AuthFormValues) => {
    setServerError(null);
    try {
      if (isSignUp) {
        await signupWithEmail(values.email.toLowerCase(), values.password);
      } else {
        await loginWithEmail(values.email.toLowerCase(), values.password);
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Authentication failed.",
      );
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#07111f] px-4 py-12 text-white">
      {/* Ambient Radial Orbs */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[10%] left-[10%] h-[280px] w-[280px] rounded-full bg-blue-600/35 blur-[80px]" />
        <div className="absolute right-[10%] bottom-[15%] h-[260px] w-[260px] rounded-full bg-purple-600/35 blur-[80px]" />
      </div>

      {/* Back to Landing Link */}
      <div className="mb-6 w-full max-w-md">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
      </div>

      <Card className="w-full max-w-md border-slate-800 bg-slate-900/80 text-white shadow-2xl backdrop-blur-xl">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto mb-1 flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-blue-600 to-violet-600 shadow-lg shadow-blue-600/30">
            <Plane className="h-5 w-5 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">
            {isSignUp ? "Create your TripMate account" : "Welcome back"}
          </CardTitle>
          <CardDescription className="text-slate-400">
            {isSignUp
              ? "Sign up to start planning multi-agent AI itineraries"
              : "Sign in to access your AI travel planner & saved trips"}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-5">
          {/* Google OAuth Button */}
          <div
            className={
              isBusy
                ? "pointer-events-none flex justify-center opacity-60"
                : "flex justify-center"
            }
          >
            <GoogleLogin
              onSuccess={handleGoogleSuccess}
              onError={() =>
                setServerError("Google OAuth popup closed or failed.")
              }
              theme="filled_black"
              shape="pill"
              size="large"
              width="360"
              text={isSignUp ? "signup_with" : "signin_with"}
            />
          </div>

          {/* Divider */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-900 px-3 text-slate-500">
                Or continue with email
              </span>
            </div>
          </div>

          {/* Server Error Alert */}
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-500/35 bg-red-500/15 px-4 py-3 text-sm text-red-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
              <span>{serverError}</span>
            </div>
          )}

          {/* Email/Password Form */}
          <form
            onSubmit={handleSubmit(onEmailSubmit)}
            noValidate
            className="space-y-4"
          >
            {isSignUp && (
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-slate-300">
                  Full Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Nehal Adil"
                  disabled={isBusy}
                  aria-invalid={!!errors.full_name}
                  className="border-slate-800 bg-slate-950/70 text-white placeholder:text-slate-500 focus-visible:ring-blue-500"
                  {...register("full_name")}
                />
                {errors.full_name && (
                  <p className="text-xs text-red-400">
                    {errors.full_name.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email" className="text-slate-300">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                disabled={isBusy}
                aria-invalid={!!errors.email}
                className="border-slate-800 bg-slate-950/70 text-white placeholder:text-slate-500 focus-visible:ring-blue-500"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1 5">
              <Label htmlFor="password" className="text-slate-300">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  placeholder="••••••••"
                  disabled={isBusy}
                  aria-invalid={!!errors.password}
                  className="border-slate-800 bg-slate-950/70 pr-10 text-white placeholder:text-slate-500 focus-visible:ring-blue-500"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isBusy}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 transition hover:text-slate-200"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-400">
                  {errors.password.message}
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={isBusy}
              className="w-full cursor-pointer rounded-xl bg-linear-to-r from-blue-600 to-violet-600 py-5 font-semibold text-white shadow-lg shadow-blue-600/25 hover:opacity-95 disabled:opacity-60"
            >
              {isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isSignUp ? "Create Account" : "Sign In"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center border-t border-slate-800/80 pt-5">
          <p className="text-sm text-slate-400">
            {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
            <button
              type="button"
              onClick={handleModeToggle}
              disabled={isBusy}
              className="cursor-pointer font-semibold text-blue-400 hover:text-blue-300 hover:underline disabled:opacity-50"
            >
              {isSignUp ? "Sign in" : "Sign up"}
            </button>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}

export default AuthPage;
