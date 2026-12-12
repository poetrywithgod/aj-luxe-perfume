"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

const fieldClass =
  "w-full rounded-xl border border-aubergine/20 bg-white py-3 pl-11 text-base text-charcoal outline-none transition placeholder:text-charcoal-soft/50 focus:border-magenta-deep focus:ring-4 focus:ring-magenta-deep/10";

export function LoginForm() {
  const router = useRouter();
  const emailId = useId();
  const passwordId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const form = new FormData(event.currentTarget);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      // Leave the button in its loading state while the dashboard loads so
      // a second click can't submit the form again.
      router.push("/");
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-2xl border border-aubergine/10 bg-white p-6 shadow-sm sm:p-8 lg:border-0 lg:p-0 lg:shadow-none"
    >
      {error && (
        <p
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          <AlertCircle size={18} className="mt-px shrink-0" />
          {error}
        </p>
      )}

      <div>
        <label htmlFor={emailId} className="mb-2 block text-sm font-medium text-aubergine">
          Email Address
        </label>
        <div className="relative">
          <Mail
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-charcoal-soft"
          />
          <input
            id={emailId}
            required
            type="email"
            name="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="Enter your email"
            className={`${fieldClass} pr-4`}
          />
        </div>
      </div>

      <div>
        <label htmlFor={passwordId} className="mb-2 block text-sm font-medium text-aubergine">
          Password
        </label>
        <div className="relative">
          <Lock
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-charcoal-soft"
          />
          <input
            id={passwordId}
            required
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            className={`${fieldClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-charcoal-soft transition-colors hover:bg-lavender-light/60 hover:text-aubergine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-magenta-deep/40"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-aubergine py-3.5 text-base font-medium text-cream transition-colors hover:bg-aubergine-light focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-magenta-deep/25 disabled:opacity-70"
      >
        {loading && <Loader2 size={18} className="animate-spin" />}
        {loading ? "Logging in..." : "Log In"}
      </button>

      <p className="text-center text-xs text-charcoal-soft lg:text-left">
        Authorised staff only.
      </p>
    </form>
  );
}
