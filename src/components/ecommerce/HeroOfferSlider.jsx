import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Sparkles,
  Truck,
  Wallet,
} from 'lucide-react';
import { MainContainer } from '@/components/common/MainContainer';
import { Skeleton } from '@/components/common/Feedback';
import { heroApi } from '@/features/hero/hero.api';
import { queryKeys } from '@/api/queryKeys';
import { cn } from '@/utils/cn';

const SLIDE_MS = 5500;

const HERO_IMAGE_LINKS = [
  'https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1920&q=85',
  'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1920&q=85',
];

const FALLBACK_SLIDES = [
  {
    id: 'fallback-1',
    badge: 'Limited Offer',
    title: 'Free shipping over ৳5,000',
    subtitle: 'Shop electronics, fashion, groceries and more with fast nationwide delivery across Bangladesh.',
    ctaLabel: 'Shop Deals',
    ctaLink: '/products?discounted=true',
    imageUrl: HERO_IMAGE_LINKS[0],
  },
  {
    id: 'fallback-2',
    badge: 'Flash Sale',
    title: 'Up to 20% off gadgets',
    subtitle: 'Smartwatches, earbuds, power banks and verified tech accessories from trusted vendors.',
    ctaLabel: 'Browse Gadgets',
    ctaLink: '/categories/cat-3',
    imageUrl: HERO_IMAGE_LINKS[1],
  },
  {
    id: 'fallback-3',
    badge: 'Heritage Picks',
    title: 'Tangail sarees & festive wear',
    subtitle: 'Discover handloom fashion from verified local stores — ready for Eid and everyday elegance.',
    ctaLabel: 'Explore Fashion',
    ctaLink: '/categories/cat-2',
    imageUrl: HERO_IMAGE_LINKS[2],
  },
  {
    id: 'fallback-4',
    badge: 'Pantry Essentials',
    title: 'Sylhet tea & kitchen staples',
    subtitle: 'Estate tea, organic rice, mustard oil and daily essentials delivered to your door.',
    ctaLabel: 'Shop Groceries',
    ctaLink: '/categories/cat-1',
    imageUrl: HERO_IMAGE_LINKS[3],
  },
  {
    id: 'fallback-5',
    badge: 'Grow With Us',
    title: 'Sell on Pochondo today',
    subtitle: 'Join verified merchants, reach buyers nationwide, and manage orders from one vendor dashboard.',
    ctaLabel: 'Become a Vendor',
    ctaLink: '/register/vendor',
    imageUrl: HERO_IMAGE_LINKS[4],
  },
];

export const HeroOfferSlider = () => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const { data: apiSlides = [], isLoading } = useQuery({
    queryKey: queryKeys.heroSlides.active,
    queryFn: heroApi.getActive,
  });

  const slides = apiSlides.length ? apiSlides : FALLBACK_SLIDES;
  const total = slides.length;
  const active = slides[index] || slides[0];

  useEffect(() => {
    setIndex(0);
  }, [total, apiSlides.length]);

  useEffect(() => {
    if (paused || total <= 1) return undefined;
    const timer = setInterval(() => {
      setIndex((current) => (current + 1) % total);
    }, SLIDE_MS);
    return () => clearInterval(timer);
  }, [paused, total]); 

  const goTo = (next) => {
    if (!total) return;
    setIndex((next + total) % total);
  };

  if (isLoading) {
    return (
      <section className="w-full border-b border-slate-200 bg-slate-100">
        <Skeleton className="h-115 w-full rounded-none sm:h-135 lg:h-155" />
      </section>
    );
  }

  return (
    <section
      className="group relative w-full overflow-hidden border-b border-slate-200 bg-slate-950"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Marketplace offers"
    >
      <div className="relative h-115 sm:h-135 lg:h-155">
        {/* Full-bleed vibrant photography */}
        {slides.map((slide, i) => {
          const src = slide.imageUrl || HERO_IMAGE_LINKS[i % HERO_IMAGE_LINKS.length];
          const isCurrent = i === index;
          return (
            <div
              key={slide.id}
              className={cn(
                'absolute inset-0 transition-opacity duration-700 ease-out',
                isCurrent ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
              )}
              aria-hidden={!isCurrent}
            >
              <img
                src={src}
                alt={slide.title}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = `/hero/slide-${(i % 5) + 1}.svg`;
                }}
                className={cn(
                  'h-full w-full object-cover object-center transition-transform duration-5500 ease-out',
                  isCurrent ? 'scale-100' : 'scale-105'
                )}
              />
              {/* Clean directional scrim: dark on left for readability, bright & vivid on right */}
              <div className="absolute inset-0 bg-linear-to-r from-slate-950/85 via-slate-950/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-32 bg-linear-to-r from-slate-950/75 via-slate-950/25 to-transparent" />
            </div>
          );
        })}

        {/* Editorial hero content */}
        <MainContainer className="relative z-20 flex h-full flex-col justify-between py-10 sm:py-12 lg:py-14">
          <div className="my-auto max-w-2xl space-y-5 text-white">
            {active?.badge ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-slate-950/45 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-widest text-cyan-200 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                <span>{active.badge}</span>
              </div>
            ) : null}

            <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
              {active?.title}
            </h1>

            {active?.subtitle ? (
              <p className="max-w-lg text-sm leading-relaxed text-slate-100/90 sm:text-base lg:text-[17px]">
                {active.subtitle}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to={active?.ctaLink || '/products'}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition-all hover:from-blue-500 hover:to-indigo-500 hover:shadow-xl"
              >
                <span>{active?.ctaLabel || 'Shop Now'}</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products"
                className="inline-flex h-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 text-sm font-semibold text-white backdrop-blur-md transition-all hover:border-white/50 hover:bg-white/20"
              >
                Explore Marketplace
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs font-medium text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-cyan-300" />
                Nationwide Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                72h Buyer Escrow
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-amber-300" />
                COD & Online Pay
              </span>
            </div>
          </div>

          {/* Bottom minimal horizontal campaign progress bar */}
          {total > 1 ? (
            <div className="hidden md:grid grid-cols-5 gap-3 pt-4">
              {slides.map((s, i) => {
                const isActive = i === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    className="group/tab text-left cursor-pointer focus:outline-none"
                  >
                    <div className="mb-2 h-0.5 w-full overflow-hidden rounded-full bg-white/25">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-500',
                          isActive
                            ? 'w-full bg-linear-to-r from-cyan-300 to-blue-400'
                            : 'w-0 bg-white/60 group-hover/tab:w-1/2'
                        )}
                      />
                    </div>
                    <p
                      className={cn(
                        'truncate text-xs font-semibold transition-colors',
                        isActive ? 'text-white' : 'text-white/60 group-hover/tab:text-white/90'
                      )}
                    >
                      <span className="mr-1.5 text-[10px] font-bold text-cyan-300/90">
                        0{i + 1}
                      </span>
                      {s.badge || s.title}
                    </p>
                    <p
                      className={cn(
                        'truncate text-[11px] transition-colors',
                        isActive ? 'text-slate-200' : 'text-white/45 group-hover/tab:text-white/75'
                      )}
                    >
                      {s.title}
                    </p>
                  </button>
                );
              })}
            </div>
          ) : null}
        </MainContainer>
      </div>

      {/* Subtle hover arrows */}
      {total > 1 ? (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous offer"
            className="absolute left-4 top-1/2 z-30 hidden -translate-y-1/2 rounded-full border border-white/20 bg-slate-950/30 p-2.5 text-white/80 backdrop-blur-md transition-all hover:border-white/50 hover:bg-white hover:text-slate-900 sm:inline-flex lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next offer"
            className="absolute right-4 top-1/2 z-30 hidden -translate-y-1/2 rounded-full border border-white/20 bg-slate-950/30 p-2.5 text-white/80 backdrop-blur-md transition-all hover:border-white/50 hover:bg-white hover:text-slate-900 sm:inline-flex lg:opacity-0 lg:group-hover:opacity-100 cursor-pointer"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Mobile dot indicators */}
          <div className="absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 md:hidden">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to offer ${i + 1}`}
                aria-current={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  'h-1.5 rounded-full transition-all cursor-pointer',
                  i === index ? 'w-7 bg-cyan-300' : 'w-2 bg-white/45 hover:bg-white/75'
                )}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
};

export default HeroOfferSlider;
