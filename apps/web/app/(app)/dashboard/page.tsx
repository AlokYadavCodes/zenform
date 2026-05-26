"use client";

import { useRouter } from "next/navigation";
import { Button } from "~/components/ui/button";
import { useLogout, useUser } from "~/hooks/api";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading } = useUser();
  const { logout, isPending } = useLogout();

  const onLogout = () => {
    logout({}, {
      onSuccess: () => {
        router.replace("/login");
      },
    });
  };

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-8 px-6 py-10">
      <header className="flex items-center justify-between border-b border-border pb-6">
        <div>
          <p className="text-sm text-muted-foreground">Zenform</p>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onLogout}
          disabled={isPending}
        >
          {isPending ? "Logging out..." : "Logout"}
        </Button>
      </header>

      <section className="rounded-lg border border-border p-6">
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Loading your workspace...</p>
        ) : (
          <div className="space-y-1">
            <h2 className="text-lg font-medium">
              Welcome{user?.firstName ? `, ${user.firstName}` : ""}
            </h2>
            <p className="text-sm text-muted-foreground">
              {user?.email ?? "Your account session is active."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
