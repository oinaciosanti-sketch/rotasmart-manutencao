import type { Metadata } from "next";
import "./globals.css";
import "./permissions.css";
import "./portal.css";
import "./execution.css";
import "leaflet/dist/leaflet.css";
import { AuthProvider } from "./components/AuthProvider";

export const metadata: Metadata = {
  title: "RotaSmart Manutenção",
  manifest: "/rs-manifest.webmanifest",
  icons: {icon: "/rs-icon-192.png", apple: "/rs-icon-192.png"},
  description: "Planejamento inteligente de rotas de manutenção"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
