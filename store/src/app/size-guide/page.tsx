import type { Metadata } from "next";
import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Size & Fit Guide",
  description: "Tailoring and garment measurement guide for VK FOR MEN.",
};

export default function SizeGuidePage() {
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-8 py-14 lg:py-20 space-y-12 text-[#0D0A0C]">
      <div className="space-y-3 border-b border-[#CE936D]/50 pb-6">
        <p className="text-[10px] uppercase tracking-[0.28em] text-[#D44725] font-medium">
          Atelier Proportions
        </p>
        <h1 className="font-serif text-4xl font-normal">Size &amp; Fit Guide</h1>
        <p className="text-sm text-[#39303C]">
          All measurements are in inches unless stated otherwise. Compare
          against a well-fitting shirt, polo, or hoodie in your wardrobe.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl">
          Shirts, T-Shirts, Polo T-Shirts, Hoodies &amp; Gym Tops
        </h2>
        <div className="overflow-x-auto bg-white border border-[#CE936D]/60 p-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CE936D]/60 uppercase tracking-[0.16em] text-[#39303C]">
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 pr-4">Chest</th>
                <th className="py-3 pr-4">Shoulder</th>
                <th className="py-3 pr-4">Sleeve</th>
                <th className="py-3">Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CE936D]/40">
              <tr><td className="py-3 font-medium">S</td><td>38.5</td><td>17.5</td><td>24.5</td><td>27.5</td></tr>
              <tr><td className="py-3 font-medium">M</td><td>40.5</td><td>18.2</td><td>25.0</td><td>28.2</td></tr>
              <tr><td className="py-3 font-medium">L</td><td>42.5</td><td>19.0</td><td>25.5</td><td>29.0</td></tr>
              <tr><td className="py-3 font-medium">XL</td><td>44.5</td><td>19.6</td><td>26.0</td><td>29.8</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl">Trousers &amp; Pants</h2>
        <div className="overflow-x-auto bg-white border border-[#CE936D]/60 p-4">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#CE936D]/60 uppercase tracking-[0.16em] text-[#39303C]">
                <th className="py-3 pr-4">Size</th>
                <th className="py-3 pr-4">Waist</th>
                <th className="py-3 pr-4">Front Rise</th>
                <th className="py-3">Outseam</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#CE936D]/40">
              <tr><td className="py-3 font-medium">30</td><td>30.5</td><td>11.5</td><td>41.0</td></tr>
              <tr><td className="py-3 font-medium">32</td><td>32.5</td><td>11.8</td><td>41.5</td></tr>
              <tr><td className="py-3 font-medium">34</td><td>34.5</td><td>12.2</td><td>42.0</td></tr>
              <tr><td className="py-3 font-medium">36</td><td>36.5</td><td>12.5</td><td>42.5</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="pt-4">
        <Link href="/shop" className={buttonStyles()}>
          Return to Shop
        </Link>
      </div>
    </div>
  );
}
