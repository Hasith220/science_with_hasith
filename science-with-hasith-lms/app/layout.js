import "./globals.css";

export const metadata = {
  title: "Science With Hasith — Smart Class & Student Portal",
  description: "Grade 6-11 Science Class Management, QR Attendance & Student Portal",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
