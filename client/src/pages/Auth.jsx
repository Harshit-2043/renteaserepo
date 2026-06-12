import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { ShieldCheck, UserPlus, LogIn, AlertCircle } from 'lucide-react';

export default function Auth({ onAuthSuccess }) {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('tenant');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register(email, password, fullName, role);
      }
      if (onAuthSuccess) {
        onAuthSuccess();
      }
    } catch (err) {
      setErrorMsg(err.message || "Authentication credentials rejected.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto px-6 py-16 font-sans">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
        className="bg-background-card border border-white/5 p-8 rounded-lg shadow-2xl glass-panel space-y-6"
      >
        {/* Header Title */}
        <div className="text-center space-y-2">
          <h2 className="font-outfit text-white text-xl font-light uppercase tracking-widest">
            {isLogin ? "Identity Access" : "Register Credentials"}
          </h2>
          <p className="text-[10px] text-white/40 uppercase tracking-wider">
            {isLogin ? "Authenticate to open escrow desk" : "Enroll with Platform Clearance"}
          </p>
        </div>

        {errorMsg && (
          <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 p-3 rounded-md flex items-start space-x-2">
            <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-white/40">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Adrian Vance"
                className="w-full glass-input text-xs text-white px-4 py-2.5 rounded-md focus:border-white/30 focus:outline-none bg-white/5"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-white/40">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vance@rentease.com"
              className="w-full glass-input text-xs text-white px-4 py-2.5 rounded-md focus:border-white/30 focus:outline-none bg-white/5"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase tracking-wider text-white/40">Password Key</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full glass-input text-xs text-white px-4 py-2.5 rounded-md focus:border-white/30 focus:outline-none bg-white/5"
            />
          </div>

          {!isLogin && (
            <div className="space-y-1">
              <label className="text-[10px] uppercase tracking-wider text-white/40">Account Clearance Role</label>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {[
                  { id: 'tenant', label: 'Tenant' },
                  { id: 'landlord', label: 'Landlord' },
                  { id: 'broker', label: 'Broker' },
                  { id: 'admin', label: 'Admin' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`py-2 text-[10px] uppercase tracking-wider border rounded-md transition-colors ${
                      role === item.id
                        ? 'border-white bg-white text-black font-semibold'
                        : 'border-white/5 bg-transparent text-white/40 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 py-3 bg-white hover:bg-white/90 disabled:bg-white/50 text-black text-xs font-semibold uppercase tracking-wider rounded-md transition-colors shadow-sm"
          >
            {isLogin ? <LogIn size={13} /> : <UserPlus size={13} />}
            <span>{loading ? "Authenticating..." : isLogin ? "Access Portal" : "Establish Identity"}</span>
          </button>
        </form>

        {/* Auth Toggle footer */}
        <div className="text-center pt-2">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setErrorMsg('');
            }}
            className="text-[10px] uppercase tracking-wider text-white/40 hover:text-white transition-colors"
          >
            {isLogin ? "Need new credentials clearance? Register" : "Have active credentials keys? Login"}
          </button>
        </div>

        {isLogin && (
          <div className="border-t border-white/5 pt-4 space-y-2">
            <p className="text-[9px] text-white/30 leading-relaxed text-center font-light uppercase tracking-wider">
              Testing credentials keys:
            </p>
            <div className="grid grid-cols-2 gap-1 text-[8px] text-white/40 font-light uppercase tracking-widest text-center">
              <div>Tenant: <span className="text-white font-mono">tenant@test.com</span></div>
              <div>Landlord: <span className="text-white font-mono">landlord@test.com</span></div>
              <div>Broker: <span className="text-white font-mono">broker@test.com</span></div>
              <div>Admin: <span className="text-white font-mono">admin@test.com</span></div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
