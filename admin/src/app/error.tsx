"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";

// Shown when a page crashes while loading. The rest of the site keeps working.
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="min-h-[70vh] bg-[#EAE1D5] text-[#0D0A0C] flex items-center justify-center px-4">
      <div className="max-w-lg text-center space-y-5 border border-[#CE936D]/60 bg-[#E7CBB4]/35 p-10 sm:p-14">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Something went wrong
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          This page didn&apos;t load
        </h1>
        <p className="text-sm text-[#39303C] leading-relaxed">
          Please try again. If it keeps happening, come back in a few minutes.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Button onClick={() => retry()}>
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </Button>
          <Link href="/" className={buttonStyles({ variant: "outline" })}>
            Admin Console
          </Link>
        </div>
      </div>
    </div>
  );
}
