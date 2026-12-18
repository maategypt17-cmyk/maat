import Link from 'next/link';

export default function RootNotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex items-center justify-center bg-ivory text-ink px-6">
        <div className="max-w-md w-full border-t border-b border-gold py-12 space-y-6 text-center">
          <p className="text-xs tracking-[0.2em] text-gold">MAAT · ماعت</p>
          <h1 className="font-display text-3xl font-normal text-green">
            الصفحة غير موجودة
          </h1>
          <p className="text-[15px] text-muted leading-[1.9]">
            تعذر العثور على الصفحة المطلوبة. يمكنك العودة إلى الواجهة الرئيسية أو تصفح الأقسام.
          </p>
          <p className="text-[15px] text-muted leading-[1.9]" dir="ltr">
            The requested page could not be found. Return home or explore our departments.
          </p>
          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <Link
              href="/"
              className="maat-btn-primary inline-flex px-7 text-sm items-center justify-center"
            >
              العودة للرئيسية
            </Link>
            <Link
              href="/en"
              className="maat-btn-secondary inline-flex px-7 text-sm items-center justify-center"
            >
              English Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
