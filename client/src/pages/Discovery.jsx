import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGhostReload } from '../context/GhostReloadContext';
import { PropertyCardShimmer } from '../components/Shimmer';
import PropertyCard from '../components/PropertyCard';
import PropertyDetail from './PropertyDetail';
import { Compass, Filter, Sparkles, MapPin, Search, Calendar, CheckSquare, X } from 'lucide-react';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const cityCenters = {
  'Bangalore': [12.9716, 77.5946],
  'Mumbai': [19.0760, 72.8777],
  'Delhi': [28.6139, 77.2090],
  'Pune': [18.5204, 73.8567],
  'Hyderabad': [17.3850, 78.4867],
  'Chennai': [13.0827, 80.2707],
};

function MapController({ selectedProperty, selectedCity }) {
  const map = useMap();
  
  useEffect(() => {
    if (selectedProperty) {
      map.setView([selectedProperty.lat, selectedProperty.lng], 14, {
        animate: true,
        duration: 1.0
      });
    } else if (selectedCity && selectedCity !== 'All') {
      const center = cityCenters[selectedCity];
      if (center) {
        map.setView(center, 11, {
          animate: true,
          duration: 1.0
        });
      }
    } else {
      // Fit to central India on initial load
      map.setView([20.5937, 78.9629], 5, {
        animate: true,
        duration: 1.0
      });
    }
  }, [selectedProperty, selectedCity, map]);
  
  return null;
}

const createCustomMarker = (property, isSelected, isHovered) => {
  const isHighlighted = isSelected || isHovered;
  const price = property.price;
  const displayPrice = price >= 100000 
    ? `₹${(price / 100000).toFixed(1)}L` 
    : `₹${(price / 1000).toFixed(0)}k`;

  return L.divIcon({
    className: 'custom-property-marker',
    html: `
      <div class="relative flex flex-col items-center">
        <div class="shadow-lg px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all duration-300 flex items-center space-x-1 border ${
          isHighlighted 
            ? 'bg-white text-black border-white scale-110 ring-4 ring-white/20' 
            : 'bg-[#121212] text-white border-white/10'
        }">
          <span>${displayPrice}</span>
        </div>
        <div class="w-1.5 h-1.5 transform rotate-45 -mt-[4px] border-r border-b ${
          isHighlighted ? 'bg-white border-white' : 'bg-[#121212] border-white/10'
        }"></div>
      </div>
    `,
    iconSize: [60, 30],
    iconAnchor: [30, 20],
  });
};

export default function Discovery({ onStartChat, onBook, allProperties = [] }) {
  const { isReloading, triggerReload } = useGhostReload();
  const [properties, setProperties] = useState([]);
  const [filteredProperties, setFilteredProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // High-End Multi-Parameter Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedFurnish, setSelectedFurnish] = useState('All');
  const [selectedBedrooms, setSelectedBedrooms] = useState('All');
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedAmenities, setSelectedAmenities] = useState([]);
  
  // Interactive UI panel states
  const [hoveredProperty, setHoveredProperty] = useState(null);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [viewingProperty, setViewingProperty] = useState(null);
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // Available amenities tags list
  const availableAmenities = [
    "Courtyard Garden", "Teak Woodwork", "Modular Kitchen", "Power Backup", 
    "Gymnasium", "Security System", "Sea View", "Private Elevator", 
    "Terrazzo Flooring", "Swimming Pool", "Private Pool", "Banyan Garden", 
    "Double Height Ceilings", "Smart Thermostat"
  ];

  const fetchProperties = async () => {
    try {
      const response = await fetch('/api/listings');
      const data = await response.json();
      if (response.ok) {
        setProperties(data);
        setFilteredProperties(data);
      }
    } catch (e) {
      console.error("Failed to query property listings:", e);
    }
  };

  useEffect(() => {
    const initFetch = async () => {
      setLoading(true);
      await fetchProperties();
      setLoading(false);
    };
    initFetch();
  }, []);

  // Filter application pipeline running under Ghost Reload continuity
  const applyFilters = () => {
    triggerReload(async () => {
      await new Promise((resolve) => setTimeout(resolve, 800)); // Smooth overlay network delay

      let result = [...properties];

      // 1. Text Query Search (title, address, description, locality)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        result = result.filter(p => 
          p.title.toLowerCase().includes(query) || 
          p.address.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query) ||
          (p.locality && p.locality.toLowerCase().includes(query))
        );
      }

      // 2. City Filter
      if (selectedCity !== 'All') {
        result = result.filter(p => p.city === selectedCity);
      }

      // 3. Property Type
      if (selectedType !== 'All') {
        result = result.filter(p => p.property_type === selectedType);
      }

      // 4. Furnishing Status
      if (selectedFurnish !== 'All') {
        result = result.filter(p => p.furnishing_status === selectedFurnish);
      }

      // 5. Bedrooms
      if (selectedBedrooms !== 'All') {
        result = result.filter(p => p.bedrooms === Number(selectedBedrooms));
      }

      // 6. Budget boundaries
      if (minBudget) {
        result = result.filter(p => p.price >= Number(minBudget));
      }
      if (maxBudget) {
        result = result.filter(p => p.price <= Number(maxBudget));
      }

      // 7. Date availability
      if (selectedDate) {
        result = result.filter(p => {
          if (!p.availability_date) return true;
          return new Date(p.availability_date) <= new Date(selectedDate);
        });
      }

      // 8. Amenities Array Check
      if (selectedAmenities.length > 0) {
        result = result.filter(p => 
          selectedAmenities.every(amenity => p.amenities && p.amenities.includes(amenity))
        );
      }

      setFilteredProperties(result);
    });
  };

  // Run filter loop on states changes
  useEffect(() => {
    if (properties.length > 0) {
      applyFilters();
    }
  }, [
    searchQuery, selectedCity, selectedType, selectedFurnish, 
    selectedBedrooms, minBudget, maxBudget, selectedDate, selectedAmenities
  ]);

  const handleToggleAmenity = (name) => {
    setSelectedAmenities(prev => 
      prev.includes(name) ? prev.filter(a => a !== name) : [...prev, name]
    );
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCity('All');
    setSelectedType('All');
    setSelectedFurnish('All');
    setSelectedBedrooms('All');
    setMinBudget('');
    setMaxBudget('');
    setSelectedDate('');
    setSelectedAmenities([]);
    setSelectedProperty(null);
  };

  // Reset selectedProperty if it is filtered out
  useEffect(() => {
    if (selectedProperty && !filteredProperties.some(p => p.id === selectedProperty.id)) {
      setSelectedProperty(null);
    }
  }, [filteredProperties, selectedProperty]);

  return (
    <div className="w-full flex h-[calc(100vh-76px)] overflow-hidden font-sans relative">
      
      {/* Top micro Ghost Reload tracking line */}
      {isReloading && (
        <div className="absolute top-0 left-0 w-full h-[2px] bg-white animate-pulse z-30" />
      )}

      {/* Left Pane - Listing Grid & Advanced Search controls */}
      <div className="w-full lg:w-[60%] overflow-y-auto px-6 md:px-12 py-8 space-y-6">
        
        {/* Banner summary */}
        <div>
          <h1 className="font-outfit text-white text-2xl font-light uppercase tracking-wider flex items-center space-x-2">
            <Compass size={20} className="text-white/80 animate-spin-slow" />
            <span>Premium Portfolios</span>
          </h1>
          <p className="text-xs text-white/40 font-light tracking-wide mt-1">
            Architectural flagships. Fully verified. Transacted under Stripe Connect Escrows.
          </p>
        </div>

        {/* Multi-Parameter Search Desk */}
        <div className="bg-[#121212] border border-white/5 p-4 rounded-lg space-y-4 shadow-md glass-panel">
          <div className="flex items-center space-x-2.5">
            <div className="relative flex-grow">
              <Search size={14} className="absolute left-3 top-3 text-white/30" />
              <input
                type="text"
                placeholder="Search by title, address, or locality..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-neutral-950 text-white text-xs pl-9 pr-4 py-2.5 border border-white/5 rounded-md focus:border-white/20 focus:outline-none placeholder-white/20 transition-all font-light"
              />
            </div>
            
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={`px-4 py-2.5 border text-xs uppercase tracking-wider font-semibold rounded-md transition-colors flex items-center space-x-1.5 ${
                showAdvancedFilters ? 'bg-white text-black border-white' : 'bg-transparent text-white/70 border-white/10 hover:text-white'
              }`}
            >
              <Filter size={12} />
              <span>Filters</span>
            </button>
          </div>

          {/* Expandable Advanced Fields */}
          <AnimatePresence>
            {showAdvancedFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.4, 0, 0.2, 1] }}
                className="overflow-hidden space-y-4 border-t border-white/5 pt-4"
              >
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px] text-white/50 uppercase tracking-wider font-light">
                  
                  {/* City Select */}
                  <div className="space-y-1">
                    <label>City Region</label>
                    <select
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none"
                    >
                      {['All', 'Bangalore', 'Mumbai', 'Delhi', 'Pune', 'Hyderabad', 'Chennai'].map(c => (
                        <option key={c} value={c}>{c === 'All' ? 'All Cities' : c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Property Type Selector */}
                  <div className="space-y-1">
                    <label>Property Design</label>
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none"
                    >
                      <option value="All">All Types</option>
                      <option value="apartment">Apartment</option>
                      <option value="villa">Villa</option>
                      <option value="loft">Loft</option>
                      <option value="penthouse">Penthouse</option>
                    </select>
                  </div>

                  {/* Furnishing selector */}
                  <div className="space-y-1">
                    <label>Furnishing Status</label>
                    <select
                      value={selectedFurnish}
                      onChange={(e) => setSelectedFurnish(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none"
                    >
                      <option value="All">All Furnishings</option>
                      <option value="furnished">Furnished</option>
                      <option value="semi-furnished">Semi-Furnished</option>
                      <option value="unfurnished">Unfurnished</option>
                    </select>
                  </div>

                  {/* Bedrooms */}
                  <div className="space-y-1">
                    <label>Bedrooms</label>
                    <select
                      value={selectedBedrooms}
                      onChange={(e) => setSelectedBedrooms(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none"
                    >
                      <option value="All">All Bedrooms</option>
                      <option value="1">1 BHK</option>
                      <option value="2">2 BHK</option>
                      <option value="3">3 BHK</option>
                      <option value="4">4 BHK</option>
                    </select>
                  </div>
                </div>

                {/* Budget Bounds & Availability Dates */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[10px] text-white/50 uppercase tracking-wider font-light">
                  <div className="space-y-1">
                    <label>Min Budget (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 50000"
                      value={minBudget}
                      onChange={(e) => setMinBudget(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label>Max Budget (₹)</label>
                    <input
                      type="number"
                      placeholder="e.g. 150000"
                      value={maxBudget}
                      onChange={(e) => setMaxBudget(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-2 border border-white/5 rounded-md focus:outline-none font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label>Available Before Date</label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full bg-neutral-950 text-white text-xs px-2.5 py-1.5 border border-white/5 rounded-md focus:outline-none text-white/60"
                    />
                  </div>
                </div>

                {/* Amenities checklist boxes */}
                <div className="space-y-2">
                  <span className="text-[9px] uppercase tracking-wider text-white/30">Select Amenities</span>
                  <div className="flex flex-wrap gap-1.5">
                    {availableAmenities.map((name) => {
                      const active = selectedAmenities.includes(name);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => handleToggleAmenity(name)}
                          className={`px-2.5 py-1 text-[9px] uppercase tracking-wider border transition-colors ${
                            active 
                              ? 'border-white bg-white text-black font-semibold' 
                              : 'border-white/5 bg-[#121212] text-white/60 hover:text-white'
                          }`}
                        >
                          {name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Reset Buttons */}
                <div className="flex justify-end pt-2 border-t border-white/5">
                  <button
                    onClick={clearFilters}
                    className="text-[9px] uppercase tracking-widest text-white/40 hover:text-white transition-colors"
                  >
                    Reset Filter Parameters
                  </button>
                </div>

              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Shimmer loading vs Grid layout */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <PropertyCardShimmer />
            <PropertyCardShimmer />
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="p-12 text-center text-white/30 text-xs bg-white/2 border border-dashed border-white/5 rounded-lg">
            No properties found matching current criteria. Clear filters or adjust range.
          </div>
        ) : (
          <motion.div 
            layout 
            className="grid grid-cols-1 md:grid-cols-2 gap-6 relative"
          >
            <AnimatePresence mode="popLayout">
              {filteredProperties.map((property) => (
                <motion.div
                  key={property.id}
                  layoutId={property.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
                >
                  <PropertyCard
                    property={property}
                    isHighlighted={hoveredProperty?.id === property.id || selectedProperty?.id === property.id}
                    onHover={setHoveredProperty}
                    onBook={onBook}
                    onMessage={onStartChat}
                    onClick={() => setSelectedProperty(property)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Right Pane - Interactive Map */}
      <div className="hidden lg:block w-[40%] bg-neutral-950 border-l border-white/5 relative h-full">
        <MapContainer
          center={[20.5937, 78.9629]}
          zoom={5}
          style={{ height: '100%', width: '100%', zIndex: 1 }}
          zoomControl={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          />
          
          <MapController selectedProperty={selectedProperty} selectedCity={selectedCity} />

          {/* Property Markers */}
          {filteredProperties.map((p) => (
            <Marker
              key={p.id}
              position={[p.lat, p.lng]}
              icon={createCustomMarker(p, selectedProperty?.id === p.id, hoveredProperty?.id === p.id)}
              eventHandlers={{
                click: () => {
                  setSelectedProperty(p);
                }
              }}
            />
          ))}

          {/* Surrounding POIs when a property is focused */}
          {selectedProperty && selectedProperty.nearby && selectedProperty.nearby.map((poi, idx) => {
            const poiIcon = L.divIcon({
              className: 'custom-poi-marker',
              html: `
                <div class="relative cursor-pointer p-1 rounded-full border bg-[#0a0a0a]/95 text-white shadow-md transition-all duration-300 hover:scale-110 ${
                  poi.type === 'school' ? 'border-blue-500/60 shadow-blue-500/10' :
                  poi.type === 'hospital' ? 'border-red-500/60 shadow-red-500/10' :
                  poi.type === 'transit' ? 'border-amber-500/60 shadow-amber-500/10' :
                  'border-yellow-500/60 shadow-yellow-500/10'
                }">
                  ${
                    poi.type === 'school' ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-blue-400"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg>' :
                    poi.type === 'hospital' ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-red-400"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>' :
                    poi.type === 'transit' ? '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-amber-400"><rect x="4" y="3" width="16" height="16" rx="2"/><path d="M4 11h16M12 3v8M8 19l-2 2M16 19l2 2"/></svg>' :
                    '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-yellow-400"><path d="m12 3-1.912 5.886H3.882l4.992 3.627L6.963 18.4 12 14.773l5.037 3.627-1.911-5.887 4.992-3.627h-6.206Z"/></svg>'
                  }
                </div>
              `,
              iconSize: [22, 22],
              iconAnchor: [11, 11]
            });

            return (
              <Marker
                key={`poi-${idx}`}
                position={[poi.lat, poi.lng]}
                icon={poiIcon}
              >
                <Popup>
                  <div className="p-2 text-neutral-200">
                    <div className="text-[8px] uppercase tracking-wider text-white/50 mb-0.5">{poi.type}</div>
                    <div className="text-xs font-semibold text-white leading-tight">{poi.name}</div>
                    <div className="text-[10px] text-white/70 mt-1 flex items-center">
                      <span>{poi.distance} from property</span>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>

        {/* Compact Property Preview Card Overlay */}
        <AnimatePresence>
          {selectedProperty && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute bottom-6 left-6 right-6 z-[1000] bg-[#121212]/95 border border-white/10 p-3 rounded-lg shadow-2xl backdrop-blur-md flex space-x-3 text-white"
            >
              <div className="relative w-24 h-18 md:w-28 md:h-20 flex-shrink-0 rounded overflow-hidden bg-neutral-950 border border-white/5">
                <img 
                  src={selectedProperty.image_urls?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c"} 
                  alt="" 
                  className="w-full h-full object-cover" 
                />
                {selectedProperty.verified && (
                  <div className="absolute top-1 left-1 bg-white text-black px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider">
                    Verified
                  </div>
                )}
              </div>
              <div className="flex-grow min-w-0 flex flex-col justify-between py-0.5">
                <div>
                  <div className="flex justify-between items-start">
                    <h4 className="font-outfit font-medium text-xs md:text-sm text-white truncate pr-4">
                      {selectedProperty.title}
                    </h4>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProperty(null);
                      }}
                      className="text-white/40 hover:text-white transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <p className="text-[10px] text-white/40 truncate flex items-center mt-0.5">
                    <MapPin size={8} className="mr-0.5 text-white/50" />
                    {selectedProperty.address}
                  </p>
                  <div className="text-[10px] text-white/60 font-light mt-1 flex space-x-2">
                    <span>{selectedProperty.bedrooms} BHK</span>
                    <span>•</span>
                    <span className="capitalize">{selectedProperty.furnishing_status}</span>
                  </div>
                </div>
                <div className="flex justify-between items-center mt-1.5">
                  <span className="text-white font-outfit text-xs md:text-sm font-semibold">
                    ₹{selectedProperty.price.toLocaleString()}<span className="text-[9px] text-white/40 font-light"> / mo</span>
                  </span>
                  <div className="flex space-x-1">
                    <button
                      onClick={() => setViewingProperty(selectedProperty)}
                      className="px-2.5 py-1 bg-white hover:bg-white/90 text-black text-[9px] uppercase tracking-wider font-semibold rounded transition-colors"
                    >
                      Details
                    </button>
                    <button
                      onClick={() => onBook(selectedProperty)}
                      className="px-2.5 py-1 bg-white/10 hover:bg-white/20 text-white text-[9px] uppercase tracking-wider font-semibold rounded transition-colors border border-white/10"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Property Details Modal Overlay */}
      <AnimatePresence>
        {viewingProperty && (
          <PropertyDetail
            property={viewingProperty}
            allProperties={properties}
            onClose={() => setViewingProperty(null)}
            onBook={(p) => {
              setViewingProperty(null);
              onBook(p);
            }}
            onStartChat={(p) => {
              setViewingProperty(null);
              onStartChat(p);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
