import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { site } from "@/config/site";
import "./globals.css";

const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-mono",
    display: "swap",
});

const description = site.metaDescription;

export const metadata: Metadata = {
    metadataBase: new URL(site.url),
    title: site.metaTitle,
    description,
    icons: {
        icon: "/assets/favicon.png",
    },
    openGraph: {
        title: site.metaTitle,
        description,
        url: site.url,
        siteName: site.brand,
        type: "website",
        // images come from app/opengraph-image.tsx (file convention)
    },
    twitter: {
        card: "summary_large_image",
        title: site.metaTitle,
        description,
    },
};

const themeInit = `try{var t=localStorage.getItem('os-theme');if(t==='night'||t==='day')document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInit }} />
            </head>
            <body className="antialiased">
                {children}
            </body>
        </html>
    );
}
