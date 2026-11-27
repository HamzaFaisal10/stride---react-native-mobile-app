import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const archivo = localFont({ variable: "--font-display", src: [{ path: "../fonts/Archivo_800ExtraBold.ttf", weight: "800" }] });
const manrope = localFont({
  variable: "--font-body",
  src: [
    { path: "../fonts/Manrope_400Regular.ttf", weight: "400" },
    { path: "../fonts/Manrope_500Medium.ttf", weight: "500" },
    { path: "../fonts/Manrope_600SemiBold.ttf", weight: "600" },
    { path: "../fonts/Manrope_700Bold.ttf", weight: "700" },
    { path: "../fonts/Manrope_800ExtraBold.ttf", weight: "800" },
  ],
});

export const metadata: Metadata = {
  title: { default: "Stride — Online coaching with Ryan Hale", template: "%s · Stride" },
  description: "Personal training programmes, workout logging, nutrition targets and weekly check-ins with your coach.",
};

export const viewport: Viewport = { themeColor: "#15171C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${manrope.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
