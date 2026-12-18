import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import { cn } from "@/lib/utils";
import { ConfirmProvider } from "@/components/ConfirmProvider";
import { ToastProvider } from "@/components/ToastProvider";
import { Toaster } from "@/components/ui/sonner";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

// Komponen memanggil huruf ini lewat namanya ('Inter', 'Fraunces', 'JetBrains Mono')
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-fraunces" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });

export const metadata: Metadata = {
  title: "KostaHub — Sistem Manajemen Peternakan",
  description: "Platform monitoring dan manajemen peternakan multi-farm berbasis web.",
  applicationName: "KostaHub",
  // iOS: bisa "Tambahkan ke Layar Utama" dan berjalan seperti aplikasi (syarat push di iPhone)
  appleWebApp: { capable: true, title: "KostaHub", statusBarStyle: "default" },
};

// Warna bar browser di HP mengikuti latar krem aplikasi
export const viewport: Viewport = {
  themeColor: "#F2EDE0",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={cn("antialiased", "font-sans", inter.variable, fraunces.variable, jetbrainsMono.variable)}>
      <body className="bg-[#F2EDE0] text-[#0D140F] min-h-screen" style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}>
        <ConfirmProvider>
          <ToastProvider>
            {children}
            {/* Satu Toaster global untuk semua pemanggilan toast() dari sonner */}
            <Toaster theme="light" position="top-right" richColors />
          </ToastProvider>
        </ConfirmProvider>
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
