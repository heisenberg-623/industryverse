import { NextResponse } from "next/server";

export const revalidate = 900;

const indicators = [
  { code: "NY.GDP.MKTP.KD.ZG", label: "Global GDP growth", unit: "%", group: "Economy" },
  { code: "FP.CPI.TOTL.ZG", label: "Global inflation", unit: "%", group: "Economy" },
  { code: "NV.IND.MANF.ZS", label: "Manufacturing value added", unit: "% of GDP", group: "Industry" },
  { code: "EG.USE.PCAP.KG.OE", label: "Energy use per person", unit: "kg oil equivalent", group: "Energy" },
  { code: "NV.IND.TOTL.ZS", label: "Industry value added", unit: "% of GDP", group: "Industry" },
  { code: "NV.AGR.TOTL.ZS", label: "Agriculture value added", unit: "% of GDP", group: "Agriculture" },
  { code: "NV.SRV.TOTL.ZS", label: "Services value added", unit: "% of GDP", group: "Services" },
  { code: "NE.EXP.GNFS.ZS", label: "Exports of goods and services", unit: "% of GDP", group: "Trade" },
  { code: "NE.IMP.GNFS.ZS", label: "Imports of goods and services", unit: "% of GDP", group: "Trade" },
  { code: "BX.KLT.DINV.WD.GD.ZS", label: "Foreign direct investment inflows", unit: "% of GDP", group: "Investment" },
  { code: "EG.FEC.RNEW.ZS", label: "Renewable energy consumption", unit: "% of total final energy", group: "Energy" },
  { code: "EG.ELC.ACCS.ZS", label: "Access to electricity", unit: "% of population", group: "Energy" }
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

async function getResearch() {
  try {
    const params = new URLSearchParams({ search: "industry technology energy manufacturing", "per-page": "8", sort: "publication_date:desc", select: "id,doi,title,publication_date,authorships,primary_location" });
    const response = await fetch(`https://api.openalex.org/works?${params}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("OpenAlex request failed");
    const payload = await response.json();
    return (payload.results ?? []).map((work: any) => ({
      title: work.title, date: work.publication_date, url: work.doi ?? work.primary_location?.landing_page_url ?? work.id,
      journal: work.primary_location?.source?.display_name ?? "Research publication",
      authors: (work.authorships ?? []).slice(0, 3).map((a: any) => a.author?.display_name).filter(Boolean).join(", ")
    })).filter((work: any) => work.title && work.url);
  } catch { return []; }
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
  const [metrics, news, research] = await Promise.all([Promise.all(indicators.map(getIndicator)), getNews(), getResearch()]);
  return NextResponse.json({
    updatedAt: new Date().toISOString(), metrics, news, research,
    providers: [
      { name: "World Bank Open Data", url: "https://data.worldbank.org/", coverage: "Global economic and industrial indicators" },
      { name: "GDELT Project", url: "https://www.gdeltproject.org/", coverage: "Recent news coverage from monitored global sources" },
      { name: "OpenAlex", url: "https://openalex.org/", coverage: "Scholarly works and research metadata" }
    ]
  }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
