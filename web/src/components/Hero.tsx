import Link from 'next/link';
import { Icon } from './Icon';

/** Dải hero nền gradient; card tìm kiếm của ExploreView nổi đè lên mép dưới. */
export function Hero({
  eyebrow,
  title,
  subtitle,
  links,
  stats,
  children,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  links?: { href: string; label: string; count?: number }[];
  stats?: { label: string; value: string | number }[];
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 pt-4">
    <section className="relative isolate overflow-hidden rounded-3xl bg-brand-900 text-white">
      {/* Họa tiết nền */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_30rem_at_85%_-10%,rgba(32,75,217,0.85),transparent),radial-gradient(40rem_25rem_at_0%_120%,rgba(255,174,81,0.25),transparent)]" />
      <svg aria-hidden className="absolute inset-0 -z-10 h-full w-full opacity-[0.09]">
        <defs>
          <pattern id="hero-dots" width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M8 2l1.5 4 4.3.2-3.4 2.7 1.2 4.1L8 10.6 4.4 13l1.2-4.1L2.2 6.2 6.5 6z" fill="#ffae51" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-dots)" />
      </svg>
      <div className="px-6 pb-14 pt-10 md:px-12 md:pb-16 md:pt-14">
        {eyebrow && (
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
            <Icon name="pin" className="size-3.5" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-4 max-w-3xl text-[2rem] font-bold leading-[1.15] tracking-tight md:text-6xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-base text-gold-50/85 md:text-lg">{subtitle}</p>}
        {stats && stats.length > 0 && (
          <dl className="mt-6 flex flex-wrap gap-2">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse rounded-xl bg-white/15 px-3 py-2">
                <dt className="text-xs text-brand-50">{s.label}</dt>
                <dd className="text-xl font-bold text-white">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {links && links.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2 text-sm">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 font-medium ring-1 ring-white/20 transition hover:bg-white hover:text-brand-900"
              >
                {l.label}
                {l.count != null && <span className="text-xs opacity-70">{l.count}</span>}
              </Link>
            ))}
          </div>
        )}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
    </div>
  );
}
