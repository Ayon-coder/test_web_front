import { Routes, Route } from 'react-router-dom';
import Events from './pages/Events';
import CertificateSearch from './pages/CertificateSearch';

function App() {
  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 px-6 py-4">
        <h1 className="text-xl font-bold text-slate-800">Certificate Portal</h1>
      </nav>
      <main className="p-6">
        <Routes>
          <Route path="/" element={<Events />} />
          <Route path="/events/:eventId" element={<CertificateSearch />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
