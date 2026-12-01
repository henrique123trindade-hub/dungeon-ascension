import type { User } from 'firebase/auth';
import type { AdminAuditClientEntry } from './adminConfig';

interface EphemeralAdminSession {
  uid: string;
  sessionToken: string;
  expiresAtMs: number;
}

/**
 * In-memory ONLY admin session cache.
 * Never persisted to localStorage, sessionStorage, or cookies.
 * No owner email or secret is ever stored in client code.
 */
let activeSession: EphemeralAdminSession | null = null;

export function clearAdminSession(): void {
  activeSession = null;
}

export function hasActiveAdminSession(uid: string | null | undefined): boolean {
  if (!uid || !activeSession) return false;
  return activeSession.uid === uid && Date.now() < activeSession.expiresAtMs - 10_000;
}

async function getAuthHeaders(user: User, includeSession: boolean): Promise<Record<string, string> | null> {
  try {
    const idToken = await user.getIdToken(false);
    if (!idToken) return null;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Requested-With': 'DungeonAscension',
      Authorization: `Bearer ${idToken}`,
    };
    if (includeSession) {
      if (!activeSession || activeSession.uid !== user.uid) return null;
      headers['X-Admin-Session'] = activeSession.sessionToken;
    }
    return headers;
  } catch {
    return null;
  }
}

/**
 * Verifies with the backend server whether the currently signed-in Firebase user
 * is the game owner. Returns true ONLY when the server cryptographically validates
 * the Google Firebase ID token and issues an ephemeral admin session token.
 */
export async function verifyOwnerAdminSession(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) {
    activeSession = null;
    return false;
  }

  const headers = await getAuthHeaders(user, false);
  if (!headers) {
    activeSession = null;
    return false;
  }

  try {
    const res = await fetch('/api/admin/session', {
      method: 'POST',
      headers,
      body: JSON.stringify({}),
    });
    if (!res.ok) {
      activeSession = null;
      return false;
    }
    const data = (await res.json()) as {
      ok?: boolean;
      authorized?: boolean;
      uid?: string;
      sessionToken?: string;
      expiresAtIso?: string;
    };
    if (data.ok && data.authorized && data.sessionToken && data.uid === user.uid) {
      const expMs = data.expiresAtIso ? Date.parse(data.expiresAtIso) : Date.now() + 2 * 60 * 60 * 1000;
      activeSession = {
        uid: data.uid,
        sessionToken: data.sessionToken,
        expiresAtMs: Number.isFinite(expMs) ? expMs : Date.now() + 2 * 60 * 60 * 1000,
      };
      return true;
    }
    activeSession = null;
    return false;
  } catch {
    activeSession = null;
    return false;
  }
}

/**
 * Irreversibly marks a runId on the server as a test run so ranking validation
 * permanently rejects it regardless of client state.
 */
export async function taintRunOnServer(
  user: User | null,
  runId: string,
  reason = 'admin_test_mode'
): Promise<boolean> {
  if (!user || !runId) return false;
  if (!hasActiveAdminSession(user.uid)) {
    const ok = await verifyOwnerAdminSession(user);
    if (!ok) return false;
  }
  const headers = await getAuthHeaders(user, true);
  if (!headers) return false;

  try {
    const res = await fetch('/api/admin/taint-run', {
      method: 'POST',
      headers,
      body: JSON.stringify({ runId, reason }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Sends an administrative action audit entry to the server and automatically taints
 * any active runId associated with the action.
 */
export async function recordAdminAuditAction(
  user: User | null,
  payload: {
    category: string;
    action: string;
    summary: string;
    runId?: string | null;
  }
): Promise<AdminAuditClientEntry | null> {
  if (!user) return null;
  if (!hasActiveAdminSession(user.uid)) {
    const ok = await verifyOwnerAdminSession(user);
    if (!ok) return null;
  }
  const headers = await getAuthHeaders(user, true);
  if (!headers) return null;

  try {
    const res = await fetch('/api/admin/audit', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; entry?: AdminAuditClientEntry };
    return data.ok && data.entry ? data.entry : null;
  } catch {
    return null;
  }
}

export async function fetchAdminAuditLog(
  user: User | null,
  limit = 60
): Promise<{ entries: AdminAuditClientEntry[]; taintedRunCount: number } | null> {
  if (!user) return null;
  if (!hasActiveAdminSession(user.uid)) {
    const ok = await verifyOwnerAdminSession(user);
    if (!ok) return null;
  }
  const headers = await getAuthHeaders(user, true);
  if (!headers) return null;

  try {
    const res = await fetch(`/api/admin/audit?limit=${Math.max(1, Math.min(200, Math.floor(limit)))}`, {
      method: 'GET',
      headers,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      ok?: boolean;
      entries?: AdminAuditClientEntry[];
      taintedRunCount?: number;
    };
    if (!data.ok) return null;
    return {
      entries: Array.isArray(data.entries) ? data.entries : [],
      taintedRunCount: typeof data.taintedRunCount === 'number' ? data.taintedRunCount : 0,
    };
  } catch {
    return null;
  }
}
