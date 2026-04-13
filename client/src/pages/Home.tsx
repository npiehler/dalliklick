import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import type { SequenceSummary } from '../types';
import { useAuth } from '../context/AuthContext';

const GRID_LABEL: Record<string, string> = {
  coarse: 'Grob (5×5)',
  medium: 'Mittel (8×8)',
  fine: 'Fein (10×10)',
};
const MODE_LABEL: Record<string, string> = {
  unlimited: 'Unbegrenzt',
  per_image: 'Pro Bild',
  total: 'Gesamt',
};

export function Home() {
  const { user } = useAuth();
  const [sequences, setSequences] = useState<SequenceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.sequences.public()
      .then(({ sequences }) => setSequences(sequences))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 py-12">
      {/* Hero */}
      <div className="text-center mb-16">
        <div className="text-6xl mb-4">🎯</div>
        <h1 className="text-5xl font-bold text-white mb-4">Dalli-Klick</h1>
        <p className="text-gray-400 text-xl max-w-xl mx-auto">
          Rate das Bild, bevor es vollständig aufgedeckt ist!
        </p>
        {!user && (
          <div className="flex gap-4 justify-center mt-8">
            <Link
              to="/register"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
            >
              Registrieren
            </Link>
            <Link
              to="/login"
              className="bg-gray-800 hover:bg-gray-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
            >
              Anmelden
            </Link>
          </div>
        )}
        {user && (
          <div className="flex gap-4 justify-center mt-8">
            <Link
              to="/sequences/new"
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
            >
              Neue Bilderreihe
            </Link>
            <Link
              to="/images"
              className="bg-gray-800 hover:bg-gray-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
            >
              Bilder verwalten
            </Link>
          </div>
        )}
      </div>

      {/* Public sequences */}
      <h2 className="text-2xl font-bold mb-6">Öffentliche Bilderreihen</h2>

      {loading && (
        <div className="text-center text-gray-500 py-12">Lade...</div>
      )}

      {!loading && sequences.length === 0 && (
        <div className="text-center text-gray-500 py-12 bg-gray-900 rounded-2xl ring-1 ring-gray-800">
          <p className="text-lg mb-2">Noch keine öffentlichen Bilderreihen</p>
          {user
            ? <p className="text-sm">Erstelle eine Bilderreihe und mache sie öffentlich!</p>
            : <p className="text-sm">Melde dich an, um eigene Bilderreihen zu erstellen.</p>
          }
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sequences.map(seq => (
          <div
            key={seq.id}
            className="bg-gray-900 rounded-2xl p-5 ring-1 ring-gray-800 hover:ring-gray-600 transition-all group"
          >
            <h3 className="font-semibold text-lg mb-1 group-hover:text-blue-400 transition-colors">
              {seq.title}
            </h3>
            <p className="text-gray-500 text-sm mb-3">von {seq.owner_username}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-md">
                {seq.image_count} Bilder
              </span>
              <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-md">
                {GRID_LABEL[seq.grid_size]}
              </span>
              <span className="text-xs bg-gray-800 text-gray-400 px-2 py-1 rounded-md">
                {MODE_LABEL[seq.game_mode]}
              </span>
            </div>
            <Link
              to={`/play/${seq.id}`}
              className="block text-center bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 rounded-lg transition-colors"
            >
              Spielen
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
