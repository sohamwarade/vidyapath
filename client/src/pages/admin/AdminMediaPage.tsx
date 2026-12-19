import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, Trash2, Copy, Image as ImageIcon } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { EmptyState } from '../../components/ui';
import { useToast } from '../../context/ToastContext';

interface MediaItem {
  id: string;
  filename: string;
  url: string;
  provider: string;
  sizeBytes: number;
  folder: string;
  altText?: string | null;
}

export const AdminMediaPage: React.FC = () => {
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-media'],
    queryFn: () => apiFetch<{ items: MediaItem[] }>('/admin/media'),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'colleges');
      await apiFetch('/admin/media/upload', { method: 'POST', body: formData });
      showToast('Image uploaded successfully!', 'success');
      qc.invalidateQueries({ queryKey: ['admin-media'] });
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#111827]">Media Library</h1>
          <p className="text-sm text-[#6B7280]">Upload and organize college photographs and banners (Cloudinary or validated local storage).</p>
        </div>
        <label className="btn-primary cursor-pointer">
          <Upload className="w-4 h-4" /> {uploading ? 'Uploading...' : 'Upload Image'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" className="hidden" onChange={handleUpload} />
        </label>
      </div>

      {data && data.items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.items.map((m) => (
            <div key={m.id} className="card-surface overflow-hidden">
              <div className="h-36 bg-slate-100">
                <img src={m.url} alt={m.altText || m.filename} className="h-full w-full object-cover" />
              </div>
              <div className="p-3 space-y-2">
                <p className="text-xs font-semibold truncate text-[#111827]">{m.altText || m.filename}</p>
                <p className="text-[11px] text-[#6B7280]">{m.provider} · {(m.sizeBytes / 1024).toFixed(0)} KB</p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(m.url);
                      showToast('Asset URL copied!', 'info');
                    }}
                    className="btn-secondary text-[11px] py-1 px-2.5 flex-1"
                  >
                    <Copy className="w-3 h-3" /> Copy URL
                  </button>
                  <button
                    onClick={async () => {
                      await apiFetch(`/admin/media/${m.id}`, { method: 'DELETE' });
                      showToast('Media deleted.', 'info');
                      qc.invalidateQueries({ queryKey: ['admin-media'] });
                    }}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-[#EF4444]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<ImageIcon className="w-6 h-6" />}
          title="No uploaded media assets yet"
          description="Upload JPEG, PNG, WebP, or SVG images up to 5 MB to use across colleges and banners."
        />
      )}
    </div>
  );
};
