import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'MAAT Console',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen bg-[#F6F2EA] text-[#171614] selection:bg-[#785A32]/15">
        {children}
      </body>
    </html>
  );
}
