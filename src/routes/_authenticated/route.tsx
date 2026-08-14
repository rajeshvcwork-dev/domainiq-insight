import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,

  beforeLoad: async () => {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error) {
      console.error("[Auth Guard] Session check failed:", error);
      throw redirect({ to: "/auth" });
    }

    if (!session?.user) {
      console.log("[Auth Guard] No active session. Redirecting to auth.");
      throw redirect({ to: "/auth" });
    }

    console.log(
      "[Auth Guard] Active session found for:",
      session.user.email,
    );

    return {
      user: session.user,
    };
  },

  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  return <Outlet />;
}