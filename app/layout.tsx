import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "MiniNet | A little closer",
  description:
    "A small space to share moments and keep in touch with your friends.",
};

// Applies the saved theme (or the OS preference) before first paint.
const themeScript = `try{var t=localStorage.getItem("mininet-theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // The theme class is set by the inline script before hydration.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
