import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import type { Sequence } from '../types';
import { GameBoard } from '../components/GameBoard';
import { useAuth } from '../context/AuthContext';

export function Game() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sequence, setSequence] = useState<Sequence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    api.sequences.get(id)
      .then(({ sequence }) => {
        if (sequence.images.length === 0) {
          setError('Diese Bilderreihe enthält keine Bilder.');
          return;
        }
        setSequence(sequence);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-gray-400 text-lg">Lade Spiel...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center">
        <div className="text-5xl">⚠️</div>
        <p className="text-red-400 text-lg">{error}</p>
        <button onClick={() => navigate('/')} className="text-blue-400 hover:text-blue-300">
          Zurück zur Startseite
        </button>
      </div>
    );
  }

  if (!sequence) return null;

  return (
    <div className="min-h-screen bg-gray-950 py-6">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="text-gray-500 hover:text-gray-300 text-sm transition-colors">
            ← Zurück
          </Link>
          <h1 className="text-xl font-bold text-white">{sequence.title}</h1>
          {user && (user.id === sequence.user_id || user.role === 'admin') && (
            <Link
              to={`/sequences/${sequence.id}/edit`}
              className="text-gray-500 hover:text-gray-300 text-sm transition-colors"
            >
              Bearbeiten
            </Link>
          )}
          {(!user || (user.id !== sequence.user_id && user.role !== 'admin')) && (
            <div className="w-16" />
          )}
        </div>

        <GameBoard sequence={sequence} />
      </div>
    </div>
  );
}
