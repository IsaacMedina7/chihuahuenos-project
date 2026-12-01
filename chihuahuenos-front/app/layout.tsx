import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Providers from "@/providers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { getServerUser } from "@/helpers/session";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Chihuahueños | Boletos de Autobús en Línea",
  description: "Consulta de horarios, selección de asientos y compra de boletos de autobús",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialUser = getServerUser();

  return (
    <html lang="es">
      <body className={`${inter.className} min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900`}>
        <Providers>
          <Navbar initialUser={initialUser} />
          <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}