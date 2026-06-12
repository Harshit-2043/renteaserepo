import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, CreditCard, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import confetti from 'canvas-confetti';

export default function CheckoutModal({ property, isOpen, onClose, onBookingSuccess }) {
  const { user } = useAuth();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen || !property) return null;

  // Compute stay price
  const calculateTotal = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const days = Math.round((end - start) / (1000 * 60 * 60 * 24));
    if (days <= 0) return 0;
    
    // Average monthly rate divided by 30
    const dailyRate = property.price / 30;
    return Math.round(days * dailyRate);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      return setErrorMessage("Please supply booking range.");
    }
    if (new Date(startDate) >= new Date(endDate)) {
      return setErrorMessage("End date must exceed start date.");
    }

    setLoading(true);
    setErrorMessage('');

    try {
      const totalAmount = calculateTotal();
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
          amount: totalAmount
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || "Booking request failed.");
      }

      // If Stripe Redirect URL exists, go to Stripe Checkout
      if (data.url && !data.url.startsWith('/dashboard')) {
        window.location.href = data.url;
      } else {
        // Mock success check-in
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#ffffff', '#888888', '#222222']
        });
        
        if (onBookingSuccess) {
          onBookingSuccess(data.message || "Simulated Escrow Authorization Created Successfully!");
        }
        onClose();
      }
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop overlay */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        {/* Modal content body */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
          className="relative w-full max-w-md bg-background-card border border-white/10 rounded-lg p-6 overflow-hidden z-10 flex flex-col space-y-6"
        >
          {/* Header */}
          <div className="flex justify-between items-center border-b border-white/5 pb-4">
            <div>
              <h2 className="font-outfit text-white font-medium text-lg uppercase tracking-wider">Escrow Authorization</h2>
              <p className="text-xs text-white/40">{property.title}</p>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-white/50 hover:text-white rounded-full hover:bg-white/5 transition-all"
            >
              <X size={18} />
            </button>
          </div>

          {/* Escrow Note Alert */}
          <div className="flex items-start space-x-3 p-3 bg-white/5 border border-white/10 rounded-md">
            <ShieldAlert size={20} className="text-white flex-shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed text-white/70">
              <span className="font-semibold text-white">Stripe Escrow Secure Pipeline:</span> Funds are authorized and held on booking. Landlord captures payments only after check-in confirmation. System double-booking is blocked at db commit.
            </div>
          </div>

          {/* Checkout form */}
          <form onSubmit={handleCheckout} className="space-y-4">
            {errorMessage && (
              <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 p-2 rounded-md">
                {errorMessage}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-white/40">Check-In</label>
                <div className="relative">
                  <Calendar size={12} className="absolute left-3 top-3.5 text-white/40" />
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full glass-input text-white text-xs pl-9 pr-2 py-2.5 rounded-md focus:border-white focus:outline-none"
                  />
                </div>
              </div>
              
              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-white/40">Check-Out</label>
                <div className="relative">
                  <Calendar size={12} className="absolute left-3 top-3.5 text-white/40" />
                  <input
                    type="date"
                    required
                    min={startDate || new Date().toISOString().split('T')[0]}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full glass-input text-white text-xs pl-9 pr-2 py-2.5 rounded-md focus:border-white focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Calculations display */}
            {calculateTotal() > 0 && (
              <div className="space-y-2 border-t border-white/5 pt-4 text-xs">
                <div className="flex justify-between text-white/40">
                  <span>Monthly Rate</span>
                  <span>₹{property.price.toLocaleString()}</span>
                </div>
                <div className="flex justify-between font-medium text-white border-t border-white/5 pt-2 text-sm">
                  <span>Escrow Authorization Sum</span>
                  <span>₹{calculateTotal().toLocaleString()}</span>
                </div>
              </div>
            )}

            {/* Submit checkout */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center space-x-2 py-3 bg-white hover:bg-white/90 disabled:bg-white/50 text-black text-xs font-semibold uppercase tracking-wider rounded-md transition-colors"
            >
              <CreditCard size={14} />
              <span>{loading ? "Processing..." : "Authorize Escrow Pay"}</span>
            </button>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
