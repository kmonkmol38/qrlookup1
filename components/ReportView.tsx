
import React, { useState, useMemo } from 'react';
import { Employee } from '../types';
import { jsPDF } from 'https://esm.sh/jspdf';
import autoTable from 'https://esm.sh/jspdf-autotable';

interface ReportViewProps {
  employees: Employee[];
}

export const ReportView: React.FC<ReportViewProps> = ({ employees }) => {
  const [filterCompany, setFilterCompany] = useState('');
  const [filterMeal, setFilterMeal] = useState('');

  const companies = useMemo(() => Array.from(new Set(employees.map(e => e.companyName).filter(Boolean))).sort(), [employees]);
  const mealTypes = useMemo(() => Array.from(new Set(employees.map(e => e.mealType).filter(Boolean))).sort(), [employees]);

  const filteredData = useMemo(() => {
    return employees.filter(emp => {
      const matchCompany = filterCompany ? emp.companyName === filterCompany : true;
      const matchMeal = filterMeal ? emp.mealType === filterMeal : true;
      return matchCompany && matchMeal;
    });
  }, [employees, filterCompany, filterMeal]);

  const stats = useMemo(() => {
    const mealCount: Record<string, number> = {};
    const companyCount: Record<string, number> = {};
    
    filteredData.forEach(emp => {
      if (emp.mealType) mealCount[emp.mealType] = (mealCount[emp.mealType] || 0) + 1;
      if (emp.companyName) companyCount[emp.companyName] = (companyCount[emp.companyName] || 0) + 1;
    });

    return { mealCount, companyCount };
  }, [filteredData]);

  const handleExportPDF = () => {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    
    // Header
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Employee Record Master Report', 10, 15);
    
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 10, 20);
    doc.text(`Company: ${filterCompany || 'All'} | Meal: ${filterMeal || 'All'} | Count: ${filteredData.length}`, 10, 24);

    // Table
    const tableColumn = [
      "ID", 
      "Name", 
      "Company", 
      "Meal Type", 
      "Camp", 
      "Access", 
      "Card No"
    ];
    
    const tableRows = filteredData.map(emp => [
      emp.employeeId,
      emp.employeeName,
      emp.companyName,
      emp.mealType,
      emp.campAllocation,
      emp.accessCard,
      emp.cardNumber
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      styles: { 
        fontSize: 6.5, 
        cellPadding: 1.5, 
        overflow: 'linebreak',
        valign: 'middle'
      },
      headStyles: { 
        fillColor: [30, 30, 30], 
        textColor: [255, 255, 255], 
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        0: { cellWidth: 15 }, // ID
        1: { cellWidth: 'auto' }, // Name
        2: { cellWidth: 35 }, // Company
        3: { cellWidth: 20 }, // Meal
        4: { cellWidth: 30 }, // Camp
        5: { cellWidth: 15 }, // Access
        6: { cellWidth: 20 }, // Card No
      },
      alternateRowStyles: { fillColor: [250, 250, 250] },
      margin: { top: 20, left: 10, right: 10, bottom: 20 },
      pageBreak: 'auto',
      rowPageBreak: 'avoid',
      didDrawPage: (data) => {
        const str = `Page ${doc.internal.getNumberOfPages()}`;
        doc.setFontSize(7);
        const pageHeight = doc.internal.pageSize.height;
        doc.text(str, pageWidth - 20, pageHeight - 10);
      }
    });

    doc.save(`Global_Employee_Report_${Date.now()}.pdf`);
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500">
      {/* Search & Export Panel */}
      <div className="glass-card p-6 rounded-[2.5rem] border border-white/5 space-y-4 shadow-2xl">
        <div className="flex justify-between items-center mb-2">
          <div className="text-[10px] font-black text-cyan-400 uppercase tracking-widest">Analytics Dashboard</div>
          <button 
            onClick={handleExportPDF}
            disabled={filteredData.length === 0}
            className="group flex items-center gap-3 bg-white text-black text-[10px] font-black uppercase tracking-widest px-6 py-3 rounded-2xl transition-all active:scale-95 shadow-2xl hover:bg-cyan-500 disabled:opacity-30"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
            </svg>
            Export PDF
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <select 
            value={filterCompany}
            onChange={(e) => setFilterCompany(e.target.value)}
            className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/40 appearance-none font-bold text-xs"
          >
            <option value="">All Companies</option>
            {companies.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select 
            value={filterMeal}
            onChange={(e) => setFilterMeal(e.target.value)}
            className="w-full bg-black/50 border border-white/10 rounded-2xl py-4 px-5 text-white focus:outline-none focus:ring-2 focus:ring-fuchsia-500/40 appearance-none font-bold text-xs"
          >
            <option value="">All Meal Types</option>
            {mealTypes.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white/5 p-6 rounded-[2rem] border border-white/5 text-center shadow-lg">
          <div className="text-[9px] font-black text-zinc-600 uppercase mb-2">Total View</div>
          <div className="text-3xl font-black text-white">{filteredData.length}</div>
        </div>
        {Object.entries(stats.mealCount).slice(0, 3).map(([type, count]) => (
          <div key={type} className="bg-zinc-900/40 p-6 rounded-[2rem] border border-white/5 text-center shadow-lg">
            <div className="text-[9px] font-black text-zinc-600 uppercase mb-2 truncate">{type}</div>
            <div className="text-3xl font-black text-cyan-400">{count}</div>
          </div>
        ))}
      </div>

      {/* Record Table */}
      <div className="glass-card rounded-[2.5rem] border border-white/10 overflow-hidden shadow-inner">
        <div className="bg-white/[0.02] px-8 py-6 border-b border-white/5 flex justify-between items-center">
          <h3 className="text-xs font-black uppercase tracking-[0.4em] text-zinc-500">Global Records</h3>
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse"></div>
            <span className="text-[9px] font-bold text-zinc-700 uppercase">Live Update</span>
          </div>
        </div>
        <div className="max-h-[50vh] overflow-y-auto custom-scrollbar">
          {filteredData.length === 0 ? (
            <div className="p-20 text-center text-zinc-800 font-black uppercase tracking-widest">No data matching search criteria</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-zinc-950/95 backdrop-blur-2xl text-[10px] font-black uppercase text-zinc-600 border-b border-white/5">
                <tr>
                  <th className="px-8 py-5">Employee Info</th>
                  <th className="px-8 py-5">Corporate Unit</th>
                  <th className="px-8 py-5">Preference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.02]">
                {filteredData.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-white/[0.03] transition-colors group">
                    <td className="px-8 py-6">
                      <div className="text-sm font-black text-white group-hover:text-cyan-400 transition-colors">{emp.employeeName}</div>
                      <div className="text-[10px] text-zinc-700 font-black tracking-widest mt-1 uppercase">ID: {emp.employeeId}</div>
                    </td>
                    <td className="px-8 py-6 text-[11px] font-bold text-zinc-500">{emp.companyName}</td>
                    <td className="px-8 py-6">
                      <span className="px-3 py-1.5 rounded-xl bg-black border border-white/5 text-zinc-400 text-[9px] font-black uppercase tracking-widest">
                        {emp.mealType}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #222; border-radius: 10px; }
      `}</style>
    </div>
  );
};
