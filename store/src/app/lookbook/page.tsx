import { Suspense } from "react";
import type { Metadata } from "next";
import { getLookbookEntries } from "@/lib/catalog/queries";
import { LookbookGridClient } from "@/components/lookbook/lookbook-grid-client";

export const metadata: Metadata = {
  title: "Lookbook",
  description: "VK FOR MEN seasonal campaign photography and editorial looks.",
};

async function LookbookContent() {
  const entries = await getLookbookEntries();
  return <LookbookGridClient entries={entries} />;
}

export default function LookbookPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center text-xs uppercase tracking-[0.25em] text-[#5E5850]">
          Loading Lookbook...
        </div>
      }
    >
      <LookbookContent />
    </Suspense>
  );
}
