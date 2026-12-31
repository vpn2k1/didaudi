import { notFound, permanentRedirect } from 'next/navigation';
import { intentBySlug } from '@/lib/intents';

/** Link cũ /goi-y/du-lich… → /goi-y?intent=travel, giữ các tham số khác. */
export default async function OldIntentPage({ params, searchParams }: { params: Promise<{ intent: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const intent = intentBySlug((await params).intent);
  if (!intent) notFound();
  const rest = Object.entries(await searchParams).flatMap(([k, v]) => (k !== 'intent' && typeof v === 'string' ? [[k, v]] : []));
  permanentRedirect(`/goi-y?${new URLSearchParams([['intent', intent.id], ...rest])}`);
}
