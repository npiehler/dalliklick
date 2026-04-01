import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { SequenceSummary } from '../types';

const GRID_LABEL: Record<string, string> = {
  coarse: 'Grob',
  medium: 'Mittel',
  fine: 'Fein',
};
const MODE_LABEL: Record<string, string> = {
  unlimited: 'Unbegrenzt',
  per_image: 'Pro Bild',
  total: 'Gesamt',
};

export function MySequences() {
  const [sequences, setSequences] = useState<SequenceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.sequences.mine()
      .then(({ sequences }) => setSequences(sequences))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleDelete(seq: SequenceSummary) {
    if (!confirm(`Bilderreihe "${seq.title}" wirklich löschen?`)) return;
    try {
      await api.sequences.delete(seq.id);
      setSequences(prev => prev.filter(s => s.id !== seq.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Löschen fehlgeschlagen');
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Meine Bilderreihen</h1>
        <Link
          to="/sequences/new"
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
        >
          + Neue Reihe
        </Link>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      {loading && <div className="text-center text-gray-500 py-8">Lade...</div>}

      {!loading && sequences.length === 0 && (
        <div className="text-center py-16 bg-gray-900 rounded-2xl ring-1 ring-gray-800">
          <div className="text-4xl mb-3">🎬</div>
          <p className="text-gray-400 mb-4">Noch keine Bilderreihen erstellt</p>
          <Link
            to="/sequences/new"
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-6 py-2.5 rounded-lg transition-colors"
          >
            Erste Reihe erstellen
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {sequences.map(seq => (
          <div
            key={seq.id}
            className="bg-gray-900 rounded-2xl p-5 ring-1 ring-gray-800 hover:ring-gray-700 transition-all flex items-center gap-4"
          >
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-semibold text-lg truncate">{seq.title}</h3>
                {seq.is_public
                  ? <span className="text-xs bg-green-900/50 text-green-400 border border-green-800 px-2 py-0.5 rounded-full shrink-0">öffentlich</span>
                  : <span className="text-xs bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full shrink-0">privat</span>
                }
              </div>
              <div className="flex flex-wrap gap-2">
                <span className="text-xs text-gray-500">{seq.image_count} Bilder</span>
                <span className="text-xs text-gray-600">·</span>
                <span className="text-xs text-gray-500">Raster: {GRID_LABEL[seq.grid_size]}</span>
                <span className="text-xs text-gray-600">·</span>
                <span className="text-xs text-gray-500">Zeit: {MODE_LABEL[seq.game_mode]}</span>
              </div>
            </div>

            <div className="flex gap-2 shrink-0">
              <Link
                to={`/play/${seq.id}`}
                className="bg-green-600 hover:bg-green-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
              >
                Spielen
              </Link>
              <Link
                to={`/sequences/${seq.id}/edit`}
                className="bg-gray-700 hover:bg-gray-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
              >
                Bearbeiten
              </Link>
              <button
                onClick={() => handleDelete(seq)}
                className="bg-red-900/50 hover:bg-red-700 text-red-400 hover:text-white text-sm px-4 py-2 rounded-lg transition-colors"
              >
                Löschen
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
