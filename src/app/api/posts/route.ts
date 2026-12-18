import { NextResponse } from "next/server";

export const revalidate = 900;

const sectors = [
  { name: "All industries", key: "all", terms: [] },
  { name: "Technology & AI", key: "technology", terms: ["technology","artificial intelligence","software","semiconductor","cybersecurity","cloud"] },
  { name: "Energy", key: "energy", terms: ["energy","oil","gas","solar","wind","electricity","battery","nuclear"] },
  { name: "Manufacturing", key: "manufacturing", terms: ["manufacturing","factory","industrial production","robotics","automation"] },
  { name: "Agriculture & Food", key: "agriculture", terms: ["agriculture","farming","food","crop","livestock","fertilizer"] },
  { name: "Finance", key: "finance", terms: ["finance","banking","financial","investment","insurance","fintech"] },
  { name: "Healthcare", key: "healthcare", terms: ["healthcare","health","medical","pharmaceutical","biotechnology","hospital"] },
  { name: "Automotive & Mobility", key: "automotive", terms: ["automotive","vehicle","electric vehicle","mobility","automobile"] },
  { name: "Transport & Logistics", key: "logistics", terms: ["shipping","logistics","transport","aviation","freight","supply chain"] },
  { name: "Construction & Real Estate", key: "construction", terms: ["construction","real estate","infrastructure","building","property"] },
  { name: "Media & Telecom", key: "media", terms: ["media","telecommunications","telecom","streaming","gaming","5g"] },
  { name: "Mining & Materials", key: "mining", terms: ["mining","metals","minerals","steel","lithium","critical minerals"] }
];

function classify(text: string) {
  const value = text.toLowerCase();
  const matches = sectors.slice(1).map((sector) => ({
    key: sector.key,
    score: sector.terms.reduce((score, term) => score + (value.includes(term) ? 1 : 0), 0)
  })).sort((a,b) => b.score - a.score);
  return matches[0]?.score ? matches[0].key : "general";
}

async function getNews() {
  const query = '(industry OR manufacturing OR agriculture OR energy OR technology OR finance OR healthcare OR automotive OR shipping OR construction OR mining OR telecommunications)';
  const params = new URLSearchParams({ query, mode: "ArtList", format: "json", maxrecords: "50", timespan: "7d", sort: "DateDesc" });
  const response = await fetch(`https://api.gdeltproject.org/api/v2/doc/doc?${params}`, { next: { revalidate: 900 }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("News feed unavailable");
  const payload = await response.json();
  return (payload.articles ?? []).map((a: any) => ({
    id: a.url,
    type: "article",
    title: a.title,
    url: a.url,
    source: a.domain ?? "News publisher",
    date: a.seendate ?? null,
    country: a.sourcecountry ?? null,
    sector: classify(`${a.title ?? ""} ${a.domain ?? ""}`)
  })).filter((item: any) => item.title && item.url);
}

async function getResearch() {
  const params = new URLSearchParams({
    search: "industry technology manufacturing agriculture energy finance healthcare transport",
    "per-page": "20",
    sort: "publication_date:desc",
    select: "id,doi,title,publication_date,authorships,primary_location"
  });
  const response = await fetch(`https://api.openalex.org/works?${params}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Research feed unavailable");
  const payload = await response.json();
  return (payload.results ?? []).map((work: any) => ({
    id: work.id,
    type: "research",
    title: work.title,
    url: work.doi ?? work.primary_location?.landing_page_url ?? work.id,
    source: work.primary_location?.source?.display_name ?? "OpenAlex research index",
    date: work.publication_date ?? null,
    authors: (work.authorships ?? []).slice(0, 3).map((a: any) => a.author?.display_name).filter(Boolean).join(", "),
    sector: classify(work.title ?? "")
  })).filter((item: any) => item.title && item.url);
}

export async function GET() {
  const [newsResult, researchResult] = await Promise.allSettled([getNews(), getResearch()]);
  const news = newsResult.status === "fulfilled" ? newsResult.value : [];
  const research = researchResult.status === "fulfilled" ? researchResult.value : [];
  const posts = [...news, ...research].sort((a: any, b: any) => (b.date ?? "").localeCompare(a.date ?? ""));
  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    posts,
    sectors: sectors.map(({ name, key }) => ({ name, key })),
    providers: [
      { name: "GDELT Project", url: "https://www.gdeltproject.org/", coverage: "Global news discovery and article metadata" },
      { name: "OpenAlex", url: "https://openalex.org/", coverage: "Open scholarly research metadata" },
      { name: "FAOSTAT", url: "https://www.fao.org/faostat/", coverage: "Food and agriculture statistics" },
      { name: "UNIDO Statistics", url: "https://stat.unido.org/", coverage: "Industrial development and manufacturing statistics" },
      { name: "WTO Data", url: "https://data.wto.org/", coverage: "International trade statistics and resources" },
      { name: "World Bank Open Data", url: "https://data.worldbank.org/", coverage: "Global economic and development indicators" },
      { name: "UNCTAD Data Hub", url: "https://unctadstat.unctad.org/", coverage: "Trade, investment, technology and development" }
    ],
    sourceStatus: { news: newsResult.status, research: researchResult.status }
  }, { headers: { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" } });
}
