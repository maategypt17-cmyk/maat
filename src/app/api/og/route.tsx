import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get('title') || 'MAAT · ماعت').slice(0, 90);
  const subtitle = (
    searchParams.get('subtitle') || 'Truth, balance, and order · Cairo'
  ).slice(0, 110);

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          backgroundColor: '#171614',
          color: '#F6F2EA',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '56px',
          border: '3px solid #785A32',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid rgba(120, 90, 50, 0.55)',
            paddingBottom: '24px',
            fontSize: '26px',
            letterSpacing: '0.24em',
            color: '#F6F2EA',
          }}
        >
          <span>MAAT · ماعت</span>
          <span style={{ color: '#785A32', fontSize: '20px', letterSpacing: '0.12em' }}>
            CAIRO
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            maxWidth: '960px',
          }}
        >
          <div
            style={{
              fontSize: '56px',
              lineHeight: 1.2,
              fontWeight: 400,
              color: '#F6F2EA',
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: '24px',
              color: '#EFEAE0',
              opacity: 0.85,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '18px',
            color: '#785A32',
            letterSpacing: '0.1em',
          }}
        >
          <span>EXACT MATERIALS · WORKING-DAY DELIVERY</span>
          <span>14-DAY RETURNS</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    },
  );
}
