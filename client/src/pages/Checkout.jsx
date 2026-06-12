import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, ShieldCheck, X, FileText, ArrowRight, 
  Calendar, CheckCircle, AlertTriangle, Printer, Download, Sparkles
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import confetti from 'canvas-confetti';

export default function Checkout({ property, onBack, onBookingSuccess }) {
  const { user, profile } = useAuth();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Checkout stages: 'input' | 'success' | 'failure'
  const [stage, setStage] = useState('input'); 
  const [errorMessage, setErrorMessage] = useState('');
  const [bookingDetails, setBookingDetails] = useState(null);

  // Financial calculations
  const calculateRates = () => {
    if (!startDate || !endDate) return { rent: 0, deposit: 0, brokerage: 0, platform: 0, taxes: 0, total: 0 };
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    if (days <= 0) return { rent: 0, deposit: 0, brokerage: 0, platform: 0, taxes: 0, total: 0 };

    const monthlyRate = property.price;
    const dailyRate = monthlyRate / 30;
    const rent = Math.round(days * dailyRate);
    const deposit = Math.round(monthlyRate * 1.5); // 1.5 months security deposit
    const brokerage = property.broker_id ? Math.round(monthlyRate * 0.05) : 0; // 5% brokerage if broker is attached
    const platform = 1500; // Flat platform fee
    const taxes = Math.round((brokerage + platform) * 0.18); // 18% GST on services
    const total = rent + deposit + brokerage + platform + taxes;

    return { rent, deposit, brokerage, platform, taxes, total, days };
  };

  const rates = calculateRates();

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      return setErrorMessage("Please supply check-in and check-out dates.");
    }
    if (new Date(startDate) >= new Date(endDate)) {
      return setErrorMessage("Check-out date must exceed check-in date.");
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch('/api/bookings/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          propertyId: property.id,
          startDate,
          endDate,
          tenantId: user?.id,
          amount: rates.total
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Booking request failed.");
      }

      // If Supabase is connected and Stripe redirects us
      if (data.url && !data.url.startsWith('/dashboard') && !data.url.includes('status=success')) {
        window.location.href = data.url;
      } else {
        // Trigger simulated notifications
        await supabase.from('notifications').insert({
          user_id: user.id,
          title: 'Escrow Transaction Authorized',
          message: `₹${rates.total.toLocaleString()} has been secured in escrow for ${property.title}.`,
          type: 'escrow'
        });

        // Trigger landlord notifications
        await supabase.from('notifications').insert({
          user_id: property.landlord_id,
          title: 'New Booking & Escrow Hold',
          message: `Julian Cole has checked out ${property.title}. Funds held in RentEase Escrow.`,
          type: 'booking'
        });

        // Insert payment log
        await supabase.from('payments').insert({
          booking_id: data.id || `mock-bk-${Date.now()}`,
          payer_id: user.id,
          payee_id: property.landlord_id,
          amount: rates.total,
          type: 'deposit',
          status: 'escrowed'
        });

        // Insert escrow log
        await supabase.from('escrow_transactions').insert({
          booking_id: data.id || `mock-bk-${Date.now()}`,
          amount: rates.total,
          status: 'held',
          release_date: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0]
        });

        // Setup booking details for receipt screen
        setBookingDetails({
          id: data.id || `RE-${Math.floor(100000 + Math.random() * 900000)}`,
          propertyTitle: property.title,
          propertyAddress: property.address,
          startDate,
          endDate,
          rates
        });

        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#ffffff', '#888888', '#222222']
        });

        setStage('success');
      }
    } catch (err) {
      setErrorMessage(err.message || "Failed to process checkout transaction.");
      setStage('failure');
    } finally {
      setLoading(false);
    }
  };

  const triggerPrint = () => {
    window.print();
  };

  if (stage === 'success') {
    return (
      <div className="w-full max-w-4xl mx-auto px-6 py-12 font-sans text-xs text-white/70 space-y-10">
        
        {/* Header banner */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-12 h-12 bg-white/5 border border-green-500/30 text-green-400 flex items-center justify-center rounded-full shadow-lg">
            <CheckCircle size={24} className="animate-pulse" />
          </div>
          <h1 className="font-outfit text-white text-2xl font-light uppercase tracking-widest">Escrow Hold Active</h1>
          <p className="text-[10px] text-white/40 uppercase tracking-widest font-light">Ledger authentication session completed successfully</p>
        </div>

        {/* 4-Step Escrow Timeline Display */}
        <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-6">
          <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Escrow Pipeline Status</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 relative">
            {[
              { step: '01', title: 'Payment Authorized', desc: 'Tenant completed checkout verification.', status: 'completed' },
              { step: '02', title: 'Funds Held', desc: 'Held securely in RentEase Ledger.', status: 'active' },
              { step: '03', title: 'Check-In Verify', desc: 'Awaiting check-in check from landlord.', status: 'pending' },
              { step: '04', title: 'Released', desc: 'Deposit disbursed to landlord.', status: 'locked' }
            ].map((node) => (
              <div key={node.step} className="bg-neutral-950 border border-white/5 p-4 rounded relative overflow-hidden flex flex-col justify-between space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] uppercase tracking-widest text-white/30">Step {node.step}</span>
                  <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                    node.status === 'completed' ? 'bg-green-500/10 border border-green-500/20 text-green-400' :
                    node.status === 'active' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 animate-pulse' :
                    'bg-white/5 border border-white/5 text-white/40'
                  }`}>
                    {node.status}
                  </span>
                </div>
                <h4 className="text-white font-medium text-xs mt-1">{node.title}</h4>
                <p className="text-[10px] text-white/40 font-light mt-0.5 leading-relaxed">{node.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Invoice Receipt Panel */}
        <div className="bg-[#121212] border border-white/5 p-8 rounded-lg space-y-6 printable-invoice relative">
          <div className="flex justify-between items-start border-b border-white/5 pb-4">
            <div>
              <div className="font-outfit text-white tracking-widest text-lg font-light">
                <span className="font-semibold text-white">Rent</span>Ease
              </div>
              <p className="text-[8px] text-white/30 uppercase mt-0.5">Transactional receipt</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-white/40 uppercase">Invoice Key</span>
              <p className="font-mono text-white text-xs mt-0.5">{bookingDetails?.id}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-[10px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
            <div>
              <span>Renter Details</span>
              <p className="text-white font-medium mt-1">{profile?.full_name}</p>
              <p className="text-white/40 font-mono text-[9px] lowercase mt-0.5">{user?.email}</p>
            </div>
            <div className="text-right">
              <span>Listing Location</span>
              <p className="text-white font-medium mt-1">{bookingDetails?.propertyTitle}</p>
              <p className="text-white/40 text-[9px] mt-0.5">{bookingDetails?.propertyAddress}</p>
            </div>
          </div>

          {/* Detailed Ledger list */}
          <div className="space-y-3">
            <h3 className="text-[10px] uppercase tracking-widest text-white/40 font-light">Breakdown Parameters</h3>
            
            <div className="space-y-2 border-b border-white/5 pb-4">
              <div className="flex justify-between">
                <span>Escrow Hold Rent ({bookingDetails?.rates.days} Days)</span>
                <span className="text-white font-medium">₹{bookingDetails?.rates.rent.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Refundable Security Deposit (1.5 Months)</span>
                <span className="text-white font-medium">₹{bookingDetails?.rates.deposit.toLocaleString()}</span>
              </div>
              {bookingDetails?.rates.brokerage > 0 && (
                <div className="flex justify-between">
                  <span>Brokerage Coordination Charge</span>
                  <span className="text-white font-medium">₹{bookingDetails?.rates.brokerage.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>RentEase Platform Escrow Charge</span>
                <span className="text-white font-medium">₹{bookingDetails?.rates.platform.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Integrated Service GST (18%)</span>
                <span className="text-white font-medium">₹{bookingDetails?.rates.taxes.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-between items-baseline pt-2 text-sm font-semibold">
              <span className="text-white uppercase tracking-widest text-xs">Total Ledger Holds Authorized</span>
              <span className="text-white font-outfit text-lg">₹{bookingDetails?.rates.total.toLocaleString()}</span>
            </div>
          </div>

          <div className="border-t border-white/5 pt-4 text-[9px] text-white/30 leading-relaxed uppercase tracking-wider font-light">
            Funds held securely in RentEase Escrow under transaction rules. Release date set to check-in completion.
          </div>
        </div>

        {/* Invoice controls */}
        <div className="flex justify-center space-x-4 pt-2">
          <button
            onClick={triggerPrint}
            className="flex items-center space-x-1.5 px-4 py-2 border border-white/20 hover:border-white text-[10px] uppercase tracking-widest text-white transition-colors bg-transparent rounded-none"
          >
            <Printer size={12} />
            <span>Print Invoice</span>
          </button>
          
          <button
            onClick={() => {
              if (onBookingSuccess) {
                onBookingSuccess("Booking finalized successfully.");
              }
            }}
            className="flex items-center space-x-1.5 px-5 py-2 bg-white text-black hover:bg-white/90 text-[10px] uppercase tracking-widest font-semibold transition-colors"
          >
            <span>Return to Escrow Desk</span>
            <ArrowRight size={12} />
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'failure') {
    return (
      <div className="w-full max-w-md mx-auto px-6 py-20 font-sans text-center text-xs text-white/70 space-y-6">
        <div className="mx-auto w-12 h-12 bg-white/5 border border-red-500/30 text-red-500 flex items-center justify-center rounded-full shadow-lg">
          <AlertTriangle size={24} />
        </div>
        <div className="space-y-2">
          <h1 className="font-outfit text-white text-xl font-light uppercase tracking-widest">Transaction Refused</h1>
          <p className="text-[10px] text-red-500/80 uppercase tracking-widest font-light">{errorMessage || "Verification check failed at gateway"}</p>
        </div>
        <p className="text-white/40 leading-relaxed font-light">
          We were unable to secure authorization bounds for this booking. Please check your dates and card details. Double bookings are automatically blocked by ledger indexes.
        </p>
        <div className="flex justify-center space-x-3 pt-2">
          <button
            onClick={() => setStage('input')}
            className="px-5 py-2.5 bg-white text-black hover:bg-white/90 text-[10px] uppercase tracking-widest font-semibold transition-colors rounded-md"
          >
            Retry Check-Out
          </button>
          <button
            onClick={onBack}
            className="px-4 py-2.5 bg-white/5 border border-white/10 hover:border-white/20 text-[10px] uppercase tracking-widest text-white transition-colors rounded-md"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-6 md:px-12 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 font-sans">
      
      {/* Back button header */}
      <div className="lg:col-span-12 flex justify-between items-center pb-4 border-b border-white/5">
        <div>
          <h1 className="font-outfit text-white text-xl font-light uppercase tracking-wider flex items-center space-x-2">
            <CreditCard size={18} className="text-white/80" />
            <span>Secure Ledger Check-Out</span>
          </h1>
          <p className="text-[10px] text-white/40 mt-1 uppercase tracking-wider font-light">Confirm rates details and date parameters</p>
        </div>
        <button
          onClick={onBack}
          className="px-3 py-1.5 border border-white/10 hover:border-white/20 rounded-md text-[10px] uppercase tracking-wider text-white/60 hover:text-white transition-all bg-transparent"
        >
          Back to listings
        </button>
      </div>

      {/* Left panel: Form parameters */}
      <div className="lg:col-span-7 space-y-6">
        
        {/* Info Box */}
        <div className="flex items-start space-x-3 p-4 bg-white/2 border border-white/5 rounded-lg">
          <ShieldCheck className="text-white/40 flex-shrink-0 mt-0.5 animate-pulse" size={18} />
          <div className="text-[10px] leading-relaxed text-white/40">
            <p className="font-semibold text-white uppercase tracking-wider mb-1">Stripe Connect Escrow Hold Rules</p>
            Platform locks funds in an escrow hold upon scheduling checkout authorization. Escrow amount is only captured and sent to the landlord after check-in confirmation or automatically released if check-in audit is rejected.
          </div>
        </div>

        <form onSubmit={handleCheckout} className="space-y-4">
          
          {errorMessage && (
            <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 p-3 rounded">
              {errorMessage}
            </div>
          )}

          {/* Date Picker Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-white/40">Scheduled Check-In</label>
              <div className="relative">
                <Calendar size={12} className="absolute left-3 top-3.5 text-white/40" />
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full glass-input text-white text-xs pl-9 pr-3 py-2.5 rounded-md focus:border-white/30 focus:outline-none bg-white/5"
                />
              </div>
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-white/40">Scheduled Check-Out</label>
              <div className="relative">
                <Calendar size={12} className="absolute left-3 top-3.5 text-white/40" />
                <input
                  type="date"
                  required
                  min={startDate || new Date().toISOString().split('T')[0]}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full glass-input text-white text-xs pl-9 pr-3 py-2.5 rounded-md focus:border-white/30 focus:outline-none bg-white/5"
                />
              </div>
            </div>
          </div>

          {/* Stripe Mock Card Details Block */}
          <div className="bg-[#121212] border border-white/5 p-5 rounded-lg space-y-4">
            <h3 className="text-xs uppercase tracking-widest text-white font-semibold">Stripe Secure Card Element</h3>
            
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-white/30">Card Owner Name</label>
                <input
                  type="text"
                  required
                  placeholder={profile?.full_name || "Julian Cole"}
                  className="w-full glass-input text-xs text-white px-3 py-2 rounded-md focus:border-white/20 focus:outline-none bg-neutral-950 border border-white/5"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-white/30">Card Number</label>
                  <input
                    type="text"
                    required
                    maxLength="19"
                    placeholder="4242 4242 4242 4242"
                    className="w-full glass-input text-xs text-white px-3 py-2 rounded-md focus:border-white/20 focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-wider text-white/30">Expiry / CVC</label>
                  <input
                    type="text"
                    required
                    placeholder="MM/YY  CVC"
                    className="w-full glass-input text-xs text-white px-3 py-2 rounded-md focus:border-white/20 focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || rates.total === 0}
            className="w-full flex items-center justify-center space-x-2 py-3 bg-white hover:bg-white/95 disabled:bg-white/20 text-black text-xs font-semibold uppercase tracking-wider rounded-md transition-colors"
          >
            <span>{loading ? "Authorizing Escrow Hold..." : "Authorize Escrow Holds Payment"}</span>
          </button>
        </form>
      </div>

      {/* Right panel: Order summary card */}
      <div className="lg:col-span-5">
        <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Order Ledger Summary</h2>
            
            <div className="flex space-x-3.5 items-start">
              <img 
                src={property.image_urls?.[0]} 
                alt="" 
                className="w-14 h-14 rounded object-cover border border-white/5 flex-shrink-0" 
              />
              <div className="min-w-0">
                <h4 className="text-white font-medium text-xs uppercase tracking-wider truncate">{property.title}</h4>
                <p className="text-[10px] text-white/40 mt-1 uppercase tracking-widest">{property.locality}, {property.city}</p>
                <div className="text-[9px] text-white/40 mt-1">{property.bedrooms} Bed | Furnished</div>
              </div>
            </div>
          </div>

          {rates.total > 0 ? (
            <div className="space-y-3 border-t border-white/5 pt-4">
              <div className="flex justify-between text-[11px]">
                <span className="text-white/40">Monthly Base Rent</span>
                <span className="text-white/80">₹{property.price.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>Calculated Rent ({rates.days} Days)</span>
                <span className="text-white">₹{rates.rent.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>Security Deposit (Refundable)</span>
                <span className="text-white">₹{rates.deposit.toLocaleString()}</span>
              </div>
              {rates.brokerage > 0 && (
                <div className="flex justify-between text-[11px]">
                  <span>Brokerage Coordination Charge</span>
                  <span className="text-white">₹{rates.brokerage.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-[11px]">
                <span>Platform Service Charge</span>
                <span className="text-white">₹{rates.platform.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>GST Tax (18%)</span>
                <span className="text-white">₹{rates.taxes.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-baseline font-semibold text-sm border-t border-white/5 pt-3">
                <span className="text-white uppercase tracking-wider text-xs">Total Hold Authorized</span>
                <span className="text-white font-outfit text-base">₹{rates.total.toLocaleString()}</span>
              </div>
            </div>
          ) : (
            <div className="border-t border-white/5 pt-6 text-center text-white/30 italic text-[11px] py-12">
              Supply check-in and check-out parameters to compute escrow calculations.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
