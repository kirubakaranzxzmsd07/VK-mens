import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] bg-[#EAE1D5] text-[#0D0A0C] flex items-center justify-center px-4">
      <div className="max-w-lg text-center space-y-5 border border-[#CE936D]/60 bg-[#E7CBB4]/35 p-10 sm:p-14">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Error 404 &middot; Archive Missing
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-normal">
          Silhouette Not Found
        </h1>
        <p className="text-sm text-[#39303C] leading-relaxed">
          The page or piece you requested has moved out of our current seasonal
          archive. Browse our full collection instead.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/shop" className={buttonStyles()}>
            <span>Shop All Menswear</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/" className={buttonStyles({ variant: "outline" })}>
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
