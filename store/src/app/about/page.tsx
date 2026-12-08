import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers, Ruler, ShieldCheck } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { EditorialMediaFrame } from "@/components/ui/editorial-media";

export const metadata: Metadata = {
  title: "Our Atelier & Craft",
  description:
    "The philosophy behind VK FOR MEN: luxury proportions, combed cotton weights, and transparent under-₹999 pricing across 7 menswear essentials.",
};

export default function AboutPage() {
  return (
    <div className="bg-[#EAE1D5] text-[#0D0A0C]">
      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-[#CE936D]/50">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
            House Ethos · Est. India
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-tight">
            Architectural Menswear. Priced Without Pretense.
          </h1>
          <p className="text-sm sm:text-base text-[#39303C] leading-relaxed">
            VK FOR MEN builds repeatable wardrobe essentials without bloated retail
            markups. From crisp cotton poplin shirting and 240 GSM crew tees to
            double-pleated trousers and 420 GSM loopback hoodies, every silhouette stays
            priced under ₹999.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/shop" className={buttonStyles({ size: "lg" })}>
              <span>Explore Full Collection</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/lookbook"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              View Seasonal Lookbook
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 relative aspect-[4/3] w-full border border-[#CE936D]/60 bg-[#0D0A0C] overflow-hidden">
          <EditorialMediaFrame
            src="/images/catalog/banner-campaign-detail.jpg"
            alt="VK FOR MEN Atelier Craftsmanship"
            label="VK FOR MEN Atelier"
            sublabel="Fabric & Pattern Craft"
            dark
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 py-16 lg:py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-[10px] uppercase tracking-[0.28em] text-[#6B94B6] font-medium">
            Three Founding Pillars
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-normal">
            Built for Repeatable Daily Uniforms
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Layers,
              title: "Milled Fabric Weight",
              copy: "Every textile is specified by weight and shrinkage resistance — pre-washed cotton poplin shirting, heavy rib-collar jersey, and structured loopback fleece.",
            },
            {
              icon: Ruler,
              title: "Calibrated Proportions",
              copy: "Graded across Indian shoulder and torso blocks so relaxed oversized tees never feel sloppy and pleated trousers drape cleanly over leather shoes or trainers.",
            },
            {
              icon: ShieldCheck,
              title: "Honest Direct Pricing",
              copy: "Direct workshop partnerships let us maintain tight stitch density and pre-shrunk finishing while keeping the entire capsule fairly priced.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="border border-[#CE936D]/60 bg-[#E7CBB4]/30 p-7 space-y-4"
              >
                <Icon className="h-5 w-5 text-[#D44725]" />
                <h3 className="font-serif text-2xl">{item.title}</h3>
                <p className="text-xs sm:text-sm text-[#39303C] leading-relaxed">
                  {item.copy}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 7 Categories Promise */}
      <section className="bg-[#0D0A0C] text-[#EAE1D5] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#CE936D]">
              Focused Capsule System
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-normal">
              Seven Categories. Zero Clutter.
            </h2>
            <p className="text-sm text-[#EAE1D5]/80 leading-relaxed">
              Instead of chasing fleeting micro-trends, our studio refines seven
              core menswear silhouettes season after season.
            </p>
          </div>
          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { name: "Shirts", slug: "shirts" },
              { name: "T-Shirts", slug: "t-shirts" },
              { name: "Trousers", slug: "trousers" },
              { name: "Pants", slug: "pants" },
              { name: "Polo T-Shirts", slug: "polo-t-shirts" },
              { name: "Hoodies", slug: "hoodies" },
              { name: "Gym Wear", slug: "gym-wear" },
            ].map((cat) => (
              <Link
                key={cat.slug}
                href={`/collections/${cat.slug}`}
                className="border border-[#CE936D]/35 bg-white/5 px-4 py-3 flex items-center gap-2 text-xs uppercase tracking-[0.16em] transition-colors hover:border-[#D44725] hover:bg-white/10"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#D44725]" />
                <span>{cat.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
