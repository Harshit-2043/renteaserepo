import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase, isSupabaseMocked } from '../utils/supabaseClient';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRightLeft, User, Home, Calendar, Sparkles, AlertCircle, 
  CheckCircle, ShieldAlert, Plus, Trash2, Edit, Check, X, 
  FileText, BarChart2, DollarSign, Users, Award, Shield, Wrench, AlertOctagon,
  Printer, Download, Percent, Settings, Wallet
} from 'lucide-react';

export default function Dashboard() {
  const { user, profile, fetchProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Profile settings state
  const [activeDashboardTab, setActiveDashboardTab] = useState('workspace'); // 'workspace' | 'profile'
  const [profileName, setProfileName] = useState(profile?.full_name || '');
  const [profileAvatar, setProfileAvatar] = useState(profile?.avatar_url || '');
  const [updatingProfile, setUpdatingProfile] = useState(false);

  useEffect(() => {
    if (profile) {
      setProfileName(profile.full_name || '');
      setProfileAvatar(profile.avatar_url || '');
    }
  }, [profile]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    setUpdatingProfile(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: profileName,
          avatar_url: profileAvatar
        })
        .eq('id', user.id);

      if (error) throw error;
      triggerAlert("Identity profile updated successfully.", 'success');
      
      // Update local storage directly if mocked
      const profiles = JSON.parse(localStorage.getItem('rentease_profiles') || '[]');
      const idx = profiles.findIndex(p => p.id === user.id);
      if (idx !== -1) {
        profiles[idx].full_name = profileName;
        profiles[idx].avatar_url = profileAvatar;
        localStorage.setItem('rentease_profiles', JSON.stringify(profiles));
      }
      
      if (fetchProfile) {
        await fetchProfile(user.id);
      }
    } catch (err) {
      triggerAlert(err.message, 'error');
    } finally {
      setUpdatingProfile(false);
    }
  };

  // Shared database states
  const [bookings, setBookings] = useState([]);
  const [properties, setProperties] = useState([]);
  const [payments, setPayments] = useState([]);
  const [maintenance, setMaintenance] = useState([]);
  const [profilesList, setProfilesList] = useState([]);
  const [escrows, setEscrows] = useState([]);
  const [receiptsList, setReceiptsList] = useState([]);

  // Dashboard receipt modal & admin search/filters
  const [selectedDashboardReceipt, setSelectedDashboardReceipt] = useState(null);
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [adminFilterStatus, setAdminFilterStatus] = useState('all');

  // Landlord/Broker Adding Property State
  const [isAddingListing, setIsAddingListing] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCity, setNewCity] = useState('Bangalore');
  const [newLocality, setNewLocality] = useState('');
  const [newType, setNewType] = useState('apartment');
  const [newFurnish, setNewFurnish] = useState('furnished');
  const [newBedrooms, setNewBedrooms] = useState(2);
  const [newAmenities, setNewAmenities] = useState('');

  // Tenant lease agreement view
  const [viewingLease, setViewingLease] = useState(null);

  // New maintenance request state
  const [maintTitle, setMaintTitle] = useState('');
  const [maintDesc, setMaintDesc] = useState('');
  const [maintPropId, setMaintPropId] = useState('');
  const [isSubmittingMaint, setIsSubmittingMaint] = useState(false);

  // Landlord Payout states
  const [landlordWithdrawals, setLandlordWithdrawals] = useState(() => {
    return JSON.parse(localStorage.getItem(`rentease_landlord_withdrawals_${user?.id}`) || '[]');
  });
  const [landlordWithdrawAmount, setLandlordWithdrawAmount] = useState('');
  const [landlordWithdrawing, setLandlordWithdrawing] = useState(false);

  // Broker Payout states
  const [brokerWithdrawals, setBrokerWithdrawals] = useState(() => {
    return JSON.parse(localStorage.getItem(`rentease_broker_withdrawals_${user?.id}`) || '[]');
  });
  const [brokerWithdrawAmount, setBrokerWithdrawAmount] = useState('');
  const [brokerWithdrawing, setBrokerWithdrawing] = useState(false);

  // Admin Split states
  const [platformSplit, setPlatformSplit] = useState(() => {
    return Number(localStorage.getItem('rentease_platform_fee_percent') || '5');
  });
  const [landlordSplit, setLandlordSplit] = useState(() => {
    return Number(localStorage.getItem('rentease_landlord_share_percent') || '90');
  });
  const [brokerSplit, setBrokerSplit] = useState(() => {
    return Number(localStorage.getItem('rentease_broker_share_percent') || '5');
  });
  const [adminSavingSplits, setAdminSavingSplits] = useState(false);

  // Admin Price Overrides state
  const [priceEditingPropertyId, setPriceEditingPropertyId] = useState(null);
  const [tempPriceValue, setTempPriceValue] = useState('');
  const [savingPriceOverride, setSavingPriceOverride] = useState(false);

  // Landlord Payout Handler
  const handleLandlordWithdraw = (e, availableBalance) => {
    e.preventDefault();
    const amount = Number(landlordWithdrawAmount);
    if (!amount || amount <= 0 || amount > availableBalance) {
      triggerAlert("Invalid withdrawal amount.", "error");
      return;
    }
    setLandlordWithdrawing(true);
    setTimeout(() => {
      const newWithdrawal = {
        id: `tr-ld-${Math.random().toString(36).substr(2, 9)}`,
        amount: amount,
        bank: 'HDFC Bank (•••• 9874)',
        date: new Date().toISOString(),
        status: 'completed'
      };
      const updated = [newWithdrawal, ...landlordWithdrawals];
      setLandlordWithdrawals(updated);
      localStorage.setItem(`rentease_landlord_withdrawals_${user?.id}`, JSON.stringify(updated));
      setLandlordWithdrawAmount('');
      setLandlordWithdrawing(false);
      triggerAlert("Payout successfully processed to your HDFC bank account!", "success");
    }, 1500);
  };

  // Broker Payout Handler
  const handleBrokerWithdraw = (e, availableBalance) => {
    e.preventDefault();
    const amount = Number(brokerWithdrawAmount);
    if (!amount || amount <= 0 || amount > availableBalance) {
      triggerAlert("Invalid withdrawal amount.", "error");
      return;
    }
    setBrokerWithdrawing(true);
    setTimeout(() => {
      const newWithdrawal = {
        id: `tr-br-${Math.random().toString(36).substr(2, 9)}`,
        amount: amount,
        bank: 'HDFC Bank (•••• 4321)',
        date: new Date().toISOString(),
        status: 'completed'
      };
      const updated = [newWithdrawal, ...brokerWithdrawals];
      setBrokerWithdrawals(updated);
      localStorage.setItem(`rentease_broker_withdrawals_${user?.id}`, JSON.stringify(updated));
      setBrokerWithdrawAmount('');
      setBrokerWithdrawing(false);
      triggerAlert("Commissions successfully processed to your bank account!", "success");
    }, 1500);
  };

  // Admin Splits Save Handler
  const handleSaveSplits = (e) => {
    e.preventDefault();
    if (Number(platformSplit) + Number(landlordSplit) + Number(brokerSplit) !== 100) {
      triggerAlert("Total splits share must sum exactly to 100%.", "error");
      return;
    }
    setAdminSavingSplits(true);
    setTimeout(() => {
      localStorage.setItem('rentease_platform_fee_percent', platformSplit.toString());
      localStorage.setItem('rentease_landlord_share_percent', landlordSplit.toString());
      localStorage.setItem('rentease_broker_share_percent', brokerSplit.toString());
      setAdminSavingSplits(false);
      triggerAlert("Platform commission share splits saved successfully!", "success");
    }, 1000);
  };

  // Admin User Role Update Handler
  const handleUpdateUserRole = async (userId, newRole) => {
    try {
      const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
      
      const localProfiles = JSON.parse(localStorage.getItem('rentease_profiles') || '[]');
      const idx = localProfiles.findIndex(p => p.id === userId);
      if (idx !== -1) {
        localProfiles[idx].role = newRole;
        localStorage.setItem('rentease_profiles', JSON.stringify(localProfiles));
      }
      
      triggerAlert(`User role updated to ${newRole} successfully.`, 'success');
      await loadData();
    } catch (err) {
      triggerAlert(err.message, 'error');
    }
  };

  // Admin User Verify Update Handler
  const handleToggleUserVerify = async (userId, currentVerified) => {
    try {
      const nextVerified = !currentVerified;
      const { error } = await supabase.from('profiles').update({ verified: nextVerified }).eq('id', userId);
      
      const localProfiles = JSON.parse(localStorage.getItem('rentease_profiles') || '[]');
      const idx = localProfiles.findIndex(p => p.id === userId);
      if (idx !== -1) {
        localProfiles[idx].verified = nextVerified;
        localStorage.setItem('rentease_profiles', JSON.stringify(localProfiles));
      }
      
      triggerAlert(`User verification status updated.`, 'success');
      await loadData();
    } catch (err) {
      triggerAlert(err.message, 'error');
    }
  };

  // Admin Price Override Update Handler
  const handleSavePriceOverride = async (propertyId, newPrice) => {
    if (!newPrice || Number(newPrice) <= 0) {
      triggerAlert("Please enter a valid price.", "error");
      return;
    }
    setSavingPriceOverride(true);
    try {
      // 1. Update in Backend REST API
      const response = await fetch(`/api/properties/${propertyId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ price: Number(newPrice) })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to update property price on backend.");
      }

      // 2. Update in client database mock if mocked
      if (isSupabaseMocked) {
        const { error } = await supabase.from('properties').update({ price: Number(newPrice) }).eq('id', propertyId);
        if (error) throw error;
        
        // Also update local storage for other modules
        const localProps = JSON.parse(localStorage.getItem('rentease_properties') || '[]');
        const idx = localProps.findIndex(p => p.id === propertyId);
        if (idx !== -1) {
          localProps[idx].price = Number(newPrice);
          localStorage.setItem('rentease_properties', JSON.stringify(localProps));
        }
      }
      
      setPriceEditingPropertyId(null);
      triggerAlert("Property price override saved successfully!", "success");
      await loadData();
    } catch (err) {
      triggerAlert(err.message, 'error');
    } finally {
      setSavingPriceOverride(false);
    }
  };

  const triggerAlert = (msg, type = 'success') => {
    if (type === 'success') {
      setSuccessMessage(msg);
      setTimeout(() => setSuccessMessage(''), 4000);
    } else {
      setErrorMessage(msg);
      setTimeout(() => setErrorMessage(''), 4000);
    }
  };

  const loadData = async () => {
    if (!user || !profile) return;
    setLoading(true);
    try {
      // 1. Fetch properties
      const { data: propsData } = await supabase.from('properties').select('*');
      setProperties(propsData || []);

      // 2. Fetch profiles
      const { data: profsData } = await supabase.from('profiles').select('*');
      setProfilesList(profsData || []);

      // 3. Fetch Bookings (enriched)
      const { data: bksData } = await supabase.from('bookings').select('*, properties(*)');
      setBookings(bksData || []);

      // 4. Fetch Payments
      const { data: pmtsData } = await supabase.from('payments').select('*');
      setPayments(pmtsData || []);

      // 5. Fetch Maintenance requests
      const { data: maintData } = await supabase.from('maintenance_requests').select('*');
      setMaintenance(maintData || []);

      // 6. Fetch Escrow Transactions
      const { data: escrowsData } = await supabase.from('escrow_transactions').select('*');
      setEscrows(escrowsData || []);

      // 7. Fetch Receipts
      const { data: recsData } = await supabase.from('receipts').select('*');
      setReceiptsList(recsData || []);

    } catch (e) {
      console.error("Dashboard query error:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && profile) {
      loadData();
    }
  }, [user, profile]);

  // Landlord captures escrow funds after check-in validation
  const handleCaptureEscrow = async (bookingId) => {
    try {
      const response = await fetch('/api/bookings/capture', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ bookingId, landlordId: user.id })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        triggerAlert("Escrow funds captured! Payment disbursed successfully.", 'success');
        
        // Add broker commission check
        const booking = bookings.find(b => b.id === bookingId);
        if (booking && booking.broker_id) {
          const profiles = JSON.parse(localStorage.getItem('rentease_profiles') || '[]');
          const idx = profiles.findIndex(p => p.id === booking.broker_id);
          if (idx !== -1) {
            profiles[idx].commission_balance = (profiles[idx].commission_balance || 0) + Number(booking.brokerage_fee || 0);
            localStorage.setItem('rentease_profiles', JSON.stringify(profiles));
          }
        }

        // Add Notification
        await supabase.from('notifications').insert({
          user_id: user.id,
          title: 'Escrow Funds Captured',
          message: `Funds for booking ID ${bookingId.slice(0,8)} have been captured and finalized.`,
          type: 'payment'
        });

        await loadData();
      } else {
        throw new Error(data.error || "Capture action failed");
      }
    } catch (err) {
      triggerAlert(err.message, 'error');
    }
  };

  // Landlord/Broker lists new property
  const handleAddProperty = async (e) => {
    e.preventDefault();
    if (!newTitle || !newPrice || !newLocality) return;

    try {
      const amenitiesArr = newAmenities.split(',').map(a => a.trim()).filter(Boolean);
      // Generate a valid format UUID to prevent constraint check violations
      const propertyId = `e${Math.random().toString().substr(2, 7)}-${Math.random().toString(36).substr(2, 4)}-4000-8000-${Math.random().toString(36).substr(2, 12)}`;
      
      const payload = {
        id: propertyId,
        title: newTitle,
        description: newDesc,
        price: Number(newPrice),
        address: `${newLocality}, ${newCity}`,
        city: newCity,
        locality: newLocality,
        property_type: newType,
        furnishing_status: newFurnish,
        bedrooms: Number(newBedrooms),
        amenities: amenitiesArr,
        image_urls: ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"],
        landlord_id: profile.role === 'landlord' ? user.id : 'd1111111-1111-1111-1111-111111111111',
        broker_id: profile.role === 'broker' ? user.id : null,
        verified: false,
        availability_date: new Date().toISOString().split('T')[0],
        lat: 12.925 + Math.random() * 0.1,
        lng: 77.593 + Math.random() * 0.1
      };

      // 1. Save to backend REST API
      const response = await fetch('/api/properties', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to save property to backend.");
      }

      const savedProperty = await response.json();

      // 2. If client is in mock mode, sync local client-side state/localStorage
      if (isSupabaseMocked) {
        const { error } = await supabase.from('properties').insert(savedProperty);
        if (error) throw error;
      }

      triggerAlert("Listing added successfully! Awaiting admin moderation verification.", 'success');
      setIsAddingListing(false);
      clearPropertyForm();
      await loadData();
    } catch (err) {
      triggerAlert(err.message, 'error');
    }
  };

  const clearPropertyForm = () => {
    setNewTitle('');
    setNewDesc('');
    setNewPrice('');
    setNewLocality('');
    setNewAmenities('');
  };

  const handleDeleteProperty = async (id) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    try {
      // 1. Delete from backend REST API
      const response = await fetch(`/api/properties/${id}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to delete property from backend.");
      }

      // 2. If client is in mock mode, sync local client-side state/localStorage
      if (isSupabaseMocked) {
        const { error } = await supabase.from('properties').delete().eq('id', id);
        if (error) throw error;
      }

      triggerAlert("Listing removed successfully.", 'success');
      await loadData();
    } catch (e) {
      triggerAlert(e.message, 'error');
    }
  };

  // Tenant maintenance submission
  const handleSubmitMaintenance = async (e) => {
    e.preventDefault();
    if (!maintTitle || !maintPropId) return;

    setIsSubmittingMaint(true);
    try {
      const { error } = await supabase.from('maintenance_requests').insert({
        property_id: maintPropId,
        tenant_id: user.id,
        title: maintTitle,
        description: maintDesc,
        status: 'pending'
      });

      if (error) throw error;
      triggerAlert("Maintenance request submitted successfully.", 'success');
      setMaintTitle('');
      setMaintDesc('');
      await loadData();
    } catch (err) {
      triggerAlert(err.message, 'error');
    } finally {
      setIsSubmittingMaint(false);
    }
  };

  // Landlord updates maintenance request status
  const handleUpdateMaintStatus = async (id, nextStatus) => {
    try {
      const { error } = await supabase
        .from('maintenance_requests')
        .update({ status: nextStatus })
        .eq('id', id);

      if (error) throw error;
      triggerAlert(`Maintenance request marked as ${nextStatus}.`, 'success');
      await loadData();
    } catch (e) {
      triggerAlert(e.message, 'error');
    }
  };

  // Admin moderation: approves properties
  const handleApproveProperty = async (id) => {
    try {
      // 1. Call backend PATCH REST API
      const response = await fetch(`/api/properties/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ verified: true })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to approve property in backend.");
      }

      // 2. Sync with client database mock if mocked
      if (isSupabaseMocked) {
        const { error } = await supabase.from('properties').update({ verified: true }).eq('id', id);
        if (error) throw error;
      }

      triggerAlert("Property verified and approved for public listings.", 'success');
      await loadData();
    } catch (e) {
      triggerAlert(e.message, 'error');
    }
  };

  // Admin moderation: verifies brokers
  const handleVerifyBroker = async (brokerId) => {
    try {
      const { error } = await supabase.from('profiles').update({ verified: true }).eq('id', brokerId);
      if (error) throw error;
      triggerAlert("Broker credentials verified successfully.", 'success');
      await loadData();
    } catch (e) {
      triggerAlert(e.message, 'error');
    }
  };

  // Admin escrow override releases/refunds escrows
  const handleAdminEscrowOverride = async (escrowId, actionType) => {
    try {
      const nextStatus = actionType === 'release' ? 'released' : 'refunded';
      const { error } = await supabase
        .from('escrow_transactions')
        .update({ status: nextStatus })
        .eq('id', escrowId);

      if (error) throw error;
      triggerAlert(`Escrow override finalized: ${actionType} completed.`, 'success');
      await loadData();
    } catch (e) {
      triggerAlert(e.message, 'error');
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'escrowed':
      case 'held':
        return <span className="px-2 py-0.5 border border-yellow-500/20 bg-yellow-500/10 text-yellow-400 rounded-sm">Funds Escrowed</span>;
      case 'completed':
      case 'released':
        return <span className="px-2 py-0.5 border border-green-500/20 bg-green-500/10 text-green-400 rounded-sm">Released</span>;
      case 'refunded':
        return <span className="px-2 py-0.5 border border-red-500/20 bg-red-500/10 text-red-500 rounded-sm">Refunded</span>;
      case 'pending':
        return <span className="px-2 py-0.5 border border-neutral-500/20 bg-neutral-500/10 text-neutral-400 rounded-sm">Awaiting Verify</span>;
      default:
        return <span className="px-2 py-0.5 border border-white/5 bg-white/5 text-white/55 rounded-sm">{status}</span>;
    }
  };

  // Filter entities according to current profile
  const tenantBookings = bookings.filter(b => b.tenant_id === user.id);
  const tenantPayments = payments.filter(p => p.payer_id === user.id);
  const tenantMaint = maintenance.filter(m => m.tenant_id === user.id);
  const tenantReceipts = receiptsList.filter(r => r.tenant_id === user.id);

  const landlordProperties = properties.filter(p => p.landlord_id === user.id);
  const landlordBookings = bookings.filter(b => landlordProperties.some(lp => lp.id === b.property_id));
  const landlordMaint = maintenance.filter(m => landlordProperties.some(lp => lp.id === m.property_id));

  const brokerProperties = properties.filter(p => p.broker_id === user.id);
  const brokerBookings = bookings.filter(b => b.broker_id === user.id);

  const totalVolume = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.platform_fee), 0);

  const filteredAdminReceipts = receiptsList.filter(rec => {
    const matchesSearch = 
      rec.receipt_number?.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
      rec.tenant_name?.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
      rec.property_name?.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
      rec.transaction_id?.toLowerCase().includes(adminSearchQuery.toLowerCase());
    
    if (adminFilterStatus === 'all') return matchesSearch;
    if (adminFilterStatus === 'escrowed') return matchesSearch && rec.escrow_status === 'held';
    if (adminFilterStatus === 'completed') return matchesSearch && (rec.escrow_status === 'released' || rec.escrow_status === 'completed');
    return matchesSearch && rec.escrow_status === adminFilterStatus;
  });

  const handleDownloadReceipt = (receipt) => {
    const filename = `receipt_${receipt.receipt_number}.txt`;
    const element = document.createElement("a");
    const file = new Blob(["Simulated Document content:\n\n" + JSON.stringify(receipt, null, 2)], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="w-full max-w-5xl mx-auto px-6 md:px-12 py-8 space-y-8 font-sans">
      
      {/* Alert panels */}
      {errorMessage && (
        <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 p-4 rounded-md flex items-center space-x-2">
          <AlertCircle size={14} />
          <span>{errorMessage}</span>
        </div>
      )}
      {successMessage && (
        <div className="text-xs text-green-400 bg-green-500/10 border border-green-500/20 p-4 rounded-md flex items-center space-x-2">
          <CheckCircle size={14} />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Profile Header banner */}
      <div className="flex justify-between items-center pb-4 border-b border-white/5">
        <div>
          <h1 className="font-outfit text-white text-2xl font-light uppercase tracking-wider flex items-center space-x-2">
            <Shield size={20} className="text-white/80" />
            <span>Workspace Operations Desk</span>
          </h1>
          <p className="text-xs text-white/40 font-light mt-1">
            Access credentials logs, analytical telemetry, and escrow captured holds.
          </p>
        </div>
        
        {/* Landlords/Brokers list adding button */}
        {activeDashboardTab === 'workspace' && (profile?.role === 'landlord' || profile?.role === 'broker') && (
          <button
            onClick={() => setIsAddingListing(true)}
            className="px-4 py-2 bg-white text-black hover:bg-white/95 text-[10px] uppercase font-semibold tracking-wider rounded-md transition-colors flex items-center space-x-1.5"
          >
            <Plus size={12} />
            <span>Create Listing</span>
          </button>
        )}
      </div>

      {/* Sub navigation tabs */}
      <div className="flex space-x-6 text-[10px] uppercase tracking-widest font-semibold text-white/40 border-b border-white/5 pb-2">
        <button
          onClick={() => setActiveDashboardTab('workspace')}
          className={`pb-2 transition-all ${
            activeDashboardTab === 'workspace' ? 'border-b-2 border-white text-white font-bold' : 'hover:text-white'
          }`}
        >
          Operations Desk
        </button>
        <button
          onClick={() => setActiveDashboardTab('profile')}
          className={`pb-2 transition-all ${
            activeDashboardTab === 'profile' ? 'border-b-2 border-white text-white font-bold' : 'hover:text-white'
          }`}
        >
          Identity Profile
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-white/30 text-xs italic">Syncing credentials and ledger records...</div>
      ) : activeDashboardTab === 'profile' ? (
        <div className="bg-[#121212] border border-white/5 p-8 rounded-lg shadow-lg space-y-6 max-w-2xl mx-auto glass-panel text-xs text-white">
          <h2 className="font-outfit text-white text-lg font-light uppercase tracking-wider border-b border-white/5 pb-3">Identity Profile Desk</h2>
          
          <form onSubmit={handleUpdateProfile} className="space-y-6">
            <div className="flex flex-col md:flex-row items-center space-y-4 md:space-y-0 md:space-x-6">
              <img
                src={profileAvatar || 'https://api.dicebear.com/7.x/initials/svg?seed=Guest'}
                alt="Profile Preview"
                className="w-20 h-20 rounded-full border border-white/10 object-cover bg-neutral-950"
              />
              <div className="space-y-1 text-center md:text-left">
                <h3 className="text-sm font-semibold text-white uppercase tracking-wider">{profile?.full_name}</h3>
                <p className="text-[10px] text-white/40 uppercase tracking-widest font-light">{profile?.role} Clearance</p>
                <div className="flex justify-center md:justify-start pt-1">
                  <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                    profile?.verified ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 animate-pulse'
                  }`}>
                    {profile?.verified ? 'Verified Safe Status' : 'Awaiting Verify Action'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4 border-t border-white/5 pt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-white/40">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    className="w-full glass-input text-white text-xs px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-white/40">Clearance Role (Read-Only)</label>
                  <input
                    type="text"
                    disabled
                    value={profile?.role || ''}
                    className="w-full bg-neutral-950/50 border border-white/5 text-white/30 text-xs px-3 py-2.5 rounded-md focus:outline-none uppercase font-mono cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] uppercase tracking-wider text-white/40">Profile Avatar Image URL</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/photo-..."
                  value={profileAvatar}
                  onChange={(e) => setProfileAvatar(e.target.value)}
                  className="w-full glass-input text-white text-xs px-3 py-2.5 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                />
              </div>

              {/* Preset Premium Avatars Picker */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase tracking-wider text-white/40 font-light">Select Preset Professional Avatar</span>
                <div className="grid grid-cols-6 gap-2">
                  {[
                    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80",
                    "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80",
                    "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80",
                    "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80",
                    "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80",
                    "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=100&q=80"
                  ].map((url, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setProfileAvatar(url)}
                      className={`relative aspect-square rounded overflow-hidden border transition-all ${
                        profileAvatar === url ? 'border-white scale-95' : 'border-white/5 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={updatingProfile || !profileName.trim()}
              className="w-full py-3 bg-white text-black hover:bg-white/95 disabled:bg-white/20 text-xs font-semibold uppercase tracking-wider rounded-md transition-colors"
            >
              {updatingProfile ? "Updating Details..." : "Update Identity Credentials"}
            </button>
          </form>
        </div>
      ) : !profile ? (
        <div className="p-12 text-center text-white/40 bg-[#121212] border border-white/5 rounded-lg space-y-4 max-w-xl mx-auto glass-panel">
          <ShieldAlert size={36} className="mx-auto text-yellow-500 animate-pulse" />
          <h3 className="font-outfit text-white text-base font-light uppercase tracking-wider">No Profile Record Found</h3>
          <p className="text-xs leading-relaxed font-light text-white/60">
            Your authenticated user account does not have a corresponding database profile record yet. 
            This usually happens if you created your account before executing the database tables and SQL triggers.
          </p>
          <div className="pt-2 flex justify-center space-x-2">
            <button 
              onClick={async () => {
                setLoading(true);
                try {
                  // Attempt to manually insert a profile in case it didn't trigger
                  const { error } = await supabase.from('profiles').insert({
                    id: user.id,
                    full_name: user.email.split('@')[0],
                    role: 'tenant',
                    verified: false
                  });
                  if (!error && fetchProfile) {
                    await fetchProfile(user.id);
                  }
                } catch (err) {
                  console.error(err);
                } finally {
                  setLoading(false);
                }
              }}
              className="px-4 py-2 bg-white text-black text-[10px] uppercase font-bold tracking-wider rounded-md"
            >
              Generate Default Profile
            </button>
            <button 
              onClick={() => window.location.reload()} 
              className="px-4 py-2 bg-white/5 border border-white/10 hover:border-white/20 text-white text-[10px] uppercase font-bold tracking-wider rounded-md"
            >
              Refresh Desk
            </button>
          </div>
        </div>
      ) : !['tenant', 'landlord', 'broker', 'admin'].includes(profile.role) ? (
        <div className="p-12 text-center text-white/40 bg-[#121212] border border-white/5 rounded-lg space-y-4 max-w-xl mx-auto glass-panel">
          <ShieldAlert size={36} className="mx-auto text-yellow-500" />
          <h3 className="font-outfit text-white text-base font-light uppercase tracking-wider">Account Clearance Required</h3>
          <p className="text-xs leading-relaxed font-light text-white/60">
            Your profile does not have an active workspace clearance role assigned. Select a role category below to initialize your operational dashboard:
          </p>
          
          <div className="grid grid-cols-2 gap-2 max-w-sm mx-auto pt-2">
            {['tenant', 'landlord', 'broker', 'admin'].map(r => (
              <button
                key={r}
                onClick={async () => {
                  setLoading(true);
                  try {
                    await supabase.from('profiles').update({ role: r }).eq('id', user.id);
                    
                    // Also update mock database if mocked
                    const localProfs = JSON.parse(localStorage.getItem('rentease_profiles') || '[]');
                    const idx = localProfs.findIndex(p => p.id === user.id);
                    if (idx !== -1) {
                      localProfs[idx].role = r;
                      localStorage.setItem('rentease_profiles', JSON.stringify(localProfs));
                    }
                    
                    if (fetchProfile) await fetchProfile(user.id);
                  } catch (err) {
                    console.error(err);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="px-3 py-2 bg-white/5 hover:bg-white text-white hover:text-black text-[10px] uppercase font-bold tracking-widest border border-white/5 rounded-md transition-colors"
              >
                Become {r}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* ==================== TENANT VIEW ==================== */}
          {profile?.role === 'tenant' && (
            <div className="space-y-8">
              
              {/* Telemetry Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Secure Renter Account</span>
                  <span className="text-white font-medium text-sm mt-2">{profile?.full_name}</span>
                  <span className="text-[10px] text-green-400 uppercase tracking-widest mt-1 font-light flex items-center"><Award size={10} className="mr-0.5" /> Tenant Verified</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Secured Holdings</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">
                    {tenantBookings.filter(b => b.status === 'escrowed').length}
                  </span>
                  <span className="text-[10px] text-yellow-500 uppercase tracking-widest mt-1 font-light">Held in Escrow</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Rents Paid Ledger</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">
                    ₹{tenantPayments.reduce((sum, p) => sum + Number(p.amount), 0).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest mt-1 font-light">Total Authorizations</span>
                </div>
              </div>

              {/* Grid: Agreements list + Maintenance requests submission */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left 7 Columns: Active Agreements */}
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Active Agreements</h2>
                  
                  {tenantBookings.length === 0 ? (
                    <div className="p-8 text-center text-white/30 border border-dashed border-white/5 rounded-lg">
                      No active bookings registered. Select a pavilion to checkout.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {tenantBookings.map((b) => (
                        <div key={b.id} className="bg-background-card border border-white/5 p-5 rounded-lg flex flex-col space-y-4 hover:border-white/10 transition-all">
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">{b.properties?.title}</h3>
                              <p className="text-[10px] text-white/40 mt-0.5">{b.properties?.address}</p>
                            </div>
                            {getStatusBadge(b.status)}
                          </div>
                          
                          <div className="flex justify-between items-center text-[10px] text-white/50 border-t border-white/5 pt-3">
                            <div>
                              <span>Rental Period</span>
                              <p className="text-white font-medium mt-0.5">{b.start_date} to {b.end_date}</p>
                            </div>
                            <div className="text-right">
                              <span>Monthly Rent</span>
                              <p className="text-white font-semibold mt-0.5">₹{b.amount.toLocaleString()}</p>
                            </div>
                          </div>

                          <div className="flex space-x-2.5 pt-1">
                            <button
                              onClick={() => setViewingLease(b)}
                              className="w-full py-2 border border-white/10 hover:border-white text-[10px] uppercase font-semibold text-white tracking-wider bg-transparent rounded-md transition-colors flex items-center justify-center space-x-1"
                            >
                              <FileText size={10} />
                              <span>View Lease Agreement</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right 5 Columns: Submit Maintenance & Maintenance Status */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-[#121212] border border-white/5 p-5 rounded-lg space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-white font-semibold">Maintenance Desk</h3>
                    
                    <form onSubmit={handleSubmitMaintenance} className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase tracking-wider text-white/40">Select Apartment</label>
                        <select
                          required
                          value={maintPropId}
                          onChange={(e) => setMaintPropId(e.target.value)}
                          className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none"
                        >
                          <option value="">Choose Apartment...</option>
                          {tenantBookings.map(b => (
                            <option key={b.property_id} value={b.property_id}>{b.properties?.title}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase tracking-wider text-white/40">Request Title</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Polishing Teak Louvers"
                          value={maintTitle}
                          onChange={(e) => setMaintTitle(e.target.value)}
                          className="w-full glass-input text-xs text-white px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                        />
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-[9px] uppercase tracking-wider text-white/40">Description</label>
                        <textarea
                          placeholder="Provide specification parameters..."
                          value={maintDesc}
                          onChange={(e) => setMaintDesc(e.target.value)}
                          rows="2"
                          className="w-full glass-input text-xs text-white px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmittingMaint}
                        className="w-full py-2 bg-white hover:bg-white/90 text-black text-[10px] uppercase font-semibold tracking-wider rounded-md transition-colors"
                      >
                        Submit Request
                      </button>
                    </form>
                  </div>

                  {/* Maintenance requests status logs */}
                  <div className="space-y-3">
                    <h4 className="text-[10px] uppercase tracking-widest text-white/40 font-light border-b border-white/5 pb-2">Active Maintenance Logs</h4>
                    {tenantMaint.length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No maintenance tickets registered.</p>
                    ) : (
                      tenantMaint.map(ticket => (
                        <div key={ticket.id} className="bg-white/2 border border-white/5 p-3.5 rounded-lg flex justify-between items-center">
                          <div>
                            <h4 className="text-white font-medium text-xs">{ticket.title}</h4>
                            <p className="text-[10px] text-white/40 mt-0.5 leading-relaxed">{ticket.description}</p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                            ticket.status === 'resolved' ? 'bg-green-500/10 border border-green-500/20 text-green-400' :
                            ticket.status === 'in_progress' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400' :
                            'bg-white/5 border border-white/5 text-white/40'
                          }`}>
                            {ticket.status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Payments & Receipts Ledger section */}
              <div className="space-y-4 border-t border-white/5 pt-8">
                <div className="flex justify-between items-end pb-2">
                  <div>
                    <h2 className="text-xs uppercase tracking-widest font-semibold text-white">Payments & Receipts Ledger</h2>
                    <p className="text-[10px] text-white/40 uppercase mt-0.5 font-light">Track escrow status and review generated tax receipts</p>
                  </div>
                </div>

                <div className="bg-[#121212] border border-white/5 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-light border-collapse">
                      <thead>
                        <tr className="border-b border-white/5 text-[9px] uppercase tracking-wider text-white/40">
                          <th className="py-3 px-4 font-semibold">Receipt Number</th>
                          <th className="py-3 px-4 font-semibold">Property Title</th>
                          <th className="py-3 px-4 font-semibold">Transaction ID</th>
                          <th className="py-3 px-4 font-semibold text-center">Escrow Status</th>
                          <th className="py-3 px-4 font-semibold text-center">Date</th>
                          <th className="py-3 px-4 font-semibold text-right">Amount Paid</th>
                          <th className="py-3 px-4 font-semibold text-right">Invoice Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-white/70">
                        {tenantReceipts.length === 0 ? (
                          <tr>
                            <td colSpan="7" className="py-8 text-center text-white/30 italic">No receipts or transaction ledger runs logged in database.</td>
                          </tr>
                        ) : (
                          tenantReceipts.map(rec => (
                            <tr key={rec.id} className="hover:bg-white/2 transition-colors">
                              <td className="py-3 px-4 font-semibold text-white">{rec.receipt_number}</td>
                              <td className="py-3 px-4 truncate max-w-[150px]">{rec.property_name}</td>
                              <td className="py-3 px-4 font-mono text-[9px] text-white/40">{rec.transaction_id}</td>
                              <td className="py-3 px-4 text-center">
                                <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                                  rec.escrow_status === 'released' ? 'bg-green-500/10 border border-green-500/20 text-green-400' :
                                  'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 animate-pulse'
                                }`}>
                                  Escrow {rec.escrow_status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-center">{new Date(rec.payment_date).toLocaleDateString()}</td>
                              <td className="py-3 px-4 text-right font-mono font-bold text-white">₹{Number(rec.total_paid).toLocaleString()}</td>
                              <td className="py-3 px-4 text-right space-x-2">
                                <button
                                  onClick={() => setSelectedDashboardReceipt(rec)}
                                  className="px-2.5 py-1 border border-white/10 hover:border-white text-[9px] uppercase font-semibold transition-colors bg-transparent text-white"
                                >
                                  Invoice
                                </button>
                                <button
                                  onClick={() => handleDownloadReceipt(rec)}
                                  className="px-2.5 py-1 border border-white/10 hover:border-white text-[9px] uppercase font-semibold transition-colors bg-transparent text-white"
                                >
                                  Download
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ==================== LANDLORD VIEW ==================== */}
          {profile?.role === 'landlord' && (
            <div className="space-y-8">
              
              {/* Telemetry Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Secure Landlord Ledger</span>
                  <span className="text-white font-medium text-sm mt-2">{profile?.full_name}</span>
                  <span className="text-[10px] text-green-400 uppercase tracking-widest mt-1 font-light flex items-center"><Award size={10} className="mr-0.5" /> Verified Landlord</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Properties Listed</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">{landlordProperties.length}</span>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest mt-1 font-light">Platform Catalog</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Active Escrow Holds</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">
                    {landlordBookings.filter(b => b.status === 'escrowed').length}
                  </span>
                  <span className="text-[10px] text-yellow-500 uppercase tracking-widest mt-1 font-light">Secured Held</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Rental Income Finalized</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">
                    ₹{landlordBookings.reduce((sum, b) => sum + (b.status === 'completed' ? Number(b.amount) : 0), 0).toLocaleString()}
                  </span>
                  <span className="text-[10px] text-green-400 uppercase tracking-widest mt-1 font-light">INR Captured</span>
                </div>
              </div>

              {/* Grid: Properties Manager + Bookings Capture */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left 7 Columns: Manage listings */}
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Manage Listings</h2>
                  
                  {landlordProperties.length === 0 ? (
                    <div className="p-8 text-center text-white/30 border border-dashed border-white/5 rounded-lg">
                      No listings registered in your catalog. Click "Create Listing" to initialize.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {landlordProperties.map((p) => (
                        <div key={p.id} className="bg-background-card border border-white/5 p-4 rounded-lg flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <img src={p.image_urls?.[0]} alt="" className="w-10 h-10 object-cover rounded border border-white/5" />
                            <div>
                              <h4 className="text-xs font-semibold text-white uppercase tracking-wider pr-2">{p.title}</h4>
                              <p className="text-[9px] text-white/40 mt-0.5">{p.address} | ₹{p.price.toLocaleString()}/mo</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-3 text-[10px] font-medium uppercase tracking-wider">
                            <span className={`px-2 py-0.5 rounded-sm ${
                              p.verified ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'
                            }`}>
                              {p.verified ? 'Approved' : 'Awaiting Verify'}
                            </span>
                            
                            <button
                              onClick={() => handleDeleteProperty(p.id)}
                              className="p-1.5 text-white/40 hover:text-red-400 hover:bg-white/5 rounded transition-all"
                              title="Delete Listing"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right 5 Columns: Booking applications & Escrow Capture hooks */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Tenant Applications</h3>
                    
                    {landlordBookings.length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No bookings recorded for your properties.</p>
                    ) : (
                      landlordBookings.map(b => (
                        <div key={b.id} className="bg-[#121212] border border-white/5 p-4 rounded-lg space-y-3.5">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-xs font-semibold text-white">{b.properties?.title}</h4>
                              <p className="text-[9px] text-white/40 mt-0.5">Julian Cole | {b.start_date}</p>
                            </div>
                            {getStatusBadge(b.status)}
                          </div>

                          <div className="flex justify-between items-baseline text-[10px]">
                            <span className="text-white/40">Secure Hold:</span>
                            <span className="text-white font-semibold">₹{b.amount.toLocaleString()}</span>
                          </div>

                          {b.status === 'escrowed' && (
                            <button
                              onClick={() => handleCaptureEscrow(b.id)}
                              className="w-full py-2 bg-white text-black hover:bg-white/95 text-[10px] uppercase font-bold tracking-wider rounded-md transition-colors flex items-center justify-center space-x-1"
                            >
                              <Sparkles size={11} />
                              <span>Verify Renter Check-In</span>
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>

                  {/* Maintenance requests panel for landlords */}
                  <div className="space-y-4 border-t border-white/5 pt-4">
                    <h3 className="text-xs uppercase tracking-widest font-semibold text-white pb-1">Resident Work Orders</h3>
                    {landlordMaint.length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No maintenance tickets reported.</p>
                    ) : (
                      landlordMaint.map(ticket => (
                        <div key={ticket.id} className="bg-[#121212] border border-white/5 p-4 rounded-lg space-y-2">
                          <div className="flex justify-between items-center">
                            <h4 className="text-xs font-semibold text-white">{ticket.title}</h4>
                            <span className={`text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded-sm border ${
                              ticket.status === 'resolved' ? 'border-green-500/20 bg-green-500/10 text-green-400' :
                              ticket.status === 'in_progress' ? 'border-yellow-500/20 bg-yellow-500/10 text-yellow-400 animate-pulse' :
                              'border-neutral-500/20 bg-neutral-500/10 text-neutral-400'
                            }`}>{ticket.status}</span>
                          </div>
                          <p className="text-[10px] text-white/50 leading-relaxed font-light">{ticket.description}</p>
                          
                          {ticket.status !== 'resolved' && (
                            <div className="flex space-x-2 pt-2 border-t border-white/5">
                              {ticket.status === 'pending' && (
                                <button
                                  onClick={() => handleUpdateMaintStatus(ticket.id, 'in_progress')}
                                  className="px-2 py-1 bg-white/5 hover:bg-white/10 text-[9px] text-white font-medium uppercase tracking-wider border border-white/10 rounded transition-colors"
                                >
                                  Begin Repair
                                </button>
                              )}
                              <button
                                onClick={() => handleUpdateMaintStatus(ticket.id, 'resolved')}
                                className="px-2.5 py-1 bg-white text-black hover:bg-white/95 text-[9px] font-semibold uppercase tracking-wider rounded transition-colors"
                              >
                                Mark Resolved
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Landlord Payouts & settlements section */}
              <div className="space-y-4 border-t border-white/5 pt-8">
                <div>
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white">Stripe Payouts & Settlements</h2>
                  <p className="text-[10px] text-white/40 uppercase mt-0.5 font-light">Disburse captured rental balances directly to your connected bank account</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {/* Left Column: available balance and request manual withdrawal */}
                  <div className="md:col-span-4 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-1.5 text-white/40">
                        <Wallet size={14} />
                        <span className="text-[10px] uppercase tracking-wider">Available Balance</span>
                      </div>
                      
                      {(() => {
                        const capturedRent = landlordBookings.reduce((sum, b) => sum + (b.status === 'completed' ? Number(b.amount) : 0), 0);
                        const withdrawn = landlordWithdrawals.reduce((sum, w) => sum + Number(w.amount), 0);
                        const baseBalance = 150000;
                        const available = baseBalance + capturedRent - withdrawn;
                        
                        const pendingEscrow = landlordBookings.filter(b => b.status === 'escrowed').reduce((sum, b) => sum + Number(b.amount), 0);

                        return (
                          <>
                            <div className="text-2xl font-bold font-outfit text-white">₹{available.toLocaleString()}</div>
                            <div className="text-[10px] text-white/40 leading-relaxed uppercase tracking-wider font-light">
                              Pending Escrow: <span className="text-yellow-500 font-semibold font-mono">₹{pendingEscrow.toLocaleString()}</span>
                            </div>
                            
                            <form onSubmit={(e) => handleLandlordWithdraw(e, available)} className="space-y-2 pt-2 border-t border-white/5">
                              <label className="text-[9px] uppercase tracking-wider text-white/40">Withdrawal Amount (₹)</label>
                              <div className="flex space-x-2">
                                <input
                                  type="number"
                                  placeholder="e.g. 25000"
                                  required
                                  value={landlordWithdrawAmount}
                                  onChange={(e) => setLandlordWithdrawAmount(e.target.value)}
                                  className="w-full bg-neutral-950 text-white text-xs px-2.5 py-1.5 border border-white/5 rounded focus:outline-none font-mono"
                                />
                                <button
                                  type="submit"
                                  disabled={landlordWithdrawing || available <= 0}
                                  className="px-3 py-1.5 bg-white text-black hover:bg-white/95 disabled:bg-white/20 text-[10px] uppercase font-bold tracking-widest rounded transition-colors flex-shrink-0"
                                >
                                  {landlordWithdrawing ? "Sending..." : "Payout"}
                                </button>
                              </div>
                            </form>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Right Column: stripe details and payout history */}
                  <div className="md:col-span-8 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <div>
                        <div className="text-white font-medium text-xs">Stripe Connect: acct_1S2gLdRentEase</div>
                        <p className="text-[9px] text-green-400 mt-0.5 uppercase tracking-wider font-semibold">Active Express Integration</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-white/40 uppercase">Linked Settlement Bank</span>
                        <p className="text-white text-xs font-semibold mt-0.5">HDFC Bank (•••• 9874)</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[9px] uppercase tracking-widest text-white/40 font-semibold">Settlement Transfer History</h4>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px] font-light">
                          <thead>
                            <tr className="text-[9px] text-white/30 uppercase border-b border-white/5">
                              <th className="pb-2">Transfer ID</th>
                              <th className="pb-2">Destination</th>
                              <th className="pb-2">Date</th>
                              <th className="pb-2 text-right">Amount</th>
                              <th className="pb-2 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 text-white/70">
                            {landlordWithdrawals.length === 0 ? (
                              <tr>
                                <td colSpan="5" className="py-4 text-center text-white/30 italic">No historical payouts processed.</td>
                              </tr>
                            ) : (
                              landlordWithdrawals.map(w => (
                                <tr key={w.id} className="hover:bg-white/2 transition-colors">
                                  <td className="py-2 font-mono text-white/80">{w.id}</td>
                                  <td className="py-2">{w.bank}</td>
                                  <td className="py-2">{new Date(w.date).toLocaleDateString()}</td>
                                  <td className="py-2 text-right font-mono font-bold text-white">₹{w.amount.toLocaleString()}</td>
                                  <td className="py-2 text-right text-green-400 font-semibold uppercase tracking-widest text-[9px]">{w.status}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ==================== BROKER VIEW ==================== */}
          {profile?.role === 'broker' && (
            <div className="space-y-8">
              
              {/* Telemetry Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Secure Broker Ledger</span>
                  <span className="text-white font-medium text-sm mt-2">{profile?.full_name}</span>
                  <span className={`text-[10px] uppercase tracking-widest mt-1 font-light flex items-center ${
                    profile.verified ? 'text-green-400' : 'text-yellow-400'
                  }`}><Award size={10} className="mr-0.5" /> {profile.verified ? 'Verified Broker' : 'Awaiting verification'}</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Managed Listings</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">{brokerProperties.length}</span>
                  <span className="text-[10px] text-white/40 uppercase tracking-widest mt-1 font-light">Assigned Properties</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Active Leads</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">{brokerBookings.length}</span>
                  <span className="text-[10px] text-yellow-500 uppercase tracking-widest mt-1 font-light">Lead Transactions</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Commission Balance</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">₹{(profile.commission_balance || 0).toLocaleString()}</span>
                  <span className="text-[10px] text-green-400 uppercase tracking-widest mt-1 font-light">Ready to Pay</span>
                </div>
              </div>

              {/* Grid: Broker Listings + Leads Tracker */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left 7 Columns: Manage Broker properties */}
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">My Broker Listings</h2>
                  {brokerProperties.length === 0 ? (
                    <div className="p-8 text-center text-white/30 border border-dashed border-white/5 rounded-lg">
                      No listings specifically managed by your profile catalog. Click "Create Listing" to initialize one.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {brokerProperties.map((p) => (
                        <div key={p.id} className="bg-background-card border border-white/5 p-4 rounded-lg flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <img src={p.image_urls?.[0]} alt="" className="w-10 h-10 object-cover rounded border border-white/5" />
                            <div>
                              <h4 className="text-xs font-semibold text-white uppercase tracking-wider pr-2">{p.title}</h4>
                              <p className="text-[9px] text-white/40 mt-0.5">{p.address} | ₹{p.price.toLocaleString()}/mo</p>
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2 text-[10px] font-medium uppercase tracking-wider">
                            {getStatusBadge(p.verified ? 'completed' : 'pending')}
                            <button
                              onClick={() => handleDeleteProperty(p.id)}
                              className="p-1 text-white/40 hover:text-red-400 rounded transition"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right 5 Columns: Lead Transactions Tracker */}
                <div className="lg:col-span-5 space-y-4">
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Managed Leads Ledger</h2>
                  {brokerBookings.length === 0 ? (
                    <p className="text-[10px] text-white/30 italic">No bookings or active broker contracts registered.</p>
                  ) : (
                    brokerBookings.map(b => (
                      <div key={b.id} className="bg-[#121212] border border-white/5 p-4 rounded-lg space-y-3 shadow">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="text-xs font-semibold text-white">{b.properties?.title}</h4>
                            <p className="text-[9px] text-white/40 mt-0.5">Julian Cole | Status: {b.status}</p>
                          </div>
                          {getStatusBadge(b.status)}
                        </div>
                        <div className="flex justify-between items-baseline border-t border-white/5 pt-2 text-[10px]">
                          <span className="text-white/40">Brokerage Commission:</span>
                          <span className="text-green-400 font-semibold">₹{b.brokerage_fee?.toLocaleString() || 0}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

              </div>

              {/* Broker Payouts & Commission Settlements */}
              <div className="space-y-4 border-t border-white/5 pt-8">
                <div>
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white">Stripe Connected commission payouts</h2>
                  <p className="text-[10px] text-white/40 uppercase mt-0.5 font-light">Disburse earned broker commissions to your linked bank account</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
                  {/* Left Column: Commission balance and request manual withdrawal */}
                  <div className="md:col-span-4 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-1.5 text-white/40">
                        <Wallet size={14} />
                        <span className="text-[10px] uppercase tracking-wider">Accrued Commissions</span>
                      </div>
                      
                      {(() => {
                        const earnedComm = brokerBookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + Number(b.brokerage_fee || 0), 0);
                        const withdrawn = brokerWithdrawals.reduce((sum, w) => sum + Number(w.amount), 0);
                        const baseBalance = 50000;
                        const available = baseBalance + earnedComm - withdrawn;
                        
                        const pendingEscrow = brokerBookings.filter(b => b.status === 'escrowed').reduce((sum, b) => sum + Number(b.brokerage_fee || 0), 0);

                        return (
                          <>
                            <div className="text-2xl font-bold font-outfit text-white">₹{available.toLocaleString()}</div>
                            <div className="text-[10px] text-white/40 leading-relaxed uppercase tracking-wider font-light">
                              Awaiting Release: <span className="text-yellow-500 font-semibold font-mono">₹{pendingEscrow.toLocaleString()}</span>
                            </div>
                            
                            <form onSubmit={(e) => handleBrokerWithdraw(e, available)} className="space-y-2 pt-2 border-t border-white/5">
                              <label className="text-[9px] uppercase tracking-wider text-white/40">Withdraw Commission (₹)</label>
                              <div className="flex space-x-2">
                                <input
                                  type="number"
                                  placeholder="e.g. 10000"
                                  required
                                  value={brokerWithdrawAmount}
                                  onChange={(e) => setBrokerWithdrawAmount(e.target.value)}
                                  className="w-full bg-neutral-950 text-white text-xs px-2.5 py-1.5 border border-white/5 rounded focus:outline-none font-mono"
                                />
                                <button
                                  type="submit"
                                  disabled={brokerWithdrawing || available <= 0}
                                  className="px-3 py-1.5 bg-white text-black hover:bg-white/95 disabled:bg-white/20 text-[10px] uppercase font-bold tracking-widest rounded transition-colors flex-shrink-0"
                                >
                                  {brokerWithdrawing ? "Sending..." : "Payout"}
                                </button>
                              </div>
                            </form>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Right Column: Stripe Connect & Transfer history */}
                  <div className="md:col-span-8 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                    <div className="flex justify-between items-center border-b border-white/5 pb-3">
                      <div>
                        <div className="text-white font-medium text-xs">Stripe Connect: acct_1S2gBrBrokerConnect</div>
                        <p className="text-[9px] text-green-400 mt-0.5 uppercase tracking-wider font-semibold">Active Express Integration</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-white/40 uppercase">Linked Settlement Bank</span>
                        <p className="text-white text-xs font-semibold mt-0.5">HDFC Bank (•••• 4321)</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-[9px] uppercase tracking-widest text-white/40 font-semibold">Commission Payout Transfer History</h4>
                      
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[11px] font-light">
                          <thead>
                            <tr className="text-[9px] text-white/30 uppercase border-b border-white/5">
                              <th className="pb-2">Transfer ID</th>
                              <th className="pb-2">Destination</th>
                              <th className="pb-2">Date</th>
                              <th className="pb-2 text-right">Amount</th>
                              <th className="pb-2 text-right">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5 text-white/70">
                            {brokerWithdrawals.length === 0 ? (
                              <tr>
                                <td colSpan="5" className="py-4 text-center text-white/30 italic">No historical payouts processed.</td>
                              </tr>
                            ) : (
                              brokerWithdrawals.map(w => (
                                <tr key={w.id} className="hover:bg-white/2 transition-colors">
                                  <td className="py-2 font-mono text-white/80">{w.id}</td>
                                  <td className="py-2">{w.bank}</td>
                                  <td className="py-2">{new Date(w.date).toLocaleDateString()}</td>
                                  <td className="py-2 text-right font-mono font-bold text-white">₹{w.amount.toLocaleString()}</td>
                                  <td className="py-2 text-right text-green-400 font-semibold uppercase tracking-widest text-[9px]">{w.status}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* ==================== ADMIN VIEW ==================== */}
          {profile?.role === 'admin' && (
            <div className="space-y-8">
              
              {/* Telemetry Stats */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Platform Admin Clearance</span>
                  <span className="text-white font-medium text-sm mt-2">{profile?.full_name}</span>
                  <span className="text-green-400 text-[10px] uppercase tracking-widest mt-1 font-light flex items-center"><Shield size={10} className="mr-0.5" /> Full Root Access</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Moderated Properties Queue</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">
                    {properties.filter(p => !p.verified).length}
                  </span>
                  <span className="text-[10px] text-yellow-500 uppercase tracking-widest mt-1 font-light">Unverified Listings</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Platform Net Volume</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">₹{totalVolume.toLocaleString()}</span>
                  <span className="text-[10px] text-green-400 uppercase tracking-widest mt-1 font-light">Total Authorized Payments</span>
                </div>
                <div className="bg-[#121212] border border-white/5 p-5 rounded-lg flex flex-col justify-between shadow-sm">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">Platform Net Fee Revenue</span>
                  <span className="text-white font-outfit font-bold text-2xl mt-2">₹{totalRevenue.toLocaleString()}</span>
                  <span className="text-[10px] text-green-400 uppercase tracking-widest mt-1 font-light">Gross Commissions</span>
                </div>
              </div>

              {/* Grid: Moderation Queues & Escrow Override Logs */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* Left 7 Columns: Moderation (Properties + Broker verification) */}
                <div className="lg:col-span-7 space-y-6">
                  
                  {/* Listing moderation */}
                  <div className="space-y-4">
                    <h2 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Properties Moderation Queue</h2>
                    {properties.filter(p => !p.verified).length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No listings awaiting moderation verification.</p>
                    ) : (
                      properties.filter(p => !p.verified).map(p => (
                        <div key={p.id} className="bg-background-card border border-white/5 p-4 rounded-lg flex justify-between items-center">
                          <div className="flex items-center space-x-3 min-w-0">
                            <img src={p.image_urls?.[0]} alt="" className="w-10 h-10 object-cover rounded border border-white/5 flex-shrink-0" />
                            <div className="min-w-0">
                              <h4 className="text-xs font-semibold text-white uppercase tracking-wider truncate pr-2">{p.title}</h4>
                              <p className="text-[9px] text-white/40 mt-0.5 truncate">{p.address} | ₹{p.price.toLocaleString()}/mo</p>
                            </div>
                          </div>
                          
                          <button
                            onClick={() => handleApproveProperty(p.id)}
                            className="px-3 py-1.5 bg-white text-black hover:bg-white/90 text-[9px] uppercase font-bold tracking-wider rounded-md transition-colors flex-shrink-0"
                          >
                            Approve Listing
                          </button>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Broker Moderation */}
                  <div className="space-y-4 border-t border-white/5 pt-4">
                    <h2 className="text-xs uppercase tracking-widest font-semibold text-white pb-2">Broker Credentials Verification Queue</h2>
                    {profilesList.filter(p => p.role === 'broker' && !p.verified).length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No brokers awaiting credentials verification.</p>
                    ) : (
                      profilesList.filter(p => p.role === 'broker' && !p.verified).map(broker => (
                        <div key={broker.id} className="bg-background-card border border-white/5 p-4 rounded-lg flex justify-between items-center">
                          <div className="flex items-center space-x-3">
                            <img src={broker.avatar_url} alt="" className="w-8 h-8 rounded-full border border-white/10" />
                            <div>
                              <h4 className="text-xs font-semibold text-white">{broker.full_name}</h4>
                              <p className="text-[9px] text-white/40 mt-0.5">Ident Key: {broker.id.slice(0,8)}</p>
                            </div>
                          </div>
                          
                          <button
                            onClick={() => handleVerifyBroker(broker.id)}
                            className="px-3 py-1.5 bg-white text-black hover:bg-white/90 text-[9px] uppercase font-bold tracking-wider rounded-md transition-colors"
                          >
                            Verify Broker
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right 5 Columns: Escrow Override & Audit Logs */}
                <div className="lg:col-span-5 space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase tracking-widest font-semibold text-white border-b border-white/5 pb-2">Escrow Override Ledger</h3>
                    
                    {escrows.length === 0 ? (
                      <p className="text-[10px] text-white/30 italic">No active escrow transactions held.</p>
                    ) : (
                      escrows.map(esc => (
                        <div key={esc.id} className="bg-[#121212] border border-white/5 p-4 rounded-lg space-y-3.5 shadow">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-xs font-semibold text-white">Escrow ID: {esc.id.slice(0,10)}</h4>
                              <p className="text-[9px] text-white/40 mt-0.5">Booking Link: {esc.booking_id.slice(0,8)}</p>
                            </div>
                            {getStatusBadge(esc.status)}
                          </div>

                          <div className="flex justify-between items-baseline text-[10px]">
                            <span className="text-white/40">Holds Value:</span>
                            <span className="text-white font-semibold">₹{esc.amount.toLocaleString()}</span>
                          </div>

                          {esc.status === 'held' && (
                            <div className="flex space-x-2 pt-2 border-t border-white/5">
                              <button
                                onClick={() => handleAdminEscrowOverride(esc.id, 'refund')}
                                className="flex-grow py-1 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 text-[9px] uppercase font-bold tracking-wider rounded transition-colors"
                              >
                                Dispute Refund
                              </button>
                              
                              <button
                                onClick={() => handleAdminEscrowOverride(esc.id, 'release')}
                                className="flex-grow py-1 bg-white text-black hover:bg-white/90 text-[9px] uppercase font-bold tracking-wider rounded transition-colors"
                              >
                                Force Release
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Admin Payments Ledger Audit Desk */}
                <div className="space-y-4 border-t border-white/5 pt-8 lg:col-span-12">
                  <div className="flex justify-between items-end pb-2">
                    <div>
                      <h3 className="text-xs uppercase tracking-widest font-semibold text-white">Payments & Receipts Ledger Audit</h3>
                      <p className="text-[10px] text-white/40 uppercase mt-0.5 font-light">Trace system checkout holds and client card receipts</p>
                    </div>
                  </div>

                  <div className="flex space-x-3 mb-4">
                    <input
                      type="text"
                      placeholder="Search transactions (Tenant, ID, Ref)..."
                      value={adminSearchQuery}
                      onChange={(e) => setAdminSearchQuery(e.target.value)}
                      className="flex-grow glass-input text-xs text-white px-3 py-2 rounded-md bg-neutral-950 border border-white/5"
                    />
                    <select
                      value={adminFilterStatus}
                      onChange={(e) => setAdminFilterStatus(e.target.value)}
                      className="bg-neutral-950 text-white text-xs px-3 py-2 border border-white/5 rounded-md focus:outline-none"
                    >
                      <option value="all">All Statuses</option>
                      <option value="held">Escrow Held</option>
                      <option value="released">Escrow Released</option>
                      <option value="failed">Failed Checkouts</option>
                      <option value="pending">Awaiting Verify</option>
                    </select>
                  </div>

                  <div className="bg-[#121212] border border-white/5 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-light border-collapse">
                        <thead>
                          <tr className="border-b border-white/5 text-[9px] uppercase tracking-wider text-white/40">
                            <th className="py-3 px-4 font-semibold">Receipt Number</th>
                            <th className="py-3 px-4 font-semibold">Payer Tenant</th>
                            <th className="py-3 px-4 font-semibold">Property Title</th>
                            <th className="py-3 px-4 font-semibold">Transaction ID</th>
                            <th className="py-3 px-4 font-semibold text-center">Escrow Status</th>
                            <th className="py-3 px-4 font-semibold text-center">Payment Date</th>
                            <th className="py-3 px-4 font-semibold text-right">Amount Charged</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-white/70">
                          {filteredAdminReceipts.length === 0 ? (
                            <tr>
                              <td colSpan="7" className="py-8 text-center text-white/30 italic">No receipts match search query filters.</td>
                            </tr>
                          ) : (
                            filteredAdminReceipts.map(rec => (
                              <tr key={rec.id} className="hover:bg-white/2 transition-colors">
                                <td className="py-3 px-4 font-semibold text-white">{rec.receipt_number}</td>
                                <td className="py-3 px-4 font-medium text-white">{rec.tenant_name}</td>
                                <td className="py-3 px-4 truncate max-w-[150px]">{rec.property_name}</td>
                                <td className="py-3 px-4 font-mono text-[9px] text-white/40">{rec.transaction_id}</td>
                                <td className="py-3 px-4 text-center">
                                  <span className={`px-2 py-0.5 rounded-sm text-[8px] uppercase tracking-widest ${
                                    rec.escrow_status === 'released' ? 'bg-green-500/10 border border-green-500/20 text-green-400' :
                                    rec.escrow_status === 'held' ? 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 animate-pulse' :
                                    'bg-white/5 border border-white/5 text-white/40'
                                  }`}>
                                    {rec.escrow_status}
                                  </span>
                                </td>
                                <td className="py-3 px-4 text-center">{new Date(rec.payment_date).toLocaleDateString()}</td>
                                <td className="py-3 px-4 text-right font-mono font-bold text-white">₹{Number(rec.total_paid).toLocaleString()}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

              </div>

              {/* Admin Platform Supervisor Control Desk */}
              <div className="space-y-6 border-t border-white/5 pt-8">
                <div>
                  <h2 className="text-xs uppercase tracking-widest font-semibold text-white">Platform Supervisor Control Desk</h2>
                  <p className="text-[10px] text-white/40 uppercase mt-0.5 font-light">Supervise standard prices, profit splits, user verification parameters, and roles clearances</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left Column (5 span): Profit Share Splits Controller */}
                  <div className="lg:col-span-5 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-white font-semibold flex items-center space-x-1">
                      <Percent size={14} />
                      <span>Gross Profit Share splits</span>
                    </h3>

                    {/* Progress visual split */}
                    <div className="space-y-2">
                      <div className="h-4 w-full rounded overflow-hidden flex text-[8px] font-bold text-black uppercase tracking-wider">
                        <div style={{ width: `${platformSplit}%` }} className="bg-amber-400 flex items-center justify-center truncate">{platformSplit}%</div>
                        <div style={{ width: `${landlordSplit}%` }} className="bg-white flex items-center justify-center truncate">{landlordSplit}%</div>
                        <div style={{ width: `${brokerSplit}%` }} className="bg-[#444] text-white flex items-center justify-center truncate">{brokerSplit}%</div>
                      </div>
                      <div className="flex justify-between text-[8px] uppercase tracking-wider font-light text-white/40">
                        <span className="flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-amber-400 mr-1"></span>Platform</span>
                        <span className="flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-white mr-1"></span>Landlord</span>
                        <span className="flex items-center"><span className="w-1.5 h-1.5 rounded-full bg-[#444] mr-1"></span>Broker</span>
                      </div>
                    </div>

                    <form onSubmit={handleSaveSplits} className="space-y-3.5 pt-2 border-t border-white/5">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase tracking-wider text-white/40">Platform %</label>
                          <input
                            type="number"
                            required
                            min="0"
                            max="100"
                            value={platformSplit}
                            onChange={(e) => setPlatformSplit(Number(e.target.value))}
                            className="w-full bg-neutral-950 text-white text-xs px-2 py-1.5 border border-white/5 rounded focus:outline-none font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase tracking-wider text-white/40">Landlord %</label>
                          <input
                            type="number"
                            required
                            min="0"
                            max="100"
                            value={landlordSplit}
                            onChange={(e) => setLandlordSplit(Number(e.target.value))}
                            className="w-full bg-neutral-950 text-white text-xs px-2 py-1.5 border border-white/5 rounded focus:outline-none font-mono"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase tracking-wider text-white/40">Broker %</label>
                          <input
                            type="number"
                            required
                            min="0"
                            max="100"
                            value={brokerSplit}
                            onChange={(e) => setBrokerSplit(Number(e.target.value))}
                            className="w-full bg-neutral-950 text-white text-xs px-2 py-1.5 border border-white/5 rounded focus:outline-none font-mono"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={adminSavingSplits}
                        className="w-full py-2 bg-white text-black hover:bg-white/95 text-[10px] uppercase font-bold tracking-widest rounded transition-colors"
                      >
                        {adminSavingSplits ? "Saving..." : "Save Splits configuration"}
                      </button>
                    </form>
                  </div>

                  {/* Right Column (7 span): User Accounts and Verification moderation */}
                  <div className="lg:col-span-7 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-white font-semibold flex items-center space-x-1">
                      <Users size={14} />
                      <span>User Accounts Clearance manager</span>
                    </h3>

                    <div className="overflow-x-auto max-h-[220px]">
                      <table className="w-full text-left text-[11px] font-light border-collapse">
                        <thead>
                          <tr className="text-[8px] text-white/30 uppercase border-b border-white/5">
                            <th className="pb-2">User details</th>
                            <th className="pb-2">Role Clearance</th>
                            <th className="pb-2 text-center">Verify Status</th>
                            <th className="pb-2 text-right">Verification action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-white/70">
                          {profilesList.length === 0 ? (
                            <tr>
                              <td colSpan="4" className="py-4 text-center text-white/30 italic">No user accounts found.</td>
                            </tr>
                          ) : (
                            profilesList.map(u => (
                              <tr key={u.id} className="hover:bg-white/2 transition-colors">
                                <td className="py-2.5">
                                  <div className="flex items-center space-x-2">
                                    <img src={u.avatar_url || 'https://api.dicebear.com/7.x/initials/svg?seed=Guest'} alt="" className="w-6 h-6 rounded-full border border-white/10" />
                                    <div>
                                      <p className="font-semibold text-white truncate max-w-[100px]">{u.full_name}</p>
                                      <p className="text-[7px] text-white/30 font-mono font-light lowercase truncate max-w-[100px]">{u.id.slice(0,12)}...</p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-2.5">
                                  <select
                                    value={u.role}
                                    onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                                    className="bg-neutral-950 text-white text-[10px] px-1 py-0.5 border border-white/10 rounded focus:outline-none uppercase font-mono"
                                  >
                                    <option value="tenant">Tenant</option>
                                    <option value="landlord">Landlord</option>
                                    <option value="broker">Broker</option>
                                    <option value="admin">Admin</option>
                                  </select>
                                </td>
                                <td className="py-2.5 text-center">
                                  <span className={`px-1.5 py-0.5 rounded-sm text-[7px] uppercase font-bold tracking-widest ${
                                    u.verified ? 'bg-green-500/10 border border-green-500/20 text-green-400' : 'bg-yellow-500/10 border border-yellow-500/20 text-yellow-400'
                                  }`}>
                                    {u.verified ? 'Verified' : 'Unverified'}
                                  </span>
                                </td>
                                <td className="py-2.5 text-right">
                                  <button
                                    onClick={() => handleToggleUserVerify(u.id, u.verified)}
                                    className="px-2 py-0.5 border border-white/10 hover:border-white text-[8px] uppercase font-bold tracking-wider rounded transition-colors"
                                  >
                                    {u.verified ? 'Revoke' : 'Verify'}
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Bottom Column (12 span): Property Price Overrides Console */}
                  <div className="lg:col-span-12 bg-[#121212] border border-white/5 p-6 rounded-lg space-y-4">
                    <h3 className="text-xs uppercase tracking-widest text-white font-semibold flex items-center space-x-1">
                      <Settings size={14} />
                      <span>Property listings Price overrides Console</span>
                    </h3>

                    <div className="overflow-x-auto max-h-[300px]">
                      <table className="w-full text-left text-[11px] font-light border-collapse">
                        <thead>
                          <tr className="text-[9px] text-white/30 uppercase border-b border-white/5">
                            <th className="pb-2">Property listing details</th>
                            <th className="pb-2">City</th>
                            <th className="pb-2">Landlord ID</th>
                            <th className="pb-2 text-right">Current Price</th>
                            <th className="pb-2 text-right">Inline override input</th>
                            <th className="pb-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-white/70">
                          {properties.length === 0 ? (
                            <tr>
                              <td colSpan="6" className="py-4 text-center text-white/30 italic">No property listings found.</td>
                            </tr>
                          ) : (
                            properties.map(p => {
                              const isEditing = priceEditingPropertyId === p.id;

                              return (
                                <tr key={p.id} className="hover:bg-white/2 transition-colors">
                                  <td className="py-3">
                                    <div className="flex items-center space-x-3">
                                      <img src={p.image_urls?.[0]} alt="" className="w-8 h-8 object-cover rounded border border-white/5" />
                                      <div>
                                        <p className="font-semibold text-white truncate max-w-[200px]">{p.title}</p>
                                        <p className="text-[8px] text-white/40 truncate max-w-[200px]">{p.address}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3">{p.city}</td>
                                  <td className="py-3 font-mono text-[9px] text-white/30">{p.landlord_id.slice(0,10)}...</td>
                                  <td className="py-3 text-right font-mono font-bold text-white">₹{Number(p.price).toLocaleString()}</td>
                                  <td className="py-3 text-right">
                                    {isEditing ? (
                                      <input
                                        type="number"
                                        value={tempPriceValue}
                                        onChange={(e) => setTempPriceValue(e.target.value)}
                                        className="bg-neutral-950 text-white text-xs px-2 py-1 border border-white/10 rounded focus:outline-none font-mono text-right w-24"
                                      />
                                    ) : (
                                      <span className="text-white/30 italic">Not editing</span>
                                    )}
                                  </td>
                                  <td className="py-3 text-right">
                                    {isEditing ? (
                                      <div className="flex space-x-2 justify-end">
                                        <button
                                          onClick={() => handleSavePriceOverride(p.id, tempPriceValue)}
                                          disabled={savingPriceOverride}
                                          className="p-1 text-green-400 hover:text-green-300 transition-colors"
                                          title="Save Price"
                                        >
                                          <Check size={14} />
                                        </button>
                                        <button
                                          onClick={() => setPriceEditingPropertyId(null)}
                                          className="p-1 text-red-400 hover:text-red-300 transition-colors"
                                          title="Cancel"
                                        >
                                          <X size={14} />
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => {
                                          setPriceEditingPropertyId(p.id);
                                          setTempPriceValue(p.price.toString());
                                        }}
                                        className="px-2.5 py-1 border border-white/10 hover:border-white text-[9px] uppercase font-bold tracking-wider rounded transition-colors"
                                      >
                                        Override Price
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}
        </>
      )}

      {/* ==================== MODALS & OVERLAYS ==================== */}

      {/* 1. Add Listing Modal */}
      <AnimatePresence>
        {isAddingListing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddingListing(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              className="relative w-full max-w-lg bg-background-card border border-white/10 rounded-lg p-6 overflow-hidden z-10 space-y-6 text-xs text-white"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div>
                  <h3 className="font-outfit text-white font-medium text-lg uppercase tracking-wider">Initialize Property Listing</h3>
                  <p className="text-[10px] text-white/40">Register new flagship specifications in database</p>
                </div>
                <button
                  onClick={() => setIsAddingListing(false)}
                  className="p-1 text-white/50 hover:text-white rounded-full hover:bg-white/5 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleAddProperty} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">Property Title</label>
                    <input
                      type="text"
                      required
                      placeholder="The Obsidian Pavilion"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      className="w-full glass-input text-white text-xs px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">Monthly Price (₹)</label>
                    <input
                      type="number"
                      required
                      placeholder="120000"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="w-full glass-input text-white text-xs px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">City Region</label>
                    <select
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none"
                    >
                      {['Bangalore', 'Mumbai', 'Delhi', 'Pune', 'Hyderabad', 'Chennai'].map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">Locality Neighborhood</label>
                    <input
                      type="text"
                      required
                      placeholder="Jayanagar Block 4"
                      value={newLocality}
                      onChange={(e) => setNewLocality(e.target.value)}
                      className="w-full glass-input text-white text-xs px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">Design Type</label>
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md"
                    >
                      <option value="apartment">Apartment</option>
                      <option value="villa">Villa</option>
                      <option value="loft">Loft</option>
                      <option value="penthouse">Penthouse</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">Furnishing</label>
                    <select
                      value={newFurnish}
                      onChange={(e) => setNewFurnish(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md"
                    >
                      <option value="furnished">Furnished</option>
                      <option value="semi-furnished">Semi-Furnished</option>
                      <option value="unfurnished">Unfurnished</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-wider text-white/40">Bedrooms</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={newBedrooms}
                      onChange={(e) => setNewBedrooms(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-3 py-2 border border-white/5 rounded-md"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-white/40">Amenities (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="Private Pool, Modular Kitchen, Gym, Teak Louvers"
                    value={newAmenities}
                    onChange={(e) => setNewAmenities(e.target.value)}
                    className="w-full glass-input text-white text-xs px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] uppercase tracking-wider text-white/40">Description Overview</label>
                  <textarea
                    rows="3"
                    required
                    placeholder="Detailed narrative describing architecture structures..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full glass-input text-white text-xs px-3 py-2 rounded-md focus:outline-none bg-neutral-950 border border-white/5"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-white text-black hover:bg-white/90 text-xs uppercase tracking-wider font-semibold rounded-md transition-colors"
                >
                  Create Listing Document
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 2. View Lease Agreement modal */}
      <AnimatePresence>
        {viewingLease && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingLease(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              className="relative w-full max-w-2xl bg-neutral-900 border border-white/10 rounded-lg p-8 overflow-hidden z-10 space-y-6 text-xs text-white/70 leading-relaxed font-light"
            >
              <div className="flex justify-between items-center border-b border-white/5 pb-4">
                <div>
                  <h3 className="font-outfit text-white font-medium text-lg uppercase tracking-wider">Lease Verification Agreement</h3>
                  <p className="text-[9px] text-white/40">Platform ID: {viewingLease.id.slice(0,12)}</p>
                </div>
                <button
                  onClick={() => setViewingLease(null)}
                  className="p-1 text-white/50 hover:text-white rounded-full hover:bg-white/5 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Lease Document Text */}
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 bg-neutral-950/40 p-5 border border-white/5 rounded-md font-mono text-[10px] leading-relaxed">
                <p className="text-center font-bold text-white text-xs uppercase mb-4">Residential Tenancy Agreement</p>
                
                <p>This agreement is entered into on this day by and between the Landlord (<span className="text-white font-semibold">Adrian Vance / Elena Rostova</span>) and the Tenant (<span className="text-white font-semibold">{profile?.full_name}</span>).</p>
                
                <p>1. **Property Address**: The Landlord agrees to lease the residential premises located at <span className="text-white">{viewingLease.properties?.title} — {viewingLease.properties?.address}</span>.</p>
                
                <p>2. **Term**: The tenancy lease shall start on <span className="text-white font-semibold">{viewingLease.start_date}</span> and terminate on <span className="text-white font-semibold">{viewingLease.end_date}</span>.</p>
                
                <p>3. **Rent & Escrow Payments**: Monthly base rent is set to <span className="text-white">₹{viewingLease.properties?.price.toLocaleString()}</span>. Renter authorizes a secure platform hold amount of <span className="text-white">₹{viewingLease.amount.toLocaleString()}</span> held in secure RentEase Escrow Accounts.</p>
                
                <p>4. **Escrow Hold & Capture**: Tenant acknowledges that the security deposit and rent are held under escrow rules. Capture and release of the security deposit will be processed on landlord verify actions during renter check-in.</p>
                
                <p className="border-t border-white/5 pt-4 text-[9px] uppercase tracking-wider text-green-400 font-sans flex items-center space-x-1.5 font-semibold">
                  <CheckCircle size={12} />
                  <span>Platform E-Sign Status: Completed & Authenticated</span>
                </p>
              </div>

              <div className="flex justify-end pt-2 border-t border-white/5">
                <button
                  onClick={() => setViewingLease(null)}
                  className="px-5 py-2.5 bg-white text-black hover:bg-white/90 text-[10px] uppercase font-semibold tracking-wider transition-colors"
                >
                  Close Agreement Viewer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 3. View Receipt & Invoice modal */}
      <AnimatePresence>
        {selectedDashboardReceipt && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDashboardReceipt(null)}
              className="absolute inset-0 bg-black/85 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
              className="relative w-full max-w-2xl bg-[#121212] border border-white/10 rounded-lg p-8 overflow-hidden z-10 space-y-6 text-xs text-white"
            >
              <button
                onClick={() => setSelectedDashboardReceipt(null)}
                className="absolute top-6 right-6 p-1 text-white/40 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>

              <div className="flex justify-between items-start border-b border-white/5 pb-4 text-white">
                <div>
                  <div className="font-outfit text-white tracking-widest text-lg font-light">
                    <span className="font-semibold text-white">Rent</span>Ease
                  </div>
                  <p className="text-[8px] text-white/30 uppercase mt-0.5">Tax receipt and escrow holdings confirmation</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-white/40 uppercase">Receipt Reference</span>
                  <p className="font-mono text-white text-xs mt-0.5">{selectedDashboardReceipt.receipt_number}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-[9px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
                <div>
                  <span>Payer Tenant</span>
                  <p className="text-white font-medium mt-1">{selectedDashboardReceipt.tenant_name}</p>
                  <p className="text-white/40 font-mono text-[9px] lowercase mt-0.5">{user?.email}</p>
                </div>
                <div className="text-right">
                  <span>Merchant Location</span>
                  <p className="text-white font-medium mt-1">{selectedDashboardReceipt.property_name}</p>
                  <p className="text-white/40 text-[9px] mt-0.5">{selectedDashboardReceipt.property_address}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-[9px] uppercase tracking-wider font-light text-white/50 border-b border-white/5 pb-4">
                <div>
                  <span>Stripe Transaction ID</span>
                  <p className="text-white font-mono text-[9px] lowercase mt-1">{selectedDashboardReceipt.transaction_id}</p>
                  <p className="text-white/40 text-[9px] mt-0.5">Booking reference: {selectedDashboardReceipt.booking_reference}</p>
                </div>
                <div className="text-right">
                  <span>Vault Details</span>
                  <p className="text-white font-medium mt-1">{selectedDashboardReceipt.payment_method}</p>
                  <p className="text-white/40 text-[9px] mt-0.5">Payment Date: {new Date(selectedDashboardReceipt.payment_date).toLocaleDateString()}</p>
                </div>
              </div>

              {/* Itemized details list */}
              <div className="space-y-3">
                <h4 className="text-[9px] uppercase tracking-widest text-white/40 font-light">Escrow Breakdown Details</h4>
                
                <div className="space-y-2 border-b border-white/5 pb-4 text-[11px] text-white/70">
                  <div className="flex justify-between">
                    <span>Base rent calculated portion</span>
                    <span>₹{Number(selectedDashboardReceipt.monthly_rent).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Refundable security deposit (held in escrow)</span>
                    <span>₹{Number(selectedDashboardReceipt.security_deposit).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Brokerage coordination fee</span>
                    <span>₹{Number(selectedDashboardReceipt.brokerage_fee).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>RentEase platform service fee</span>
                    <span>₹{Number(selectedDashboardReceipt.platform_fee).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Goods & Services taxation GST (18%)</span>
                    <span>₹{Number(selectedDashboardReceipt.taxes).toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex justify-between items-baseline pt-2 text-sm font-semibold text-white">
                  <span className="text-white uppercase tracking-widest text-xs font-bold">Total Payment Captured</span>
                  <span className="text-amber-400 font-outfit text-base">₹{Number(selectedDashboardReceipt.total_paid).toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-center space-x-3 pt-4 border-t border-white/5">
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 border border-white/20 hover:border-white text-[9px] uppercase tracking-widest text-white font-semibold transition-colors bg-transparent rounded"
                >
                  Print Receipt
                </button>
                <button
                  onClick={() => handleDownloadReceipt(selectedDashboardReceipt)}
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
