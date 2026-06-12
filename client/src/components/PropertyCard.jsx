import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, ArrowUpRight, MessageCircle } from 'lucide-react';

export default function PropertyCard({ property, onHover, onBook, onMessage, isHighlighted, onClick }) {
  return (
    <motion.div
      onMouseEnter={() => onHover && onHover(property)}
      onMouseLeave={() => onHover && onHover(null)}
      onClick={() => onClick && onClick(property)}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
      className={`relative flex flex-col bg-background-card border rounded-lg overflow-hidden group cursor-pointer ${
        isHighlighted ? 'border-white bg-[#161616]' : 'border-white/5 bg-[#121212]'
      } transition-colors duration-300`}
    >
      {/* Property visual container */}
      <div className="relative aspect-video w-full overflow-hidden bg-background-input">
        <img
          src={property.image_urls?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c"}
          alt={property.title}
          className="object-cover w-full h-full transform group-hover:scale-105 transition-transform duration-700 ease-[cubic-bezier(0.4,0,0.2,1)]"
          loading="lazy"
        />
        <div className="absolute top-3 right-3 bg-black/70 px-3 py-1 text-xs font-semibold text-white tracking-wider backdrop-blur-md rounded-none">
          ₹{property.price.toLocaleString()} <span className="font-light text-white/60">/ mo</span>
        </div>
      </div>

      {/* Info details */}
      <div className="p-5 flex flex-col flex-grow justify-between space-y-4">
        <div className="space-y-2">
          <h3 className="font-outfit text-white font-medium text-lg tracking-wide group-hover:text-white/80 transition-colors">
            {property.title}
          </h3>
          <p className="flex items-center text-xs text-white/40 tracking-wider">
            <MapPin size={12} className="mr-1 text-white/50" />
            {property.address}
          </p>
          <p className="text-xs text-white/60 font-light line-clamp-2 leading-relaxed">
            {property.description}
          </p>
        </div>

        {/* Action triggers */}
        <div className="flex space-x-2 pt-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onBook(property);
            }}
            className="flex-grow flex items-center justify-center space-x-1 py-2 bg-white hover:bg-white/90 text-black text-xs font-medium uppercase tracking-wider rounded-md transition-all duration-300"
          >
            <span>Escrow Book</span>
            <ArrowUpRight size={14} />
          </button>
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMessage(property);
            }}
            title="Chat Landlord"
            className="px-3 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 rounded-md transition-colors"
          >
            <MessageCircle size={16} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
