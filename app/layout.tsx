import Navbar from "./components/ui/Navbar";
import "./globals.css";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="nord">
      <body className="min-h-screen layout-globals">
        <Navbar />
        {children}
      </body>
    </html>
  );
}
