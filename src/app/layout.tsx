import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { demoMode } from "@/lib/data";

export const metadata: Metadata = {
  title: "FairDorm · Dorms near your university, with real costs",
  description: "Find a dorm near campus with real monthly costs from verified tenants, reviews owners can't delete, and vacancy confirmed every week.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        {demoMode && (
          <div className="bg-check-50 px-4 py-2 text-center text-sm text-check-700">
            Demo mode: the database is not connected yet, so this shows sample data and sign-in is off.
          </div>
        )}
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
