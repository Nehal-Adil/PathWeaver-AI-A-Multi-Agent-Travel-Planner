import { useState, useMemo } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Loader2, ArrowLeft, Eye, EyeOff, AlertCircle } from "lucide-react";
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
import AiButton from "@/components/design-system/ai-button";

// Dynamic schema builder based on Sign In vs Sign Up mode
const createAuthSchema = (isSignUp: boolean) =>
  z
    .object({
      name: z.string().optional(),
      email: z.email("Please enter a valid email address").trim(),
      password: z.string().min(4, "Password must be at least 4 characters"),
    })
    .refine((data) => !isSignUp || (data.name && data.name.length >= 3), {
      path: ["name"],
      message: "Full name must be at least 3 characters",
    })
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
      name: "",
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
        await signupWithEmail(
          values.name ?? "",
          values.email.toLowerCase(),
          values.password,
        );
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
    <div className="relative min-h-screen bg-background grid lg:grid-cols-2 overflow-hidden">
      <aside className="relative hidden lg:flex flex-col justify-between p-12 overflow-hidden">
        <div
          aria-hidden
          className="absolute -top-32 -left-32 w-[520px] h-[520px] rounded-full bg-primary opacity-40 blur-[120px] animate-pulse"
        />
        <div
          aria-hidden
          className="absolute bottom-0 right-0 w-[420px] h-[420px] rounded-full bg-primary-hover opacity-40 blur-[120px]"
        />
        <Link to="/" className="relative text-3xl font-bold tracking-tight">
          Path<span className="text-sunset">Weaver</span>
        </Link>
        <div className="relative">
          <h2 className="text-6xl xl:text-7xl font-bold uppercase leading-[0.9] tracking-[-0.04em]">
            Your next
            <br />
            trip starts
            <br />
            <span className="text-sunset">with a question.</span>
          </h2>
          <div className="mt-10 flex flex-col gap-3 max-w-sm">
            {[
              "Where should I eat in Shibuya tonight?",
              "Plan 3 hours in Le Marais",
              "Plan a complete Bachelor Trip to Bankok",
            ].map((q, i) => (
              <div
                key={q}
                className={
                  i
                    ? "self-end rounded-2xl rounded-br-md bg-card/70 border border-border backdrop-blur px-4 py-3 text-sm"
                    : "rounded-2xl rounded-bl-md bg-card/70 border border-border backdrop-blur px-4 py-3 text-sm"
                }
              >
                {q}
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-sm text-muted-foreground">
          Free to start · No card needed
        </p>
      </aside>
      <div className="relative flex flex-col items-center justify-center px-4 py-12">
        <Card className="w-full max-w-md rounded-3xl border border-border bg-card/70 backdrop-blur-xl shadow-glow p-8">
          <CardHeader className="space-y-2 text-center">
            <CardTitle className="text-3xl font-bold tracking-tight text-sunset">
              {isSignUp ? "Create your account" : "Welcome back"}
            </CardTitle>
            <CardDescription className="font-serif text-sm text-muted-foreground">
              {isSignUp
                ? "Sign up to start planning custom travel itineraries"
                : "Sign in to access your saved paths & travel plans"}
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
                theme="outline"
                shape="pill"
                size="large"
                width="360"
                text={isSignUp ? "signup_with" : "signin_with"}
              />
            </div>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-foreground/15" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="bg-card px-3 text-muted-foreground">
                  Or continue with email
                </span>
              </div>
            </div>

            {/* Server Error Alert */}
            {serverError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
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
                  <Label htmlFor="name" className="text-foreground">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Nehal Adil"
                    disabled={isBusy}
                    aria-invalid={!!errors.name}
                    className="rounded-xl border-foreground/20 bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground"
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  )}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-foreground">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  disabled={isBusy}
                  aria-invalid={!!errors.email}
                  className="rounded-xl border-foreground/20 bg-background text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground"
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-foreground">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isSignUp ? "new-password" : "current-password"
                    }
                    placeholder="••••••••"
                    disabled={isBusy}
                    aria-invalid={!!errors.password}
                    className="rounded-xl border-foreground/20 bg-background pr-10 text-foreground placeholder:text-muted-foreground focus-visible:ring-foreground"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    disabled={isBusy}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-destructive">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={isBusy}
                className="w-full cursor-pointer rounded-full bg-foreground py-5 font-semibold text-background shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {isBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isSignUp ? "Create Account" : "Sign In"}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center border-t border-foreground/10 pt-5">
            <p className="text-sm text-muted-foreground">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}{" "}
              <button
                type="button"
                onClick={handleModeToggle}
                disabled={isBusy}
                className="cursor-pointer font-semibold text-foreground underline-offset-4 hover:underline disabled:opacity-50"
              >
                {isSignUp ? "Sign in" : "Sign up"}
              </button>
            </p>
          </CardFooter>

          <AiButton
            asChild
            variant="transparent"
            className="w-full justify-center h-12 text-foreground/60"
          >
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>
          </AiButton>
        </Card>
      </div>
    </div>
  );
}

export default AuthPage;
