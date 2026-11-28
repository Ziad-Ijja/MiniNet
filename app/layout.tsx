import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "MiniNet | A little closer",
  description:
    "A small space to share moments and keep in touch with your friends.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
