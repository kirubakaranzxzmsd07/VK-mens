import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

const STORE_URL =
  process.env.NEXT_PUBLIC_STORE_URL ||
  (process.env.NEXT_PUBLIC_SERVICES_UNIFIED ? "/" : "http://localhost:3000");

export default function AdminNotFound() {
  return (
    <div className="min-h-[70vh] bg-[#EAE1D5] text-[#0D0A0C] flex items-center justify-center px-4">
      <div className="max-w-lg text-center space-y-5 border border-[#CE936D]/60 bg-[#E7CBB4]/35 p-10 sm:p-14">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Error 404 &middot; Admin Route Missing
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          Console View Not Found
        </h1>
        <p className="text-sm text-[#39303C] leading-relaxed">
          That admin route does not exist. Return to the Atelier Admin Console
          or open the customer storefront.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className={buttonStyles()}>
            <ArrowLeft className="h-4 w-4" />
            <span>Admin Console</span>
          </Link>
          <a
            href={STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonStyles({ variant: "outline" })}
          >
            <span>View Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
