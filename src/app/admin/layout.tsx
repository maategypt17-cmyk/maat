import type { Metadata } from 'next';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export const metadata: Metadata = {
  title: 'MAAT Console',
  description: 'MAAT store administration console',
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen bg-[#F6F2EA] text-[#171614]">
        <ErrorBoundary>{children}</ErrorBoundary>
      </body>
    </html>
  );
}
