import { Commissioner } from "next/font/google";
import "./globals.css";
import AuthProvider from "@/authprovider";
import { ConvexClientProvider } from "./ConvexClientProvider";

// Το Geist δεν έχει ελληνικά. Το Commissioner έχει.
const commissioner = Commissioner({
  variable: "--font-commissioner",
  subsets: ["latin", "greek"],
});

export const metadata = {
  title: { default: "Cozy Corner", template: "%s | Cozy Corner" },
  description: "Βρες άτομα για τα μαθήματα, τα hobby και τις ομάδες σου.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="el" className={`${commissioner.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AuthProvider>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
