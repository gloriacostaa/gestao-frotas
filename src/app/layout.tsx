import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { Abas } from "@/components/Abas";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Gestão de Frotas",
  description: "Cadastro de veículos e controle de utilizações da frota",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} min-h-screen bg-slate-50 text-slate-900 antialiased`}>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center gap-2 pt-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white" aria-hidden>🚗</span>
              <span className="text-lg font-bold">Gestão de Frotas</span>
            </div>
            <Abas />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
