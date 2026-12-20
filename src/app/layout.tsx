import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "WEB GRAFIX AI Interior Studio",
  description: "Transform room photographs into AI-powered interior design concepts."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
