import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../utils/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { Bell, CreditCard, ShieldCheck, Mail, Calendar, Settings, Check, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function NotificationsDropdown() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const loadNotifications = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setNotifications(data);
      }
    } catch (e) {
      console.error("Failed to query notifications:", e);
    }
  };

  useEffect(() => {
    if (user) {
      loadNotifications();
      
      // Set up real-time listener for notification updates
      const channel = supabase
        .channel(`user-notifications-${user.id}`)
        .on('postgres_changes', {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`
        }, () => {
          loadNotifications();
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [user]);

  // Handle clicking outside to close
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAllAsRead = async () => {
    if (notifications.length === 0) return;
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id);
      
      if (!error) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const markAsRead = async (id) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', id);
      
      if (!error) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNotification = async (id) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id);
      
      if (!error) {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'payment':
        return <CreditCard className="text-green-400" size={14} />;
      case 'escrow':
        return <ShieldCheck className="text-yellow-400" size={14} />;
      case 'message':
        return <Mail className="text-blue-400" size={14} />;
      case 'booking':
        return <Calendar className="text-purple-400" size={14} />;
      default:
        return <Bell className="text-white/60" size={14} />;
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="relative font-sans" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-white/5 rounded-full text-white/50 hover:text-white transition-colors"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full animate-pulse" />
        )}
      </button>

      {/* Dropdown panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="absolute right-0 mt-3 w-80 bg-background-card border border-white/10 rounded-lg shadow-2xl glass-panel overflow-hidden z-50 text-xs text-white"
          >
            {/* Header */}
            <div className="p-4 border-b border-white/5 bg-[#121212] flex justify-between items-center">
              <span className="font-outfit uppercase tracking-widest font-semibold text-white">Alert Hub</span>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-[9px] uppercase tracking-wider text-white/40 hover:text-white transition-all flex items-center space-x-1"
                >
                  <Check size={10} />
                  <span>Mark Read</span>
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-72 overflow-y-auto divide-y divide-white/5">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-white/30 italic">No alerts recorded.</div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 flex items-start space-x-3 transition-colors ${
                      n.read ? 'opacity-60 bg-transparent' : 'bg-white/[0.02] hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="p-1.5 bg-white/5 rounded border border-white/5 flex-shrink-0 mt-0.5">
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-start">
                        <span className="font-semibold text-white truncate pr-1">{n.title}</span>
                        <span className="text-[8px] text-white/30 whitespace-nowrap">
                          {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-white/60 font-light mt-0.5 leading-relaxed">{n.message}</p>
                      
                      {/* Mark single as read */}
                      {!n.read && (
                        <button
                          onClick={() => markAsRead(n.id)}
                          className="mt-1.5 text-[8px] uppercase tracking-wider text-white/50 hover:text-white flex items-center space-x-0.5"
                        >
                          <Check size={8} />
                          <span>Mark Read</span>
                        </button>
                      )}
                    </div>

                    <button
                      onClick={() => deleteNotification(n.id)}
                      className="text-white/20 hover:text-red-400 p-0.5 rounded transition-colors self-center flex-shrink-0"
                      title="Delete notification"
                    >
                      <Trash2 size={10} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
