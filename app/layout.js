import "./globals.css";

export const metadata = {
  title: "IBS Hyderabad — DAP Portal",
  description:
    "Digital Assistantship Program (DAP) coordination portal for event coverage, content verification, Gemini idea studio, performance reviews, and stipend tracking.",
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
