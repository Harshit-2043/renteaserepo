import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GhostReloadProvider } from './context/GhostReloadContext';
import Navbar from './components/Navbar';
import Discovery from './pages/Discovery';
import Chat from './components/Chat';
import Dashboard from './pages/Dashboard';
import Auth from './pages/Auth';
import Checkout from './pages/Checkout';
import Payments from './pages/Payments';
import Membership from './pages/Membership';
import PaymentGateway from './pages/PaymentGateway';
import ChatbotDrawer from './components/ChatbotDrawer';
import { CheckCircle, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTabState] = useState(() => {
    const path = window.location.pathname;
    if (path === '/payments') return 'payments';
    if (path === '/membership') return 'membership';
    if (path === '/payment-gateway') return 'payment-gateway';
    if (path === '/chat') return 'chat';
    if (path === '/dashboard') return 'dashboard';
    if (path === '/checkout') return 'checkout';
    if (path === '/auth') return 'auth';
    return 'discovery';
  });

  const setActiveTab = (tab) => {
    setActiveTabState(tab);
    let path = '/';
    if (tab === 'payments') path = '/payments';
    else if (tab === 'membership') path = '/membership';
    else if (tab === 'payment-gateway') path = '/payment-gateway';
    else if (tab === 'chat') path = '/chat';
    else if (tab === 'dashboard') path = '/dashboard';
    else if (tab === 'checkout') path = '/checkout';
    else if (tab === 'auth') path = '/auth';
    window.history.pushState({}, '', path);
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === '/payments') setActiveTabState('payments');
      else if (path === '/membership') setActiveTabState('membership');
      else if (path === '/payment-gateway') setActiveTabState('payment-gateway');
      else if (path === '/chat') setActiveTabState('chat');
      else if (path === '/dashboard') setActiveTabState('dashboard');
      else if (path === '/checkout') setActiveTabState('checkout');
      else if (path === '/auth') setActiveTabState('auth');
      else setActiveTabState('discovery');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [chatActiveProperty, setChatActiveProperty] = useState(null);
  const [checkoutProperty, setCheckoutProperty] = useState(null);
  
  // Notification States
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState('success');

  const triggerAlert = (message, type = 'success') => {
    setAlertMessage(message);
    setAlertType(type);
    setTimeout(() => setAlertMessage(''), 5000);
  };

  // Listen to url redirects from stripe success checkouts
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get('status');
    const sessionId = params.get('session_id');

    if (status === 'success' && sessionId) {
      triggerAlert("Stripe Connect Escrow Authorization successfully created!", "success");
      setActiveTab('dashboard');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (status === 'cancelled') {
      triggerAlert("Transaction cancelled by client.", "error");
      setActiveTab('discovery');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Role Access guards
  const { profile } = useAuth();
  useEffect(() => {
    if (user && profile && profile.role !== 'tenant') {
      const tenantTabs = ['discovery', 'payments', 'membership', 'payment-gateway'];
      if (tenantTabs.includes(activeTab)) {
        setActiveTab('dashboard');
      }
    }
  }, [user, profile, activeTab]);

  const handleStartChatWithLandlord = (property) => {
    if (!user) {
      triggerAlert("Please authenticate your identity client before chatting.", "error");
      setActiveTab('auth');
      return;
    }
    setChatActiveProperty(property);
    setActiveTab('chat');
  };

  const handleBookingSuccess = (msg) => {
    triggerAlert(msg, "success");
    setActiveTab('dashboard');
  };

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#0A0A0A] font-sans">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-t-2 border-white rounded-full animate-spin" />
          <p className="text-xs uppercase tracking-widest text-white/40 font-light">Decrypting Credentials Ledger...</p>
        </div>
      </div>
    );
  }

  // Guard routing tabs
  const renderTabContent = () => {
    switch (activeTab) {
      case 'discovery':
        return (
          <Discovery 
            onStartChat={handleStartChatWithLandlord} 
            onBook={(property) => {
              if (!user) {
                triggerAlert("Please authenticate your identity before booking.", "error");
                setActiveTab('auth');
                return;
              }
              // Direct route shift to payment gateway page
              const path = `/payment-gateway?propertyId=${property.id}`;
              window.history.pushState({}, '', path);
              setActiveTabState('payment-gateway');
            }}
          />
        );
      case 'chat':
        return user ? (
          <div className="p-6 md:p-12">
            <Chat 
              activeProperty={chatActiveProperty} 
              onCloseChat={() => setChatActiveProperty(null)}
            />
          </div>
        ) : (
          <Auth onAuthSuccess={() => setActiveTab('chat')} />
        );
      case 'dashboard':
        return user ? (
          <Dashboard />
        ) : (
          <Auth onAuthSuccess={() => setActiveTab('dashboard')} />
        );
      case 'payments':
        return user ? (
          <Payments />
        ) : (
          <Auth onAuthSuccess={() => setActiveTab('payments')} />
        );
      case 'membership':
        return <Membership />;
      case 'payment-gateway':
        return user ? (
          <PaymentGateway 
            onBack={() => {
              setActiveTab('discovery');
            }}
            onPaymentSuccess={() => {
              triggerAlert("Escrow authorized and receipt created in database!", "success");
              setActiveTab('dashboard');
            }}
          />
        ) : (
          <Auth onAuthSuccess={() => {
            const params = new URLSearchParams(window.location.search);
            const propId = params.get('propertyId');
            if (propId) {
              setActiveTabState('payment-gateway');
            } else {
              setActiveTab('discovery');
            }
          }} />
        );
      case 'checkout':
        return user ? (
          <Checkout 
            property={checkoutProperty} 
            onBack={() => {
              setCheckoutProperty(null);
              setActiveTab('discovery');
            }}
            onBookingSuccess={handleBookingSuccess}
          />
        ) : (
          <Auth onAuthSuccess={() => setActiveTab('checkout')} />
        );
      case 'auth':
        return <Auth onAuthSuccess={() => setActiveTab('discovery')} />;
      default:
        return <Discovery onStartChat={handleStartChatWithLandlord} onBook={(p) => {
          const path = `/payment-gateway?propertyId=${p.id}`;
          window.history.pushState({}, '', path);
          setActiveTabState('payment-gateway');
        }} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E5E5E5] flex flex-col font-sans select-none relative">
      {/* Floating System-wide alerts */}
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
            <button onClick={() => setAlertMessage('')} className="text-white/40 hover:text-white transition-colors pl-2">
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      {/* Dynamic Main view with Framer Motion slide fades */}
      <main className="flex-grow">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
          >
            {renderTabContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Persistent Virtual AI Assistant */}
      <ChatbotDrawer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <GhostReloadProvider>
        <AppContent />
      </GhostReloadProvider>
    </AuthProvider>
  );
}
