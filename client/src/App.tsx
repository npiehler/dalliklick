import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Home } from './pages/Home';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { MyImages } from './pages/MyImages';
import { MySequences } from './pages/MySequences';
import { SequenceEditor } from './pages/SequenceEditor';
import { Game } from './pages/Game';
import { Admin } from './pages/Admin';
import { Impressum } from './pages/Impressum';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/play/:id" element={<Game />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/images" element={<MyImages />} />
                <Route path="/sequences" element={<MySequences />} />
                <Route path="/sequences/new" element={<SequenceEditor />} />
                <Route path="/sequences/:id/edit" element={<SequenceEditor />} />
              </Route>

              <Route element={<ProtectedRoute adminOnly />}>
                <Route path="/admin" element={<Admin />} />
              </Route>

              <Route path="/impressum" element={<Impressum />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
