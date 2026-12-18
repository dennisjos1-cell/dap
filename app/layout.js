import "./globals.css";

export const metadata = {
  title: "IBS Hyderabad — DAP Portal",
  description: "Digital Assistantship Program (DAP) — IBS Hyderabad",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased text-slate-900 bg-ibs-canvas">
        {children}
      </body>
    </html>
  );
}
