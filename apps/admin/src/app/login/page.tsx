import Image from "next/image";
import logo from "@/assets/brand/aj-luxe-logo.png";
import { LoginForm } from "@/components/login/LoginForm";
import { LoginHero } from "@/components/login/LoginHero";

export const metadata = { title: "Log in" };

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-2">
      <LoginHero />

      <main className="flex items-center justify-center bg-cream px-4 py-12 sm:px-8 lg:bg-white">
        <div className="w-full max-w-[420px]">
          <Image
            src={logo}
            alt="AJ Luxe Perfume"
            priority
            className="mx-auto mb-8 h-14 w-auto lg:mx-0"
          />

          <div className="mb-8 text-center lg:text-left">
            <h1 className="text-3xl font-semibold text-aubergine">Welcome back</h1>
            <p className="mt-2 text-sm text-charcoal-soft">
              Sign in to manage your store.
            </p>
          </div>

          <LoginForm />
        </div>
      </main>
    </div>
  );
}
