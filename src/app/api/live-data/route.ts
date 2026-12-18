import { NextResponse } from "next/server";

export const revalidate = 900;

const indicators = [
  { code: "NY.GDP.MKTP.KD.ZG", label: "Global GDP growth", unit: "%", group: "Economy" },
  { code: "FP.CPI.TOTL.ZG", label: "Global inflation", unit: "%", group: "Economy" },
  { code: "NV.IND.MANF.ZS", label: "Manufacturing value added", unit: "% of GDP", group: "Industry" },
  { code: "EG.USE.PCAP.KG.OE", label: "Energy use per person", unit: "kg oil equivalent", group: "Energy" }
];

async function getIndicator(item: typeof indicators[number]) {
  try {
    const response = await fetch(`https://api.worldbank.org/v2/country/WLD/indicator/${item.code}?format=json&per_page=8`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(9000) });
    if (!response.ok) throw new Error("World Bank request failed");
    const payload = await response.json();
    const rows = Array.isArray(payload?.[1]) ? payload[1] : [];
    const latest = rows.find((row: any) => row.value !== null && row.value !== undefined);
    return { ...item, value: latest?.value ?? null, year: latest?.date ?? null, source: "World Bank", sourceUrl: "https://data.worldbank.org/" };
  } catch {
    return { ...item, value: null, year: null, source: "World Bank", sourceUrl: "https://data.worldbank.org/" };
  }
}

async function getNews() {
  try {
    const params = new URLSearchParams({ query: "(industry OR manufacturing OR energy OR technology OR finance OR agriculture OR shipping)", mode: "ArtList", format: "json", maxrecords: "12", timespan: "7d", sort: "DateDesc" });
    const response = await fetch(`https://api.gdeltproject.org/api/v2/doc/doc?${params}`, { next: { revalidate: 900 }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("GDELT request failed");
    const payload = await response.json();
    return (payload.articles ?? []).slice(0, 12).map((a: any) => ({ title: a.title, url: a.url, domain: a.domain, publishedAt: a.seendate, sourceCountry: a.sourcecountry })).filter((a: any) => a.title && a.url);
  } catch { return []; }
}

export async function GET() {
  const [metrics, news] = await Promise.all([Promise.all(indicators.map(getIndicator)), getNews()]);
  return NextResponse.json({
    updatedAt: new Date().toISOString(), metrics, news,
    providers: [
      { name: "World Bank Open Data", url: "https://data.worldbank.org/", coverage: "Global economic and industrial indicators" },
      { name: "GDELT Project", url: "https://www.gdeltproject.org/", coverage: "Recent news coverage from monitored global sources" }
    ]
  }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
