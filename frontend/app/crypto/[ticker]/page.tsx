import AssetPage from '@/app/components/AssetPage';

type Props = { params: Promise<{ ticker: string }> };

export async function generateMetadata({ params }: Props) {
  const { ticker } = await params;
  return { title: `${ticker.toUpperCase()} — SentientMarkets` };
}

export default async function CryptoPage({ params }: Props) {
  const { ticker } = await params;
  return <AssetPage ticker={ticker} />;
}
