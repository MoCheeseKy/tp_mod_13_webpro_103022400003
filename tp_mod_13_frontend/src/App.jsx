import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Clock,
  LogIn,
  LogOut,
  Plus,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import {
  createTaskRequest,
  deleteTaskRequest,
  fetchTasks,
  loginRequest,
} from './api';

const PASTEL_COLORS = [
  '#FFD1C7',
  '#E6CCB8',
  '#D2F4A6',
  '#FFF29C',
  '#FFC8DD',
  '#CDE5FF',
  '#E2D4FF',
];

const PRIORITY_LABELS = {
  low: 'Rendah',
  medium: 'Sedang',
  high: 'Tinggi',
  urgent: 'Urgent',
};

function getInitialToken() {
  return localStorage.getItem('token') || '';
}

function getInitialColors() {
  const raw = localStorage.getItem('task_colors');
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    localStorage.removeItem('task_colors');
    return {};
  }
}

function pickRandomPastel(excludeColor) {
  const pool = PASTEL_COLORS.filter((color) => color !== excludeColor);
  const source = pool.length > 0 ? pool : PASTEL_COLORS;
  return source[Math.floor(Math.random() * source.length)];
}

function getPriorityLabel(value) {
  const lower = typeof value === 'string' ? value.toLowerCase() : 'medium';
  return PRIORITY_LABELS[lower] || 'Sedang';
}

function formatTaskDateTime(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    return { dateText: '-', timeText: '-' };
  }
  const dateText = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timeText = date.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return { dateText, timeText };
}

function App() {
  const [token, setToken] = useState(getInitialToken);
  const [taskColors, setTaskColors] = useState(getInitialColors);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [taskError, setTaskError] = useState('');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [creatingTask, setCreatingTask] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const clearSession = useCallback((message = '') => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setTasks([]);
    setTaskError('');
    setLoginError(message);
  }, []);

  const handleUnauthorized = useCallback(() => {
    clearSession('Sesi telah berakhir. Silakan login kembali.');
  }, [clearSession]);

  useEffect(() => {
    if (!token) {
      return;
    }

    let cancelled = false;

    async function loadTasks() {
      setLoadingTasks(true);
      setTaskError('');
      try {
        const list = await fetchTasks(token);
        if (!cancelled) {
          setTasks(list);
        }
      } catch (err) {
        if (cancelled) {
          return;
        }
        if (err?.status === 401) {
          handleUnauthorized();
        } else {
          setTaskError(err?.message || 'Gagal memuat daftar task');
        }
      } finally {
        if (!cancelled) {
          setLoadingTasks(false);
        }
      }
    }

    void loadTasks();

    return () => {
      cancelled = true;
    };
  }, [token, handleUnauthorized]);

  async function handleLogin(event) {
    event.preventDefault();
    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setLoginError('Username dan password wajib diisi.');
      return;
    }

    setLoginLoading(true);
    setLoginError('');

    try {
      const data = await loginRequest(trimmedUsername, password);
      const nextToken = data?.access_token || '';
      const nextUser = data?.user || { username: trimmedUsername };

      if (!nextToken) {
        setLoginError('Token autentikasi tidak diterima dari server.');
        return;
      }

      localStorage.setItem('token', nextToken);
      localStorage.setItem('user', JSON.stringify(nextUser));
      setToken(nextToken);
      setUsername('');
      setPassword('');
    } catch (err) {
      setLoginError(err?.message || 'Login gagal');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleCreateTask(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 200) {
      setTaskError('Judul task harus terdiri dari 3 hingga 200 karakter.');
      return;
    }

    if (trimmedDescription.length > 500) {
      setTaskError('Deskripsi maksimal 500 karakter.');
      return;
    }

    setCreatingTask(true);
    setTaskError('');

    try {
      const created = await createTaskRequest(token, {
        title: trimmedTitle,
        description: trimmedDescription,
        priority,
      });
      if (created && typeof created === 'object') {
        const lastTaskId = tasks[0]?.id;
        const lastColor = lastTaskId ? taskColors[String(lastTaskId)] : '';
        const chosenColor = pickRandomPastel(lastColor);
        setTaskColors((prev) => {
          const updated = { ...prev, [String(created.id)]: chosenColor };
          localStorage.setItem('task_colors', JSON.stringify(updated));
          return updated;
        });
        setTasks((prev) => [created, ...prev]);
      } else {
        const refreshed = await fetchTasks(token);
        setTasks(refreshed);
      }
      setTitle('');
      setDescription('');
      setPriority('medium');
    } catch (err) {
      if (err?.status === 401) {
        handleUnauthorized();
      } else {
        setTaskError(err?.message || 'Gagal menambahkan task');
      }
    } finally {
      setCreatingTask(false);
    }
  }

  async function handleDeleteTask(id) {
    setDeletingId(id);
    setTaskError('');

    try {
      await deleteTaskRequest(token, id);
      setTasks((prev) => prev.filter((task) => task.id !== id));
      setTaskColors((prev) => {
        const next = { ...prev };
        delete next[String(id)];
        localStorage.setItem('task_colors', JSON.stringify(next));
        return next;
      });
    } catch (err) {
      if (err?.status === 401) {
        handleUnauthorized();
      } else {
        setTaskError(err?.message || 'Gagal menghapus task');
      }
    } finally {
      setDeletingId(null);
    }
  }

  if (!token) {
    return (
      <main className="min-h-screen bg-white px-4 py-12 flex items-center justify-center">
        <Card className="w-full max-w-md border-zinc-200">
          <CardHeader className="space-y-1.5 pb-5">
            <CardTitle className="text-2xl font-bold text-zinc-900">
              Mocheeseky&apos;s To-Do List
            </CardTitle>
            <CardDescription>
              Masuk dengan akun Anda untuk mengelola papan catatan tugas.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5">
            {loginError && (
              <div
                className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#b91c1c]"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <form className="space-y-4" onSubmit={handleLogin}>
              <div className="space-y-1.5">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="Masukkan username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Masukkan password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={loginLoading}>
                <LogIn className="h-4 w-4" />
                {loginLoading ? 'Memproses...' : 'Masuk'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-white text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-zinc-900">
              Mocheeseky&apos;s To-Do List
            </h1>
            <p className="text-xs text-zinc-500">
              Semua catatan kegiatan Rifky disini semua
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => clearSession('')}
          >
            <LogOut className="h-3.5 w-3.5 text-[#c8102e]" />
            Keluar
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
        {taskError && (
          <div
            className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#b91c1c]"
            role="alert"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{taskError}</span>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[340px_1fr] items-start">
          <Card className="border-zinc-200">
            <CardHeader className="border-b border-zinc-100 pb-4">
              <CardTitle>Tambah Catatan</CardTitle>
              <CardDescription>
                Buat catatan baru ke daftar kegiatan.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <form className="space-y-4" onSubmit={handleCreateTask}>
                <div className="space-y-1.5">
                  <Label htmlFor="task-title">Judul</Label>
                  <Input
                    id="task-title"
                    name="title"
                    type="text"
                    minLength={3}
                    maxLength={200}
                    placeholder="Minimal 3 karakter"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="task-description">Deskripsi</Label>
                    <span className="text-xs text-zinc-400 tabular-nums">
                      {description.length}/500
                    </span>
                  </div>
                  <Textarea
                    id="task-description"
                    name="description"
                    rows={4}
                    maxLength={500}
                    placeholder="Opsional, maksimal 500 karakter"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="task-priority">Prioritas</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger id="task-priority">
                      <SelectValue placeholder="Pilih prioritas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Rendah</SelectItem>
                      <SelectItem value="medium">Sedang</SelectItem>
                      <SelectItem value="high">Tinggi</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={creatingTask}
                >
                  <Plus className="h-4 w-4" />
                  {creatingTask ? 'Menyimpan...' : 'Tambah Catatan'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-zinc-200 pb-2.5">
              <h2 className="text-base font-semibold text-zinc-900">
                Tasks
              </h2>
              <span className="text-sm text-zinc-500">
                {tasks.length} catatan
              </span>
            </div>

            {loadingTasks ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 py-14 text-center text-sm text-zinc-500">
                Memuat catatan...
              </div>
            ) : tasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50/50 py-14 px-4 text-center space-y-1">
                <p className="text-sm font-medium text-zinc-800">
                  Belum ada catatan
                </p>
                <p className="text-xs text-zinc-500">
                  Tambahkan catatan kegiatan pertama Anda lewat form di samping.
                </p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {tasks.map((task) => {
                  const bgColor =
                    taskColors[String(task.id)] ||
                    PASTEL_COLORS[task.id % PASTEL_COLORS.length];
                  const priorityLabel = getPriorityLabel(task.priority);
                  const { dateText, timeText } = formatTaskDateTime(
                    task.createdAt,
                  );
                  const isDeleting = deletingId === task.id;
                  return (
                    <li
                      key={task.id}
                      style={{ backgroundColor: bgColor }}
                      className="flex min-h-[192px] flex-col justify-between rounded-2xl p-5 transition-transform duration-150 hover:-translate-y-0.5"
                    >
                      <div>
                        <span className="inline-block rounded-md bg-white/45 px-2.5 py-0.5 text-xs font-medium text-zinc-800">
                          {priorityLabel}
                        </span>

                        <h3 className="mt-3 text-lg font-bold leading-snug text-zinc-900 break-words">
                          {task.title}
                        </h3>

                        {task.description && (
                          <p className="mt-1.5 text-sm leading-relaxed text-zinc-800/80 whitespace-pre-wrap break-words">
                            {task.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 flex items-end justify-between gap-2">
                        <div className="space-y-1 text-xs text-zinc-800/75">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 shrink-0" />
                            <span>{dateText}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 shrink-0" />
                            <span>{timeText}</span>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-label="Hapus catatan"
                          disabled={isDeleting}
                          onClick={() => handleDeleteTask(task.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-800/70 transition-colors hover:bg-black/10 hover:text-zinc-950 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;
