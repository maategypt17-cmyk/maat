import { NextResponse } from 'next/server';
import firebaseConfig from '../../../../firebase-applet-config.json';

export const dynamic = 'force-dynamic';

export async function GET() {
  const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/test/connection`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok && res.status !== 404) {
      return NextResponse.json(
        {
          ok: false,
          firestore: 'error',
          status: res.status,
          timestamp: new Date().toISOString(),
        },
        {
          status: 503,
          headers: { 'Cache-Control': 'no-store' },
        },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        firestore: 'reachable',
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        firestore: 'unreachable',
        error: err instanceof Error ? err.message : 'Health check failed',
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store' },
      },
    );
  }
}
