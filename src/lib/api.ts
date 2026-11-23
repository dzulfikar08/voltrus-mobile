/**
 * The REST client: every call goes to the signed-in company's origin with
 * the session token. A 401 means the session ended (signed out elsewhere,
 * expired, user removed): the app forgets it and shows sign-in again.
 */
import { getSession, setSession, type Session, type SessionUser } from './session';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

/** Thrown when the server cannot be reached at all (no network, wrong host). */
export class NetworkError extends Error {}

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

async function errorOf(response: Response): Promise<ApiError> {
  const payload = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  const nested = typeof payload['error'] === 'object' && payload['error'] !== null ? (payload['error'] as Record<string, unknown>) : null;
  const message =
    (typeof payload['error'] === 'string' && payload['error']) ||
    (typeof payload['message'] === 'string' && payload['message']) ||
    (nested && typeof nested['message'] === 'string' && nested['message']) ||
    `HTTP ${response.status}`;
  return new ApiError(response.status, message, typeof payload['code'] === 'string' ? payload['code'] : undefined);
}

/**
 * The phone's HTTP stack may keep cookies; they must never decide the
 * session, and Better Auth wants an Origin on cookie-carrying writes, so
 * every call says which origin it is for.
 */
function headersFor(session: Pick<Session, 'origin'> & { token?: string }, hasBody: boolean): Record<string, string> {
  const headers: Record<string, string> = { Accept: 'application/json', Origin: session.origin };
  if (session.token) headers['Authorization'] = `Bearer ${session.token}`;
  if (hasBody) headers['Content-Type'] = 'application/json';
  return headers;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const session = getSession();
  if (!session) throw new ApiError(401, 'Not signed in.');
  let response: Response;
  try {
    response = await fetch(`${session.origin}${path}`, {
      method: options.method ?? 'GET',
      headers: headersFor(session, options.body !== undefined),
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
      credentials: 'omit',
    });
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') throw error;
    throw new NetworkError(session.origin.replace(/^https?:\/\//, ''));
  }
  if (response.status === 401 && getSession()?.token === session.token) {
    setSession(null);
    throw new ApiError(401, 'Signed out.');
  }
  if (!response.ok) throw await errorOf(response);
  return (await response.json()) as T;
}

export interface ListResponse<T> {
  count: number;
  results: T[];
  has_more?: boolean;
  next_offset?: number | null;
  total?: number;
}

/** Is a Voltrus company answering at this origin? (/healthz is public.) */
export async function probeCompany(origin: string): Promise<boolean> {
  try {
    const response = await fetch(`${origin}/healthz`, { headers: { Accept: 'application/json' }, credentials: 'omit' });
    if (!response.ok) return false;
    const payload = (await response.json()) as { ok?: boolean };
    return payload.ok === true;
  } catch {
    return false;
  }
}

/** Better Auth sign-in; the session token comes back in the set-auth-token header (bearer plugin). */
export async function signIn(origin: string, identifier: string, password: string): Promise<Session> {
  const byEmail = identifier.includes('@');
  let response: Response;
  try {
    response = await fetch(`${origin}/api/auth/sign-in/${byEmail ? 'email' : 'username'}`, {
      method: 'POST',
      headers: headersFor({ origin }, true),
      body: JSON.stringify(byEmail ? { email: identifier, password } : { username: identifier, password }),
      credentials: 'omit',
    });
  } catch {
    throw new NetworkError(origin.replace(/^https?:\/\//, ''));
  }
  if (!response.ok) throw await errorOf(response);
  const token = response.headers.get('set-auth-token');
  const payload = (await response.json()) as { user?: Record<string, unknown> };
  if (!token || !payload.user) throw new ApiError(500, 'The server did not return a session for the app. It may need updating.');
  const user = payload.user;
  const sessionUser: SessionUser = {
    id: String(user['id']),
    name: String(user['name'] ?? ''),
    username: typeof user['username'] === 'string' ? user['username'] : null,
    email: String(user['email'] ?? ''),
    role: user['role'] === 'OPS' ? 'OPS' : 'AGENT',
  };
  return { origin, token, user: sessionUser };
}

/** Ends the session on the server too; local sign-out happens whatever the server says. */
export async function signOutRemote(session: Session): Promise<void> {
  try {
    await fetch(`${session.origin}/api/auth/sign-out`, { method: 'POST', headers: headersFor(session, true), body: '{}', credentials: 'omit' });
  } catch {
    // offline: the token expires on its own
  }
}
