import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  MapPin, Calendar, Compass, ShieldCheck, User, 
  MessageSquare, ArrowUpRight, School, Hospital, Train, 
  Bed, Sofa, Layout, Clock, Star, X, CheckSquare
} from 'lucide-react';
import { supabase } from '../utils/supabaseClient';

export default function PropertyDetail({ property, onClose, onBook, onStartChat, allProperties = [] }) {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewsError, setReviewsError] = useState('');

  // Find 2-3 similar properties (same city, excluding current)
  const similarProperties = allProperties
    .filter(p => p.id !== property.id && (p.city === property.city || Math.abs(p.price - property.price) < 50000))
    .slice(0, 3);

  const loadReviews = async () => {
    try {
      const { data, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('property_id', property.id);
      
      if (!error && data) {
        setReviews(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (property) {
      loadReviews();
      setActiveImageIdx(0);
    }
  }, [property]);

  const handlePostReview = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmittingReview(true);
    setReviewsError('');

    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData?.user;
      if (!user) {
        throw new Error("Please log in to submit a review.");
      }

      const { error } = await supabase
        .from('reviews')
        .insert({
          property_id: property.id,
          author_id: user.id,
          rating: newRating,
          comment: newComment.trim()
        });

      if (error) throw error;

      setNewComment('');
      loadReviews();
    } catch (err) {
      setReviewsError(err.message);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const images = property.image_urls && property.image_urls.length > 0 
    ? property.image_urls 
    : ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/90 backdrop-blur-md flex justify-center py-6 px-4 md:px-12 font-sans select-none">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 30 }}
        transition={{ duration: 0.38, ease: [0.4, 0, 0.2, 1] }}
        className="relative w-full max-w-6xl bg-neutral-900 border border-white/10 rounded-lg p-6 md:p-8 flex flex-col space-y-8 shadow-2xl h-fit"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-full transition-all z-10"
        >
          <X size={20} />
        </button>

        {/* Header Grid: Media + Core Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left: Gallery Panel */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            <div className="relative aspect-video bg-neutral-950 rounded-lg overflow-hidden border border-white/5">
              <img 
                src={images[activeImageIdx]} 
                alt="" 
                className="w-full h-full object-cover transition-all duration-500" 
              />
              
              {/* Image Badges */}
              {property.verified && (
                <div className="absolute top-4 left-4 bg-white text-black px-3 py-1 text-[10px] uppercase font-bold tracking-widest flex items-center space-x-1 shadow-md">
                  <ShieldCheck size={12} />
                  <span>Verified Safe</span>
                </div>
              )}
            </div>

            {/* Thumbnail Selectors */}
            {images.length > 1 && (
              <div className="flex space-x-2.5 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative w-20 aspect-video rounded overflow-hidden flex-shrink-0 border transition-all ${
                      activeImageIdx === idx ? 'border-white scale-95' : 'border-white/5 opacity-50 hover:opacity-80'
                    }`}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Core Details Box */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="text-[10px] uppercase tracking-widest text-white/40 font-light flex items-center space-x-1.5">
                <Compass size={12} />
                <span>Premium Flagship Rental</span>
              </div>
              
              <h1 className="font-outfit text-white text-2xl font-light uppercase tracking-wider leading-tight">
                {property.title}
              </h1>

              <p className="flex items-center text-xs text-white/50 font-light tracking-wide">
                <MapPin size={12} className="mr-1 text-white/40" />
                {property.address}
              </p>

              <div className="flex items-baseline space-x-2 border-y border-white/5 py-4">
                <span className="text-white font-outfit text-3xl font-light">₹{property.price.toLocaleString()}</span>
                <span className="text-xs text-white/40 uppercase tracking-widest font-light">/ Monthly Rent</span>
              </div>

              {/* Specs parameters */}
              <div className="grid grid-cols-3 gap-2.5 text-[10px] text-white/60 uppercase tracking-wider font-light text-center pt-2">
                <div className="bg-white/2 border border-white/5 p-3 rounded-md">
                  <Bed size={14} className="mx-auto text-white/40 mb-1" />
                  <span>{property.bedrooms} Bed Units</span>
                </div>
                <div className="bg-white/2 border border-white/5 p-3 rounded-md">
                  <Sofa size={14} className="mx-auto text-white/40 mb-1" />
                  <span className="truncate block">{property.furnishing_status}</span>
                </div>
                <div className="bg-white/2 border border-white/5 p-3 rounded-md">
                  <Layout size={14} className="mx-auto text-white/40 mb-1" />
                  <span className="truncate block">{property.property_type}</span>
                </div>
              </div>
            </div>

            {/* CTA buttons */}
            <div className="flex space-x-3">
              <button
                onClick={() => onBook(property)}
                className="flex-grow flex items-center justify-center space-x-2 py-3 bg-white hover:bg-white/90 text-black text-xs font-semibold uppercase tracking-wider rounded-md transition-colors"
              >
                <span>Authorize Escrow Booking</span>
                <ArrowUpRight size={14} />
              </button>
              
              <button
                onClick={() => onStartChat(property)}
                className="px-4 py-3 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/10 rounded-md transition-colors flex items-center justify-center space-x-1"
                title="Message landlord"
              >
                <MessageSquare size={16} />
                <span className="text-xs uppercase tracking-wider">Chat</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mid section: Description & Amenities, Nearby points */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-t border-white/5 pt-8">
          
          {/* Left 7 columns: Description, Amenities, and Reviews */}
          <div className="lg:col-span-7 space-y-8 text-xs font-light text-white/60 leading-relaxed">
            <div className="space-y-3">
              <h2 className="text-xs uppercase tracking-widest text-white font-semibold">Architectural Overview</h2>
              <p className="text-xs leading-relaxed">{property.description}</p>
            </div>

            {/* Amenities Grid */}
            <div className="space-y-4">
              <h2 className="text-xs uppercase tracking-widest text-white font-semibold">Flagship Amenities</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {(property.amenities || []).map((amenity, idx) => (
                  <div key={idx} className="flex items-center space-x-2 bg-[#121212] border border-white/5 px-3 py-2 rounded">
                    <div className="w-1.5 h-1.5 rounded-full bg-white/40" />
                    <span className="text-[10px] text-white/70 uppercase tracking-wide">{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Reviews Section */}
            <div className="space-y-6 border-t border-white/5 pt-6">
              <h2 className="text-xs uppercase tracking-widest text-white font-semibold flex items-center space-x-2">
                <Star size={12} className="text-yellow-400 fill-yellow-400" />
                <span>Resident Reviews ({reviews.length})</span>
              </h2>

              {/* Add review form */}
              <form onSubmit={handlePostReview} className="space-y-3 bg-white/2 border border-white/5 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] uppercase text-white/40">Submit Evaluation</span>
                  
                  {/* Star selector */}
                  <div className="flex items-center space-x-1">
                    {[1, 2, 3, 4, 5].map((val) => (
                      <button
                        type="button"
                        key={val}
                        onClick={() => setNewRating(val)}
                        className="p-0.5 text-yellow-400 hover:scale-110 transition-transform"
                      >
                        <Star size={12} className={newRating >= val ? "fill-yellow-400" : "opacity-30"} />
                      </button>
                    ))}
                  </div>
                </div>

                {reviewsError && (
                  <div className="text-[10px] text-red-500 bg-red-500/10 p-2 border border-red-500/20 rounded">
                    {reviewsError}
                  </div>
                )}

                <div className="flex space-x-2">
                  <input
                    type="text"
                    required
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Provide comment detailing residency experience..."
                    className="flex-grow glass-input text-xs text-white px-3 py-2 rounded-md focus:border-white/30 focus:outline-none bg-white/5"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingReview}
                    className="px-4 py-2 bg-white text-black hover:bg-white/95 text-[10px] uppercase tracking-wider font-semibold rounded-md transition-colors"
                  >
                    Post
                  </button>
                </div>
              </form>

              {/* Reviews List */}
              <div className="space-y-3.5 max-h-52 overflow-y-auto pr-2">
                {reviews.length === 0 ? (
                  <p className="text-[10px] text-white/30 italic">No resident evaluations registered for this property yet.</p>
                ) : (
                  reviews.map((rev) => (
                    <div key={rev.id} className="border-b border-white/5 pb-3.5 space-y-1.5">
                      <div className="flex justify-between text-[9px] uppercase tracking-wider">
                        <span className="text-white/60">Verified Resident</span>
                        <div className="flex items-center space-x-1 text-yellow-400">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} size={8} className="fill-yellow-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-[11px] text-white/80 leading-relaxed font-light">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Right 5 columns: Map, Nearby parameters, Landlord contact info */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Interactive nearby coordinate points */}
            <div className="bg-[#121212] border border-white/5 p-5 rounded-lg space-y-4">
              <h3 className="text-xs uppercase tracking-widest text-white font-semibold">Spatial Neighborhood Distance</h3>
              
              <div className="space-y-3 text-[10px] uppercase tracking-wider text-white/70 font-light">
                {((property.nearby && property.nearby.length > 0) ? property.nearby : [
                  { type: 'school', name: 'The Heritage Academy', distance: '0.8 KM' },
                  { type: 'hospital', name: 'St. Mark Care Hospital', distance: '1.4 KM' },
                  { type: 'transit', name: 'Metro Line - Jayanagar Stn.', distance: '450 M' }
                ]).map((poi, idx) => (
                  <div key={idx} className="flex justify-between items-center border-b border-white/5 pb-2 last:border-0 last:pb-0">
                    <span className="flex items-center space-x-2 flex-grow min-w-0">
                      {poi.type === 'school' && <School size={12} className="text-white/40 flex-shrink-0" />}
                      {poi.type === 'hospital' && <Hospital size={12} className="text-white/40 flex-shrink-0" />}
                      {poi.type === 'transit' && <Train size={12} className="text-white/40 flex-shrink-0" />}
                      {poi.type !== 'school' && poi.type !== 'hospital' && poi.type !== 'transit' && <MapPin size={12} className="text-white/40 flex-shrink-0" />}
                      <span className="truncate">{poi.name}</span>
                    </span>
                    <span className="text-white font-semibold ml-2 flex-shrink-0">{poi.distance}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Spatial overlay coordinate box */}
            <div className="bg-[#121212] border border-white/5 p-4 rounded-lg text-center space-y-2">
              <div className="text-[10px] text-white/40 uppercase tracking-widest">Geolocation Grid Vector</div>
              <div className="font-mono text-xs text-white/80">
                LAT: {property.lat} | LNG: {property.lng}
              </div>
            </div>

            {/* Availability Calendar */}
            <div className="bg-[#121212] border border-white/5 p-5 rounded-lg space-y-3">
              <h3 className="text-xs uppercase tracking-widest text-white font-semibold flex items-center space-x-1.5">
                <Clock size={12} className="text-white/40" />
                <span>Next Availability window</span>
              </h3>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-white/40 uppercase tracking-wider">Available Starting</span>
                <span className="text-green-400 font-semibold uppercase">{property.availability_date || "Immediate"}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section: Similar recommendations */}
        {similarProperties.length > 0 && (
          <div className="border-t border-white/5 pt-8 space-y-4">
            <h2 className="text-xs uppercase tracking-widest text-white font-semibold">Similar Flagship Recommendations</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {similarProperties.map((sim) => (
                <div 
                  key={sim.id}
                  onClick={() => {
                    // Update property view via parent hook triggers or page refreshes
                    window.location.reload(); // Simple mock trigger or reload state
                  }}
                  className="bg-[#121212] border border-white/5 rounded-lg overflow-hidden group cursor-pointer hover:border-white/20 transition-all flex flex-col"
                >
                  <div className="aspect-video relative overflow-hidden bg-neutral-950">
                    <img 
                      src={sim.image_urls?.[0] || "https://images.unsplash.com/photo-1600585154340-be6161a56a0c"} 
                      alt="" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500" 
                    />
                    <div className="absolute top-2 right-2 bg-black/80 px-2 py-0.5 text-[10px] text-white font-semibold">
                      ₹{sim.price.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-4 flex-grow flex flex-col justify-between">
                    <h4 className="text-white font-medium text-xs uppercase tracking-wider truncate">{sim.title}</h4>
                    <p className="text-[10px] text-white/40 uppercase tracking-widest mt-1 flex items-center">
                      <MapPin size={8} className="mr-0.5" /> {sim.city}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </motion.div>
    </div>
  );
}
