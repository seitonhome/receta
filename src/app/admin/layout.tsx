import type { Metadata } from "next";
import "../globals.css";

// /admin lives outside [locale], so it needs its own root layout.
export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-cream text-cacao font-sans antialiased">{children}</body>
    </html>
  );
}
