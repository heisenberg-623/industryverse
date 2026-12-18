"use client";

import { useEffect, useMemo, useState } from "react";
import { BookOpen, ExternalLink, Newspaper, Search } from "lucide-react";

type Post = { id: string; type: "article" | "research"; title: string; url: string; source: string; date?: string | null; country?: string | null; authors?: string; sector: string };
type Feed = { updatedAt: string; posts: Post[]; sectors: { name: string; key: string }[]; providers: { name: string; url: string; coverage: string }[] };

export default function PostsHub() {
  const [feed, setFeed] = useState<Feed | null>(null);
  const [sector, setSector] = useState("all");
  const [kind, setKind] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const response = await fetch("/api/posts", { cache: "no-store" });
        if (!response.ok) throw new Error("The public posts feed is temporarily unavailable.");
        const result = await response.json();
        if (active) { setFeed(result); setError(""); }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Could not load public posts.");
      } finally { if (active) setLoading(false); }
    };
    load();
    const timer = window.setInterval(load, 15 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);

  const visible = useMemo(() => (feed?.posts ?? []).filter(post =>
    (sector === "all" || post.sector === sector) &&
    (kind === "all" || post.type === kind) &&
    (post.title + " " + post.source + " " + (post.authors ?? "")).toLowerCase().includes(query.toLowerCase())
  ), [feed, sector, kind, query]);

  return <section className="live-panel">
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div><p className="eyebrow">THE INDUSTRYVERSE KNOWLEDGE NETWORK</p><h2 className="section-title">Industry posts & publications</h2><p className="mt-3 max-w-2xl text-slate-400">Discover public industry coverage and scholarly research from across the world, with links back to the original publishers.</p></div>
      <span className="rounded-full border border-emerald-300/20 px-3 py-2 text-xs text-emerald-200">Free public sources</span>
    </div>
    <div className="mb-5 grid gap-3 md:grid-cols-[1fr_auto]">
      <label className="searchbox"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search posts, topics or publishers..." className="w-full"/></label>
      <div className="flex flex-wrap gap-2">
        {["all","article","research"].map(value => <button key={value} onClick={()=>setKind(value)} className={`rounded-full border px-4 py-2 text-xs capitalize ${kind===value ? "border-indigo-300 bg-indigo-300/15 text-indigo-100" : "border-white/10 text-slate-400"}`}>{value === "all" ? "All posts" : value === "article" ? "News & articles" : "Research"}</button>)}
      </div>
    </div>
    <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
      {(feed?.sectors ?? [{name:"All industries",key:"all"}]).map(item => <button key={item.key} onClick={()=>setSector(item.key)} className={`shrink-0 rounded-full border px-4 py-2 text-xs ${sector===item.key ? "border-indigo-300 bg-indigo-300/15 text-indigo-100" : "border-white/10 text-slate-400"}`}>{item.name}</button>)}
    </div>
    {error && <p className="mb-4 rounded-xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm text-amber-100">{error}</p>}
    {loading && !feed ? <p className="py-8 text-sm text-slate-400">Loading global industry posts…</p> :
      <><div className="mb-4 flex items-center justify-between text-xs text-slate-500"><span>{visible.length} results · latest 7 days of news plus indexed research</span><span>Auto-refreshes every 15 minutes</span></div>
      <div className="grid gap-3 md:grid-cols-2">
        {visible.slice(0, 30).map((post) => <a key={post.id} href={post.url} target="_blank" rel="noreferrer" className="news-row group block">
          <div className="mb-3 flex items-center justify-between gap-3"><span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-widest text-indigo-200">{post.type === "article" ? <Newspaper size={13}/> : <BookOpen size={13}/>} {post.type === "article" ? "Industry article" : "Research paper"}</span><ExternalLink size={14} className="shrink-0 text-slate-500"/></div>
          <h3 className="text-sm font-semibold leading-6 text-slate-100 group-hover:text-indigo-200">{post.title}</h3>
          <p className="mt-3 text-xs text-slate-500">{post.source}{post.country ? " · " + post.country : ""}{post.date ? " · " + post.date : ""}</p>
          {post.authors && <p className="mt-2 text-xs text-slate-500">{post.authors}</p>}
        </a>)}
      </div>
      {visible.length === 0 && <p className="py-8 text-sm text-slate-400">No matching posts found. Try another industry or search term.</p>}
      </>
    }
    <div className="mt-10 border-t border-white/10 pt-7"><h3 className="mb-4 text-lg font-semibold">Free industry information libraries</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{(feed?.providers ?? []).map(provider => <a key={provider.name} href={provider.url} target="_blank" rel="noreferrer" className="provider-row block"><p className="font-medium text-slate-200">{provider.name} <ExternalLink size={13} className="ml-1 inline"/></p><p className="mt-1 text-xs leading-5 text-slate-400">{provider.coverage}</p></a>)}</div><p className="mt-4 text-xs leading-5 text-slate-500">INDUSTRYVERSE displays discovery metadata and short titles, not full copyrighted articles. Open the original source for the complete publication. Each source has its own access and reuse terms.</p></div>
    {feed?.updatedAt && <p className="mt-6 text-right text-xs text-slate-500">Feed fetched: {new Date(feed.updatedAt).toLocaleString()}</p>}
  </section>;
}
