import type {
  ConnectAvatarTone,
  ConnectCategory,
  ConnectComment,
  ConnectDatabase,
  ConnectNotification,
  ConnectPost,
  ConnectProfile,
  ConnectReport,
} from '../types/connect';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    ...init,
  });
  if (!res.ok) {
    let message = 'Əməliyyat zamanı xəta baş verdi.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore json parse error
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export function fetchConnectBootstrap(): Promise<ConnectDatabase> {
  return requestJson<ConnectDatabase>('/api/connect/bootstrap');
}

export function createConnectPost(payload: {
  content: string;
  category: ConnectCategory;
}): Promise<ConnectPost> {
  return requestJson<ConnectPost>('/api/connect/posts', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deleteConnectPost(id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/connect/posts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function toggleConnectLike(id: string): Promise<ConnectPost> {
  return requestJson<ConnectPost>(`/api/connect/posts/${encodeURIComponent(id)}/like`, {
    method: 'POST',
  });
}

export function toggleConnectRepost(id: string): Promise<ConnectPost> {
  return requestJson<ConnectPost>(`/api/connect/posts/${encodeURIComponent(id)}/repost`, {
    method: 'POST',
  });
}

export function incrementConnectShare(id: string): Promise<ConnectPost> {
  return requestJson<ConnectPost>(`/api/connect/posts/${encodeURIComponent(id)}/share`, {
    method: 'POST',
  });
}

export function toggleConnectBookmark(id: string): Promise<ConnectPost> {
  return requestJson<ConnectPost>(`/api/connect/posts/${encodeURIComponent(id)}/bookmark`, {
    method: 'POST',
  });
}

export function addConnectComment(
  postId: string,
  text: string
): Promise<{ post: ConnectPost; comment: ConnectComment }> {
  return requestJson<{ post: ConnectPost; comment: ConnectComment }>(
    `/api/connect/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    }
  );
}

export function submitConnectReport(
  postId: string,
  reason: string,
  details: string
): Promise<ConnectReport> {
  return requestJson<ConnectReport>(`/api/connect/posts/${encodeURIComponent(postId)}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason, details }),
  });
}

export function markAllConnectNotificationsRead(): Promise<ConnectNotification[]> {
  return requestJson<ConnectNotification[]>('/api/connect/notifications/read-all', {
    method: 'POST',
  });
}

export function updateConnectProfile(payload: {
  name: string;
  handle: string;
  bio: string;
  avatarTone: ConnectAvatarTone;
}): Promise<ConnectProfile> {
  return requestJson<ConnectProfile>('/api/connect/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
