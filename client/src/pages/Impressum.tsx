export function Impressum() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-white mb-8">Impressum</h1>
      <p className="text-gray-400 mb-6">Verantwortlicher nach § 5 Digitale-Dienste-Gesetz (DDG):</p>
      <div className="text-gray-200 space-y-1">
        <p className="font-semibold">Nico Piehler</p>
        <p>Kirchstraße 3</p>
        <p>04425 Taucha</p>
        <p className="mt-3">
          E-Mail:{' '}
          <a href="mailto:nico.piehler@gmail.com" className="text-blue-400 hover:text-blue-300 transition-colors">
            nico.piehler@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
