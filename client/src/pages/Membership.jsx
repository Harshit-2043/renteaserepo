import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Check, X, CreditCard, HelpCircle, 
  Percent, Clock, ShieldCheck, Award, HeartHandshake, 
  ArrowRight, CheckCircle, AlertCircle, BarChart2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import confetti from 'canvas-confetti';

export default function Membership() {
  const { user, profile, fetchProfile } = useAuth();
  
  // Local state
  const [selectedPlan, setSelectedPlan] = useState('annual'); // 'monthly' | 'annual'
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [calculatorRent, setCalculatorRent] = useState(60000);
  const [calculatorLeases, setCalculatorLeases] = useState(2);
  const [countdownTime, setCountdownTime] = useState({ hours: 4, minutes: 23, seconds: 15 });
  const [upgradeLoading, setUpgradeLoading] = useState(false);
  const [successUpgrade, setSuccessUpgrade] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState('success');

  // Stripe element card states
  const [cardName, setCardName] = useState(profile?.full_name || '');
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCVC, setCardCVC] = useState('311');

  const triggerAlert = (msg, type = 'success') => {
    setAlertMessage(msg);
    setAlertType(type);
    setTimeout(() => setAlertMessage(''), 4000);
  };

  // Countdown timer effect
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownTime(prev => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        } else if (prev.minutes > 0) {
          return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        } else if (prev.hours > 0) {
          return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        } else {
          return { hours: 4, minutes: 0, seconds: 0 }; // Loop countdown for simulation
        }
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Savings ROI Calculations
  // Platform fee: Free pays 2.5%, Plus pays 0.5% (saves 2%)
  // Brokerage standard: Average standard brokerage is equal to 1 month rent. Plus gets a 50% discount (saves 50% of rent, or say average ₹15000 saved)
  // Agreement generation: Free pays ₹499, Plus is free (saves ₹499)
  const calcPlatformFree = Math.round(calculatorRent * 0.025 * calculatorLeases);
  const calcPlatformPlus = Math.round(calculatorRent * 0.005 * calculatorLeases);
  const platformSavings = calcPlatformFree - calcPlatformPlus;
  
  const agreementSavings = 499 * calculatorLeases;
  const brokerageSavings = Math.round((calculatorRent * 0.5) * calculatorLeases); // 50% of 1 month rent as brokerage discount per booking
  const totalSavings = platformSavings + agreementSavings + brokerageSavings;

  const planCost = selectedPlan === 'annual' ? 9999 : 999 * 12;
  const netGain = totalSavings - planCost;
  const roi = Math.max(0, Math.round((totalSavings / planCost) * 100));

  // Process premium upgrade subscription
  const handleUpgrade = async (e) => {
    e.preventDefault();
    if (!user) {
      triggerAlert("Please authenticate your identity to upgrade your subscription.", "error");
      return;
    }

    setUpgradeLoading(true);
    try {
      // 1. Simulate Stripe verification latency
      await new Promise(resolve => setTimeout(resolve, 2200));

      // 2. Update Supabase backend profiles table
      const { error } = await supabase
        .from('profiles')
        .update({
          is_premium: true,
          membership_tier: selectedPlan
        })
        .eq('id', user.id);

      if (error) throw error;

      // 3. Fallback database updates for local storage if mocked
      const localProfiles = JSON.parse(localStorage.getItem('rentease_profiles') || '[]');
      const idx = localProfiles.findIndex(p => p.id === user.id);
      if (idx !== -1) {
        localProfiles[idx].is_premium = true;
        localProfiles[idx].membership_tier = selectedPlan;
        localStorage.setItem('rentease_profiles', JSON.stringify(localProfiles));
      }

      // Update active session metadata
      const mockSession = JSON.parse(localStorage.getItem('rentease_session_user') || '{}');
      if (mockSession && mockSession.user_metadata) {
        mockSession.user_metadata.is_premium = true;
        mockSession.user_metadata.membership_tier = selectedPlan;
        localStorage.setItem('rentease_session_user', JSON.stringify(mockSession));
      }

      // Add Notification
      await supabase.from('notifications').insert({
        user_id: user.id,
        title: 'RentEase Plus Activated',
        message: `Welcome to RentEase Plus! You are now subscribed to the ${selectedPlan} plan.`,
        type: 'approval'
      });

      // 4. Confetti explosion
      confetti({
        particleCount: 200,
        spread: 90,
        origin: { y: 0.5 },
        colors: ['#d4af37', '#ffffff', '#aa7c11', '#111111']
      });

      setSuccessUpgrade(true);
      if (fetchProfile) {
        await fetchProfile(user.id);
      }
      triggerAlert("Welcome to RentEase Plus! Premium status activated successfully.", "success");
    } catch (err) {
      triggerAlert(err.message || "Failed to process premium payment intent.", "error");
    } finally {
      setUpgradeLoading(false);
    }
  };

  const closeCheckout = () => {
    setIsCheckoutOpen(false);
    setSuccessUpgrade(false);
  };

  return (
    <div className="w-full bg-[#0A0A0A] text-[#E5E5E5] font-sans pb-16 relative overflow-hidden">
      
      {/* Floating System-wide Alerts */}
      <AnimatePresence>
        {alertMessage && (
          <motion.div
            initial={{ opacity: 0, y: -40, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -40, x: '-50%' }}
            className={`fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center space-x-3 px-5 py-3 border rounded shadow-2xl backdrop-blur-md text-xs uppercase tracking-wider ${
              alertType === 'success'
                ? 'bg-[#121212]/90 border-green-500/20 text-green-400'
                : 'bg-[#121212]/90 border-red-500/20 text-red-500'
            }`}
          >
            {alertType === 'success' ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
            <span>{alertMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero ambient lights */}
      <div className="absolute top-[-20%] left-[25%] w-[500px] h-[500px] bg-amber-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-[-10%] left-[45%] w-[350px] h-[350px] bg-neutral-100/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-6xl mx-auto px-6 md:px-12 pt-12 space-y-16">
        
        {/* Hero Area */}
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center space-x-1 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[9px] uppercase tracking-widest rounded-full font-semibold">
            <Sparkles size={10} className="animate-spin-slow" />
            <span>Elevate Your Standard</span>
          </div>
          
          <h1 className="font-outfit text-white text-3xl md:text-5xl font-light uppercase tracking-widest leading-tight">
            Rent<span className="font-bold text-amber-400">Ease</span> Plus
          </h1>
          
          <p className="text-xs text-white/50 leading-relaxed font-light">
            Unlock elite brokerage exemptions, instant escrows holding, priority visitation clearances, and platform service discount brackets.
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          
          {/* Monthly Plan */}
          <div className="bg-[#121212]/80 border border-white/5 rounded-xl p-8 flex flex-col justify-between space-y-6 relative hover:border-white/10 transition-all backdrop-blur-md">
            {profile?.membership_tier === 'monthly' && (
              <span className="absolute -top-3 left-6 px-3 py-0.5 bg-neutral-900 border border-white/10 text-white text-[8px] uppercase tracking-widest rounded-full font-bold">Active Tier</span>
            )}
            <div className="space-y-4">
              <span className="text-[10px] text-white/40 uppercase tracking-widest font-semibold">Flexible Tier</span>
              <h3 className="font-outfit text-white text-xl uppercase tracking-wider font-light">Plus Monthly</h3>
              
              <div className="flex items-baseline space-x-1 pt-2">
                <span className="text-white font-outfit text-4xl font-bold">₹999</span>
                <span className="text-white/40 text-xs font-light">/ month</span>
              </div>
              <p className="text-[10px] text-white/40 leading-relaxed">Perfect for tenants looking to finalize a single agreement with reduced fees and instant booking verification.</p>
            </div>

            <ul className="space-y-3 pt-4 border-t border-white/5 text-[11px] text-white/60 font-light">
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>Reduced Platform Fee (0.5% vs 2.5%)</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>50% Discount on Brokerage Fees</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>Free Rent Agreement (Save ₹499)</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>Priority Customer Support</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>Premium Member Badge</span></li>
            </ul>

            <button
              onClick={() => {
                setSelectedPlan('monthly');
                setIsCheckoutOpen(true);
              }}
              disabled={profile?.membership_tier === 'monthly' || profile?.membership_tier === 'annual'}
              className="w-full py-3 border border-white/10 hover:border-white disabled:opacity-40 disabled:hover:border-white/10 text-white text-[10px] uppercase font-semibold tracking-wider rounded bg-transparent transition-colors flex items-center justify-center space-x-1"
            >
              <span>{profile?.membership_tier === 'monthly' ? 'Current Plan' : profile?.membership_tier === 'annual' ? 'Subscribed (Annual)' : 'Choose Monthly Plan'}</span>
              <ArrowRight size={10} />
            </button>
          </div>

          {/* Annual Plan */}
          <div className="bg-[#121212]/90 border border-amber-500/20 shadow-[0_0_25px_-5px_rgba(212,175,55,0.1)] rounded-xl p-8 flex flex-col justify-between space-y-6 relative hover:border-amber-500/30 transition-all backdrop-blur-md">
            <span className="absolute -top-3 right-6 px-3 py-0.5 bg-amber-500 text-black text-[8px] uppercase tracking-widest rounded-full font-bold">Best Value (~17% Off)</span>
            {profile?.membership_tier === 'annual' && (
              <span className="absolute -top-3 left-6 px-3 py-0.5 bg-neutral-900 border border-white/10 text-white text-[8px] uppercase tracking-widest rounded-full font-bold">Active Tier</span>
            )}

            <div className="space-y-4">
              <span className="text-[10px] text-amber-400 uppercase tracking-widest font-bold flex items-center"><Award size={10} className="mr-1" /> Elite Tier</span>
              <h3 className="font-outfit text-white text-xl uppercase tracking-wider font-semibold">Plus Annual</h3>
              
              <div className="flex items-baseline space-x-1 pt-2">
                <span className="text-amber-400 font-outfit text-4xl font-bold">₹9,999</span>
                <span className="text-white/40 text-xs font-light">/ year</span>
              </div>
              <p className="text-[10px] text-white/40 leading-relaxed">The ultimate catalog access for serial movers and corporates seeking zero broker fees and direct premium scheduling.</p>
            </div>

            <ul className="space-y-3 pt-4 border-t border-white/5 text-[11px] text-white/60 font-light">
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span className="font-medium text-white">All Monthly Features Included</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span className="text-white">Early Access to New Listings (24 Hours)</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span className="text-white">Unrestricted Premium Verified Properties</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>Priority Visit Physical Scheduling</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span>Faster Escrow Release Audits</span></li>
              <li className="flex items-center space-x-2"><Check size={12} className="text-amber-400" /> <span className="text-amber-400">Exclusive Premium Partner Brand Deals</span></li>
            </ul>

            <button
              onClick={() => {
                setSelectedPlan('annual');
                setIsCheckoutOpen(true);
              }}
              disabled={profile?.membership_tier === 'annual'}
              className="w-full py-3 bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-black text-[10px] uppercase font-bold tracking-wider rounded transition-colors flex items-center justify-center space-x-1"
            >
              <span>{profile?.membership_tier === 'annual' ? 'Current Annual Tier' : 'Choose Annual Plan'}</span>
              <Sparkles size={10} />
            </button>
          </div>

        </div>

        {/* Savings Calculator */}
        <div className="bg-[#121212] border border-white/5 rounded-xl p-8 md:p-10 space-y-8 max-w-4xl mx-auto glass-panel">
          <div className="border-b border-white/5 pb-4">
            <h3 className="font-outfit text-white text-lg font-light uppercase tracking-wider flex items-center space-x-2">
              <BarChart2 size={16} className="text-amber-400" />
              <span>Interactive Savings Calculator</span>
            </h3>
            <p className="text-[10px] text-white/40 uppercase tracking-widest font-light mt-1">Estimate your RentEase Plus ROI before upgrading</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Controls */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Slider 1 */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] uppercase tracking-wider">
                  <span className="text-white/40">Average Monthly Rent</span>
                  <span className="text-white font-mono">₹{calculatorRent.toLocaleString()}</span>
                </div>
                <input 
                  type="range"
                  min="20000"
                  max="250000"
                  step="5000"
                  value={calculatorRent}
                  onChange={(e) => setCalculatorRent(Number(e.target.value))}
                  className="w-full accent-amber-400 bg-neutral-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[8px] text-white/30 uppercase">
                  <span>₹20,000</span>
                  <span>₹250,000</span>
                </div>
              </div>

              {/* Slider 2 */}
              <div className="space-y-2">
                <div className="flex justify-between text-[10px] uppercase tracking-wider">
                  <span className="text-white/40">Lease Cycles per Year</span>
                  <span className="text-white font-mono">{calculatorLeases} Lease{calculatorLeases > 1 && 's'}</span>
                </div>
                <input 
                  type="range"
                  min="1"
                  max="5"
                  step="1"
                  value={calculatorLeases}
                  onChange={(e) => setCalculatorLeases(Number(e.target.value))}
                  className="w-full accent-amber-400 bg-neutral-900 h-1.5 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[8px] text-white/30 uppercase">
                  <span>1 Move</span>
                  <span>5 Moves</span>
                </div>
              </div>

            </div>

            {/* Visual Outputs */}
            <div className="lg:col-span-5 bg-neutral-950/80 border border-white/5 p-6 rounded-lg space-y-4 text-xs font-light">
              <div className="space-y-2 border-b border-white/5 pb-3">
                <div className="flex justify-between">
                  <span className="text-white/40">Fee Savings (2.0%)</span>
                  <span>₹{platformSavings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Brokerage Savings (50%)</span>
                  <span>₹{brokerageSavings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">Rent Agreement Costs</span>
                  <span>₹{agreementSavings.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-between items-baseline pt-1">
                <span className="text-white font-semibold uppercase tracking-wider text-[10px]">Estimated Savings</span>
                <span className="text-amber-400 font-outfit text-xl font-bold">₹{totalSavings.toLocaleString()}</span>
              </div>
              
              <div className="flex justify-between items-baseline text-[10px] uppercase tracking-wider text-white/40">
                <span>Plan Cost (Annual)</span>
                <span>- ₹{planCost.toLocaleString()}</span>
              </div>

              <div className={`flex justify-between items-center p-3 rounded text-[10px] uppercase font-bold tracking-widest ${
                netGain > 0 ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-white/5 text-white/50'
              }`}>
                <span>Net Gain / ROI</span>
                <div className="text-right">
                  <p className="font-mono text-xs font-bold">₹{netGain.toLocaleString()}</p>
                  {netGain > 0 && <p className="text-[7px] text-white/40 font-light mt-0.5">ROI: {roi}%</p>}
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Feature Comparison Table */}
        <div className="bg-[#121212]/60 border border-white/5 rounded-xl p-6 md:p-8 space-y-6 max-w-4xl mx-auto backdrop-blur-md">
          <div className="border-b border-white/5 pb-3">
            <h3 className="font-outfit text-white text-base font-light uppercase tracking-wider">Plan Exclusives Comparison</h3>
            <p className="text-[9px] text-white/40 uppercase tracking-widest mt-0.5">Audit checklist benefits between subscription clearances</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-light border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[9px] uppercase tracking-wider text-white/40">
                  <th className="py-3 px-4 font-semibold">Platform Benefit</th>
                  <th className="py-3 px-4 font-semibold text-center">Free Tier</th>
                  <th className="py-3 px-4 font-semibold text-center text-amber-400">Plus Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-white/70">
                {[
                  { name: "RentEase Platform Fee", free: "2.5% of transaction", plus: "0.5% of transaction" },
                  { name: "Brokerage Coordination Fee", free: "Standard 5%", plus: "Discounted 2.5%" },
                  { name: "Rent Agreement PDF Generation", free: "₹499 per contract", plus: "Free & Unlimited" },
                  { name: "Listing Early Access", free: "Standard Release", plus: "24 Hours Priority" },
                  { name: "Premium Verified Listings View", free: "Restricted View", plus: "Unrestricted View" },
                  { name: "Escrow Finalization Speed", free: "Standard (3-5 Days)", plus: "Instant release option" },
                  { name: "Priority Support Resolution", free: "Standard Email Support", plus: "Dedicated 24/7 Helpline" },
                  { name: "Plus Member Badge Verification", free: "No badge", plus: "Gold Status Star" },
                  { name: "Partner Deals & Exclusives", free: "Not Eligible", plus: "Eligible" }
                ].map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/2 transition-colors">
                    <td className="py-3 px-4 font-medium text-white">{row.name}</td>
                    <td className="py-3 px-4 text-center text-white/40">{row.free}</td>
                    <td className="py-3 px-4 text-center font-medium text-amber-400">{row.plus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Exclusive Brand Offers Grid */}
        <div className="space-y-6 max-w-4xl mx-auto">
          <div className="border-b border-white/5 pb-2 flex justify-between items-end">
            <div>
              <h3 className="font-outfit text-white text-lg font-light uppercase tracking-wider">RentEase Partner Brand Deals</h3>
              <p className="text-[9px] text-white/40 uppercase tracking-widest mt-0.5">Exclusive promotions unlocked for Plus subscribers</p>
            </div>
            
            {/* Ticking countdown alert */}
            <div className="flex items-center space-x-2 px-3 py-1 bg-red-500/10 border border-red-500/25 rounded-md text-[9px] text-red-400 uppercase tracking-wider font-semibold animate-pulse">
              <Clock size={10} />
              <span>Offer Expiry: {countdownTime.hours}h {countdownTime.minutes}m {countdownTime.seconds}s</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { title: "First Rental Cashback", offer: "Up to ₹5,000 back", desc: "Refunded to card upon check-in validation audit.", code: "PLUSCASH" },
              { title: "Pepperfry Furniture", offer: "Flat 15% Off Rent", desc: "Premium interior furnishing rentals discount index.", code: "PEPPERPLUS" },
              { title: "Urban Company Care", offer: "Free deep cleaning", desc: "Complimentary sanitization deep check-in clean coupon.", code: "UCCLEAN" },
              { title: "Packers & Movers", offer: "Free packing assistance", desc: "Zero labor charge on booking relocation partners.", code: "PLUSMOVE" }
            ].map((deal, idx) => (
              <div key={idx} className="bg-[#121212]/75 border border-white/5 p-5 rounded-lg flex flex-col justify-between space-y-4 hover:border-white/10 transition-all">
                <div className="space-y-2">
                  <span className="text-[8px] bg-amber-500/10 border border-amber-500/20 text-amber-400 px-2 py-0.5 rounded-sm font-semibold uppercase tracking-wider inline-block">Brand Offer</span>
                  <h4 className="text-xs font-semibold text-white uppercase tracking-wider mt-1">{deal.title}</h4>
                  <p className="text-[10px] text-amber-400 font-semibold">{deal.offer}</p>
                  <p className="text-[9px] text-white/40 leading-relaxed font-light">{deal.desc}</p>
                </div>
                <div className="border-t border-white/5 pt-3 flex justify-between items-center text-[9px] uppercase tracking-wider">
                  <span className="text-white/40">Coupon Code</span>
                  <span className="font-mono text-white font-semibold bg-neutral-900 px-2 py-0.5 border border-white/5 rounded-sm">{deal.code}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Checkout Upgrade Modal Drawer */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm">
            
            {/* Click outside to close */}
            <div className="absolute inset-0" onClick={closeCheckout} />

            {/* Modal Drawer Sheet */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
              className="relative w-full max-w-md h-full bg-[#121212] border-l border-white/10 p-8 shadow-2xl flex flex-col justify-between font-sans text-xs text-white"
            >
              
              {/* Header */}
              <div className="space-y-6">
                <div className="flex justify-between items-start border-b border-white/5 pb-4">
                  <div>
                    <h3 className="font-outfit text-white text-lg font-light uppercase tracking-wider flex items-center space-x-1.5">
                      <Sparkles size={16} className="text-amber-400" />
                      <span>RentEase Plus Checkout</span>
                    </h3>
                    <p className="text-[9px] text-white/40 uppercase tracking-widest mt-1">Stripe Integrated Merchant Ledger</p>
                  </div>
                  <button 
                    onClick={closeCheckout}
                    className="p-1 hover:bg-white/5 text-white/40 hover:text-white transition-colors rounded"
                  >
                    <X size={16} />
                  </button>
                </div>

                {successUpgrade ? (
                  /* Success upgrades block */
                  <div className="text-center py-12 space-y-4">
                    <div className="mx-auto w-12 h-12 bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center rounded-full">
                      <CheckCircle size={24} className="animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-outfit text-white text-base font-light uppercase tracking-wider">Upgrade Finalized!</h4>
                      <p className="text-[9px] text-white/40 uppercase tracking-widest">You are officially a RentEase Plus Member</p>
                    </div>
                    <p className="text-white/40 leading-relaxed font-light">
                      All platform discount multipliers, zero brokerage exemptions, and free rent contract features have been enabled. Open the Discovery catalog to explore priority listings.
                    </p>
                    
                    <button
                      onClick={closeCheckout}
                      className="w-full py-2.5 bg-white text-black hover:bg-white/95 text-[10px] uppercase font-bold tracking-widest rounded transition-colors"
                    >
                      Return to Membership Portal
                    </button>
                  </div>
                ) : (
                  /* Standard Form inputs */
                  <form onSubmit={handleUpgrade} className="space-y-4">
                    
                    {/* Selected Plan Details block */}
                    <div className="bg-neutral-950/80 border border-white/5 p-4 rounded-md flex justify-between items-center">
                      <div>
                        <span className="text-[8px] uppercase tracking-widest text-amber-400 font-bold">Billing Plan Selected</span>
                        <h4 className="text-xs uppercase font-semibold text-white tracking-wider mt-0.5">
                          Plus {selectedPlan === 'annual' ? 'Annual Tier' : 'Monthly Tier'}
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-white font-bold text-sm">
                          ₹{selectedPlan === 'annual' ? '9,999' : '999'}
                        </span>
                        <span className="text-white/40 text-[9px]">/{selectedPlan === 'annual' ? 'yr' : 'mo'}</span>
                      </div>
                    </div>

                    {/* Stripe Elements Mock card */}
                    <div className="space-y-3 bg-neutral-950 p-4 rounded-md border border-white/5">
                      <h4 className="text-[10px] uppercase tracking-wider text-white/40 border-b border-white/5 pb-2">Stripe Payment Bounds</h4>
                      
                      <div className="space-y-3 pt-1">
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase tracking-wider text-white/30">Card Owner Name</label>
                          <input 
                            type="text"
                            required
                            placeholder="Julian Cole"
                            value={cardName}
                            onChange={(e) => setCardName(e.target.value)}
                            className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:border-white/20 bg-neutral-900 border border-white/5"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase tracking-wider text-white/30">Secure Card Number</label>
                          <input 
                            type="text"
                            required
                            placeholder="4242 4242 4242 4242"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:border-white/20 bg-neutral-900 border border-white/5 font-mono"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[8px] uppercase tracking-wider text-white/30">Expiry (MM/YY)</label>
                            <input 
                              type="text"
                              required
                              placeholder="12/28"
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(e.target.value)}
                              className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:border-white/20 bg-neutral-900 border border-white/5 font-mono"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[8px] uppercase tracking-wider text-white/30">Security CVV</label>
                            <input 
                              type="text"
                              required
                              placeholder="311"
                              value={cardCVC}
                              onChange={(e) => setCardCVC(e.target.value)}
                              className="w-full glass-input text-white text-xs px-2.5 py-1.5 rounded focus:border-white/20 bg-neutral-900 border border-white/5 font-mono"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={upgradeLoading}
                      className="w-full flex items-center justify-center space-x-2 py-3 bg-amber-500 hover:bg-amber-400 disabled:bg-amber-500/30 text-black text-[10px] uppercase font-bold tracking-widest rounded transition-colors"
                    >
                      {upgradeLoading ? (
                        <>
                          <div className="w-3.5 h-3.5 border-t-2 border-black rounded-full animate-spin" />
                          <span>Authorizing Credentials Ledger...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard size={11} />
                          <span>Finalize Plan Upgrade</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>

              {/* Bottom details disclaimer */}
              <div className="border-t border-white/5 pt-4 text-[8px] text-white/30 uppercase tracking-widest leading-relaxed font-light">
                Secure stripe vault hold rules apply. Recurring dues invoice will generate upon annual cycle end dates.
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
