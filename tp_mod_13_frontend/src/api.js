const API_BASE_URL = 'http://localhost:3001';

export function parseError(data, fallback) {
  if (data && typeof data === 'object') {
    if (Array.isArray(data.message)) {
      const joined = data.message.filter((item) => typeof item === 'string').join(', ');
      if (joined) {
        return joined;
      }
    }
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }
    if (typeof data.error === 'string' && data.error.trim()) {
      return data.error;
    }
  }
  return fallback;
}

function createApiError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function parseJsonSafe(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export async function loginRequest(username, password) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(parseError(data, 'Login gagal'), response.status);
  }
  return data;
}

export async function fetchTasks(token) {
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(parseError(data, 'Gagal mengambil daftar task'), response.status);
  }
  return Array.isArray(data) ? data : [];
}

export async function createTaskRequest(token, payload) {
  const { title, description, priority } = payload;
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ title, description, priority }),
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(parseError(data, 'Gagal menambahkan task'), response.status);
  }
  return data;
}

export async function deleteTaskRequest(token, id) {
  const response = await fetch(`${API_BASE_URL}/tasks/${id}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await parseJsonSafe(response);
  if (!response.ok) {
    throw createApiError(parseError(data, 'Gagal menghapus task'), response.status);
  }
  return data;
}
