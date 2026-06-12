import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, ShieldCheck, CheckCircle, AlertCircle, Printer, 
  Download, Sparkles, Clock, ArrowRight, ChevronRight, Plus, 
  Trash2, FileText, Lock, Activity, Eye, ArrowRightLeft
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';

export default function Payments() {
  const { user, profile } = useAuth();
  
  // Section tab state: 'overview' | 'history' | 'escrow' | 'methods'
  const [activeSubTab, setActiveSubTab] = useState('overview');

  // Database lists
  const [dbBookings, setDbBookings] = useState([]);
  const [dbPayments, setDbPayments] = useState([]);
  const [dbReceipts, setDbReceipts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Card list and designer states
  const [savedCards, setSavedCards] = useState([
    { id: 'card-1', brand: 'visa', last4: '4242', holder: 'Julian Cole', expiry: '12/28', isDefault: true },
    { id: 'card-2', brand: 'mastercard', last4: '8812', holder: 'Julian Cole', expiry: '06/27', isDefault: false }
  ]);
  const [newCardNumber, setNewCardNumber] = useState('');
  const [newCardExpiry, setNewCardExpiry] = useState('');
  const [newCardCVV, setNewCardCVV] = useState('');
  const [newCardHolder, setNewCardHolder] = useState(profile?.full_name || '');
  const [cardBrand, setCardBrand] = useState('visa');
  const [isAddingCard, setIsAddingCard] = useState(false);

  // Invoice visual overlay state
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  // Auto pay settings state
  const [autoPaySettings, setAutoPaySettings] = useState({});

  // Sync database logs
  const loadPaymentDetails = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: bks } = await supabase.from('bookings').select('*, properties(*)').eq('tenant_id', user.id);
      const { data: pmts } = await supabase.from('payments').select('*').eq('payer_id', user.id);
      const { data: recs } = await supabase.from('receipts').select('*').eq('tenant_id', user.id);

      setDbBookings(bks || []);
      setDbPayments(pmts || []);
      setDbReceipts(recs || []);

      // Initialize auto-pay settings based on bookings
      const ap = {};
      (bks || []).forEach(b => {
        ap[b.id] = localStorage.getItem(`rentease_autopay_${b.id}`) === 'true';
      });
      setAutoPaySettings(ap);

    } catch (err) {
      console.error("Failed to load Payments telemetry logs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPaymentDetails();
  }, [user]);

  // Card brand detection simulation
  const handleCardNumberChange = (val) => {
    const clean = val.replace(/\s/g, '');
    setNewCardNumber(val.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim());
    if (clean.startsWith('5') || clean.startsWith('2')) {
      setCardBrand('mastercard');
    } else if (clean.startsWith('3')) {
      setCardBrand('amex');
    } else {
      setCardBrand('visa');
    }
  };

  // Add Credit card logic
  const handleAddCard = (e) => {
    e.preventDefault();
    if (!newCardNumber || !newCardExpiry || !newCardCVV) return;
    const newCard = {
      id: `card-${Date.now()}`,
      brand: cardBrand,
      last4: newCardNumber.replace(/\s/g, '').slice(-4),
      holder: newCardHolder || 'Julian Cole',
      expiry: newCardExpiry,
      isDefault: savedCards.length === 0
    };
    setSavedCards([...savedCards, newCard]);
    setNewCardNumber('');
    setNewCardExpiry('');
    setNewCardCVV('');
    setIsAddingCard(false);
  };

  // Toggle Auto pay
  const handleToggleAutoPay = (bookingId) => {
    const nextState = !autoPaySettings[bookingId];
    setAutoPaySettings({ ...autoPaySettings, [bookingId]: nextState });
    localStorage.setItem(`rentease_autopay_${bookingId}`, String(nextState));
  };

  // Static mock payment records for high fidelity visuals
  const mockPayments = [
    { id: 'mock-p-1', type: 'rent', amount: 95000, date: '2026-05-01T10:00:00Z', status: 'completed', stripe_ref: 'ch_Stripe_5M8E91', propName: 'The Gulmohar Pavilion' },
    { id: 'mock-p-2', type: 'rent', amount: 95000, date: '2026-04-01T10:00:00Z', status: 'completed', stripe_ref: 'ch_Stripe_2X98L2', propName: 'The Gulmohar Pavilion' },
    { id: 'mock-p-3', type: 'platform_fee', amount: 1500, date: '2026-04-01T10:00:00Z', status: 'completed', stripe_ref: 'ch_Stripe_9K09Z1', propName: 'The Gulmohar Pavilion' },
    { id: 'mock-p-4', type: 'rent', amount: 95000, date: '2026-03-01T10:00:00Z', status: 'completed', stripe_ref: 'ch_Stripe_1H88U0', propName: 'The Gulmohar Pavilion' },
    { id: 'mock-p-5', type: 'rent', amount: 95000, date: '2026-02-01T10:00:00Z', status: 'failed', stripe_ref: 'ch_Stripe_ERR081', propName: 'The Gulmohar Pavilion', errorMsg: 'Insufficient Balance Hold' }
  ];

  // Merge database payments and mock payments
  const allPayments = [
    ...dbPayments.map(p => {
      // Find property from booking relation
      const booking = dbBookings.find(b => b.id === p.booking_id);
      return {
        id: p.id,
        type: p.type || 'deposit',
        amount: Number(p.amount),
        date: p.created_at,
        status: p.status,
        stripe_ref: p.stripe_payment_intent_id || 'ch_sim_connect',
        propName: booking?.properties?.title || 'RentEase Escrow Hold'
      };
    }),
    ...mockPayments
  ];

  // Merge database receipts and mock receipts
  const allReceipts = [
    ...dbReceipts,
    {
      id: 'mock-rec-1',
      receipt_number: 'RE-REC-008129',
      transaction_id: 'ch_Stripe_5M8E91',
      booking_reference: 'BK-RE-29081',
      tenant_name: profile?.full_name || 'Julian Cole',
      property_name: 'The Gulmohar Pavilion',
      property_address: 'Jayanagar, Bangalore',
      monthly_rent: 95000,
      security_deposit: 15000,
      brokerage_fee: 1500,
      platform_fee: 1000,
      taxes: 550,
      total_paid: 113050,
      payment_date: '2026-05-01T10:00:00Z',
      payment_method: 'Card ending in 4242',
      escrow_status: 'released'
    }
  ];

  // Telemetry Calculations
  const totalPaidSum = allPayments.filter(p => p.status === 'completed' || p.status === 'released' || p.status === 'escrowed')
                                  .reduce((sum, p) => sum + p.amount, 0);

  const activeEscrowSum = dbBookings.filter(b => b.status === 'escrowed')
                                    .reduce((sum, b) => sum + Number(b.amount), 0);

  const securityDepositsSum = allReceipts.filter(r => r.escrow_status === 'held')
                                         .reduce((sum, r) => sum + Number(r.security_deposit), 0);

  const platformFeesSaved = profile?.is_premium ? (dbBookings.length * 1200) : 5400; // Simulating Premium savings ROI

  // Simulating receipt download
  const triggerDownload = (receipt) => {
    const element = document.createElement("a");
    const file = new Blob([JSON.stringify(receipt, null, 2)], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `receipt_${receipt.receipt_number}.txt`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-6 md:px-12 py-8 font-sans text-xs text-white/80 space-y-8">
      
      {/* Header Banner */}
      <div className="flex justify-between items-center pb-4 border-b border-white/5">
        <div>
          <h1 className="font-outfit text-white text-2xl font-light uppercase tracking-wider flex items-center space-x-2">
            <Lock size={20} className="text-white/80 animate-pulse" />
            <span>Payments & Merchant Desk</span>
          </h1>
          <p className="text-xs text-white/40 font-light mt-1 uppercase tracking-wider">
            Review authorized escrow captures, active security holds, and print tax invoices.
          </p>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-[10px] text-white/40 uppercase tracking-widest font-light">Stripe Account Status</p>
          <div className="flex items-center space-x-1.5 mt-0.5 justify-end">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
            <span className="text-green-400 font-mono text-[9px] uppercase tracking-wider font-semibold">Active Vault Connection</span>
          </div>
        </div>
      </div>

      {/* Inner Sidebar Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column Navigation (3 cols) */}
        <div className="lg:col-span-3 flex flex-col space-y-2 lg:border-r lg:border-white/5 lg:pr-6">
          <span className="text-[9px] uppercase tracking-widest text-white/30 font-semibold mb-2">Merchant Operations</span>
          {[
            { id: 'overview', title: 'Payment Analytics', icon: <Activity size={12} /> },
            { id: 'history', title: 'Transactions Ledger', icon: <ArrowRightLeft size={12} /> },
            { id: 'escrow', title: 'Escrows & Holds', icon: <ShieldCheck size={12} /> },
            { id: 'methods', title: 'Payment Methods', icon: <CreditCard size={12} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-3 rounded text-[10px] uppercase font-semibold tracking-wider transition-all text-left ${
                activeSubTab === tab.id 
                  ? 'bg-white text-black font-bold' 
                  : 'bg-white/2 border border-white/5 hover:border-white/20 text-white/60 hover:text-white'
              }`}
            >
              {tab.icon}
              <span>{tab.title}</span>
            </button>
          ))}

          {profile?.is_premium && (
            <div className="bg-amber-500/10 border border-amber-500/25 p-4 rounded-md mt-6 space-y-2">
              <span className="text-[9px] uppercase tracking-widest text-amber-400 font-bold flex items-center">
                <Sparkles size={10} className="mr-1 animate-pulse" /> Plus Exclusives Active
              </span>
              <p className="text-[9px] text-white/50 leading-relaxed font-light">
                Your account is currently exempt from standard platform fees (0.5% cap) and receives 50% brokerage exemptions.
              </p>
            </div>
          )}
        </div>

        {/* Right Column Content (9 cols) */}
        <div className="lg:col-span-9 min-h-[500px]">
          
          {loading ? (
            <div className="text-center py-20 text-white/30 italic">Syncing transaction ledger files...</div>
          ) : (
            <AnimatePresence mode="wait">
              
              {/* 1. OVERVIEW TAB */}
              {activeSubTab === 'overview' && (
                <motion.div
                  key="overview"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-8"
                >
                  {/* Telemetry Counter widgets */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-[#121212] border border-white/5 p-4 rounded-lg flex flex-col justify-between shadow-sm">
                      <span className="text-[9px] uppercase tracking-wider text-white/40">Rent Paid Ledger</span>
                      <span className="text-white font-outfit font-bold text-lg mt-2">₹{totalPaidSum.toLocaleString()}</span>
                      <span className="text-[8px] text-green-400 uppercase tracking-widest mt-1 font-light">Success Authorized</span>
                    </div>
                    <div className="bg-[#121212] border border-white/5 p-4 rounded-lg flex flex-col justify-between shadow-sm">
                      <span className="text-[9px] uppercase tracking-wider text-white/40">Active Escrow holds</span>
                      <span className="text-white font-outfit font-bold text-lg mt-2">₹{activeEscrowSum.toLocaleString()}</span>
                      <span className="text-[8px] text-yellow-500 uppercase tracking-widest mt-1 font-light">Locked in Vault</span>
                    </div>
                    <div className="bg-[#121212] border border-white/5 p-4 rounded-lg flex flex-col justify-between shadow-sm">
                      <span className="text-[9px] uppercase tracking-wider text-white/40">Deposits Held</span>
                      <span className="text-white font-outfit font-bold text-lg mt-2">₹{securityDepositsSum.toLocaleString()}</span>
                      <span className="text-[8px] text-neutral-400 uppercase tracking-widest mt-1 font-light">Refundable holds</span>
                    </div>
                    <div className="bg-[#121212] border border-white/5 p-4 rounded-lg flex flex-col justify-between shadow-sm">
                      <span className="text-[9px] uppercase tracking-wider text-white/40">Platform Fees Saved</span>
                      <span className="text-amber-400 font-outfit font-bold text-lg mt-2">₹{platformFeesSaved.toLocaleString()}</span>
                      <span className="text-[8px] text-amber-400 uppercase tracking-widest mt-1 font-light">Plus ROI Telemetry</span>
                    </div>
                  </div>

                  {/* Spending Progress Graphics */}
                  <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-6">
                    <div>
                      <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Monthly Expenditure Analytics</h3>
                      <p className="text-[9px] text-white/40 uppercase tracking-wider mt-0.5">Rent spend bounds (Jan - Jun)</p>
                    </div>

                    <div className="space-y-4">
                      {[
                        { month: 'June 2026', amount: activeEscrowSum || 95000, percent: 90, color: 'bg-amber-400' },
                        { month: 'May 2026', amount: 95000, percent: 75, color: 'bg-white/40' },
                        { month: 'April 2026', amount: 96500, percent: 78, color: 'bg-white/40' },
                        { month: 'March 2026', amount: 95000, percent: 75, color: 'bg-white/40' },
                        { month: 'February 2026', amount: 0, percent: 0, color: 'bg-white/5' }
                      ].map((item, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-[10px] uppercase">
                            <span className="text-white/50">{item.month}</span>
                            <span className="text-white font-mono">₹{item.amount.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-neutral-950 h-2 rounded-full overflow-hidden border border-white/5">
                            <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.percent}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Escrow Timeline Tracker widget */}
                  {dbBookings.filter(b => b.status === 'escrowed').length > 0 && (
                    <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                      <div>
                        <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Latest Active Escrow Timeline</h3>
                        <p className="text-[9px] text-white/40 uppercase mt-0.5">Lease check-in validation parameters</p>
                      </div>

                      {dbBookings.filter(b => b.status === 'escrowed').map((booking) => (
                        <div key={booking.id} className="border border-white/5 p-4 rounded-md space-y-4">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-xs font-semibold text-white uppercase">{booking.properties?.title}</h4>
                              <p className="text-[9px] text-white/40 font-mono">Ref: {booking.id.slice(0, 10).toUpperCase()}</p>
                            </div>
                            <span className="px-2 py-0.5 bg-yellow-500/10 border border-yellow-500/25 text-yellow-400 rounded-sm font-semibold uppercase tracking-wider text-[8px] animate-pulse">Escrow Held</span>
                          </div>

                          <div className="grid grid-cols-4 gap-2 border-t border-white/5 pt-3">
                            <div className="text-[9px]">
                              <span className="text-white/40">Hold Value</span>
                              <p className="text-white font-medium mt-0.5">₹{booking.amount.toLocaleString()}</p>
                            </div>
                            <div className="text-[9px]">
                              <span className="text-white/40">Check-in Release</span>
                              <p className="text-white font-medium mt-0.5">{booking.start_date}</p>
                            </div>
                            <div className="text-[9px]">
                              <span className="text-white/40">Recipient Landlord</span>
                              <p className="text-white font-medium mt-0.5">Vance Management</p>
                            </div>
                            <div className="text-[9px] text-right">
                              <span className="text-white/40">Refundable deposit</span>
                              <p className="text-white font-medium mt-0.5">₹{booking.security_deposit.toLocaleString()}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                </motion.div>
              )}

              {/* 2. TRANSACTIONS TAB */}
              {activeSubTab === 'history' && (
                <motion.div
                  key="history"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-end border-b border-white/5 pb-2">
                    <div>
                      <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Transactions Ledger Logs</h3>
                      <p className="text-[9px] text-white/40 uppercase mt-0.5">Permanent payment records audits</p>
                    </div>
                  </div>

                  {/* Transactions table */}
                  <div className="bg-[#121212] border border-white/5 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-light border-collapse">
                        <thead>
                          <tr className="border-b border-white/5 text-[9px] uppercase tracking-wider text-white/40">
                            <th className="py-3 px-4 font-semibold">Stripe Reference</th>
                            <th className="py-3 px-4 font-semibold">Date</th>
                            <th className="py-3 px-4 font-semibold">Location</th>
                            <th className="py-3 px-4 font-semibold">Category</th>
                            <th className="py-3 px-4 font-semibold">Status</th>
                            <th className="py-3 px-4 font-semibold text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-white/70">
                          {allPayments.map((p, idx) => (
                            <tr key={idx} className="hover:bg-white/2 transition-colors">
                              <td className="py-3 px-4 font-mono text-[9px] font-semibold text-white">{p.stripe_ref}</td>
                              <td className="py-3 px-4">{new Date(p.date).toLocaleDateString()}</td>
                              <td className="py-3 px-4 truncate max-w-[150px]">{p.propName}</td>
                              <td className="py-3 px-4 capitalize">{p.type}</td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                                  p.status === 'completed' || p.status === 'released' ? 'bg-green-500/10 border border-green-500/20 text-green-400' :
                                  p.status === 'escrowed' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400' :
                                  'bg-red-500/10 border border-red-500/20 text-red-500'
                                }`}>
                                  {p.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-white">₹{p.amount.toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Visual Invoice Table logs */}
                  <div className="space-y-4">
                    <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-semibold border-b border-white/5 pb-2">Downloadable receipts & invoices</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {allReceipts.map((rec) => (
                        <div key={rec.id} className="bg-background-card border border-white/5 p-4 rounded-lg flex flex-col justify-between space-y-3 hover:border-white/15 transition-all">
                          <div className="flex justify-between items-start">
                            <div>
                              <h5 className="font-semibold text-white uppercase">{rec.property_name}</h5>
                              <p className="text-[9px] font-mono text-white/40 mt-0.5">No: {rec.receipt_number}</p>
                            </div>
                            <span className="px-2 py-0.5 bg-neutral-900 border border-white/10 text-white font-mono text-[8px] rounded">PDF invoice</span>
                          </div>

                          <div className="flex justify-between items-center text-[9px] uppercase border-t border-white/5 pt-2">
                            <div>
                              <span className="text-white/40">Total Charged</span>
                              <p className="text-white font-bold mt-0.5">₹{Number(rec.total_paid).toLocaleString()}</p>
                            </div>
                            <div className="text-right">
                              <span className="text-white/40">Payment Date</span>
                              <p className="text-white font-medium mt-0.5">{new Date(rec.payment_date).toLocaleDateString()}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-3 gap-2 pt-1.5">
                            <button
                              onClick={() => setSelectedReceipt(rec)}
                              className="py-1.5 border border-white/10 hover:border-white text-[8px] uppercase tracking-wider text-white font-semibold transition-colors flex items-center justify-center space-x-1"
                            >
                              <Eye size={10} />
                              <span>View</span>
                            </button>
                            <button
                              onClick={() => triggerDownload(rec)}
                              className="py-1.5 border border-white/10 hover:border-white text-[8px] uppercase tracking-wider text-white font-semibold transition-colors flex items-center justify-center space-x-1"
                            >
                              <Download size={10} />
                              <span>Receipt</span>
                            </button>
                            <button
                              onClick={() => triggerDownload(rec)}
                              className="py-1.5 border border-white/10 hover:border-white text-[8px] uppercase tracking-wider text-white font-semibold transition-colors flex items-center justify-center space-x-1"
                            >
                              <FileText size={10} />
                              <span>Invoice</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                </motion.div>
              )}

              {/* 3. ESCROWS TAB */}
              {activeSubTab === 'escrow' && (
                <motion.div
                  key="escrow"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Escrow Holdings Vault</h3>
                    <p className="text-[9px] text-white/40 uppercase mt-0.5">Trace secured deposits checking checklists</p>
                  </div>

                  {/* Escrow details listings */}
                  {allReceipts.map((rec) => (
                    <div key={rec.id} className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                      
                      <div className="flex justify-between items-start border-b border-white/5 pb-3">
                        <div>
                          <h4 className="text-xs font-semibold text-white uppercase">{rec.property_name}</h4>
                          <p className="text-[9px] text-white/40 mt-0.5">{rec.property_address}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-sm font-semibold uppercase tracking-wider text-[8px] ${
                          rec.escrow_status === 'held' ? 'bg-yellow-500/10 border border-yellow-500/25 text-yellow-400 animate-pulse' : 'bg-green-500/10 border border-green-500/25 text-green-400'
                        }`}>
                          Escrow {rec.escrow_status === 'held' ? 'held' : 'released'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[9px] uppercase tracking-wider">
                        <div>
                          <span className="text-white/40">Lease Reference</span>
                          <p className="text-white font-mono mt-0.5">{rec.booking_reference}</p>
                        </div>
                        <div>
                          <span className="text-white/40">Monthly Rent Hold</span>
                          <p className="text-white font-medium mt-0.5">₹{Number(rec.monthly_rent).toLocaleString()}</p>
                        </div>
                        <div>
                          <span className="text-white/40">Security Deposit Hold</span>
                          <p className="text-white font-medium mt-0.5">₹{Number(rec.security_deposit).toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-white/40">Vault Total Paid</span>
                          <p className="text-white font-bold mt-0.5">₹{Number(rec.total_paid).toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Escrow checklist pipeline */}
                      <div className="bg-neutral-950 p-4 rounded border border-white/5 space-y-3">
                        <span className="text-[8px] uppercase tracking-widest text-white/30 font-bold">Release Verification checklist</span>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          <div className="flex items-center space-x-2 text-[10px]">
                            <CheckCircle size={10} className="text-green-400" />
                            <span className="text-white/50">Stripe Authorization: Complete</span>
                          </div>
                          <div className="flex items-center space-x-2 text-[10px]">
                            {rec.escrow_status === 'released' ? (
                              <CheckCircle size={10} className="text-green-400" />
                            ) : (
                              <Clock size={10} className="text-yellow-400 animate-pulse" />
                            )}
                            <span className="text-white/50">Landlord check-in check</span>
                          </div>
                          <div className="flex items-center space-x-2 text-[10px]">
                            {rec.escrow_status === 'released' ? (
                              <CheckCircle size={10} className="text-green-400" />
                            ) : (
                              <Lock size={10} className="text-white/30" />
                            )}
                            <span className="text-white/50">Deposit Disbursed</span>
                          </div>
                        </div>
                      </div>

                    </div>
                  ))}

                </motion.div>
              )}

              {/* 4. PAYMENT METHODS TAB */}
              {activeSubTab === 'methods' && (
                <motion.div
                  key="methods"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="space-y-6"
                >
                  <div className="flex justify-between items-end border-b border-white/5 pb-2">
                    <div>
                      <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Vault Payment Methods</h3>
                      <p className="text-[9px] text-white/40 uppercase mt-0.5">Configure saved Stripe elements</p>
                    </div>
                    
                    {!isAddingCard && (
                      <button
                        onClick={() => setIsAddingCard(true)}
                        className="px-3 py-1 bg-white text-black hover:bg-white/90 text-[9px] uppercase tracking-widest font-semibold rounded transition-colors flex items-center space-x-1"
                      >
                        <Plus size={10} />
                        <span>Add Card</span>
                      </button>
                    )}
                  </div>

                  {/* Add card layout */}
                  {isAddingCard && (
                    <form onSubmit={handleAddCard} className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="text-[10px] uppercase font-semibold text-white">Stripe Card Element Vaulting</span>
                        <button onClick={() => setIsAddingCard(false)} className="text-white/40 hover:text-white"><X size={14} /></button>
                      </div>

                      <div className="space-y-3 text-xs font-light">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase tracking-wider text-white/40">Card Holder Name</label>
                            <input 
                              type="text"
                              required
                              value={newCardHolder}
                              onChange={(e) => setNewCardHolder(e.target.value)}
                              className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:outline-none bg-neutral-950 border border-white/5"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase tracking-wider text-white/40">Card Expiration (MM/YY)</label>
                            <input 
                              type="text"
                              required
                              maxLength="5"
                              placeholder="12/28"
                              value={newCardExpiry}
                              onChange={(e) => setNewCardExpiry(e.target.value)}
                              className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase tracking-wider text-white/40">Credit Card Number</label>
                            <input 
                              type="text"
                              required
                              maxLength="19"
                              placeholder="4242 4242 4242 4242"
                              value={newCardNumber}
                              onChange={(e) => handleCardNumberChange(e.target.value)}
                              className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[9px] uppercase tracking-wider text-white/40">CVC Code</label>
                            <input 
                              type="password"
                              required
                              maxLength="4"
                              placeholder="•••"
                              value={newCardCVV}
                              onChange={(e) => setNewCardCVV(e.target.value)}
                              className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                            />
                          </div>
                        </div>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-white text-black hover:bg-white/95 text-[10px] uppercase font-bold tracking-widest rounded transition-colors"
                      >
                        Secure Vault Card elements
                      </button>
                    </form>
                  )}

                  {/* Cards display list */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedCards.map((card) => (
                      <div key={card.id} className="bg-[#121212] border border-white/5 p-6 rounded-lg flex flex-col justify-between h-36 relative hover:border-white/15 transition-all text-white font-mono select-none">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[8px] uppercase tracking-widest text-white/40 font-sans font-semibold">Vault Secure card</span>
                            <h4 className="text-xs font-semibold capitalize mt-0.5 font-sans">{card.brand} element</h4>
                          </div>
                          {card.isDefault && (
                            <span className="px-2 py-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[8px] rounded uppercase font-sans font-bold">Default</span>
                          )}
                        </div>

                        <div className="text-sm font-semibold tracking-widest text-white/90 my-2">
                          •••• •••• •••• {card.last4}
                        </div>

                        <div className="flex justify-between items-end text-[9px] uppercase font-sans text-white/50">
                          <div>
                            <span>Card Holder</span>
                            <p className="text-white font-medium mt-0.5 font-sans">{card.holder}</p>
                          </div>
                          <div className="text-right">
                            <span>Expiry</span>
                            <p className="text-white font-medium mt-0.5">{card.expiry}</p>
                          </div>
                        </div>

                        {/* Remove card button */}
                        {!card.isDefault && (
                          <button
                            onClick={() => setSavedCards(savedCards.filter(c => c.id !== card.id))}
                            className="absolute top-4 right-4 p-1 text-white/20 hover:text-red-500 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Auto-pay setup parameters list */}
                  <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-white">Auto-Pay Configuration Desk</h4>
                      <p className="text-[9px] text-white/40 uppercase mt-0.5">Toggle recurring lease payments</p>
                    </div>

                    {dbBookings.length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No bookings found to configure auto-pay parameters.</p>
                    ) : (
                      <div className="divide-y divide-white/5">
                        {dbBookings.map((b) => (
                          <div key={b.id} className="py-3 flex justify-between items-center">
                            <div>
                              <h5 className="font-semibold text-white uppercase">{b.properties?.title}</h5>
                              <p className="text-[9px] text-white/40">Rent Amount: ₹{b.amount.toLocaleString()} due monthly</p>
                            </div>

                            <div className="flex items-center space-x-3">
                              <span className={`text-[9px] uppercase tracking-wider font-semibold ${autoPaySettings[b.id] ? 'text-green-400' : 'text-white/40'}`}>
                                {autoPaySettings[b.id] ? 'Auto Debit Enabled' : 'Manual pay required'}
                              </span>

                              <button
                                onClick={() => handleToggleAutoPay(b.id)}
                                className={`w-10 h-6 flex items-center rounded-full p-1 transition-all ${autoPaySettings[b.id] ? 'bg-green-500 justify-end' : 'bg-neutral-800 justify-start'}`}
                              >
                                <div className="bg-white w-4 h-4 rounded-full shadow-md" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </motion.div>
              )}

            </AnimatePresence>
          )}

        </div>

      </div>

      {/* Printable Invoice Overlay Modal */}
      <AnimatePresence>
        {selectedReceipt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            
            {/* Click outside backdrop */}
            <div className="absolute inset-0" onClick={() => setSelectedReceipt(null)} />

            {/* Receipt container content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#121212] border border-white/10 p-8 rounded-lg shadow-2xl w-full max-w-2xl relative z-10 space-y-6 max-h-[90vh] overflow-y-auto font-sans text-xs text-white"
            >
              
              {/* Close button */}
              <button
                onClick={() => setSelectedReceipt(null)}
                className="absolute top-6 right-6 p-1 text-white/40 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>

              <div className="flex justify-between items-start border-b border-white/5 pb-4">
                <div>
                  <div className="font-outfit text-white tracking-widest text-lg font-light">
                    <span className="font-semibold text-white">Rent</span>Ease
                  </div>
                  <p className="text-[8px] text-white/30 uppercase mt-0.5">Transactional Invoice receipt</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-white/40 uppercase">Receipt Reference</span>
                  <p className="font-mono text-white text-xs mt-0.5">{selectedReceipt.receipt_number}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-[9px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
                <div>
                  <span>Payer Details</span>
                  <p className="text-white font-medium mt-1">{selectedReceipt.tenant_name}</p>
                  <p className="text-white/40 font-mono text-[9px] lowercase mt-0.5">{user?.email}</p>
                </div>
                <div className="text-right">
                  <span>Merchant Location</span>
                  <p className="text-white font-medium mt-1">{selectedReceipt.property_name}</p>
                  <p className="text-white/40 text-[9px] mt-0.5">{selectedReceipt.property_address}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-[9px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
                <div>
                  <span>Stripe Charge reference</span>
                  <p className="text-white font-mono text-[9px] lowercase mt-1">{selectedReceipt.transaction_id}</p>
                  <p className="text-white/40 text-[9px] mt-0.5">Booking Ref: {selectedReceipt.booking_reference}</p>
                </div>
                <div className="text-right">
                  <span>Method / Date</span>
                  <p className="text-white font-medium mt-1">{selectedReceipt.payment_method}</p>
                  <p className="text-white/40 text-[9px] mt-0.5">Paid: {new Date(selectedReceipt.payment_date).toLocaleDateString()}</p>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-[9px] uppercase tracking-widest text-white/40 font-light">Breakdown Charges</h3>
                
                <div className="space-y-2 border-b border-white/5 pb-4 text-xs font-light text-white/70">
                  <div className="flex justify-between">
                    <span>Base Monthly Rental Fee</span>
                    <span>₹{Number(selectedReceipt.monthly_rent).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Security Deposit (Refundable Vault Hold)</span>
                    <span>₹{Number(selectedReceipt.security_deposit).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Brokerage Coordination Exemptions</span>
                    <span>₹{Number(selectedReceipt.brokerage_fee).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>RentEase Platform Service Charge</span>
                    <span>₹{Number(selectedReceipt.platform_fee).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Taxation Goods & Service GST (18%)</span>
                    <span>₹{Number(selectedReceipt.taxes).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex justify-between items-baseline pt-2 text-sm font-semibold">
                  <span className="text-white uppercase tracking-widest text-xs font-bold">Total Ledger Disbursed</span>
                  <span className="text-amber-400 font-outfit text-base">₹{Number(selectedReceipt.total_paid).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-center space-x-3 pt-4 border-t border-white/5">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 border border-white/20 hover:border-white text-[9px] uppercase tracking-widest text-white font-semibold transition-colors bg-transparent rounded"
                >
                  Print Invoice
                </button>
                <button
                  onClick={() => triggerDownload(selectedReceipt)}
                  className="px-4 py-2 bg-white text-black hover:bg-white/95 text-[9px] uppercase font-bold tracking-widest rounded transition-colors"
                >
                  Download Receipt File
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
