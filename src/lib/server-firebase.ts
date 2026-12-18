import firebaseConfig from '../../firebase-applet-config.json';

export const ADMIN_ALLOWLIST_EMAIL = 'maategypt17@gmail.com';

export interface VerifiedAdminContext {
  email: string;
  uid: string;
  idToken: string;
}

export async function verifyAdminRequest(
  request: Request,
): Promise<VerifiedAdminContext | null> {
  const authHeader = request.headers.get('authorization') ?? '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match) return null;

  const idToken = match[1].trim();
  if (!idToken) return null;

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      users?: Array<{
        localId: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (
      !user ||
      user.emailVerified !== true ||
      user.email?.toLowerCase() !== ADMIN_ALLOWLIST_EMAIL.toLowerCase()
    ) {
      return null;
    }
    return {
      email: user.email,
      uid: user.localId,
      idToken,
    };
  } catch {
    return null;
  }
}

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { timestampValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export function toFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (typeof value === 'number') {
    if (Number.isInteger(value)) return { integerValue: String(value) };
    return { doubleValue: value };
  }
  if (typeof value === 'string') return { stringValue: value };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) {
    return { arrayValue: { values: value.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function fromFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return val.booleanValue;
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) return val.timestampValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values ?? []).map((item) => fromFirestoreValue(item));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields ?? {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function docToPlain<T>(docObj: {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}): T & { id: string } {
  const id = docObj.name?.split('/').pop() ?? '';
  const out: Record<string, unknown> = { id };
  for (const [k, v] of Object.entries(docObj.fields ?? {})) {
    out[k] = fromFirestoreValue(v);
  }
  return out as T & { id: string };
}

export async function firestoreGetDoc<T>(
  collectionName: string,
  docId: string,
  idToken: string,
): Promise<(T & { id: string }) | null> {
  const res = await fetch(
    `${FIRESTORE_BASE}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`,
    {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: 'no-store',
    },
  );
  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`Firestore GET ${collectionName}/${docId} failed (${res.status})`);
  }
  const data = (await res.json()) as {
    name?: string;
    fields?: Record<string, FirestoreValue>;
  };
  return docToPlain<T>(data);
}

export async function firestoreListCollection<T>(
  collectionName: string,
  idToken: string,
  pageSize = 200,
): Promise<(T & { id: string })[]> {
  const res = await fetch(
    `${FIRESTORE_BASE}/${encodeURIComponent(collectionName)}?pageSize=${pageSize}`,
    {
      headers: { Authorization: `Bearer ${idToken}` },
      cache: 'no-store',
    },
  );
  if (!res.ok) {
    throw new Error(`Firestore LIST ${collectionName} failed (${res.status})`);
  }
  const data = (await res.json()) as {
    documents?: Array<{ name?: string; fields?: Record<string, FirestoreValue> }>;
  };
  return (data.documents ?? []).map((d) => docToPlain<T>(d));
}

export async function firestoreSetDoc(
  collectionName: string,
  docId: string,
  payload: Record<string, unknown>,
  idToken: string,
): Promise<void> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined) {
      fields[k] = toFirestoreValue(v);
    }
  }
  const res = await fetch(
    `${FIRESTORE_BASE}/${encodeURIComponent(collectionName)}/${encodeURIComponent(docId)}`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields }),
      cache: 'no-store',
    },
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firestore SET ${collectionName}/${docId} failed: ${errText}`);
  }
}
