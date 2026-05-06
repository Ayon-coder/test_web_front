import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function Events() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await api.getEvents();
        setEvents(res.data);
      } catch (err) {
        console.error('Error details:', err);
        setError('Failed to load events. Is the backend server running?');
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="inline-block">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-slate-600">Loading events...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 flex gap-4">
          <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="text-red-900 font-semibold mb-1">Connection Error</h3>
            <p className="text-red-800 text-sm mb-4">{error}</p>
            <details className="text-red-700 text-xs">
              <summary className="cursor-pointer hover:text-red-900">Troubleshooting tips...</summary>
              <ul className="mt-2 space-y-1 ml-4 list-disc">
                <li>Ensure backend server is running: <code className="bg-red-100 px-2 py-1 rounded">npm run dev</code></li>
                <li>Backend should be listening on port 5000</li>
                <li>Check VITE_API_URL in frontend .env file</li>
              </ul>
            </details>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-3xl font-bold mb-8 text-slate-800">Available Events</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map(event => (
          <div key={event.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
            {event.template ? (
              <img 
                src={event.template} 
                alt={event.eventName} 
                className="w-full h-48 object-cover border-b border-slate-100"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.nextElementSibling?.classList.remove('hidden');
                }}
              />
            ) : null}
            <div className={`w-full h-48 bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center border-b border-slate-100 ${event.template ? 'hidden' : ''}`}>
              <Calendar className="w-12 h-12 text-slate-300" />
            </div>
            <div className="p-6">
              <h3 className="text-xl font-semibold mb-4 text-slate-800">{event.eventName}</h3>
              <Link 
                to={`/events/${event.id}`}
                state={{ event }}
                className="inline-block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
              >
                View Certificate
              </Link>
            </div>
          </div>
        ))}
        {events.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-500">
            No events found.
          </div>
        )}
      </div>
    </div>
  );
}
