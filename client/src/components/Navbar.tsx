import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-4 py-3">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-white hover:text-blue-400 transition-colors">
          <span className="text-2xl">🎯</span>
          Dalli-Klick
        </Link>

        <div className="flex items-center gap-4">
          <Link to="/impressum" className="text-gray-500 hover:text-gray-300 transition-colors text-sm">
            Impressum
          </Link>
          {user ? (
            <>
              <Link to="/images" className="text-gray-300 hover:text-white transition-colors text-sm">
                Meine Bilder
              </Link>
              <Link to="/sequences" className="text-gray-300 hover:text-white transition-colors text-sm">
                Meine Reihen
              </Link>
              {user.role === 'admin' && (
                <Link to="/admin" className="text-yellow-400 hover:text-yellow-300 transition-colors text-sm font-medium">
                  Admin
                </Link>
              )}
              <div className="flex items-center gap-3 ml-2 pl-4 border-l border-gray-700">
                <span className="text-gray-400 text-sm">{user.username}</span>
                <button
                  onClick={handleLogout}
                  className="text-sm text-gray-400 hover:text-white transition-colors"
                >
                  Abmelden
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/register" className="text-gray-300 hover:text-white transition-colors text-sm">
                Registrieren
              </Link>
              <Link to="/login" className="text-gray-300 hover:text-white transition-colors text-sm">
                Anmelden
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
