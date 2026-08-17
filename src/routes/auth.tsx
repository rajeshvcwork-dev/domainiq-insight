import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, Lock } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { getAnalyzeAccess } from "@/lib/analyze.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — DomainIQ AI" },
      {
        name: "description",
        content:
          "Sign in or create your DomainIQ AI account to unlock unlimited domain due-diligence reports.",
      },
      {
        property: "og:title",
        content: "Sign in — DomainIQ AI",
      },
      {
        property: "og:description",
        content: "Sign in or create your DomainIQ AI account.",
      },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const getAccess = useServerFn(getAnalyzeAccess);

  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mobile, setMobile] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // Helper function to route based on access status
  const routeByAccess = async (isSignUp: boolean) => {
    try {
      const acc = await getAccess();
      if (acc.isAdmin || acc.credits > 0) {
        navigate({ to: "/", replace: true });
      } else {
        navigate({ to: "/checkout", replace: true });
      }
    } catch (err) {
      console.error("[Auth] Error checking access:", err);
      // Conservatively route to /checkout on error, don't modify any account data
      navigate({ to: "/checkout", replace: true });
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        // Route existing authenticated users based on their access
        routeByAccess(false);
      }
    });
  }, [navigate, getAccess]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setError(null);
    setInfo(null);
    setBusy(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              window.location.origin + "/checkout",
            data: {
              mobile,
            },
          },
        });

        if (error) {
          throw error;
        }

        if (data.session) {
          if (mobile && data.user) {
            await supabase
              .from("profiles")
              .update({ mobile })
              .eq("user_id", data.user.id);
          }

          // New users always go to /checkout
          navigate({ to: "/checkout" });
        } else {
          setInfo(
            "Check your inbox to confirm your email, then sign in."
          );
        }
      } else {
        const { error } =
          await supabase.auth.signInWithPassword({
            email,
            password,
          });

        if (error) {
          throw error;
        }

        // For existing users, route based on credits/admin status
        await routeByAccess(false);
      }
    } catch (err: any) {
      setError(err.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setInfo(null);
    setBusy(true);

    try {
      const { error } =
        await supabase.auth.signInWithOAuth({
          provider: "google",
          options: {
            redirectTo:
              window.location.origin + "/auth/callback",
          },
        });

      if (error) {
        throw error;
      }

      // Supabase redirects the browser to Google.
      // No navigation is required here.
    } catch (err: any) {
      setError(
        err.message ?? "Unable to sign in with Google"
      );
      setBusy(false);
    }
  }

  return (
    <div>
      <main className="mx-auto max-w-md px-6 py-12">
        <div className="panel p-8">
          <h1 className="font-display text-2xl font-semibold">
            {mode === "signup"
              ? "Create your account"
              : "Welcome back"}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "signup"
              ? "One payment, a full pack of credits, and unlimited report depth."
              : "Sign in to continue your analysis."}
          </p>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={busy}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium transition hover:border-primary/60 disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
                />
              </svg>
            )}

            {busy
              ? "Connecting..."
              : "Continue with Google"}
          </button>

          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            <span>or</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-3"
          >
            <label className="flex items-center gap-2 rounded-lg border border-border bg-card/60 px-3">
              <Mail className="h-4 w-4 text-muted-foreground" />

              <input
                type="email"
                required
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="you@work.com"
                className="w-full bg-transparent py-2.5 text-sm outline-none"
              />
            </label>

            <label className="flex items-center gap-2 rounded-lg border border-border bg-card/60 px-3">
              <Lock className="h-4 w-4 text-muted-foreground" />

              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Password (min 6 characters)"
                className="w-full bg-transparent py-2.5 text-sm outline-none"
              />
            </label>

            {mode === "signup" && (
              <input
                type="tel"
                value={mobile}
                onChange={(e) =>
                  setMobile(e.target.value)
                }
                placeholder="Mobile (optional)"
                className="w-full rounded-lg border border-border bg-card/60 px-3 py-2.5 text-sm outline-none"
              />
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg transition hover:opacity-95 disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "signup" ? (
                "Create account"
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          {error && (
            <p className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive-foreground">
              {error}
            </p>
          )}

          {info && (
            <p className="mt-4 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs">
              {info}
            </p>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {mode === "signup" ? (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                    setInfo(null);
                  }}
                >
                  Sign in
                </button>
              </>
            ) : (
              <>
                New here?{" "}
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                    setInfo(null);
                  }}
                >
                  Create an account
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}