import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, type SequenceInput } from '../api';
import type { ImageRecord } from '../types';

const DEFAULT_SETTINGS: Omit<SequenceInput, 'title' | 'image_ids'> = {
  is_public: false,
  grid_size: 'medium',
  reveal_mode: 'auto',
  auto_speed_ms: 2000,
  game_mode: 'unlimited',
  countdown_s: 60,
};

export function SequenceEditor() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [selectedImages, setSelectedImages] = useState<ImageRecord[]>([]);
  const [availableImages, setAvailableImages] = useState<ImageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Drag state for reordering
  const dragIndex = useRef<number | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [{ images }] = await Promise.all([api.images.list()]);
        setAvailableImages(images);

        if (isEdit && id) {
          const { sequence } = await api.sequences.get(id);
          setTitle(sequence.title);
          setSettings({
            is_public: sequence.is_public,
            grid_size: sequence.grid_size,
            reveal_mode: sequence.reveal_mode,
            auto_speed_ms: sequence.auto_speed_ms,
            game_mode: sequence.game_mode,
            countdown_s: sequence.countdown_s,
          });
          // Build selected images in order from available
          const orderedSelected = sequence.images
            .sort((a, b) => a.position - b.position)
            .map(si => images.find(img => img.id === si.image_id))
            .filter(Boolean) as ImageRecord[];
          setSelectedImages(orderedSelected);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Fehler beim Laden');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [id, isEdit]);

  function toggleImage(img: ImageRecord) {
    setSelectedImages(prev => {
      const exists = prev.find(i => i.id === img.id);
      if (exists) return prev.filter(i => i.id !== img.id);
      if (prev.length >= 20) return prev;
      return [...prev, img];
    });
  }

  function shuffleImages() {
    setSelectedImages(prev => {
      const a = [...prev];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    });
  }

  function moveImage(from: number, to: number) {
    setSelectedImages(prev => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) { setError('Titel erforderlich'); return; }
    if (selectedImages.length === 0) { setError('Mindestens ein Bild auswählen'); return; }

    setSaving(true);
    setError('');
    try {
      const data: SequenceInput = {
        title: title.trim(),
        ...settings,
        image_ids: selectedImages.map(i => i.id),
      };
      if (isEdit && id) {
        await api.sequences.update(parseInt(id), data);
      } else {
        await api.sequences.create(data);
      }
      navigate('/sequences');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Speichern fehlgeschlagen');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="text-center text-gray-500 py-16">Lade...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">
        {isEdit ? 'Bilderreihe bearbeiten' : 'Neue Bilderreihe'}
      </h1>

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: settings + selected order */}
          <div className="space-y-6">
            {/* Title */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Titel</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                required
                maxLength={255}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Meine Bilderreihe"
              />
            </div>

            {/* Grid size */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Rastergröße</label>
              <div className="grid grid-cols-3 gap-2">
                {(['coarse', 'medium', 'fine'] as const).map(size => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSettings(s => ({ ...s, grid_size: size }))}
                    className={`py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      settings.grid_size === size
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {size === 'coarse' ? 'Grob (~5×5)' : size === 'medium' ? 'Mittel (~8×8)' : 'Fein (~10×10)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Reveal mode */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Aufdeckmodus</label>
              <div className="grid grid-cols-2 gap-2">
                {(['auto', 'manual'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSettings(s => ({ ...s, reveal_mode: mode }))}
                    className={`py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      settings.reveal_mode === mode
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {mode === 'auto' ? 'Automatisch' : 'Manuell (Button)'}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto speed */}
            {settings.reveal_mode === 'auto' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Aufdeckgeschwindigkeit: {(settings.auto_speed_ms / 1000).toFixed(1)}s pro Feld
                </label>
                <input
                  type="range"
                  min={300}
                  max={8000}
                  step={100}
                  value={settings.auto_speed_ms}
                  onChange={e => setSettings(s => ({ ...s, auto_speed_ms: parseInt(e.target.value) }))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-600 mt-1">
                  <span>Schnell (0.3s)</span>
                  <span>Langsam (8s)</span>
                </div>
              </div>
            )}

            {/* Game mode */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">Spielmodus</label>
              <div className="space-y-2">
                {([
                  ['unlimited', 'Unbegrenzte Zeit (Stoppuhr)'],
                  ['per_image', 'Max. Zeit pro Bild (Countdown)'],
                  ['total', 'Max. Gesamtzeit (Countdown)'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSettings(s => ({ ...s, game_mode: mode }))}
                    className={`w-full text-left py-2.5 px-4 rounded-lg text-sm font-medium transition-colors ${
                      settings.game_mode === mode
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Countdown */}
            {settings.game_mode !== 'unlimited' && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Zeitlimit: {settings.countdown_s}s
                  {settings.game_mode === 'per_image' ? ' pro Bild' : ' gesamt'}
                </label>
                <input
                  type="range"
                  min={10}
                  max={600}
                  step={5}
                  value={settings.countdown_s}
                  onChange={e => setSettings(s => ({ ...s, countdown_s: parseInt(e.target.value) }))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-600 mt-1">
                  <span>10s</span>
                  <span>600s (10 Min)</span>
                </div>
              </div>
            )}

            {/* Public toggle */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSettings(s => ({ ...s, is_public: !s.is_public }))}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  settings.is_public ? 'bg-green-600' : 'bg-gray-700'
                }`}
              >
                <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                  settings.is_public ? 'translate-x-5' : ''
                }`} />
              </button>
              <span className="text-sm text-gray-300">
                Öffentlich spielbar {settings.is_public ? '(sichtbar auf Startseite)' : '(nur für mich)'}
              </span>
            </div>

            {/* Save button */}
            <button
              type="submit"
              disabled={saving || selectedImages.length === 0}
              className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {saving ? 'Speichern...' : isEdit ? 'Änderungen speichern' : 'Bilderreihe erstellen'}
            </button>

            {/* Selected images list */}
            {selectedImages.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-medium text-gray-300">
                    Ausgewählte Bilder ({selectedImages.length}/20) — ziehen zum Umsortieren
                  </h3>
                  <button
                    type="button"
                    onClick={shuffleImages}
                    className="text-xs px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg transition-colors"
                  >
                    🔀 Zufällige Reihenfolge
                  </button>
                </div>
                <div className="space-y-2">
                  {selectedImages.map((img, i) => (
                    <div
                      key={img.id}
                      draggable
                      onDragStart={() => { dragIndex.current = i; }}
                      onDragOver={e => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex.current !== null && dragIndex.current !== i) {
                          moveImage(dragIndex.current, i);
                        }
                        dragIndex.current = null;
                      }}
                      className="flex items-center gap-3 bg-gray-800 rounded-lg p-2 cursor-grab active:cursor-grabbing"
                    >
                      <span className="text-gray-600 text-sm w-5 text-center select-none">{i + 1}</span>
                      <img
                        src={`/uploads/${img.filename}`}
                        alt={img.original_name}
                        className="w-10 h-10 object-cover rounded"
                      />
                      <span className="flex-1 text-sm text-gray-300 truncate">{img.original_name}</span>
                      <button
                        type="button"
                        onClick={() => toggleImage(img)}
                        className="text-red-500 hover:text-red-400 text-sm px-2"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: image gallery */}
          <div>
            <h3 className="text-sm font-medium text-gray-300 mb-3">
              Meine Bilder — klicken zum Hinzufügen/Entfernen
            </h3>
            {availableImages.length === 0 ? (
              <div className="text-center text-gray-500 py-12 bg-gray-900 rounded-xl ring-1 ring-gray-800">
                <p className="mb-2">Noch keine Bilder hochgeladen</p>
                <a href="/images" className="text-blue-400 hover:text-blue-300 text-sm">
                  Bilder hochladen →
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {availableImages.map(img => {
                  const isSelected = selectedImages.some(s => s.id === img.id);
                  const selIndex = selectedImages.findIndex(s => s.id === img.id);
                  return (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => toggleImage(img)}
                      disabled={!isSelected && selectedImages.length >= 20}
                      className={`relative aspect-square rounded-xl overflow-hidden transition-all ring-2 ${
                        isSelected
                          ? 'ring-blue-500 opacity-100'
                          : 'ring-transparent opacity-60 hover:opacity-100 hover:ring-gray-600'
                      } disabled:opacity-30 disabled:cursor-not-allowed`}
                    >
                      <img
                        src={`/uploads/${img.filename}`}
                        alt={img.original_name}
                        className="w-full h-full object-cover"
                      />
                      {isSelected && (
                        <div className="absolute top-1.5 left-1.5 bg-blue-600 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
                          {selIndex + 1}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
