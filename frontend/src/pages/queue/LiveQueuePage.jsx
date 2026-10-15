import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { 
  Radio, 
  Clock, 
  MapPin, 
  Truck, 
  Volume2, 
  ShieldCheck, 
  Users, 
  RefreshCw 
} from 'lucide-react';

export const LiveQueuePage = () => {
  const { socket } = useSocket();
  const [centres, setCentres] = useState([]);
  const [selectedCentreId, setSelectedCentreId] = useState('');
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load centres
  useEffect(() => {
    api.get('/centres')
      .then((res) => {
        const c = res.data.data || [];
        setCentres(c);
        if (c.length > 0) {
          setSelectedCentreId(c[0]._id);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  // Fetch queue data for selected centre
  const fetchQueue = (cid) => {
    if (!cid) return;
    api.get(`/centres/${cid}/queue`)
      .then((res) => {
        setQueueData(res.data.data);
      })
      .catch((err) => console.error(err));
  };

  useEffect(() => {
    if (!selectedCentreId) return;

    fetchQueue(selectedCentreId);

    // Join centre live socket room
    if (socket) {
      socket.emit('join_centre', selectedCentreId);

      const handleUpdate = (updatedQueue) => {
        setQueueData(updatedQueue);
      };

      socket.on('queue_update', handleUpdate);

      return () => {
        socket.emit('leave_centre', selectedCentreId);
        socket.off('queue_update', handleUpdate);
      };
    }
  }, [selectedCentreId, socket]);

  const activeCentre = centres.find(c => c._id === selectedCentreId);
  const nowServing = queueData?.nowServing || [];
  const waitingQueue = queueData?.waitingQueue || [];
  const summary = queueData?.summary || {};

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Top Bar: Centre Selector & Live Broadcast Indicator */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl">
        <div className="flex items-center space-x-3">
          <div className="w-3 h-3 rounded-full bg-rose-500 animate-ping"></div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white flex items-center">
              Mandi Digital Queue Signage Display (ਲਾਈਵ ਕਤਾਰ ਬੋਰਡ)
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Live broadcast for Mandi LED gate screens • Connected via Socket.IO
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <select
            value={selectedCentreId}
            onChange={(e) => setSelectedCentreId(e.target.value)}
            className="w-full sm:w-auto px-4 py-2 bg-slate-800 text-white font-bold rounded-xl text-xs border border-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {centres.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.district})
              </option>
            ))}
          </select>

          <button
            onClick={() => fetchQueue(selectedCentreId)}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition"
            title="Refresh Live Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Large Display Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Massive NOW SERVING Terminal Box */}
        <div className="lg:col-span-7 bg-gradient-to-br from-slate-900 via-emerald-950/60 to-slate-900 border-2 border-emerald-500/50 rounded-3xl p-8 shadow-2xl flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Radio className="w-48 h-48 text-emerald-400" />
          </div>

          <div className="flex justify-between items-center border-b border-emerald-800/40 pb-4 relative z-10">
            <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center">
              <span className="w-2 h-2 rounded-full bg-emerald-400 mr-2 animate-pulse"></span>
              WEIGHBRIDGE STATION #1 (ਕੰਡਾ ਨੰਬਰ 1)
            </span>
            <span className="text-xs font-mono text-slate-400">
              Active Scale • Legal Metrology Certified
            </span>
          </div>

          <div className="my-10 text-center relative z-10">
            <span className="text-xs uppercase font-extrabold tracking-widest text-amber-400 block mb-2">
              CALLING TOKEN NUMBER (ਇਸ ਵੇਲੇ ਸੱਦਿਆ ਗਿਆ ਟੋਕਨ)
            </span>
            
            {nowServing.length > 0 ? (
              <div>
                <div className="text-7xl sm:text-8xl font-black font-mono text-amber-400 tracking-tight drop-shadow-md animate-pulse">
                  {nowServing[0].tokenNumber}
                </div>
                <p className="text-base font-bold text-white mt-4">
                  Farmer: {nowServing[0].farmerName || 'Smt. Balwinder Kaur'}
                </p>
                <p className="text-xs text-emerald-300 font-mono mt-1">
                  Vehicle: {nowServing[0].vehicleNumber} ({nowServing[0].vehicleType})
                </p>
              </div>
            ) : (
              <div>
                <div className="text-5xl font-extrabold font-mono text-slate-500 tracking-tight my-4">
                  STATION OPEN
                </div>
                <p className="text-xs text-slate-400">Next checked-in tractor will be called shortly</p>
              </div>
            )}
          </div>

          {/* Bottom Live Metrics */}
          <div className="grid grid-cols-3 gap-3 pt-6 border-t border-emerald-800/40 text-center relative z-10">
            <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Waiting in Line</span>
              <span className="text-2xl font-black font-mono text-white">{summary.waitingCount || 0}</span>
            </div>
            <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Est. Wait Ahead</span>
              <span className="text-2xl font-black font-mono text-amber-400">~{summary.estimatedWaitMinutes || 0}m</span>
            </div>
            <div className="bg-slate-900/80 p-3 rounded-2xl border border-slate-800">
              <span className="text-[10px] uppercase font-bold text-slate-400 block">Completed Today</span>
              <span className="text-2xl font-black font-mono text-emerald-400">{summary.completedCount || 0}</span>
            </div>
          </div>
        </div>

        {/* Next in Line Queue List */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center pb-4 border-b border-slate-800">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center">
                <Users className="w-4 h-4 mr-2 text-emerald-400" />
                Next in Queue (ਅਗਲੀ ਵਾਰੀ)
              </h2>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-1 rounded-lg border border-emerald-800">
                Live Order
              </span>
            </div>

            <div className="mt-4 space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {waitingQueue.length === 0 ? (
                <div className="py-16 text-center text-slate-500 text-xs">
                  No tractors waiting in queue right now.
                </div>
              ) : (
                waitingQueue.map((item, idx) => (
                  <div
                    key={item.bookingId}
                    className="p-4 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 rounded-2xl flex justify-between items-center transition"
                  >
                    <div className="flex items-center space-x-3">
                      <span className="w-7 h-7 rounded-full bg-slate-700 text-slate-300 font-bold text-xs flex items-center justify-center font-mono">
                        #{item.queuePosition || idx + 1}
                      </span>
                      <div>
                        <span className="text-xl font-black font-mono text-amber-400 tracking-tight">
                          {item.tokenNumber}
                        </span>
                        <p className="text-xs font-bold text-slate-200 mt-0.5">{item.farmerName}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{item.vehicleType}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-emerald-400 block font-mono">
                        Ready
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Arrived: {new Date(item.arrivalAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-500 flex justify-between items-center">
            <span>Sound alerts enabled on token transition</span>
            <span className="font-mono">APMC Khanna Mandi</span>
          </div>
        </div>

      </div>

    </div>
  );
};

export default LiveQueuePage;
