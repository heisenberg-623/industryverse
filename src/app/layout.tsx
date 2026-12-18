import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "INDUSTRYVERSE — Explore Every Industry",
  description: "A universe of knowledge about industries, companies, technologies and global trends, powered by AI research."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
