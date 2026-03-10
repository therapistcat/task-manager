import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { LoginButton } from "@/components/LoginButton";
import { authOptions } from "@/lib/auth";

export default async function LoginPage() {
  const session = await getServerSession(authOptions);
  if (session?.user) {
    redirect("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-semibold text-foreground">Welcome Back</h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Sign in with Google to manage personal tasks and sync them with your
          Google Calendar.
        </p>

        <div className="mt-6">
          <LoginButton />
        </div>

        <p className="mt-4 text-xs leading-5 text-muted">
          The app requests Calendar Events permission:
          <br />
          <span className="font-mono text-[11px]">
            https://www.googleapis.com/auth/calendar.events
          </span>
        </p>
      </section>
    </main>
  );
}
