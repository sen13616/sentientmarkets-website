import AssetPage from '@/app/components/assetpage/AssetPage';

type Props = { params: Promise<{ ticker: string }> };

export async function generateMetadata({ params }: Props) {
  const { ticker } = await params;
  return { title: `${ticker.toUpperCase()} — SentientMarkets` };
}

export default async function CommodityPage({ params }: Props) {
  const { ticker } = await params;
  return <AssetPage ticker={ticker} />;
}
