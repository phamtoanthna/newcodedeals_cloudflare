import React, { useEffect, useState } from 'react';

interface User {
  id: number;
  username: string;
  role: 'admin' | 'editor';
}

const ENTITIES = ['categories', 'vendors', 'products', 'coupons', 'reviews', 'google_tags', 'currencies', 'users'] as const;

async function resizeImageToWebp(file: File, maxWidth?: number): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = maxWidth && bitmap.width > maxWidth ? maxWidth / bitmap.width : 1;
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, 0, 0, width, height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Canvas WebP conversion failed'))), 'image/webp', 0.85)
  );
  return new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), { type: 'image/webp' });
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [csrfToken, setCsrfToken] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [activeEntity, setActiveEntity] = useState<string>('dashboard');
  const [dashboard, setDashboard] = useState<{ counts: Record<string, number>; monthlyBuilds: number; monthlyBuildLimit: number } | null>(null);
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [publishStatus, setPublishStatus] = useState('');
  const [uploadResult, setUploadResult] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user) setUser(d.user);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    if (activeEntity === 'dashboard') {
      fetch('/api/admin/dashboard', { credentials: 'include' })
        .then((r) => r.json())
        .then((d) => setDashboard(d))
        .catch(() => setError('Failed to load dashboard'));
    } else {
      fetch(`/api/admin/${activeEntity}`, { credentials: 'include' })
        .then((r) => r.json())
        .then((d) => setItems(d.items || []))
        .catch(() => setError(`Failed to load ${activeEntity}`));
    }
  }, [user, activeEntity]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Login failed');
      return;
    }
    setUser(data.user);
    setCsrfToken(data.csrfToken || '');
  };

  const handlePublish = async () => {
    setPublishStatus('Triggering...');
    const res = await fetch('/api/admin/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
      credentials: 'include',
    });
    const data = await res.json();
    setPublishStatus(data.message || data.status || 'Done');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const [orig, w480, w960, w1600] = await Promise.all([
      resizeImageToWebp(file),
      resizeImageToWebp(file, 480),
      resizeImageToWebp(file, 960),
      resizeImageToWebp(file, 1600),
    ]);
    const form = new FormData();
    form.append('entity', 'products');
    form.append('slug', 'media');
    form.append('original', orig);
    form.append('480w', w480);
    form.append('960w', w960);
    form.append('1600w', w1600);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { 'X-CSRF-Token': csrfToken },
      credentials: 'include',
      body: form,
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || 'Upload failed');
    else setUploadResult(data.urls);
  };

  if (!user) {
    return (
      <main style={{ maxWidth: 420, margin: '80px auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 16 }}>NewCodeDeals Admin (CF Test)</h1>
        {error && <p style={{ color: '#dc2626', marginBottom: 12 }}>{error}</p>}
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            placeholder="Username or Email"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8 }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ padding: 10, border: '1px solid #cbd5e1', borderRadius: 8 }}
          />
          <button type="submit" style={{ padding: 12, background: '#2563eb', color: '#fff', border: 0, borderRadius: 8, fontWeight: 600 }}>
            Sign In
          </button>
        </form>
      </main>
    );
  }

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: 24, maxWidth: 1200, margin: '0 auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>NewCodeDeals Admin ({user.role})</h1>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <button onClick={handlePublish} style={{ padding: '8px 14px', background: '#2563eb', color: '#fff', border: 0, borderRadius: 8, fontWeight: 600 }}>
            Publish & Rebuild
          </button>
          {publishStatus && <span style={{ fontSize: 13 }}>{publishStatus}</span>}
        </div>
      </header>

      {error && <p style={{ color: '#dc2626', marginBottom: 12 }}>{error}</p>}

      <nav style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
        <button onClick={() => setActiveEntity('dashboard')}>Dashboard</button>
        {ENTITIES.map((ent) => (
          <button key={ent} onClick={() => setActiveEntity(ent)} style={{ textTransform: 'capitalize' }}>
            {ent}
          </button>
        ))}
      </nav>

      {activeEntity === 'dashboard' && dashboard && (
        <section style={{ display: 'grid', gap: 16 }}>
          <div>Monthly Rebuilds: {dashboard.monthlyBuilds} / {dashboard.monthlyBuildLimit}</div>
          <pre style={{ background: '#f1f5f9', padding: 16, borderRadius: 8 }}>{JSON.stringify(dashboard.counts, null, 2)}</pre>
          <div>
            <h3>Upload Image to R2 (Generates original + 480w/960w/1600w WebP in browser)</h3>
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleUpload} />
            {uploadResult && <pre>{JSON.stringify(uploadResult, null, 2)}</pre>}
          </div>
        </section>
      )}

      {activeEntity !== 'dashboard' && (
        <section>
          <h2>{activeEntity} ({items.length})</h2>
          <pre style={{ background: '#f1f5f9', padding: 16, borderRadius: 8, overflowX: 'auto' }}>
            {JSON.stringify(items.slice(0, 20), null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}
