import React from 'react';
import { motion } from 'framer-motion';

// Generic Shimmer Block implementing PRD Section 4.2 motion parameters
export const ShimmerBlock = ({ className = "" }) => {
  return (
    <div className={`relative overflow-hidden bg-[#1F1F1F] rounded-md ${className}`}>
      {/* 1.6s looping hardware-accelerated translation animation */}
      <motion.div
        className="absolute inset-0 w-full h-full bg-gradient-to-r from-[#1F1F1F] via-[#2C2C2C] to-[#1F1F1F]"
        animate={{
          x: ['-100%', '100%']
        }}
        transition={{
          repeat: Infinity,
          duration: 1.6,
          ease: "linear"
        }}
      />
    </div>
  );
};

// Precise skeletal matching card layout (PRD Section 4.2)
export const PropertyCardShimmer = () => {
  return (
    <div className="bg-[#121212] border border-[#1a1a1a] rounded-lg p-4 flex flex-col space-y-4">
      {/* Image Skeleton */}
      <ShimmerBlock className="aspect-video w-full rounded-md" />
      {/* Text Lines */}
      <div className="space-y-2">
        <ShimmerBlock className="h-5 w-2/3" />
        <ShimmerBlock className="h-4 w-1/2" />
        <ShimmerBlock className="h-4 w-3/4" />
      </div>
      {/* Button Skeleton */}
      <ShimmerBlock className="h-10 w-full rounded-md" />
    </div>
  );
};

// Skeletal representation of messaging boxes
export const ChatShimmer = () => {
  return (
    <div className="flex flex-col space-y-4 p-4 h-[350px] overflow-hidden">
      <div className="flex items-start space-x-2 w-3/4">
        <ShimmerBlock className="h-8 w-8 rounded-full flex-shrink-0" />
        <div className="space-y-1 w-full">
          <ShimmerBlock className="h-4 w-1/4" />
          <ShimmerBlock className="h-8 w-full rounded-md" />
        </div>
      </div>
      <div className="flex items-start justify-end space-x-2 w-3/4 self-end">
        <div className="space-y-1 w-full flex flex-col items-end">
          <ShimmerBlock className="h-4 w-1/4" />
          <ShimmerBlock className="h-8 w-full rounded-md" />
        </div>
        <ShimmerBlock className="h-8 w-8 rounded-full flex-shrink-0" />
      </div>
      <div className="flex items-start space-x-2 w-1/2">
        <ShimmerBlock className="h-8 w-8 rounded-full flex-shrink-0" />
        <div className="space-y-1 w-full">
          <ShimmerBlock className="h-8 w-full rounded-md" />
        </div>
      </div>
    </div>
  );
};

// Transition configuration for Framer Motion loading overlays (PRD Section 4.2 transition physics)
export const shimmerTransitionProps = {
  initial: { opacity: 1 },
  animate: { opacity: 0, y: -5 },
  exit: { opacity: 0 },
  transition: {
    duration: 0.28,
    ease: [0.4, 0, 0.2, 1] // cubic-bezier
  }
};
