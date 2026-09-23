import { getSketches } from '@/lib/sketches';
import HomeClient from '@/components/layout/HomeClient';

// Gists must always be fetched live from GitHub — never prerendered at build time.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const sketches = await getSketches();
  return <HomeClient sketches={sketches} />;
}
