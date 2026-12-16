export default function OfflinePage() {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex items-center justify-center bg-[#F6F2EA] text-[#171614] px-6">
        <div className="max-w-md w-full border border-[rgba(23,22,20,0.16)] p-8 space-y-5 text-center">
          <p className="text-xs tracking-[0.22em] text-[#785A32]">MAAT · ماعت</p>
          <h1 className="font-display text-2xl font-normal">
            لا يوجد اتصال بالإنترنت
          </h1>
          <p className="text-sm text-[#5A554C] leading-relaxed">
            أنت تتصفح النسخة المحفوظة حالياً. أعد المحاولة عند استعادة الاتصال
            لعرض الكتالوج الحي وتتبع الطلبات.
          </p>
          <p className="text-sm text-[#5A554C] leading-relaxed" dir="ltr">
            You are currently offline. Reconnect to load live catalog objects
            and order tracking.
          </p>
          <a
            href="/ar"
            className="inline-flex h-11 px-6 bg-[#171614] text-[#F6F2EA] text-sm items-center justify-center"
          >
            إعادة المحاولة · Retry
          </a>
        </div>
      </body>
    </html>
  );
}
