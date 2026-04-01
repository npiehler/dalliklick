import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../api';
import type { UserSummary } from '../types';
import { useAuth } from '../context/AuthContext';

export function Admin() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create user form
  const [showCreate, setShowCreate] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<'player' | 'admin'>('player');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api.users.list()
      .then(({ users }) => setUsers(users))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError('');
    try {
      const { user } = await api.users.create({
        username: newUsername,
        email: newEmail,
        password: newPassword,
        role: newRole,
      });
      setUsers(prev => [...prev, { ...user, image_count: 0, sequence_count: 0 }]);
      setShowCreate(false);
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('player');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erstellen fehlgeschlagen');
    } finally {
      setCreating(false);
    }
  }

  async function handleRoleChange(userId: number, role: string) {
    try {
      const { user } = await api.users.setRole(userId, role);
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: user.role } : u));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler');
    }
  }

  async function handleDelete(userId: number, username: string) {
    if (!confirm(`Benutzer "${username}" und alle zugehörigen Daten wirklich löschen?`)) return;
    try {
      await api.users.delete(userId);
      setUsers(prev => prev.filter(u => u.id !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Löschen fehlgeschlagen');
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold">Benutzerverwaltung</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-xl transition-colors"
        >
          + Benutzer erstellen
        </button>
      </div>

      {error && (
        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg mb-6 text-sm">
          {error}
          <button onClick={() => setError('')} className="ml-2 text-red-400 hover:text-red-200">✕</button>
        </div>
      )}

      {/* Create user form */}
      {showCreate && (
        <form
          onSubmit={handleCreateUser}
          className="bg-gray-900 rounded-2xl p-6 ring-1 ring-gray-700 mb-8 space-y-4"
        >
          <h2 className="font-semibold text-lg mb-2">Neuen Benutzer erstellen</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Benutzername</label>
              <input
                type="text"
                value={newUsername}
                onChange={e => setNewUsername(e.target.value)}
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">E-Mail</label>
              <input
                type="email"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Passwort</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                required
                minLength={8}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">Rolle</label>
              <select
                value={newRole}
                onChange={e => setNewRole(e.target.value as 'player' | 'admin')}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="player">Spieler</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={creating}
              className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold px-6 py-2 rounded-lg transition-colors"
            >
              {creating ? 'Erstellen...' : 'Erstellen'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-2 rounded-lg transition-colors"
            >
              Abbrechen
            </button>
          </div>
        </form>
      )}

      {loading && <div className="text-center text-gray-500 py-8">Lade Benutzer...</div>}

      <div className="bg-gray-900 rounded-2xl ring-1 ring-gray-800 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Benutzer</th>
              <th className="text-left px-5 py-3 text-gray-500 text-sm font-medium">Rolle</th>
              <th className="text-center px-5 py-3 text-gray-500 text-sm font-medium">Bilder</th>
              <th className="text-center px-5 py-3 text-gray-500 text-sm font-medium">Reihen</th>
              <th className="text-right px-5 py-3 text-gray-500 text-sm font-medium">Aktionen</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td className="px-5 py-3">
                  <div className="font-medium">{u.username}</div>
                  <div className="text-gray-500 text-sm">{u.email}</div>
                </td>
                <td className="px-5 py-3">
                  {u.id === currentUser?.id ? (
                    <span className="text-xs bg-yellow-900/50 text-yellow-400 border border-yellow-800 px-2 py-0.5 rounded-full">
                      Admin (ich)
                    </span>
                  ) : (
                    <select
                      value={u.role}
                      onChange={e => handleRoleChange(u.id, e.target.value)}
                      className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-sm text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      <option value="player">Spieler</option>
                      <option value="admin">Admin</option>
                    </select>
                  )}
                </td>
                <td className="px-5 py-3 text-center text-gray-400">{u.image_count}</td>
                <td className="px-5 py-3 text-center text-gray-400">{u.sequence_count}</td>
                <td className="px-5 py-3 text-right">
                  {u.id !== currentUser?.id && (
                    <button
                      onClick={() => handleDelete(u.id, u.username)}
                      className="text-red-500 hover:text-red-400 text-sm px-3 py-1 rounded-lg hover:bg-red-900/30 transition-colors"
                    >
                      Löschen
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
