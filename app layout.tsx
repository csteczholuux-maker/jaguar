import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Jaguar Message - Secure Messaging App',
  description: 'Aplikasi pesan aman dengan fitur lengkap',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}