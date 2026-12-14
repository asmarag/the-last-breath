
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "THE LAST BREATH – Son nəfəsin sirri",
  description:
    "7–9-cu sinif şagirdləri üçün interaktiv ekoloji təhsil platforması.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="az">
      <body>{children}</body>
    </html>
  );
}
