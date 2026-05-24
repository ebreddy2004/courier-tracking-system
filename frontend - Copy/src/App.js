import React, { useState, useEffect } from 'react';
import { 
  Truck, Shield, User, Package, Search, BarChart3, 
  MapPin, PlusCircle, AlertCircle, FileText, CheckCircle, ArrowRight 
} from 'lucide-react';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  // Application Operational States
  const [currentRole, setCurrentRole] = useState('Admin'); // Matrix Roles: Admin, Branch Manager, Delivery Agent, Customer
  const [activeTab, setActiveTab] = useState('dashboard');
  const [shipments, setShipments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [metrics, setMetrics] = useState({ totalShipments: 0, pendingDeliveries: 0, successfulDeliveries: 0, revenue: 0 });
  const [searchTrackingId, setSearchTrackingId] = useState('');
  const [trackingData, setTrackingData] = useState(null);
  const [uiError, setUiError] = useState('');
  const [uiSuccess, setUiSuccess] = useState('');

  // Form Capture States
  const [newShipment, setNewShipment] = useState({
    category_id: '', sender_name: '', sender_address: '', receiver_name: '', receiver_address: '', weight: ''
  });
  const [newCategory, setNewCategory] = useState({
    name: '', price_per_kg: '', delivery_speed: '', weight_limit: ''
  });
  const [updateStatus, setUpdateStatus] = useState({ id: '', status: '', location: '' });

  // Boot Engine Data Subscriptions
  useEffect(() => {
    fetchMetrics();
    fetchShipments();
    fetchCategories();
  }, [currentRole]);

  const fetchMetrics = () => {
    fetch(`${API_BASE}/dashboard/summary`)
      .then(res => res.json())
      .then(data => setMetrics(data))
      .catch(() => setUiError('Failed to synchronize infrastructure metrics core.'));
  };

  const fetchShipments = () => {
    fetch(`${API_BASE}/shipments`)
      .then(res => res.json())
      .then(data => setShipments(data))
      .catch(() => setUiError('Failed to synchronize shipment manifests.'));
  };

  const fetchCategories = () => {
    fetch(`${API_BASE}/shipment-categories`)
      .then(res => res.json())
      .then(data => {
        setCategories(data);
        if (data.length > 0) setNewShipment(prev => ({ ...prev, category_id: data[0].id }));
      })
      .catch(() => setUiError('Failed to sync network shipping tiers.'));
  };

  // Logic Router: Shipment Waybill Core Booking Process
  const handleCreateShipment = (e) => {
    e.preventDefault();
    setUiError(''); setUiSuccess('');
    
    fetch(`${API_BASE}/shipments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newShipment)
    })
    .then(async res => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'System operational anomaly.');
      return data;
    })
    .then(data => {
      setUiSuccess(`Waybill booked successfully! ID: ${data.tracking_id} | Invoice Fee: $${data.invoice_amount.toFixed(2)}`);
      setNewShipment({ category_id: categories[0]?.id || '', sender_name: '', sender_address: '', receiver_name: '', receiver_address: '', weight: '' });
      fetchShipments();
      fetchMetrics();
    })
    .catch(err => setUiError(err.message));
  };

  // Logic Router: Create Shipment Category
  const handleCreateCategory = (e) => {
    e.preventDefault();
    setUiError(''); setUiSuccess('');

    fetch(`${API_BASE}/shipment-categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCategory)
    })
    .then(async res => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    })
    .then(() => {
      setUiSuccess('New logistical processing tier initialized.');
      setNewCategory({ name: '', price_per_kg: '', delivery_speed: '', weight_limit: '' });
      fetchCategories();
    })
    .catch(err => setUiError(err.message));
  };

  // Logic Router: Update Status / Transit Logs
  const handleUpdateStatus = (e) => {
    e.preventDefault();
    setUiError(''); setUiSuccess('');

    fetch(`${API_BASE}/shipments/${updateStatus.id}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: updateStatus.status, location: updateStatus.location })
    })
    .then(async res => {
      if (!res.ok) throw new Error('Failed to update cargo status node.');
      return res.json();
    })
    .then(() => {
      setUiSuccess('Shipment routing state updated.');
      setUpdateStatus({ id: '', status: '', location: '' });
      fetchShipments();
      fetchMetrics();
    })
    .catch(err => setUiError(err.message));
  };

  // Logic Router: Scan Tracking Token
  const handleTrackShipment = (e) => {
    e.preventDefault();
    setUiError(''); setTrackingData(null);

    if (!searchTrackingId.trim()) return;

    fetch(`${API_BASE}/tracking/${searchTrackingId.trim()}`)
    .then(async res => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Token mapping mismatch.');
      return data;
    })
    .then(data => setTrackingData(data))
    .catch(err => setUiError(err.message));
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-50 text-slate-800">
      {/* Structural Global Header Banner */}
      <header className="bg-slate-900 text-white shadow-md px-6 py-4 flex items-center justify-between border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500 p-2 rounded-lg text-slate-900 shadow-inner">
            <Truck className="h-6 w-6 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight text-white m-0">LOGITRACK <span className="text-emerald-400 font-medium text-sm tracking-widest block uppercase">Pro Node Console</span></h1>
          </div>
        </div>

        {/* Dynamic Multi-Tenant Role Switcher Control */}
        <div className="flex items-center gap-3 bg-slate-800 p-2 rounded-xl border border-slate-700">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider px-2">Access Token:</span>
          <div className="flex gap-1">
            {['Admin', 'Branch Manager', 'Delivery Agent', 'Customer'].map((role) => (
              <button
                key={role}
                onClick={() => { setCurrentRole(role); setTrackingData(null); setUiError(''); setUiSuccess(''); }}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all duration-150 ${
                  currentRole === role 
                    ? 'bg-emerald-500 text-slate-950 shadow-md transform scale-105' 
                    : 'text-slate-300 hover:bg-slate-700'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Workspace Vertical Navigation Hub */}
        <nav className="w-64 bg-slate-900 border-r border-slate-800 p-4 flex flex-col gap-1.5 shadow-xl">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mb-2">Systems Interfaces</p>
          
          <button onClick={() => setActiveTab('dashboard')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${activeTab === 'dashboard' ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-inner' : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}`}>
            <BarChart3 className="h-4 w-4" /> Operations Dashboard
          </button>
          
          <button onClick={() => setActiveTab('tracker')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${activeTab === 'tracker' ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-inner' : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}`}>
            <Search className="h-4 w-4" /> Universal Waybill Tracker
          </button>

          {['Admin', 'Branch Manager'].includes(currentRole) && (
            <>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-3 mt-6 mb-2">Logistics Control</p>
              <button onClick={() => setActiveTab('booking')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${activeTab === 'booking' ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-inner' : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}`}>
                <PlusCircle className="h-4 w-4" /> Register New Cargo
              </button>
            </>
          )}

          {currentRole === 'Admin' && (
            <button onClick={() => setActiveTab('tiers')} className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${activeTab === 'tiers' ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-inner' : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'}`}>
              <Shield className="h-4 w-4" /> Manage Network Tiers
            </button>
          )}
        </nav>

        {/* Global Workspace Center Canvas */}
        <main className="flex-1 p-8 overflow-y-auto">
          {/* Notifications Toast Engines */}
          {uiError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 px-5 py-4 rounded-xl flex items-center gap-3 mb-6 shadow-sm">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
              <p className="text-sm font-medium">{uiError}</p>
            </div>
          )}
          {uiSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-4 rounded-xl flex items-center gap-3 mb-6 shadow-sm">
              <CheckCircle className="h-5 w-5 text-emerald-600 shrink-0" />
              <p className="text-sm font-semibold">{uiSuccess}</p>
            </div>
          )}

          {/* TAB 1: OPERATIONAL ANALYTICAL MATRICES */}
          {activeTab === 'dashboard' && (
            <div className="flex flex-col gap-8">
              <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Logistics Overview</h2>
                <p className="text-slate-500 text-sm mt-0.5">Real-time infrastructure performance matrix metrics.</p>
              </div>

              {/* Status Performance Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Gross Manifests</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{metrics.totalShipments}</span>
                  </div>
                  <div className="bg-blue-50 text-blue-600 p-3 rounded-xl"><Package className="h-6 w-6" /></div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Active Pipeline</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{metrics.pendingDeliveries}</span>
                  </div>
                  <div className="bg-amber-50 text-amber-600 p-3 rounded-xl"><Truck className="h-6 w-6" /></div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Delivered Handshakes</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">{metrics.successfulDeliveries}</span>
                  </div>
                  <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl"><CheckCircle className="h-6 w-6" /></div>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Financial Liquid Revenue</span>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">${metrics.revenue.toFixed(2)}</span>
                  </div>
                  <div className="bg-purple-50 text-purple-600 p-3 rounded-xl"><FileText className="h-6 w-6" /></div>
                </div>
              </div>

              {/* Node Status Mutator (For Drivers/Managers) */}
              {['Admin', 'Branch Manager', 'Delivery Agent'].includes(currentRole) && (
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2"><MapPin className="h-4 w-4 text-emerald-500" /> Transit Node Status Modifier</h3>
                  <form onSubmit={handleUpdateStatus} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Cargo Manifest Item</label>
                      <select required value={updateStatus.id} onChange={e => setUpdateStatus({...updateStatus, id: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500/20">
                        <option value="">Select Consignment...</option>
                        {shipments.map(s => <option key={s.id} value={s.id}>{s.tracking_id} ({s.sender_name} → {s.receiver_name})</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Logistical Status State</label>
                      <select required value={updateStatus.status} onChange={e => setUpdateStatus({...updateStatus, status: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium focus:ring-2 focus:ring-emerald-500/20">
                        <option value="">Choose State...</option>
                        <option value="Picked Up">Picked Up</option>
                        <option value="In Transit">In Transit</option>
                        <option value="Out for Delivery">Out for Delivery</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Returned">Returned</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Current Checking Hub/Checkpoint</label>
                      <input required type="text" placeholder="e.g. Distribution Center Hub 4" value={updateStatus.location} onChange={e => setUpdateStatus({...updateStatus, location: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-2.5 rounded-xl font-medium" />
                    </div>
                    <button type="submit" className="bg-slate-900 text-white font-bold text-sm px-6 py-2.5 rounded-xl hover:bg-slate-800 shadow-md transition-all">Mutate Routing Vector</button>
                  </form>
                </div>
              )}

              {/* Data Grid: Complete Active Manifest Ledger */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex justify-between items-center">
                  <h3 className="text-sm font-bold text-slate-900 m-0">Live Master Freight Manifest Ledger</h3>
                  <span className="text-xs bg-slate-200/80 text-slate-600 px-2.5 py-1 rounded-md font-bold uppercase tracking-wider">{shipments.length} Record Entries</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-slate-200">
                        <th className="px-6 py-3">Waybill Tracking Key</th>
                        <th className="px-6 py-3">Operational Network Tier</th>
                        <th className="px-6 py-3">Logistical Route Path</th>
                        <th className="px-6 py-3">Net Metric Weight</th>
                        <th className="px-6 py-3">Billing Invoice Fee</th>
                        <th className="px-6 py-3">System Pipeline Nodes Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {shipments.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-6 py-4 font-mono font-bold text-slate-900">{s.tracking_id}</td>
                          <td className="px-6 py-4 text-xs font-bold"><span className="bg-blue-50 text-blue-700 px-2.5 py-1 rounded-md border border-blue-100">{s.category_name}</span></td>
                          <td className="px-6 py-4 text-xs">
                            <div className="flex items-center gap-1.5 font-bold text-slate-700">{s.sender_name} <ArrowRight className="h-3 w-3 text-slate-400" /> {s.receiver_name}</div>
                            <div className="text-[10px] text-slate-400 font-normal mt-0.5 truncate max-w-[200px]">{s.sender_address} → {s.receiver_address}</div>
                          </td>
                          <td className="px-6 py-4 text-slate-600 font-semibold">{s.weight.toFixed(2)} kg</td>
                          <td className="px-6 py-4 font-bold text-slate-900">${s.invoice_amount?.toFixed(2) || '0.00'}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm ${
                              s.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                              ['In Transit', 'Out for Delivery'].includes(s.status) ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                            }`}>{s.status}</span>
                          </td>
                        </tr>
                      ))}
                      {shipments.length === 0 && (
                        <tr><td colSpan="6" className="text-center py-10 text-slate-400 font-medium">Logistics payload database pipeline empty.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: UNIVERSAL WAYBILL TRACKER SEARCH PIPELINE */}
          {activeTab === 'tracker' && (
            <div className="max-w-3xl mx-auto flex flex-col gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-md">
                <h2 className="text-xl font-black text-slate-900 mb-2">Universal Waybill Audit Pipeline</h2>
                <p className="text-slate-500 text-xs mb-6">Trace internal geolocation ledger updates matching any tracking key signature.</p>
                <form onSubmit={handleTrackShipment} className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                    <input type="text" placeholder="Insert Token (e.g. TRK73849102)..." value={searchTrackingId} onChange={e => setSearchTrackingId(e.target.value)} className="w-full text-sm font-semibold bg-slate-50 border border-slate-200 pl-11 pr-4 py-3 rounded-xl focus:ring-2 focus:ring-emerald-500/20" />
                  </div>
                  <button type="submit" className="bg-emerald-500 text-slate-950 font-black text-sm px-8 py-3 rounded-xl hover:bg-emerald-400 transition-all shadow-md">Scan Waybill</button>
                </form>
              </div>

              {/* Dynamic Tracking Audit Trail Output */}
              {trackingData && (
                <div className="bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden p-6 flex flex-col gap-8">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center border-b border-slate-100 pb-4 gap-4">
                    <div>
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Waybill Token</span>
                      <h3 className="text-xl font-mono font-black text-slate-900 tracking-tight">{trackingData.shipment.tracking_id}</h3>
                    </div>
                    <div className="flex gap-4 text-xs font-bold">
                      <div className="bg-slate-50 p-2 rounded-xl border border-slate-100"><span className="text-slate-400 block text-[9px] uppercase tracking-wider mb-0.5">Freight Tier</span><span className="text-slate-800">{trackingData.shipment.category_name}</span></div>
                      <div className="bg-slate-50 p-2 rounded-xl border border-slate-100"><span className="text-slate-400 block text-[9px] uppercase tracking-wider mb-0.5">Invoice Amount</span><span className="text-slate-900">${trackingData.shipment.invoice_amount.toFixed(2)}</span></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/70 p-4 rounded-xl border border-slate-100 text-sm">
                    <div><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Sender Consignor</span><p className="font-bold text-slate-800">{trackingData.shipment.sender_name}</p><p className="text-xs text-slate-500 mt-0.5">{trackingData.shipment.sender_address}</p></div>
                    <div><span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">Receiver Consignee</span><p className="font-bold text-slate-800">{trackingData.shipment.receiver_name}</p><p className="text-xs text-slate-500 mt-0.5">{trackingData.shipment.receiver_address}</p></div>
                  </div>

                  {/* Vertical Audit Trail List View */}
                  <div>
                    <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider mb-4 flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-emerald-500" /> Geolocation Audit Logs</h4>
                    <div className="relative pl-6 flex flex-col gap-6 before:absolute before:left-[7px] before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-slate-200">
                      {trackingData.logs.map((log, idx) => (
                        <div key={log.id} className="relative text-sm">
                          <div className={`absolute -left-[23px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white shadow-sm ${idx === 0 ? 'bg-emerald-500 scale-110 ring-4 ring-emerald-100' : 'bg-slate-400'}`} />
                          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1">
                            <div><span className="font-bold text-slate-900 text-sm">{log.status}</span><p className="text-xs text-slate-500 font-semibold mt-0.5 flex items-center gap-1"><MapPin className="h-3 w-3 text-slate-400" /> {log.location}</p></div>
                            <span className="text-[10px] font-mono text-slate-400 font-medium bg-slate-50 px-2 py-0.5 rounded border border-slate-100">{new Date(log.timestamp).toLocaleString()}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WAYBILL CARGO BOOKING ENGINE */}
          {activeTab === 'booking' && ['Admin', 'Branch Manager'].includes(currentRole) && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl border border-slate-200 shadow-md">
              <div className="mb-6">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">Freight Manifest Booking Registry</h2>
                <p className="text-slate-500 text-xs mt-0.5">Enforces relational validation routines to evaluate target weights against service ceiling caps.</p>
              </div>

              <form onSubmit={handleCreateShipment} className="flex flex-col gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Target Logistics Processing Tier</label>
                    <select required value={newShipment.category_id} onChange={e => setNewShipment({...newShipment, category_id: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-semibold">
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name} (Limit: {c.weight_limit}kg | ${c.price_per_kg}/kg)</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Consignment Structural Net Mass Weight (kg)</label>
                    <input required type="number" step="0.01" placeholder="e.g. 4.25" value={newShipment.weight} onChange={e => setNewShipment({...newShipment, weight: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-semibold" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                  <div className="flex flex-col gap-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Origin Route Dispatch</span>
                    <input required type="text" placeholder="Sender Profile Full Name" value={newShipment.sender_name} onChange={e => setNewShipment({...newShipment, sender_name: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-medium" />
                    <input required type="text" placeholder="Dispatch Facility Origin Address" value={newShipment.sender_address} onChange={e => setNewShipment({...newShipment, sender_address: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-medium" />
                  </div>
                  <div className="flex flex-col gap-3">
                    <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">Destination Route Handshake</span>
                    <input required type="text" placeholder="Receiver Profile Full Name" value={newShipment.receiver_name} onChange={e => setNewShipment({...newShipment, receiver_name: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-medium" />
                    <input required type="text" placeholder="Final Endpoint Destination Address" value={newShipment.receiver_address} onChange={e => setNewShipment({...newShipment, receiver_address: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-medium" />
                  </div>
                </div>

                <button type="submit" className="bg-slate-900 text-white font-black text-sm px-6 py-3.5 rounded-xl hover:bg-slate-800 shadow-md transition-all mt-4">Commit Consignment to Manifest & Generate Invoices</button>
              </form>
            </div>
          )}

          {/* TAB 4: FREIGHT TIERS MANAGEMENT MODULE */}
          {activeTab === 'tiers' && currentRole === 'Admin' && (
            <div className="max-w-2xl mx-auto bg-white p-8 rounded-2xl border border-slate-200 shadow-md">
              <div className="mb-6">
                <h2 className="text-xl font-black text-slate-900 tracking-tight">System Operational Tier Setup</h2>
                <p className="text-slate-500 text-xs mt-0.5">Define constraints for shipping speed, pricing rates, and structural weight caps.</p>
              </div>

              <form onSubmit={handleCreateCategory} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Unique Tier Code Profile Name</label>
                  <input required type="text" placeholder="e.g. Next-Day Airborne" value={newCategory.name} onChange={e => setNewCategory({...newCategory, name: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-semibold" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Billing Unit Fee Rate ($ per kg)</label>
                  <input required type="number" step="0.01" placeholder="e.g. 15.50" value={newCategory.price_per_kg} onChange={e => setNewCategory({...newCategory, price_per_kg: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-semibold" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Expected Transit Duration Matrix</label>
                  <input required type="text" placeholder="e.g. 24 Hours Over-Night" value={newCategory.delivery_speed} onChange={e => setNewCategory({...newCategory, delivery_speed: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-semibold" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Maximum Payload Mass Floor Limit (kg)</label>
                  <input required type="number" step="0.01" placeholder="e.g. 25.00" value={newCategory.weight_limit} onChange={e => setNewCategory({...newCategory, weight_limit: e.target.value})} className="w-full text-sm bg-slate-50 border border-slate-200 p-3 rounded-xl font-semibold" />
                </div>
                <button type="submit" className="sm:col-span-2 bg-slate-900 text-white font-black text-sm px-6 py-3.5 rounded-xl hover:bg-slate-800 shadow-md transition-all mt-2">Initialize System Service Level Profile Tier</button>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}