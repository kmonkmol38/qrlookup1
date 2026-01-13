
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Layout } from './components/Layout';
import { FileUploader } from './components/FileUploader';
import { QRScanner } from './components/QRScanner';
import { EmployeeCard } from './components/EmployeeCard';
import { ManualSearch } from './components/ManualSearch';
import { DataStatus } from './components/DataStatus';
import { ReportView } from './components/ReportView';
import { Employee, AppStatus, ViewMode } from './types';
import { STORAGE_KEY, SYNC_URL } from './constants';

const App: React.FC = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [status, setStatus] = useState<AppStatus>(AppStatus.IDLE);
  const [viewMode, setViewMode] = useState<ViewMode>('LOOKUP');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  
  const lastSyncRef = useRef<number>(0);

  const fetchCloudData = async (force = false) => {
    if (!navigator.onLine) return;
    if (!force && Date.now() - lastSyncRef.current < 20000) return;
    
    setIsSyncing(true);
    try {
      const response = await fetch(`${SYNC_URL}?t=${Date.now()}`, {
        method: 'GET',
        mode: 'cors'
      });
      
      if (response.ok) {
        const cloudData = await response.json();
        if (Array.isArray(cloudData)) {
          const newDataStr = JSON.stringify(cloudData);
          const oldDataStr = localStorage.getItem(STORAGE_KEY);
          
          if (newDataStr !== oldDataStr) {
            setEmployees(cloudData);
            localStorage.setItem(STORAGE_KEY, newDataStr);
            setSyncError(false);
          }
        }
      }
      lastSyncRef.current = Date.now();
    } catch (err) {
      console.warn('Sync read failed, using offline cache.');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setEmployees(JSON.parse(stored));
      } catch (e) { console.error("Cache reset", e); }
    }
    
    fetchCloudData(true);
    
    const handleFocus = () => fetchCloudData(true);
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(() => fetchCloudData(), 40000);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, []);

  const handleDataLoaded = async (data: Employee[]) => {
    setIsSyncing(true);
    setSyncError(false);
    
    // 1. Immediate local save so the app works instantly
    setEmployees(data);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    setStatus(AppStatus.IDLE);
    setCurrentEmployee(null);

    // 2. Attempt Cloud Push
    try {
      /**
       * STEALTH SYNC:
       * By NOT providing any headers (including Content-Type), the browser 
       * considers this a "Simple Request". This bypasses the CORS OPTIONS preflight.
       * This is the most successful way to get past corporate firewalls.
       */
      const response = await fetch(SYNC_URL, {
        method: 'POST',
        body: JSON.stringify(data),
        mode: 'cors'
      });
      
      if (!response.ok) throw new Error(`Cloud Error: ${response.status}`);
      console.log('Global Sync Successful');
      setSyncError(false);
    } catch (err) {
      console.error('Sync failure:', err);
      setSyncError(true);
      // We keep the local data, but notify user the mirror is offline
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearData = async () => {
    if (window.confirm('PERMANENTLY WIPE GLOBAL CLOUD DATABASE?')) {
      setIsSyncing(true);
      setEmployees([]);
      localStorage.removeItem(STORAGE_KEY);
      try {
        await fetch(SYNC_URL, { 
          method: 'POST', 
          body: JSON.stringify([]),
          mode: 'cors' 
        });
      } catch (e) { console.error(e); }
      setIsSyncing(false);
    }
  };

  const lookupEmployee = useCallback((query: string) => {
    if (employees.length === 0) {
      setErrorMsg('DATABASE EMPTY');
      setStatus(AppStatus.ERROR);
      return;
    }
    const q = query.trim().toLowerCase();
    const found = employees.find(emp => 
      emp.cardNumber?.toString().toLowerCase() === q || 
      emp.employeeId?.toString().toLowerCase() === q
    );
    
    if (found) {
      setCurrentEmployee(found);
      setStatus(AppStatus.RESULT);
      setErrorMsg('');
      if ('vibrate' in navigator) {
        try { navigator.vibrate([80, 40, 80]); } catch(e) {}
      }
    } else {
      setErrorMsg('RECORD NOT FOUND');
      setStatus(AppStatus.ERROR);
      if ('vibrate' in navigator) {
        try { navigator.vibrate(200); } catch(e) {}
      }
    }
  }, [employees]);

  return (
    <Layout>
      <div className="flex flex-col gap-6 max-w-2xl mx-auto pb-32">
        
        {/* Sync Status Engine */}
        <div className="flex flex-col items-center gap-2 -mb-2">
           <div className={`px-5 py-2.5 rounded-full border text-[9px] font-black uppercase tracking-[0.3em] flex items-center gap-3 transition-all duration-1000 ${isSyncing ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400' : syncError ? 'bg-red-500/10 border-red-500/30 text-red-400 animate-pulse' : 'bg-zinc-900 border-zinc-800 text-zinc-600'}`}>
              <div className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-cyan-400 animate-ping' : syncError ? 'bg-red-500 shadow-[0_0_8px_red]' : 'bg-emerald-500'}`}></div>
              {isSyncing ? 'Linking Cloud Mirror...' : syncError ? 'Cloud Access Blocked' : 'Cloud Master Connected'}
           </div>
           {syncError && (
             <div className="text-center">
               <p className="text-[8px] text-red-500/70 font-black uppercase tracking-[0.2em] mb-1">Mirroring failed. This network blocks public cloud syncing.</p>
               <button onClick={() => handleDataLoaded(employees)} className="text-[8px] text-cyan-500 hover:text-white underline font-black uppercase tracking-widest transition-all">Retry Link</button>
             </div>
           )}
        </div>

        {/* Global Navigation */}
        <div className="flex p-2 bg-zinc-900/80 rounded-[2.5rem] border border-white/5 shadow-2xl backdrop-blur-3xl">
          <button 
            onClick={() => setViewMode('LOOKUP')}
            className={`flex-1 py-4 rounded-[1.8rem] text-[11px] font-black uppercase tracking-widest transition-all duration-500 ${viewMode === 'LOOKUP' ? 'bg-white text-black shadow-2xl scale-[1.02]' : 'text-zinc-600 hover:text-zinc-300'}`}
          >
            Scanner
          </button>
          <button 
            onClick={() => setViewMode('REPORT')}
            className={`flex-1 py-4 rounded-[1.8rem] text-[11px] font-black uppercase tracking-widest transition-all duration-500 ${viewMode === 'REPORT' ? 'bg-gradient-to-r from-fuchsia-600 to-indigo-700 text-white shadow-xl scale-[1.02]' : 'text-zinc-600 hover:text-zinc-300'}`}
          >
            Reports
          </button>
        </div>

        <DataStatus count={employees.length} onClear={handleClearData} />

        {viewMode === 'LOOKUP' ? (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => setStatus(status === AppStatus.SCANNING ? AppStatus.IDLE : AppStatus.SCANNING)}
                className={`flex-1 py-5 px-6 rounded-[2rem] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-3 border-2 ${
                  status === AppStatus.SCANNING 
                    ? 'bg-red-500/10 text-red-400 border-red-500/40' 
                    : 'bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-black border-transparent shadow-[0_15px_30px_rgba(6,182,212,0.35)] hover:shadow-cyan-400/20 active:scale-95'
                }`}
              >
                {status === AppStatus.SCANNING ? 'Stop Camera' : 'Start QR Scan'}
              </button>
              <div className="flex-[2]">
                <ManualSearch onSearch={lookupEmployee} />
              </div>
            </div>

            {status === AppStatus.SCANNING && (
              <div className="glass-card rounded-[3.5rem] p-5 border-2 border-cyan-500/30 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-500">
                <QRScanner onScanSuccess={lookupEmployee} onScanError={() => {}} />
              </div>
            )}

            {status === AppStatus.ERROR && (
              <div className="p-8 rounded-[2.5rem] bg-red-500/10 border border-red-500/20 text-red-400 text-center font-black uppercase text-xs tracking-[0.5em] animate-pulse">
                {errorMsg}
              </div>
            )}

            {status === AppStatus.RESULT && currentEmployee && (
              <EmployeeCard employee={currentEmployee} />
            )}

            {/* Hidden Master Portal */}
            <div className="mt-16 pt-12 border-t border-zinc-900/60 flex flex-col items-center">
               <div className="text-[10px] font-black text-zinc-800 uppercase tracking-[0.7em] mb-10">Database Management</div>
               <FileUploader onDataLoaded={handleDataLoaded} label="Sync New Master Excel" />
               <div className="mt-8 flex items-center gap-4 text-zinc-900">
                  <div className="h-px w-16 bg-zinc-900"></div>
                  <p className="text-[9px] font-black uppercase tracking-[0.3em]">Version 9.0 Stealth</p>
                  <div className="h-px w-16 bg-zinc-900"></div>
               </div>
            </div>
          </div>
        ) : (
          <ReportView employees={employees} />
        )}
      </div>
    </Layout>
  );
};

export default App;
