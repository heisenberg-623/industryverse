# INDUSTRYVERSE

A premium, cinematic public knowledge platform exploring global industries, technologies, markets and trends.

## Stack
Next.js 15, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Lucide icons.

## Local development
Requires Node.js 20+.
```bash
npm install
cp .env.example .env.local
npm run dev
```

## AI research
The research endpoint requires an OpenAI API key. Set `OPENAI_API_KEY` as a server-side environment variable. API usage is billed separately by the provider.

## Cloudflare
This repository includes OpenNext Cloudflare configuration. Cloudflare Workers Builds can connect to this GitHub repository. Build and deployment settings should follow the current OpenNext Cloudflare guide: https://opennext.js.org/cloudflare

## Production work still needed
Authentication, editorial CMS, sourced/cited articles, live licensed data feeds, database migrations, abuse controls, privacy/terms, monitoring and accessibility review.
