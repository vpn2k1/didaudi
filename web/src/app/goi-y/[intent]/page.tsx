import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PlannerView } from '@/components/planner/PlannerView';
import { brand } from '@/config/brand';
import { INTENTS, intentBySlug } from '@/lib/intents';
import { api } from '@/lib/server';

type Params = Promise<{ intent: string }>;

export function generateStaticParams() {
  return INTENTS.map((i) => ({ intent: i.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const intent = intentBySlug((await params).intent);
  if (!intent) return {};
  return {
    title: `Gợi ý ${intent.title.toLowerCase()}`,
    description: `${intent.description} – ${brand.name}`,
    alternates: { canonical: `/goi-y/${intent.slug}` },
  };
}

export const dynamic = 'force-dynamic';

export default async function IntentPage({ params }: { params: Params }) {
  const intent = intentBySlug((await params).intent);
  if (!intent) notFound();
  const [meta, provinces] = await Promise.all([api().meta(), api().provinces()]);

  return (
    <>
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-6 md:pt-10">
        <nav aria-label="Breadcrumb" className="text-sm text-muted">
          <Link href="/" className="hover:text-brand-600">
            ‹ ĐiĐâuĐi
          </Link>{' '}
          / <span className="font-medium text-ink">Tùy chọn</span>
        </nav>
        <h1 className="mt-4 text-4xl font-bold tracking-tight md:text-6xl">{intent.title}</h1>
        <p className="mt-3 max-w-2xl text-muted md:text-lg">{intent.description}</p>
        <nav aria-label="Chọn nhu cầu" className="mt-6 flex gap-2 overflow-x-auto pb-1 text-sm [scrollbar-width:none]">
          {INTENTS.map((i) => (
            <Link
              key={i.id}
              href={`/goi-y/${i.slug}`}
              aria-current={i.id === intent.id ? 'page' : undefined}
              className={`shrink-0 rounded-full px-4 py-2 font-semibold transition ${i.id === intent.id ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'}`}
            >
              {i.short}
            </Link>
          ))}
        </nav>
      </section>
      <PlannerView intent={intent} meta={meta} provinces={provinces} />
    </>
  );
}
