"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from "framer-motion";
import {
  Heart,
  Menu,
  PackageSearch,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useStore } from "@/context/store-context";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/collections/new-arrivals", label: "New In" },
  { href: "/lookbook", label: "Lookbook" },
  { href: "/about", label: "About" },
];

const QUICK_CATEGORY_LINKS = [
  { href: "/collections/shirts", slug: "shirts", label: "Shirts" },
  { href: "/collections/t-shirts", slug: "t-shirts", label: "T-Shirts" },
  { href: "/collections/trousers", slug: "trousers", label: "Trousers" },
  { href: "/collections/pants", slug: "pants", label: "Pants" },
  { href: "/collections/polo-t-shirts", slug: "polo-t-shirts", label: "Polo T-Shirts" },
  { href: "/collections/hoodies", slug: "hoodies", label: "Hoodies" },
  { href: "/collections/gym-wear", slug: "gym-wear", label: "Gym Wear" },
];

const QUICK_EDIT_LINKS = [
  { href: "/collections/oversized-t-shirts", slug: "oversized-t-shirts", label: "Oversized" },
  { href: "/collections/best-sellers", slug: "best-sellers", label: "Best Sellers" },
  { href: "/collections/streetwear", slug: "streetwear", label: "Streetwear" },
  { href: "/collections/sale", slug: "sale", label: "Offers" },
];

const ALL_QUICK_LINKS = [...QUICK_CATEGORY_LINKS, ...QUICK_EDIT_LINKS];

function DesktopNavLinks() {
  const pathname = usePathname();
  return (
    <nav className="hidden lg:flex items-center gap-5 xl:gap-7 whitespace-nowrap">
      {NAV_LINKS.map((link) => {
        const isActive = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "relative inline-flex h-9 items-center whitespace-nowrap shrink-0 text-[11px] uppercase tracking-[0.18em] leading-none transition-colors",
              isActive
                ? "text-[#EAE1D5] font-semibold"
                : "text-[#EAE1D5]/85 hover:text-white"
            )}
          >
            {link.label}
            {isActive && (
              <motion.span
                layoutId="desktop-nav-underline"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
                className="absolute inset-x-0 bottom-1 h-[1.5px] bg-[#D44725]"
              />
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function CollectionQuickBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activeCat =
    pathname === "/shop"
      ? searchParams.get("category")
      : pathname.startsWith("/collections/")
        ? pathname.replace("/collections/", "")
        : null;

  return (
    <div className="w-full overflow-x-auto [scrollbar-width:none]">
      <div className="mx-auto flex w-max min-w-full max-w-7xl items-center justify-center gap-4 lg:gap-6 px-4 sm:px-8 h-10 whitespace-nowrap">
        {QUICK_CATEGORY_LINKS.map((cat) => {
          const isActive = activeCat === cat.slug;
          return (
            <Link
              key={cat.href}
              href={cat.href}
              className={cn(
                "relative inline-flex h-full items-center shrink-0 whitespace-nowrap text-[10px] uppercase tracking-[0.2em] leading-none transition-colors font-medium",
                isActive
                  ? "text-white font-semibold"
                  : "text-[#EAE1D5]/85 hover:text-white"
              )}
            >
              {cat.label}
              {isActive && (
                <motion.span
                  layoutId="category-quick-underline"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="absolute inset-x-0 bottom-1.5 h-[1.5px] bg-[#D44725]"
                />
              )}
            </Link>
          );
        })}

        <span aria-hidden="true" className="h-3 w-px shrink-0 bg-white/25" />

        {QUICK_EDIT_LINKS.map((cat) => {
          const isActive = activeCat === cat.slug;
          return (
            <Link
              key={cat.href}
              href={cat.href}
              className={cn(
                "relative inline-flex h-full items-center shrink-0 whitespace-nowrap text-[10px] uppercase tracking-[0.2em] leading-none transition-colors font-medium",
                isActive
                  ? "text-[#D44725] font-semibold"
                  : "text-[#CE936D] hover:text-white"
              )}
            >
              {cat.label}
              {isActive && (
                <motion.span
                  layoutId="category-quick-underline"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="absolute inset-x-0 bottom-1.5 h-[1.5px] bg-[#D44725]"
                />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const ANNOUNCEMENTS = [
  "SEASON 01 MENSWEAR · EVERY ESSENTIAL UNDER ₹999",
  "COMPLIMENTARY SHIPPING ON ORDERS ABOVE ₹1,499",
  "EXTRA 10% OFF ₹599+ WITH CODE ATELIER10",
  "FLAT ₹150 OFF ₹799+ WITH CODE VK150",
];

export function Navbar() {
  const { cartCount, wishlistIds, openCart, openWishlist, openSearch } =
    useStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    const next = latest > 36;
    if (next !== scrolled) setScrolled(next);
  });

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        scrolled ? "shadow-md" : "shadow-none"
      )}
    >
      {/* Scrolling Announcement Bar */}
      <div className="flex h-8 items-center overflow-hidden bg-[#0D0A0C] text-[#EAE1D5] select-none border-b border-white/10">
        <div className="animate-vk-marquee">
          {[...ANNOUNCEMENTS, ...ANNOUNCEMENTS].map((msg, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-6 pr-6 text-[10px] sm:text-[11px] uppercase tracking-[0.22em] leading-none whitespace-nowrap"
            >
              <span>{msg}</span>
              <span className="h-1 w-1 rounded-full bg-[#D44725]" />
            </span>
          ))}
        </div>
      </div>

      {/* Main Sticky Header — uniform dark translucent Image-1 bar across scroll & all pages */}
      <div className="border-b transition-colors duration-300 backdrop-blur-md bg-[#0D0A0C]/80 border-white/15 text-[#EAE1D5]">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 px-3.5 sm:px-8">
          {/* Left Navigation */}
          <div className="flex items-center justify-start min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden -ml-1 inline-flex h-9 w-8 items-center justify-center transition-colors cursor-pointer text-[#EAE1D5] hover:text-[#D44725]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Suspense
              fallback={
                <nav className="hidden lg:flex items-center gap-5 xl:gap-7 whitespace-nowrap">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="inline-flex h-9 items-center whitespace-nowrap text-[11px] uppercase tracking-[0.18em] leading-none text-[#EAE1D5]/85"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>
              }
            >
              <DesktopNavLinks />
            </Suspense>
          </div>

          {/* Center Brand Mark — mathematically centered on a single crisp baseline */}
          <Link
            href="/"
            className="justify-self-center inline-flex h-9 items-center justify-center whitespace-nowrap shrink-0 px-1 sm:px-3 font-serif text-[15px] sm:text-xl lg:text-[22px] tracking-[0.16em] sm:tracking-[0.26em] font-normal uppercase leading-none transition-colors -translate-y-[1px] text-[#EAE1D5]"
          >
            VK FOR MEN
          </Link>

          {/* Right Actions */}
          <div className="flex items-center justify-end gap-2.5 sm:gap-5 whitespace-nowrap min-w-0">
            <button
              type="button"
              onClick={openSearch}
              className="inline-flex h-9 items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] leading-none whitespace-nowrap shrink-0 transition-colors cursor-pointer text-[#EAE1D5] hover:text-[#CE936D]"
              aria-label="Open Live Search"
            >
              <Search className="h-4 w-4 stroke-[1.5]" />
              <span className="hidden xl:inline">Search</span>
            </button>

            <Link
              href="/track-order"
              className="hidden xl:inline-flex h-9 items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] leading-none whitespace-nowrap shrink-0 transition-colors text-[#EAE1D5]/85 hover:text-white"
              aria-label="Track Order"
            >
              <PackageSearch className="h-4 w-4 stroke-[1.5]" />
              <span>Track</span>
            </Link>

            <Link
              href="/account"
              className="inline-flex h-9 items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] leading-none whitespace-nowrap shrink-0 transition-colors text-[#EAE1D5] hover:text-[#CE936D]"
              aria-label="Account"
            >
              <User className="h-4 w-4 stroke-[1.5]" />
              <span className="hidden xl:inline">Account</span>
            </Link>

            <a
              href={
                process.env.NEXT_PUBLIC_ADMIN_URL ||
                (process.env.NEXT_PUBLIC_SERVICES_UNIFIED
                  ? "/admin"
                  : "http://localhost:3001")
              }
              className="hidden sm:inline-flex h-9 items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] leading-none whitespace-nowrap shrink-0 transition-colors text-[#EAE1D5]/85 hover:text-white"
              aria-label="Admin Console"
            >
              <Shield className="h-4 w-4 stroke-[1.5]" />
              <span className="hidden 2xl:inline">Admin</span>
            </a>

            <button
              type="button"
              onClick={openWishlist}
              className="relative inline-flex h-9 w-5 sm:w-6 items-center justify-center shrink-0 transition-colors cursor-pointer text-[#EAE1D5] hover:text-[#D44725]"
              aria-label="Open Wishlist Drawer"
            >
              <Heart className="h-4 w-4 stroke-[1.5]" />
              {wishlistIds.length > 0 && (
                <span className="absolute -right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#D44725] text-[8px] font-semibold text-[#EAE1D5]">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={openCart}
              className="relative inline-flex h-9 items-center gap-1.5 whitespace-nowrap shrink-0 leading-none transition-colors cursor-pointer text-[#EAE1D5] hover:text-[#CE936D]"
              aria-label="Open Shopping Bag"
            >
              <ShoppingBag className="h-4 w-4 stroke-[1.5]" />
              <motion.span
                key={cartCount}
                initial={{ scale: 0.85, opacity: 0.7 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="hidden sm:inline text-[11px] uppercase tracking-[0.18em]"
              >
                Bag ({cartCount})
              </motion.span>
              {cartCount > 0 && (
                <motion.span
                  key={`mobile-${cartCount}`}
                  initial={{ scale: 0.6 }}
                  animate={{ scale: 1 }}
                  className="sm:hidden absolute -right-1.5 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#D44725] text-[8px] font-semibold text-[#EAE1D5]"
                >
                  {cartCount}
                </motion.span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Category & Collection Quick-Bar */}
      <div className="hidden md:block border-b backdrop-blur-sm transition-colors duration-300 bg-[#0D0A0C]/70 border-white/10">
        <Suspense
          fallback={
            <div className="w-full overflow-x-auto [scrollbar-width:none]">
              <div className="mx-auto flex w-max min-w-full max-w-7xl items-center justify-center gap-4 lg:gap-6 px-4 sm:px-8 h-10 whitespace-nowrap">
                {ALL_QUICK_LINKS.map((cat) => (
                  <Link
                    key={cat.href}
                    href={cat.href}
                    className="inline-flex h-full items-center shrink-0 text-[10px] uppercase tracking-[0.2em] leading-none text-[#EAE1D5]/85"
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>
          }
        >
          <CollectionQuickBar />
        </Suspense>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-[#0D0A0C]/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3 }}
              className="fixed inset-y-0 left-0 z-50 w-80 max-w-[85vw] bg-[#EAE1D5] p-8 flex flex-col justify-between border-r border-[#CE936D] overflow-y-auto"
            >
              <div>
                <div className="flex items-center justify-between border-b border-[#CE936D] pb-5">
                  <span className="font-serif text-lg tracking-[0.22em] uppercase text-[#0D0A0C]">
                    VK FOR MEN
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="text-[#0D0A0C] hover:text-[#D44725]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="mt-7 flex flex-col gap-3.5">
                  {NAV_LINKS.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="font-serif text-2xl text-[#0D0A0C] hover:text-[#D44725] transition-colors"
                    >
                      {link.label}
                    </Link>
                  ))}
                </nav>

                <div className="mt-6 border-t border-[#CE936D] pt-5 space-y-2.5">
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#D44725] font-medium">
                    Categories
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_CATEGORY_LINKS.map((cat) => (
                      <Link
                        key={cat.href}
                        href={cat.href}
                        onClick={() => setMobileOpen(false)}
                        className="border border-[#CE936D] bg-[#E7CBB4]/45 px-2.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors"
                      >
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-[#6B94B6] font-medium pt-2">
                    Curated Edits
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {QUICK_EDIT_LINKS.map((cat) => (
                      <Link
                        key={cat.href}
                        href={cat.href}
                        onClick={() => setMobileOpen(false)}
                        className="border border-[#6B94B6]/60 bg-[#6B94B6]/10 px-2 py-2 text-[10px] uppercase tracking-[0.12em] text-center text-[#0D0A0C] hover:border-[#D44725] hover:text-[#D44725] transition-colors"
                      >
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-6 border-t border-[#CE936D] pt-5 flex flex-col gap-3">
                  <Link
                    href="/track-order"
                    onClick={() => setMobileOpen(false)}
                    className="text-sm uppercase tracking-[0.18em] text-[#0D0A0C] hover:text-[#D44725]"
                  >
                    Track Order
                  </Link>
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="text-sm uppercase tracking-[0.18em] text-[#0D0A0C] hover:text-[#D44725]"
                  >
                    Client Account
                  </Link>
                  <Link
                    href="/faq"
                    onClick={() => setMobileOpen(false)}
                    className="text-sm uppercase tracking-[0.18em] text-[#0D0A0C] hover:text-[#D44725]"
                  >
                    FAQ &amp; Policies
                  </Link>
                  <a
                    href={
                      process.env.NEXT_PUBLIC_ADMIN_URL ||
                      (process.env.NEXT_PUBLIC_SERVICES_UNIFIED
                        ? "/admin"
                        : "http://localhost:3001")
                    }
                    onClick={() => setMobileOpen(false)}
                    className="text-sm uppercase tracking-[0.18em] text-[#39303C] hover:text-[#D44725]"
                  >
                    Atelier Admin
                  </a>
                </div>
              </div>

              <div className="border-t border-[#CE936D] mt-6 pt-5 text-xs text-[#39303C] space-y-1">
                <p className="uppercase tracking-[0.18em] text-[#D44725] font-medium">
                  Instagram @vk_for_men
                </p>
                <p>Complimentary shipping above ₹1,499</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
