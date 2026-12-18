import Link from 'next/link';

export default function RootNotFound() {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex items-center justify-center bg-[#F6F2EA] text-[#171614] px-6">
        <div className="max-w-md w-full border border-[rgba(23,22,20,0.16)] p-8 space-y-5 text-center">
          <p className="text-xs tracking-[0.22em] text-[#785A32]">MAAT · ماعت</p>
          <h1 className="font-display text-2xl font-normal">
            الصفحة غير موجودة
          </h1>
          <p className="text-sm text-[#5A554C] leading-relaxed">
            تعذر العثور على الصفحة المطلوبة. يمكنك العودة إلى الواجهة الرئيسية أو تصفح المجموعة.
          </p>
          <p className="text-sm text-[#5A554C] leading-relaxed" dir="ltr">
            The requested page could not be found. Return home or explore the collection.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex h-11 px-6 bg-[#171614] text-[#F6F2EA] text-sm items-center justify-center"
            >
              العودة للرئيسية
            </Link>
            <Link
              href="/en"
              className="inline-flex h-11 px-6 border border-[rgba(23,22,20,0.28)] text-[#171614] text-sm items-center justify-center"
            >
              English Home
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
