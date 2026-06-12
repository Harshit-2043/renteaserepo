import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Home, MessageSquare, ShieldCheck, User, CreditCard, Sparkles } from 'lucide-react';
import NotificationsDropdown from './NotificationsDropdown';

export default function Navbar({ activeTab, setActiveTab }) {
  const { user, profile, logout } = useAuth();

  const getDashboardLabel = () => {
    if (!profile?.role) return 'Escrow Desk';
    switch (profile.role) {
      case 'landlord':
        return 'Landlord Desk';
      case 'broker':
        return 'Broker Portal';
      case 'admin':
        return 'Admin Suite';
      default:
        return 'Escrow Desk';
    }
  };

  return (
    <nav className="sticky top-0 z-40 w-full glass-panel border-b border-white/5 py-4 px-6 md:px-12 flex justify-between items-center transition-all duration-300">
      {/* Brand logo */}
      <div 
        onClick={() => setActiveTab(profile?.role === 'tenant' || !profile?.role ? 'discovery' : 'dashboard')}
        className="flex items-center space-x-2 cursor-pointer font-outfit text-white tracking-widest text-xl font-light selection:bg-transparent"
      >
        <span className="font-semibold text-white">Rent</span>
        <span className="text-white/60">Ease</span>
      </div>

      {/* Navigation tabs */}
      {user && (
        <div className="flex space-x-6 md:space-x-8 text-xs md:text-sm font-light uppercase tracking-widest text-white/55">
          {profile?.role === 'tenant' && (
            <button
              onClick={() => setActiveTab('discovery')}
              className={`flex items-center space-x-1.5 pb-1 transition-all border-b ${
                activeTab === 'discovery' 
                  ? 'border-white text-white font-normal' 
                  : 'border-transparent hover:text-white'
              }`}
            >
              <Home size={13} />
              <span className="hidden md:inline">Discovery</span>
            </button>
          )}
          <button
            onClick={() => setActiveTab('chat')}
            className={`flex items-center space-x-1.5 pb-1 transition-all border-b ${
              activeTab === 'chat' 
                ? 'border-white text-white font-normal' 
                : 'border-transparent hover:text-white'
            }`}
          >
            <MessageSquare size={13} />
            <span className="hidden md:inline">Messages</span>
          </button>
          {profile?.role === 'tenant' && (
            <>
              <button
                onClick={() => setActiveTab('payments')}
                className={`flex items-center space-x-1.5 pb-1 transition-all border-b ${
                  activeTab === 'payments' 
                    ? 'border-white text-white font-normal' 
                    : 'border-transparent hover:text-white'
                }`}
              >
                <CreditCard size={13} />
                <span className="hidden md:inline">Payments</span>
              </button>
              <button
                onClick={() => setActiveTab('membership')}
                className={`flex items-center space-x-1.5 pb-1 transition-all border-b ${
                  activeTab === 'membership' 
                    ? 'border-white text-white font-normal' 
                    : 'border-transparent hover:text-white'
                }`}
              >
                <Sparkles size={13} className={profile?.is_premium ? 'text-amber-400' : ''} />
                <span className="hidden md:inline">Membership</span>
              </button>
            </>
          )}
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center space-x-1.5 pb-1 transition-all border-b ${
              activeTab === 'dashboard' 
                ? 'border-white text-white font-normal' 
                : 'border-transparent hover:text-white'
            }`}
          >
            <ShieldCheck size={13} />
            <span className="hidden md:inline">{getDashboardLabel()}</span>
          </button>
        </div>
      )}

      {/* User onboarding / settings */}
      <div className="flex items-center space-x-4">
        {user ? (
          <div className="flex items-center space-x-3">
            {/* Notifications Alert Center */}
            <NotificationsDropdown />

            {/* Profile Avatar & Details */}
            <div className="flex items-center space-x-2">
              <div className="relative">
                <img 
                  src={profile?.avatar_url || 'https://api.dicebear.com/7.x/initials/svg?seed=Guest'} 
                  alt="Avatar" 
                  className={`w-8 h-8 rounded-full border ${profile?.is_premium ? 'border-amber-400' : 'border-white/10'}`} 
                />
                {profile?.is_premium && (
                  <span className="absolute -top-1 -right-1 bg-amber-500 text-[7px] text-black px-1 rounded-full font-bold uppercase scale-75 animate-pulse">Plus</span>
                )}
              </div>
              <div className="hidden lg:block text-left">
                <div className="flex items-center space-x-1">
                  <p className="text-xs font-semibold text-white">{profile?.full_name}</p>
                  {profile?.is_premium && <Sparkles size={9} className="text-amber-400" />}
                </div>
                <p className="text-[10px] text-white/40 uppercase tracking-wider">{profile?.is_premium ? 'RentEase Plus' : profile?.role}</p>
              </div>
            </div>

            {/* Logout button */}
            <button
              onClick={logout}
              title="Logout"
              className="p-2 text-white/40 hover:text-white transition-colors hover:bg-white/5 rounded-full"
            >
              <LogOut size={16} />
            </button>
          </div>
        ) : (
          <button 
            onClick={() => setActiveTab('auth')}
            className="flex items-center space-x-1 px-4 py-1.5 border border-white/20 hover:border-white text-xs uppercase tracking-widest text-white transition-all bg-transparent hover:bg-white/5 rounded-none font-light"
          >
            <User size={12} />
            <span>Identity Client</span>
          </button>
        )}
      </div>
    </nav>
  );
}
