import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getAnalyzeAccess } from "@/lib/analyze.functions";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const navigate = useNavigate();
  const getAccess = useServerFn(getAnalyzeAccess);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const handleCallback = async () => {
      try {
        const url = new URL(window.location.href);

        const oauthError = url.searchParams.get("error");
        const oauthErrorDescription =
          url.searchParams.get("error_description");

        if (oauthError) {
          throw new Error(
            oauthErrorDescription || `Authentication failed: ${oauthError}`,
          );
        }

        const code = url.searchParams.get("code");

        if (!code) {
          throw new Error("Missing authentication code.");
        }

        console.log("[Auth] OAuth code received.");

        const { data, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
          console.error("[Auth] Code exchange failed:", exchangeError);
          throw exchangeError;
        }

        if (!data.session || !data.user) {
          throw new Error(
            "Authentication completed, but no session was created.",
          );
        }

        console.log(
          "[Auth] Session created for:",
          data.user.email,
        );

        /*
         * Verify that the session is actually available
         * from the Supabase client before continuing.
         */
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) {
          throw sessionError;
        }

        if (!session) {
          throw new Error(
            "Google sign-in succeeded, but the session could not be restored.",
          );
        }

        console.log("[Auth] Session verified.");

        // Check user's access status to determine routing
        const acc = await getAccess();
        if (mounted) {
          if (acc.isAdmin || acc.credits > 0) {
            navigate({ to: "/", replace: true });
          } else {
            navigate({ to: "/checkout", replace: true });
          }
        }
      } catch (err: unknown) {
        console.error("[Auth] Google OAuth callback error:", err);

        if (mounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to complete Google sign-in.",
          );
        }
      }
    };

    handleCallback();

    return () => {
      mounted = false;
    };
  }, [navigate, getAccess]);

  if (error) {
    return (
      <main className="mx-auto max-w-md px-6 py-12">
        <div className="panel p-8">
          <h1 className="font-display text-2xl font-semibold">
            Sign-in failed
          </h1>

          <p className="mt-3 text-sm text-muted-foreground">
            {error}
          </p>

          <a
            href="/auth"
            className="mt-6 inline-block text-sm text-primary hover:underline"
          >
            Back to sign in
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <div className="panel p-8 text-center">
        <h1 className="font-display text-2xl font-semibold">
          Completing Google sign-in...
        </h1>

        <p className="mt-3 text-sm text-muted-foreground">
          Please wait while we finish setting up your session.
        </p>
      </div>
    </main>
  );
}