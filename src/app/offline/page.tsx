export default function OfflinePage() {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen flex items-center justify-center bg-ivory text-ink px-6">
        <div className="max-w-md w-full border-t border-b border-gold py-12 space-y-6 text-center">
          <p className="text-xs tracking-[0.2em] text-gold">MAAT · ماعت</p>
          <h1 className="font-display text-3xl font-normal text-green">
            لا يوجد اتصال بالإنترنت
          </h1>
          <p className="text-[15px] text-muted leading-[1.9]">
            أنت تتصفح النسخة المحفوظة حالياً. أعد المحاولة عند استعادة الاتصال
            لعرض الكتالوج الحي وتتبع الطلبات.
          </p>
          <p className="text-[15px] text-muted leading-[1.9]" dir="ltr">
            You are currently offline. Reconnect to browse live collections
            and track orders.
          </p>
          <a
            href="/"
            className="maat-btn-primary inline-flex px-8 text-sm items-center justify-center"
          >
            إعادة المحاولة · Retry
          </a>
        </div>
      </body>
    </html>
  );
}
