'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { brand } from '@/config/brand';
import { Icon, type IconName } from './Icon';

export function Logo() {
  return <Image src="/mit.png" alt="" width={44} height={44} className="size-11" />;
}

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Khám phá', icon: 'compass' },
  { href: '/da-luu', label: 'Đã lưu', icon: 'bookmark' },
  { href: '/chuyen-di', label: 'Chuyến đi', icon: 'route' },
];

function useActive() {
  const path = usePathname();
  const active = NAV.slice(1).find((n) => path.startsWith(n.href))?.href ?? '/';
  /** Màn trong một chuyến có thanh đầu trang và nút riêng trên điện thoại. */
  return { active, inTrip: path.startsWith('/chuyen-di/') };
}

export function SiteHeader() {
  const { active, inTrip } = useActive();
  return (
    <header className={`sticky top-0 z-40 border-b border-line bg-surface text-ink ${inTrip ? 'hidden lg:block' : ''}`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-extrabold tracking-tight">
          <Logo />
          {brand.name}
        </Link>
        <nav aria-label="Điều hướng chính" className="hidden h-full items-stretch gap-6 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={active === n.href ? 'page' : undefined}
              className={`flex items-center border-b-[3px] px-1 pt-[3px] ${active === n.href ? 'border-brand-600 font-bold text-brand-600' : 'border-transparent text-muted hover:text-brand-600'}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { active, inTrip } = useActive();
  if (inTrip) return null;
  return (
    <div className="h-[72px] md:hidden">
      <nav aria-label="Điều hướng chính" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active === n.href ? 'page' : undefined} className={`flex h-[68px] flex-col items-center justify-center gap-1 text-[13px] ${active === n.href ? 'font-bold text-brand-600' : 'text-muted'}`}>
            <Icon name={n.icon} className="size-6" />
            {n.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
