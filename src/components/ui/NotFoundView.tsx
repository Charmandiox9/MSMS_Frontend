"use client";

import { ArrowLeft, Home } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buttonStyles } from "@/components/ui/button-styles";

export default function NotFoundView({
  code,
  title,
  description,
  goBack,
  home,
}: {
  code: string;
  title: string;
  description: string;
  goBack: string;
  home: string;
}) {
  const router = useRouter();

  function handleBack() {
    if (window.history.length > 2) router.back();
    else router.push("/");
  }

  return (
    <main className="institutional-theme relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-background px-4 py-12 text-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-selection/70 to-transparent"
      />
      <section
        aria-labelledby="not-found-title"
        className="relative z-10 w-full max-w-xl rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-10"
      >
        <p aria-hidden="true" className="text-7xl font-black leading-none tracking-tight text-primary sm:text-8xl">
          {code}
        </p>
        <h1 id="not-found-title" className="mt-5 text-2xl font-bold leading-tight sm:text-3xl">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-prose text-base leading-relaxed text-muted-foreground">
          {description}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleBack}
            className={buttonStyles("secondary")}
          >
            <ArrowLeft aria-hidden="true" />
            {goBack}
          </button>
          <Link href="/" className={buttonStyles("primary")}>
            <Home aria-hidden="true" />
            {home}
          </Link>
        </div>
      </section>
    </main>
  );
}
