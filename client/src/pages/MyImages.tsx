import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import type { ImageRecord } from '../types';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MyImages() {
  const [images, setImages] = useState<ImageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.images.list()
      .then(({ images }) => setImages(images))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function uploadFile(file: File) {
    if (images.length >= 100) {
      setError('Maximum von 100 Bildern erreicht');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const { image } = await api.images.upload(fd);
      setImages(prev => [image, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload fehlgeschlagen');
    } finally {
      setUploading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) uploadFile(file);
    e.target.value = '';
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  async function handleDelete(img: ImageRecord) {
    if (!confirm(`Bild "${img.original_name}" wirklich löschen?`)) return;
    try {
      await api.images.delete(img.id);
      setImages(prev => prev.filter(i => i.id !== img.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Löschen fehlgeschlagen');
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Meine Bilder</h1>
          <p className="text-gray-500 mt-1">{images.length} / 100 Bilder</p>
        </div>
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || images.length >= 100}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
        >
          {uploading ? 'Hochladen...' : '+ Bild hochladen'}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
          <button onClick={() => setError('')} className="ml-2 text-red-400 hover:text-red-200">✕</button>
        </div>
      )}

      {/* Drop zone */}
      {images.length < 100 && (
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors mb-8 ${
            dragOver
              ? 'border-blue-500 bg-blue-900/20'
              : 'border-gray-700 hover:border-gray-600 bg-gray-900/50'
          }`}
        >
          <div className="text-4xl mb-2">📁</div>
          <p className="text-gray-400">Datei hier ablegen oder klicken zum Hochladen</p>
          <p className="text-gray-600 text-sm mt-1">JPEG, PNG, WebP, GIF · max. 10 MB</p>
        </div>
      )}

      {loading && <div className="text-center text-gray-500 py-8">Lade Bilder...</div>}

      {!loading && images.length === 0 && !uploading && (
        <div className="text-center text-gray-500 py-12">
          Noch keine Bilder hochgeladen
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {images.map(img => (
          <div key={img.id} className="group relative bg-gray-900 rounded-xl overflow-hidden ring-1 ring-gray-800 hover:ring-gray-600 transition-all">
            <div className="aspect-square overflow-hidden">
              <img
                src={`/uploads/${img.filename}`}
                alt={img.original_name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              />
            </div>
            <div className="p-2">
              <p className="text-xs text-gray-300 truncate" title={img.original_name}>
                {img.original_name}
              </p>
              <p className="text-xs text-gray-600">
                {img.width}×{img.height} · {formatBytes(img.size_bytes)}
              </p>
            </div>
            <button
              onClick={() => handleDelete(img)}
              className="absolute top-2 right-2 bg-red-600/80 hover:bg-red-600 text-white text-xs rounded-lg px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              Löschen
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
