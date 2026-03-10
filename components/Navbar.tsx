"use client";

import { signOut } from "next-auth/react";

interface NavbarProps {
  userName: string;
  userEmail: string;
}

export function Navbar({ userName, userEmail }: NavbarProps) {
  return (
    <header className="border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div>
          <h1 className="text-lg font-semibold text-foreground sm:text-xl">
            Personal Task Manager
          </h1>
          <p className="text-xs text-muted sm:text-sm">
            Supabase + Google Calendar sync
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-medium text-foreground">{userName}</p>
            <p className="text-xs text-muted">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground transition hover:border-accent hover:text-accent"
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
