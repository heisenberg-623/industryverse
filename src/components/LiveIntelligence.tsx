"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, ExternalLink, RefreshCw } from "lucide-react";

type Metric = { code: string; label: string; unit: string; group: string; value: number | null; year: string | null; source: string; sourceUrl: string };
type Article = { title: string; url: string; domain?: string; publishedAt?: string; sourceCountry?: string };
type ResearchWork = { title: string; date?: string; url: string; journal?: string; authors?: string };\ntype Snapshot = { updatedAt: string; metrics: Metric[]; news: Article[]; research: ResearchWork[]; providers: { name: string; url: string; coverage: string }[] };

export default function LiveIntelligence() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setError(""); const response = await fetch("/api/live-data", { cache: "no-store" }); if (!response.ok) throw new Error("Live data is temporarily unavailable."); setData(await response.json()); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not load live data."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); const timer = window.setInterval(load, 15 * 60 * 1000); return () => window.clearInterval(timer); }, [load]);
  const value = (m: Metric) => m.value === null ? "Not available" : `${new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(m.value)} ${m.unit}`;
  return <section className="live-panel">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">CONNECTED DATA STREAMS</p><h2 className="section-title">Live industry intelligence</h2><p className="mt-3 text-slate-400">Global indicators and recent industry coverage from open data providers.</p></div><button onClick={load} className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-slate-200 hover:border-indigo-300/60"><RefreshCw size={15} className={loading ? "animate-spin" : ""}/> Refresh</button></div>
    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-400"><span className="inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/5 px-3 py-1.5 text-emerald-200"><Activity size={13}/> Open data connected</span><span>Dashboard refreshes every 15 minutes; source release schedules vary.</span></div>
    {error && <p className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-100">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{(data?.metrics ?? []).map(m => <article key={m.code} className="metric-card"><p className="text-xs tracking-widest text-indigo-200">{m.group.toUpperCase()}</p><h3 className="mt-3 min-h-10 text-sm text-slate-300">{m.label}</h3><p className="mt-3 text-2xl font-semibold text-white">{loading && !data ? "Loading…" : value(m)}</p><p className="mt-2 text-xs text-slate-500">{m.year ? `Latest available year: ${m.year}` : "No observation returned"} · <a className="text-indigo-200 underline" href={m.sourceUrl} target="_blank" rel="noreferrer">{m.source}</a></p></article>)}</div>
    <div className="mt-10 grid gap-8 lg:grid-cols-[1.25fr_.75fr]"><div><div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold">Industry news radar</h3><span className="text-xs text-slate-500">Last 7 days · GDELT</span></div><div className="space-y-3">{loading && !data ? <p className="text-sm text-slate-400">Loading recent coverage…</p> : data?.news.length ? data.news.map((a,i) => <a key={a.url+i} href={a.url} target="_blank" rel="noreferrer" className="news-row group block"><div className="flex items-start justify-between gap-3"><div><h4 className="text-sm font-medium leading-6 text-slate-200 group-hover:text-indigo-200">{a.title}</h4><p className="mt-2 text-xs text-slate-500">{a.domain ?? "News source"}{a.sourceCountry ? ` · ${a.sourceCountry}` : ""}{a.publishedAt ? ` · ${a.publishedAt}` : ""}</p></div><ExternalLink size={15} className="mt-1 shrink-0 text-slate-500"/></div></a>) : <p className="text-sm text-slate-400">No news results available right now. Try refreshing later.</p>}</div></div>
    <aside><h3 className="mb-4 text-xl font-semibold">Open data providers</h3><div className="space-y-3">{(data?.providers ?? [{name:"World Bank Open Data",url:"https://data.worldbank.org/",coverage:"Global economic and industrial indicators"},{name:"GDELT Project",url:"https://www.gdeltproject.org/",coverage:"Recent global news coverage"}]).map(p => <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="provider-row block"><p className="font-medium text-slate-200">{p.name} <ExternalLink className="ml-1 inline" size={13}/></p><p className="mt-1 text-xs leading-5 text-slate-400">{p.coverage}</p></a>)}</div><p className="mt-4 text-xs leading-5 text-slate-500">Headlines link to original publishers. Economic indicators are released periodically and are not tick-by-tick market prices.</p></aside></div>
    <div className="mt-10"><div className="mb-4 flex items-center justify-between"><h3 className="text-xl font-semibold">Research & innovation feed</h3><span className="text-xs text-slate-500">OpenAlex · scholarly metadata</span></div><div className="grid gap-3 md:grid-cols-2">{(data?.research ?? []).map((work,i) => <a key={work.url+i} href={work.url} target="_blank" rel="noreferrer" className="news-row group block"><h4 className="text-sm font-medium leading-6 text-slate-200 group-hover:text-indigo-200">{work.title}</h4><p className="mt-2 text-xs text-slate-500">{work.journal ?? "Research publication"}{work.date ? ` · ${work.date}` : ""}</p>{work.authors && <p className="mt-1 text-xs text-slate-500">{work.authors}</p>}</a>)}</div></div>
    {data?.updatedAt && <p className="mt-8 text-right text-xs text-slate-500">Dashboard fetched: {new Date(data.updatedAt).toLocaleString()}</p>}
  </section>;
}
