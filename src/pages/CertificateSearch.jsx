import { useState, useRef, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { Search, Download, ArrowLeft, Loader2, Users, AlertCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function CertificateSearch() {
  const { eventId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const locationEvent = location.state?.event;

  const [event, setEvent] = useState(null);
  const [searchName, setSearchName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [certificateData, setCertificateData] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  const certRef = useRef(null);

  useEffect(() => {
    // Fetch event data with styling from backend
    const fetchEvent = async () => {
      try {
        const res = await api.getEvents();
        const foundEvent = res.data.find(e => e.id === eventId);
        if (foundEvent) {
          setEvent(foundEvent);
          await fetchParticipants(foundEvent);
        } else if (locationEvent) {
          setEvent(locationEvent);
          await fetchParticipants(locationEvent);
        }
      } catch (err) {
        console.error('Failed to fetch event:', err);
        if (locationEvent) {
          setEvent(locationEvent);
          await fetchParticipants(locationEvent);
        }
      }
    };
    
    fetchEvent();
  }, [eventId, locationEvent]);

  const fetchParticipants = async (eventData) => {
    if (!eventData) return;
    setLoadingParticipants(true);
    try {
      const res = await api.getParticipants(eventData.id);
      setParticipants(res.data);
    } catch (err) {
      console.error('Failed to load participants:', err);
      setParticipants([]);
    } finally {
      setLoadingParticipants(false);
    }
  };

  if (!event) {
    return (
      <div className="text-center py-12">
        <p className="mb-4 text-slate-600">Loading event...</p>
        <button onClick={() => navigate('/')} className="text-blue-600 hover:underline">
          Go back to events
        </button>
      </div>
    );
  }

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!searchName.trim()) return;

    setLoading(true);
    setError('');
    setCertificateData(null);

    try {
      const res = await api.searchStudent(searchName, event.id);

      if (res.data.found) {
        setCertificateData(res.data.data);
      } else {
        setError('Name not found in our records. Please check the spelling and try again.');
      }
    } catch (err) {
      console.error('Search error:', err);
      setError('An error occurred while searching. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const selectParticipant = async (name) => {
    setSearchName(name);
    setLoading(true);
    setError('');
    setCertificateData(null);
    
    try {
      const res = await api.searchStudent(name, event.id);
      if (res.data.found) {
        setCertificateData(res.data.data);
      } else {
        setError('Name not found.');
      }
    } catch (err) {
      console.error('Error searching:', err);
      setError('Error searching.');
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = async () => {
    if (!certRef.current || !certificateData) return;
    
    setDownloading(true);
    try {
      const canvas = await html2canvas(certRef.current, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        logging: false
      });
      
      const imgData = canvas.toDataURL('image/jpeg', 1.0);
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      
      pdf.addImage(imgData, 'JPEG', 0, 0, canvas.width, canvas.height);
      pdf.save(`${certificateData.name.replace(/\s+/g, '_')}_Certificate.pdf`);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const namePos = event.styling?.namePosition || { x: 400, y: 300, width: 0, height: 0 };
  const certWidth = event.styling?.width || 800;
  const certHeight = event.styling?.height || 600;
  const fontColor = event.styling?.fontColor || '#000000';
  const fontFamily = event.styling?.fontFamily || 'Arial';
  const textSize = event.styling?.textSize || 36;
  const scale = 0.8;

  // Calculate text position at center of the namePosition box
  const textX = namePos.x + (namePos.width || 0) / 2;
  const textY = namePos.y + (namePos.height || 0) / 2;

  // Auto-scale font size to fit inside the bounding box using binary search (same logic as admin panel)
  const boxWidth = namePos.width || 150;
  const boxHeight = namePos.height || 60;
  const padding = 10;
  
  const calculateFitFontSize = () => {
    if (!certificateData?.name) return textSize;
    
    let bestFitSize = 8; // Minimum readable size
    
    // Create a temporary element to measure text dimensions
    const tempSpan = document.createElement('span');
    tempSpan.style.position = 'absolute';
    tempSpan.style.visibility = 'hidden';
    tempSpan.style.whiteSpace = 'nowrap';
    tempSpan.style.fontFamily = fontFamily;
    tempSpan.style.fontWeight = 'bold';
    tempSpan.style.fontSize = '8px';
    tempSpan.textContent = certificateData.name;
    document.body.appendChild(tempSpan);

    // Binary search for the best fit size
    let minSize = 8;
    let maxSize = 120; // Maximum reasonable font size
    let iterations = 0;
    const maxIterations = 12;

    while (iterations < maxIterations && minSize <= maxSize) {
      const midSize = Math.round((minSize + maxSize) / 2);
      tempSpan.style.fontSize = `${midSize}px`;

      // Get the actual dimensions of the text
      const textWidth = tempSpan.offsetWidth + padding * 2;
      const textHeight = tempSpan.offsetHeight + padding * 2;

      // Check if text fits in the box
      if (textWidth <= boxWidth && textHeight <= boxHeight) {
        bestFitSize = midSize;
        minSize = midSize + 1;
      } else {
        maxSize = midSize - 1;
      }

      iterations++;
    }

    document.body.removeChild(tempSpan);
    return bestFitSize;
  };

  const dynamicFontSize = calculateFitFontSize();

  return (
    <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2">
        <button 
          onClick={() => navigate('/')}
          className="flex items-center text-slate-500 hover:text-slate-800 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Events
        </button>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 mb-8">
          <h2 className="text-2xl font-bold mb-6 text-slate-800">
            {event.eventName} Certificate
          </h2>
          
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                placeholder="Enter your full name..."
                className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-medium py-3 px-8 rounded-lg transition-colors flex items-center justify-center min-w-[140px]"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Search'}
            </button>
          </form>

          {error && (
            <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg border border-red-100 flex gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {certificateData && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 flex flex-col items-center">
            <div className="flex justify-between w-full mb-6 items-center">
              <h3 className="text-xl font-semibold text-slate-800">Certificate Preview</h3>
              <button
                onClick={downloadPDF}
                disabled={downloading}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium py-2 px-6 rounded-lg transition-colors flex items-center"
              >
                {downloading ? (
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                ) : (
                  <Download className="w-5 h-5 mr-2" />
                )}
                Download PDF
              </button>
            </div>

            <div className="overflow-auto max-w-full pb-4 border border-slate-100 rounded bg-slate-50">
              <div 
                ref={certRef}
                className="relative bg-white mx-auto shadow-sm"
                style={{
                  width: `${certWidth}px`,
                  height: `${certHeight}px`,
                  backgroundImage: `url(${event.template?.svgUrl || event.styling?.svgUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                  marginBottom: `-${certHeight * (1 - scale)}px`
                }}
              >
                <div 
                  className="absolute font-bold whitespace-nowrap"
                  style={{
                    left: `${textX}px`,
                    top: `${textY}px`,
                    transform: 'translate(-50%, -50%)',
                    fontSize: `${dynamicFontSize}px`,
                    fontFamily: fontFamily,
                    color: fontColor,
                    fontWeight: 'bold'
                  }}
                >
                  {certificateData.name}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Participants Sidebar */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-fit sticky top-6">
        <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 flex items-center">
            <Users className="w-4 h-4 mr-2 text-blue-600" />
            All Participants
          </h3>
          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-medium">
            {participants.length}
          </span>
        </div>
        <div className="max-h-[600px] overflow-y-auto">
          {loadingParticipants ? (
            <div className="p-8 text-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
              Loading list...
            </div>
          ) : participants.length > 0 ? (
            <ul className="divide-y divide-slate-100">
              {participants.map((p, idx) => (
                <li key={idx}>
                  <button
                    onClick={() => selectParticipant(p.name || p.Name)}
                    className="w-full text-left px-4 py-3 hover:bg-blue-50 transition-colors text-slate-700 hover:text-blue-700 text-sm"
                  >
                    {p.name || p.Name}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-8 text-center text-slate-400 text-sm">
              No participant data found in CSV.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
