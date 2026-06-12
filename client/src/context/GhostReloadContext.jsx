import React, { createContext, useContext, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const GhostReloadContext = createContext();

export const GhostReloadProvider = ({ children }) => {
  const [isReloading, setIsReloading] = useState(false);

  // Trigger background sync without UI blockage
  const triggerReload = async (syncFunction) => {
    if (isReloading) return; // Prevent double-triggering
    setIsReloading(true);
    try {
      await syncFunction();
    } catch (e) {
      console.error("Ghost Reload fetch failed, rolling back state cleanly:", e);
    } finally {
      setIsReloading(false);
    }
  };

  return (
    <GhostReloadContext.Provider value={{ isReloading, triggerReload }}>
      {/* Top 2px high-performance dynamic streaming indicator (PRD Section 4.3) */}
      <AnimatePresence>
        {isReloading && (
          <motion.div
            initial={{ left: '-100%' }}
            animate={{ left: '100%' }}
            transition={{
              repeat: Infinity,
              duration: 1.2,
              ease: "linear"
            }}
            className="fixed top-0 z-50 h-[2px] w-1/3 bg-gradient-to-r from-transparent via-white to-transparent pointer-events-none"
          />
        )}
      </AnimatePresence>
      {children}
    </GhostReloadContext.Provider>
  );
};

export const useGhostReload = () => useContext(GhostReloadContext);
