import "./globals.css";

export const metadata = {
  title: "Vintage, Home & Luxury Curator",
  description: "A private organizer for resale inventory, photos, and listing progress.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
