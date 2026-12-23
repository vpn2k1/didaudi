import Link from 'next/link';
import { brand } from '@/config/brand';

export function Logo() {
  return (
    <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-md shadow-black/30 ring-1 ring-gold-400/40">
      <svg viewBox="0 0 24 24" className="size-6 text-gold-400 drop-shadow-sm">
        <path fill="currentColor" d="M12 2.5l2.6 6.9 7.4.3-5.8 4.6 2 7.1L12 17.3l-6.2 4.1 2-7.1L2 9.7l7.4-.3z" />
      </svg>
    </span>
  );
}

const NAV = [
  { href: '/', label: 'Khám phá' },
  { href: '/tinh-thanh', label: 'Tỉnh/thành' },
  { href: '/chuyen-di', label: 'Chuyến đi' },
  { href: '/da-luu', label: 'Đã lưu' },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 text-ink backdrop-blur">
      <div className="mx-auto flex min-h-[72px] max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
        <Link href="/" className="flex items-center gap-2.5 text-[19px] font-extrabold tracking-tight text-brand-900">
          <Logo />
          <span className="hidden min-[360px]:inline">{brand.name}</span>
        </Link>
        <nav aria-label="Điều hướng chính" className="flex min-w-0 items-center gap-0.5 overflow-x-auto text-sm font-semibold text-muted">
          {NAV.map((n, i) => (
            <Link key={n.href} href={n.href} className={`whitespace-nowrap rounded-full px-3 py-2 sm:px-4 sm:py-2.5 transition hover:bg-brand-50 hover:text-brand-700 ${i === 0 ? 'bg-brand-50 text-brand-700' : ''}`}>
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
