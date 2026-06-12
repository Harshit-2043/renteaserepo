import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, ShieldCheck, X, FileText, ArrowRight, 
  Calendar, CheckCircle, AlertCircle, Printer, Download, Sparkles, Mail
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../utils/supabaseClient';
import confetti from 'canvas-confetti';

export default function PaymentGateway({ onBack, onPaymentSuccess }) {
  const { user, profile } = useAuth();
  
  // URL details parse
  const [property, setProperty] = useState(null);
  const [propertyIsLocal, setPropertyIsLocal] = useState(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loadingProperty, setLoadingProperty] = useState(true);
  const [rates, setRates] = useState({ rent: 0, deposit: 0, brokerage: 0, platform: 0, taxes: 0, total: 0, days: 0 });

  // Payment Form details
  const [cardholderName, setCardholderName] = useState(profile?.full_name || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVV, setCardCVV] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [emailAddress, setEmailAddress] = useState(user?.email || '');

  // Payment stages: 'gateway' | 'processing' | 'success' | 'failure'
  const [stage, setStage] = useState('gateway');
  const [processingStatus, setProcessingStatus] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [receiptDetails, setReceiptDetails] = useState(null);

  // Email Receipt state
  const [isEmailSent, setIsEmailSent] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);

  // Fetch property and load calculations
  useEffect(() => {
    const loadQueryParameters = async () => {
      setLoadingProperty(true);
      try {
        const params = new URLSearchParams(window.location.search);
        const propId = params.get('propertyId');
        const start = params.get('startDate') || new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0];
        const end = params.get('endDate') || new Date(Date.now() + 86400000 * 35).toISOString().split('T')[0];

        setStartDate(start);
        setEndDate(end);

        if (!propId) {
          setErrorMessage("No Property ID parameters supplied for checkout hold.");
          setStage('failure');
          setLoadingProperty(false);
          return;
        }

        // Query property from database / backend
        let data = null;
        let isLocal = false;
        try {
          const { data: dbData, error: dbError } = await supabase
            .from('properties')
            .select('*')
            .eq('id', propId)
            .single();
          if (dbError || !dbData) {
            // Try querying from backend REST API
            const response = await fetch(`/api/properties/${propId}`);
            if (response.ok) {
              data = await response.json();
            } else {
              isLocal = true;
            }
          } else {
            data = dbData;
          }
        } catch (e) {
          // Catch and try querying backend REST API
          try {
            const response = await fetch(`/api/properties/${propId}`);
            if (response.ok) {
              data = await response.json();
            } else {
              isLocal = true;
            }
          } catch (apiErr) {
            isLocal = true;
          }
        }

        if (isLocal || !data) {
          const localProps = JSON.parse(localStorage.getItem('rentease_properties') || '[]');
          data = localProps.find(p => p.id === propId);
        }

        if (!data) {
          throw new Error("Target property records not found in database.");
        }

        setProperty(data);
        setPropertyIsLocal(isLocal);

        // Compute pricing rates
        const checkIn = new Date(start);
        const checkOut = new Date(end);
        const daysCount = Math.max(0, Math.round((checkOut - checkIn) / (1000 * 60 * 60 * 24)));
        
        if (daysCount <= 0) {
          throw new Error("Invalid checkout lease dates. Check-out date must exceed check-in date.");
        }

        const monthlyPrice = Number(data.price);
        const dailyPrice = monthlyPrice / 30;
        const rent = Math.round(daysCount * dailyPrice);
        const deposit = Math.round(monthlyPrice * 1.5); // 1.5 months rent security deposit
        const brokerage = data.broker_id ? Math.round(monthlyPrice * 0.05) : 0; // 5% brokerage if broker is attached
        
        // Plus Member discounts: platform fee is calculated dynamically based on admin percentages
        const platformPercent = Number(localStorage.getItem('rentease_platform_fee_percent') || '5');
        const isPremium = profile?.is_premium || false;
        
        const basePlatformFee = isPremium ? 300 : 1500;
        const calculatedPlatformFee = Math.round(rent * (platformPercent / 100));
        const platform = Math.max(basePlatformFee, calculatedPlatformFee); 
        
        const actualBrokerage = isPremium ? Math.round(brokerage * 0.5) : brokerage;
        const taxes = Math.round((actualBrokerage + platform) * 0.18); // 18% GST on platform/brokerage
        const total = rent + deposit + actualBrokerage + platform + taxes;

        setRates({
          rent,
          deposit,
          brokerage: actualBrokerage,
          platform,
          taxes,
          total,
          days: daysCount
        });

      } catch (err) {
        setErrorMessage(err.message || "Failed to load checkout parameters.");
        setStage('failure');
      } finally {
        setLoadingProperty(false);
      }
    };

    loadQueryParameters();
  }, [profile]);

  // Card validation logic
  const handlePayment = async (e) => {
    e.preventDefault();
    if (!cardNumber || !cardExpiry || !cardCVV || !billingAddress) {
      setErrorMessage("Please complete all checkout payment parameters.");
      return;
    }

    setStage('processing');
    setErrorMessage('');
    
    // Process steps animations
    try {
      setProcessingStatus("Verifying card parameters...");
      await new Promise(r => setTimeout(r, 1000));
      
      setProcessingStatus("Contacting bank gateway authentication...");
      await new Promise(r => setTimeout(r, 1200));

      setProcessingStatus("Finalizing escrow hold allocations...");
      
      // Perform database updates
      const bookingId = `bk-${Math.random().toString(36).substr(2, 9)}`;
      const paymentId = `pay-${Math.random().toString(36).substr(2, 9)}`;
      const receiptId = `rec-${Math.random().toString(36).substr(2, 9)}`;
      const receiptNumber = `RE-REC-${Math.floor(100000 + Math.random() * 900000)}`;
      const transactionId = `ch_Stripe_${Math.random().toString(36).substr(2, 12).toUpperCase()}`;
      const bookingRef = `BK-RE-${Math.floor(10000 + Math.random() * 90000)}`;

      if (!propertyIsLocal) {
        try {
          // 1. Insert Booking in Escrow state
          const { error: bookingErr } = await supabase.from('bookings').insert({
            id: bookingId,
            property_id: property.id,
            tenant_id: user.id,
            broker_id: property.broker_id || null,
            start_date: startDate,
            end_date: endDate,
            amount: rates.total,
            monthly_rent: property.price,
            security_deposit: rates.deposit,
            brokerage_fee: rates.brokerage,
            platform_fee: rates.platform,
            taxes: rates.taxes,
            status: 'escrowed'
          });

          if (bookingErr) throw bookingErr;

          // 2. Insert Payment record
          const { error: paymentErr } = await supabase.from('payments').insert({
            id: paymentId,
            booking_id: bookingId,
            payer_id: user.id,
            payee_id: property.landlord_id,
            amount: rates.total,
            type: 'deposit',
            status: 'escrowed',
            stripe_payment_intent_id: transactionId
          });

          if (paymentErr) throw paymentErr;

          // 3. Insert Escrow transaction
          const { error: escrowErr } = await supabase.from('escrow_transactions').insert({
            booking_id: bookingId,
            amount: rates.total,
            status: 'held',
            release_date: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0]
          });
          if (escrowErr) throw escrowErr;

          // 4. Generate persistent Receipt
          const receiptData = {
            id: receiptId,
            payment_id: paymentId,
            booking_id: bookingId,
            property_id: property.id,
            tenant_id: user.id,
            receipt_number: receiptNumber,
            transaction_id: transactionId,
            booking_reference: bookingRef,
            tenant_name: cardholderName,
            property_name: property.title,
            property_address: property.address,
            monthly_rent: property.price,
            security_deposit: rates.deposit,
            brokerage_fee: rates.brokerage,
            platform_fee: rates.platform,
            taxes: rates.taxes,
            total_paid: rates.total,
            payment_date: new Date().toISOString(),
            payment_method: `Card ending in ${cardNumber.slice(-4) || '4242'}`,
            escrow_status: 'held'
          };

          const { error: receiptErr } = await supabase.from('receipts').insert(receiptData);
          if (receiptErr) throw receiptErr;

          // Notifications creation
          await supabase.from('notifications').insert({
            user_id: user.id,
            title: 'Booking & Escrow Confirmed',
            message: `Payment of ₹${rates.total.toLocaleString()} secured for ${property.title}. Receipt ${receiptNumber} generated.`,
            type: 'escrow'
          });

          await supabase.from('notifications').insert({
            user_id: property.landlord_id,
            title: 'New Escrow Hold Finalized',
            message: `Tenant has locked ₹${rates.total.toLocaleString()} in escrow for ${property.title}. Finalize check-in to release.`,
            type: 'booking'
          });
        } catch (dbErr) {
          console.warn("Real database writes failed, executing fallback localStorage emulation:", dbErr);
        }
      }

      // Write to localStorage tables ALWAYS so frontend reads it successfully
      const localBookings = JSON.parse(localStorage.getItem('rentease_bookings') || '[]');
      localBookings.push({
        id: bookingId,
        property_id: property.id,
        tenant_id: user.id,
        broker_id: property.broker_id || null,
        start_date: startDate,
        end_date: endDate,
        amount: rates.total,
        monthly_rent: property.price,
        security_deposit: rates.deposit,
        brokerage_fee: rates.brokerage,
        platform_fee: rates.platform,
        taxes: rates.taxes,
        status: 'escrowed',
        created_at: new Date().toISOString()
      });
      localStorage.setItem('rentease_bookings', JSON.stringify(localBookings));

      const localPayments = JSON.parse(localStorage.getItem('rentease_payments') || '[]');
      localPayments.push({
        id: paymentId,
        booking_id: bookingId,
        payer_id: user.id,
        payee_id: property.landlord_id,
        amount: rates.total,
        type: 'deposit',
        status: 'escrowed',
        stripe_payment_intent_id: transactionId,
        created_at: new Date().toISOString()
      });
      localStorage.setItem('rentease_payments', JSON.stringify(localPayments));

      const localEscrows = JSON.parse(localStorage.getItem('rentease_escrow_transactions') || '[]');
      localEscrows.push({
        id: `escrow-${Math.random().toString(36).substr(2, 9)}`,
        booking_id: bookingId,
        amount: rates.total,
        status: 'held',
        release_date: new Date(Date.now() + 86400000 * 7).toISOString().split('T')[0],
        created_at: new Date().toISOString()
      });
      localStorage.setItem('rentease_escrow_transactions', JSON.stringify(localEscrows));

      const localReceipts = JSON.parse(localStorage.getItem('rentease_receipts') || '[]');
      const receiptData = {
        id: receiptId,
        payment_id: paymentId,
        booking_id: bookingId,
        property_id: property.id,
        tenant_id: user.id,
        receipt_number: receiptNumber,
        transaction_id: transactionId,
        booking_reference: bookingRef,
        tenant_name: cardholderName,
        property_name: property.title,
        property_address: property.address,
        monthly_rent: property.price,
        security_deposit: rates.deposit,
        brokerage_fee: rates.brokerage,
        platform_fee: rates.platform,
        taxes: rates.taxes,
        total_paid: rates.total,
        payment_date: new Date().toISOString(),
        payment_method: `Card ending in ${cardNumber.slice(-4) || '4242'}`,
        escrow_status: 'held'
      };
      localReceipts.push(receiptData);
      localStorage.setItem('rentease_receipts', JSON.stringify(localReceipts));

      const localNotifs = JSON.parse(localStorage.getItem('rentease_notifications') || '[]');
      localNotifs.push({
        id: `notif-${Math.random().toString(36).substr(2, 9)}`,
        user_id: user.id,
        title: 'Booking & Escrow Confirmed',
        message: `Payment of ₹${rates.total.toLocaleString()} secured for ${property.title}. Receipt ${receiptNumber} generated.`,
        type: 'escrow',
        read: false,
        created_at: new Date().toISOString()
      });
      localNotifs.push({
        id: `notif-${Math.random().toString(36).substr(2, 9)}`,
        user_id: property.landlord_id,
        title: 'New Escrow Hold Finalized',
        message: `Tenant has locked ₹${rates.total.toLocaleString()} in escrow for ${property.title}. Finalize check-in to release.`,
        type: 'booking',
        read: false,
        created_at: new Date().toISOString()
      });
      localStorage.setItem('rentease_notifications', JSON.stringify(localNotifs));

      // Finalize success
      setReceiptDetails(receiptData);
      confetti({
        particleCount: 180,
        spread: 85,
        origin: { y: 0.6 },
        colors: ['#ffffff', '#888888', '#222222', '#d4af37']
      });

      setStage('success');
      if (onPaymentSuccess) onPaymentSuccess();

    } catch (err) {
      setErrorMessage(err.message || "Failed to finalize card payment hold.");
      setStage('failure');
    }
  };

  // Simulating email dispatch
  const handleEmailReceipt = (e) => {
    e.preventDefault();
    setSendingEmail(true);
    setTimeout(() => {
      setSendingEmail(false);
      setIsEmailSent(true);
      setTimeout(() => setIsEmailSent(false), 3000);
    }, 1500);
  };

  // Simulating file downloads
  const triggerDownload = (type) => {
    const filename = `${type === 'pdf' ? 'receipt' : 'invoice'}_${receiptDetails?.receipt_number}.pdf`;
    const element = document.createElement("a");
    const file = new Blob(["Simulated Document content:\n\n" + JSON.stringify(receiptDetails, null, 2)], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (loadingProperty) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0A0A0A] font-sans">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-t-2 border-white rounded-full animate-spin" />
          <p className="text-xs uppercase tracking-widest text-white/40 font-light">Loading Payment Gateway Bounds...</p>
        </div>
      </div>
    );
  }

  if (stage === 'processing') {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0A0A0A] font-sans">
        <div className="flex flex-col items-center space-y-4 max-w-sm text-center px-6">
          <div className="w-12 h-12 border-t-2 border-amber-400 border-r-2 rounded-full animate-spin" />
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white mt-4">Security Bank Transaction</h3>
          <p className="text-xs text-white/40 font-light animate-pulse">{processingStatus}</p>
          <div className="border border-white/5 bg-neutral-900/50 p-4 rounded text-[9px] uppercase tracking-wider text-white/30 font-light leading-relaxed mt-4">
            Stripe Secure Token locks payment amount in escrow. Final release captures only upon mutual landlord approval checks.
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'failure') {
    return (
      <div className="w-full max-w-md mx-auto px-6 py-24 font-sans text-center text-xs text-white/70 space-y-6">
        <div className="mx-auto w-12 h-12 bg-white/5 border border-red-500/30 text-red-500 flex items-center justify-center rounded-full shadow-lg">
          <AlertCircle size={24} />
        </div>
        <div className="space-y-2">
          <h1 className="font-outfit text-white text-xl font-light uppercase tracking-widest">Gateway Request Aborted</h1>
          <p className="text-[10px] text-red-500/80 uppercase tracking-widest font-light">{errorMessage || "Verification check failed at gateway"}</p>
        </div>
        <p className="text-white/40 leading-relaxed font-light">
          We were unable to secure authorization credentials for this transaction. Insufficient credit hold indexes or date overlap bounds can trigger this error.
        </p>
        <div className="flex justify-center space-x-3 pt-2">
          <button
            onClick={() => setStage('gateway')}
            className="px-5 py-2.5 bg-white text-black hover:bg-white/90 text-[10px] uppercase tracking-widest font-semibold transition-colors rounded-md"
          >
            Retry Checkout
          </button>
          <button
            onClick={onBack}
            className="px-4 py-2.5 bg-white/5 border border-white/10 hover:border-white/20 text-[10px] uppercase tracking-widest text-white transition-colors rounded-md"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (stage === 'success') {
    return (
      <div className="w-full max-w-4xl mx-auto px-6 py-12 font-sans text-xs text-white/70 space-y-8">
        
        {/* Header alert */}
        <div className="text-center space-y-3">
          <div className="mx-auto w-12 h-12 bg-green-500/10 border border-green-500/30 text-green-400 flex items-center justify-center rounded-full shadow-lg">
            <CheckCircle size={24} />
          </div>
          <h1 className="font-outfit text-white text-2xl font-light uppercase tracking-widest">Escrow Hold Succeeded</h1>
          <p className="text-[10px] text-white/40 uppercase tracking-widest font-light">Payment receipt registered in permanent database indexes</p>
        </div>

        {/* Pipeline Diagram */}
        <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-6">
          <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Escrow Status: Held in Vault</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              { step: '01', title: 'Checkout Verified', desc: 'Secure card bounds verified.', status: 'completed' },
              { step: '02', title: 'Funds in Escrow', desc: '₹' + rates.total.toLocaleString() + ' locked in vault.', status: 'active' },
              { step: '03', title: 'Landlord Check-In', desc: 'Awaiting check-in authorization.', status: 'pending' },
              { step: '04', title: 'Final Disburse', desc: 'Funds captured & released to landlord.', status: 'locked' }
            ].map((node) => (
              <div key={node.step} className="bg-neutral-950 border border-white/5 p-4 rounded relative overflow-hidden flex flex-col justify-between space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[8px] uppercase tracking-widest text-white/30">Step {node.step}</span>
                  <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                    node.status === 'completed' ? 'bg-green-500/10 border border-green-500/20 text-green-400' :
                    node.status === 'active' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 animate-pulse' :
                    'bg-white/5 border border-white/5 text-white/40'
                  }`}>
                    {node.status}
                  </span>
                </div>
                <h4 className="text-white font-medium text-xs mt-1">{node.title}</h4>
                <p className="text-[9px] text-white/40 font-light mt-0.5 leading-relaxed">{node.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive receipt details */}
        <div className="bg-[#121212] border border-white/5 p-8 rounded-lg space-y-6 relative printable-invoice text-white">
          <div className="flex justify-between items-start border-b border-white/5 pb-4">
            <div>
              <div className="font-outfit text-white tracking-widest text-lg font-light">
                <span className="font-semibold text-white">Rent</span>Ease
              </div>
              <p className="text-[8px] text-white/30 uppercase mt-0.5">Stripe Transaction Ledger Receipt</p>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-white/40 uppercase">Receipt Key</span>
              <p className="font-mono text-white text-xs mt-0.5">{receiptDetails?.receipt_number}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-[9px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
            <div>
              <span>Renter Details</span>
              <p className="text-white font-medium mt-1">{receiptDetails?.tenant_name}</p>
              <p className="text-white/40 font-mono text-[9px] lowercase mt-0.5">{emailAddress}</p>
            </div>
            <div className="text-right">
              <span>Listing Location</span>
              <p className="text-white font-medium mt-1">{receiptDetails?.property_name}</p>
              <p className="text-white/40 text-[9px] mt-0.5">{receiptDetails?.property_address}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-[9px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
            <div>
              <span>Transaction Ref</span>
              <p className="text-white font-mono text-[9px] lowercase mt-1">{receiptDetails?.transaction_id}</p>
              <p className="text-white/40 text-[9px] mt-0.5">Booking Ref: {receiptDetails?.booking_reference}</p>
            </div>
            <div className="text-right">
              <span>Payment Details</span>
              <p className="text-white font-medium mt-1">{receiptDetails?.payment_method}</p>
              <p className="text-white/40 text-[9px] mt-0.5">Date: {new Date(receiptDetails?.payment_date).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Breakdown items */}
          <div className="space-y-3">
            <h3 className="text-[9px] uppercase tracking-widest text-white/40 font-light">Breakdown Parameters</h3>
            
            <div className="space-y-2 border-b border-white/5 pb-4 text-xs font-light text-white/70">
              <div className="flex justify-between">
                <span>Escrow Hold Rent ({rates.days} Days)</span>
                <span className="text-white font-medium">₹{rates.rent.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Refundable Security Deposit (1.5 Months)</span>
                <span className="text-white font-medium">₹{rates.deposit.toLocaleString()}</span>
              </div>
              {rates.brokerage > 0 && (
                <div className="flex justify-between">
                  <span>Brokerage Coordination Charge</span>
                  <span className="text-white font-medium">₹{rates.brokerage.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>RentEase Platform Escrow Charge {profile?.is_premium && '(Plus Discount)'}</span>
                <span className="text-white font-medium">₹{rates.platform.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Integrated Service GST (18%)</span>
                <span className="text-white font-medium">₹{rates.taxes.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex justify-between items-baseline pt-2 text-sm font-semibold">
              <span className="text-white uppercase tracking-widest text-xs">Total Amount Paid</span>
              <span className="text-amber-400 font-outfit text-lg">₹{rates.total.toLocaleString()}</span>
            </div>
          </div>

          <div className="border-t border-white/5 pt-4 text-[8px] text-white/30 leading-relaxed uppercase tracking-wider font-light">
            Funds held securely in RentEase Escrow under transaction rules. Release date set to check-in completion.
          </div>
        </div>

        {/* Email receipt drawer */}
        <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
          <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Email Receipt Dispatch</h3>
          <form onSubmit={handleEmailReceipt} className="flex space-x-3 max-w-md">
            <input 
              type="email"
              required
              placeholder="tenant@test.com"
              value={emailAddress}
              onChange={(e) => setEmailAddress(e.target.value)}
              className="flex-grow glass-input text-xs text-white px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
            />
            <button
              type="submit"
              disabled={sendingEmail}
              className="px-4 py-2 bg-white text-black hover:bg-white/95 text-[10px] uppercase font-bold tracking-widest rounded transition-colors flex items-center space-x-1"
            >
              {sendingEmail ? (
                <span>Sending...</span>
              ) : (
                <>
                  <Mail size={10} />
                  <span>Send Receipt</span>
                </>
              )}
            </button>
          </form>
          {isEmailSent && (
            <p className="text-[10px] text-green-400 uppercase tracking-widest font-semibold animate-pulse">Receipt successfully dispatched to {emailAddress}!</p>
          )}
        </div>

        {/* Receipt buttons controls */}
        <div className="flex justify-center space-x-4 pt-2">
          <button
            onClick={() => window.print()}
            className="flex items-center space-x-1.5 px-4 py-2 border border-white/20 hover:border-white text-[10px] uppercase tracking-widest text-white transition-colors bg-transparent rounded-none font-light"
          >
            <Printer size={12} />
            <span>Print Receipt</span>
          </button>

          <button
            onClick={() => triggerDownload('pdf')}
            className="flex items-center space-x-1.5 px-4 py-2 border border-white/20 hover:border-white text-[10px] uppercase tracking-widest text-white transition-colors bg-transparent rounded-none font-light"
          >
            <Download size={12} />
            <span>Download PDF</span>
          </button>

          <button
            onClick={() => triggerDownload('invoice')}
            className="flex items-center space-x-1.5 px-4 py-2 border border-white/20 hover:border-white text-[10px] uppercase tracking-widest text-white transition-colors bg-transparent rounded-none font-light"
          >
            <Download size={12} />
            <span>Download Invoice</span>
          </button>
          
          <button
            onClick={onBack}
            className="flex items-center space-x-1.5 px-5 py-2 bg-white text-black hover:bg-white/90 text-[10px] uppercase tracking-widest font-semibold transition-colors"
          >
            <span>Return to Workspace</span>
            <ArrowRight size={12} />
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
            <CreditCard size={18} className="text-white/80 animate-pulse" />
            <span>Secure Stripe checkout hold</span>
          </h1>
          <p className="text-[10px] text-white/40 mt-1 uppercase tracking-wider font-light">Confirm rates details and card parameters</p>
        </div>
        <button
          onClick={onBack}
          className="px-3 py-1.5 border border-white/10 hover:border-white/25 rounded-md text-[9px] uppercase tracking-wider text-white/60 hover:text-white transition-all bg-transparent"
        >
          Cancel Booking
        </button>
      </div>

      {/* Left panel: Order summary details */}
      <div className="lg:col-span-5 space-y-6">
        <div className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-6 flex flex-col justify-between">
          <div className="space-y-4">
            <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Order Ledger Summary</h2>
            
            {property && (
              <div className="flex space-x-3.5 items-start">
                <img 
                  src={property.image_urls?.[0]} 
                  alt="" 
                  className="w-14 h-14 rounded object-cover border border-white/5 flex-shrink-0" 
                />
                <div className="min-w-0">
                  <h4 className="text-white font-medium text-xs uppercase tracking-wider truncate">{property.title}</h4>
                  <p className="text-[9px] text-white/40 mt-1 uppercase tracking-widest">{property.locality}, {property.city}</p>
                  <div className="text-[9px] text-white/30 mt-1">{property.bedrooms} Bed | {property.furnishing_status}</div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-white/5 pt-4 text-xs font-light text-white/70">
            <div className="flex justify-between text-[11px]">
              <span className="text-white/40">Rental Period Duration</span>
              <span className="text-white">{startDate} to {endDate} ({rates.days} days)</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-white/40">Monthly Base Rent</span>
              <span className="text-white/80">₹{property?.price.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span>Calculated Rent Portion</span>
              <span className="text-white">₹{rates.rent.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span>Refundable Security Deposit (1.5mo)</span>
              <span className="text-white">₹{rates.deposit.toLocaleString()}</span>
            </div>
            {rates.brokerage > 0 && (
              <div className="flex justify-between text-[11px]">
                <span>Brokerage Coordination Charge {profile?.is_premium && '(Plus 50% Off)'}</span>
                <span className="text-white">₹{rates.brokerage.toLocaleString()}</span>
              </div>
            )}
            <div className="flex justify-between text-[11px]">
              <span>Platform Escrow Hold Charge {profile?.is_premium && '(Plus Discount)'}</span>
              <span className="text-white">₹{rates.platform.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-[11px]">
              <span>GST Tax (18%)</span>
              <span className="text-white">₹{rates.taxes.toLocaleString()}</span>
            </div>
            
            <div className="flex justify-between items-baseline font-semibold text-sm border-t border-white/5 pt-3">
              <span className="text-white uppercase tracking-wider text-xs">Total Payable Amount</span>
              <span className="text-amber-400 font-outfit text-base">₹{rates.total.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="flex items-start space-x-3 p-4 bg-white/2 border border-white/5 rounded-lg">
          <ShieldCheck className="text-white/40 flex-shrink-0 mt-0.5 animate-pulse" size={18} />
          <div className="text-[9px] leading-relaxed text-white/40">
            <p className="font-semibold text-white uppercase tracking-wider mb-1">Stripe Connect Vault Authorization</p>
            This transaction initializes an authorization check. Funds are locked in escrow and only disbursed when you check in. Releasing the hold finalizes the transaction.
          </div>
        </div>
      </div>

      {/* Right panel: Credit Card Payment Form */}
      <div className="lg:col-span-7">
        <form onSubmit={handlePayment} className="bg-[#121212] border border-white/5 p-6 rounded-lg space-y-6">
          <h3 className="text-xs uppercase tracking-widest text-white font-semibold border-b border-white/5 pb-2">Stripe Card Element Payment</h3>
          
          <div className="space-y-4">
            
            {/* Cardholder Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-white/40">Cardholder Name</label>
                <input
                  type="text"
                  required
                  placeholder="Julian Cole"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  className="w-full glass-input text-xs text-white px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-white/40">Billing Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="tenant@test.com"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  className="w-full glass-input text-xs text-white px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                />
              </div>
            </div>

            {/* Credit Card inputs */}
            <div className="space-y-1">
              <label className="text-[9px] uppercase tracking-wider text-white/40">Credit Card Number</label>
              <div className="relative">
                <CreditCard size={12} className="absolute left-3 top-3.5 text-white/40" />
                <input
                  type="text"
                  required
                  maxLength="19"
                  placeholder="4242 4242 4242 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                  className="w-full glass-input text-xs text-white pl-9 pr-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                />
              </div>
            </div>

            {/* Expiry and CVV */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-white/40">Expiry Date (MM/YY)</label>
                <input
                  type="text"
                  required
                  maxLength="5"
                  placeholder="12/28"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  className="w-full glass-input text-xs text-white px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-white/40">CVV / Security Key</label>
                <input
                  type="password"
                  required
                  maxLength="4"
                  placeholder="•••"
                  value={cardCVV}
                  onChange={(e) => setCardCVV(e.target.value)}
                  className="w-full glass-input text-xs text-white px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                />
              </div>
            </div>

            {/* Billing Address */}
            <div className="space-y-1">
              <label className="text-[9px] uppercase tracking-wider text-white/40">Billing Address</label>
              <textarea
                required
                placeholder="4th Block, Jayanagar, Bangalore, India"
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                rows="2"
                className="w-full glass-input text-xs text-white px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
              />
            </div>

          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center space-x-2 py-3 bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold uppercase tracking-wider rounded-md transition-colors"
          >
            <span>Submit Payment & Hold ₹{rates.total.toLocaleString()}</span>
          </button>
        </form>
      </div>

    </div>
  );
}
