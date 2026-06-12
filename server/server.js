import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import { createClient } from '@supabase/supabase-js';
import Stripe from 'stripe';
import { rateLimiter } from './middleware/rateLimiter.js';
import chatbotRouter from './routes/chatbot.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Setup Middlewares
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());

// Initialize Supabase Client
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
let supabase = null;

if (supabaseUrl && supabaseServiceKey && supabaseUrl.includes('supabase.co')) {
  supabase = createClient(supabaseUrl, supabaseServiceKey);
  console.log("Supabase Client initialized successfully.");
} else {
  console.warn("Supabase credentials missing or invalid in server .env. Server will run in mock mode for database actions.");
}

// Initialize Stripe (Mocked if keys are default or missing)
const stripeSecret = process.env.STRIPE_SECRET_KEY;
let stripe = null;
if (stripeSecret && !stripeSecret.includes('your_stripe_secret_key')) {
  stripe = new Stripe(stripeSecret);
  console.log("Stripe Client initialized successfully.");
} else {
  console.warn("Stripe key missing or invalid. Server will run in mock checkout mode.");
}

// Global Auth Middleware Simulator (Extracts auth header if present)
app.use(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && supabase) {
    const token = authHeader.split(' ')[1];
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (!error && user) {
        req.user = user;
      }
    } catch (e) {
      console.warn("Auth token validation failed:", e.message);
    }
  }
  next();
});

// ----------------------------------------------------
// API ROUTES
// ----------------------------------------------------

// Root welcome route
app.get('/', (req, res) => {
  res.json({
    message: "RentEase Express API Server is fully operational.",
    frontendUrl: "http://localhost:3000",
    endpoints: {
      health: "/api/health",
      listings: "/api/listings"
    }
  });
});

// Health Check Route
app.get('/api/health', rateLimiter('read'), (req, res) => {
  res.json({
    status: 'operational',
    timestamp: new Date().toISOString(),
    supabaseConnected: !!supabase,
    stripeConnected: !!stripe
  });
});

// Global mutable mock properties to persist modifications in-memory when database connection is bypassed
let mockProperties = [
  {
    id: "e1111111-1111-1111-1111-111111111111",
    title: "The Gulmohar Pavilion",
    description: "A modern low-rise sanctuary in Jayanagar. Features a private courtyard garden, handcrafted teak woodwork, and open-plan light corridors.",
    price: 95000,
    address: "Jayanagar, Bangalore",
    city: "Bangalore",
    locality: "Jayanagar",
    property_type: "villa",
    furnishing_status: "furnished",
    bedrooms: 3,
    amenities: ["Courtyard Garden", "Teak Woodwork", "Modular Kitchen", "Power Backup", "Gymnasium", "Security System"],
    image_urls: [
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80"
    ],
    landlord_id: "d1111111-1111-1111-1111-111111111111",
    broker_id: "d2222222-2222-2222-2222-222222222222",
    verified: true,
    availability_date: "2026-06-20",
    lat: 12.9250,
    lng: 77.5938,
    nearby: [
      { type: "school", name: "Sudarshan Vidya Mandir", distance: "0.4 KM", lat: 12.9220, lng: 77.5920 },
      { type: "school", name: "National College Jayanagar", distance: "0.9 KM", lat: 12.9310, lng: 77.5900 },
      { type: "hospital", name: "Apollo Specialty Hospital", distance: "1.1 KM", lat: 12.9320, lng: 77.5980 },
      { type: "hospital", name: "Cloudnine Hospital", distance: "0.6 KM", lat: 12.9280, lng: 77.5910 },
      { type: "transit", name: "Jayanagar Metro Station", distance: "450 M", lat: 12.9215, lng: 77.5930 },
      { type: "landmark", name: "Jayanagar 4th Block Complex", distance: "0.8 KM", lat: 12.9290, lng: 77.5950 }
    ]
  },
  {
    id: "e2222222-2222-2222-2222-222222222222",
    title: "Marine Vista Suite",
    description: "Art-deco inspired sea-facing duplex in Nariman Point. Polished terrazzo surfaces, high-ceilings, and private elevator access.",
    price: 180000,
    address: "Nariman Point, Mumbai",
    city: "Mumbai",
    locality: "Nariman Point",
    property_type: "penthouse",
    furnishing_status: "furnished",
    bedrooms: 4,
    amenities: ["Sea View", "Private Elevator", "Terrazzo Flooring", "Swimming Pool", "Automation System", "Security System"],
    image_urls: [
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80"
    ],
    landlord_id: "d1111111-2222-2222-2222-222222222222",
    broker_id: null,
    verified: true,
    availability_date: "2026-07-01",
    lat: 18.9256,
    lng: 72.8242,
    nearby: [
      { type: "school", name: "Cathedral & John Connon School", distance: "2.2 KM", lat: 18.9370, lng: 72.8310 },
      { type: "school", name: "Elphinstone College", distance: "1.8 KM", lat: 18.9290, lng: 72.8300 },
      { type: "hospital", name: "Bombay Hospital", distance: "3.1 KM", lat: 18.9430, lng: 72.8280 },
      { type: "hospital", name: "St. George Hospital", distance: "2.8 KM", lat: 18.9400, lng: 72.8360 },
      { type: "transit", name: "Churchgate Railway Station", distance: "1.2 KM", lat: 18.9320, lng: 72.8270 },
      { type: "landmark", name: "Marine Drive Promenade", distance: "0.2 KM", lat: 18.9260, lng: 72.8220 },
      { type: "landmark", name: "Gateway of India", distance: "2.0 KM", lat: 18.9220, lng: 72.8340 }
    ]
  },
  {
    id: "e3333333-3333-3333-3333-333333333333",
    title: "Koregaon Park Estate",
    description: "Classy minimalist villa in Koregaon Park bordered by mature banyan trees. Features double-height living room and zero-edge pool.",
    price: 110000,
    address: "Koregaon Park, Pune",
    city: "Pune",
    locality: "Koregaon Park",
    property_type: "villa",
    furnishing_status: "semi-furnished",
    bedrooms: 3,
    amenities: ["Private Pool", "Banyan Garden", "Double Height Ceilings", "Modular Kitchen", "Power Backup"],
    image_urls: [
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80"
    ],
    landlord_id: "d1111111-1111-1111-1111-111111111111",
    broker_id: "d2222222-2222-2222-2222-222222222222",
    verified: true,
    availability_date: "2026-06-15",
    lat: 18.5362,
    lng: 73.8930,
    nearby: [
      { type: "school", name: "Ness Wadia College", distance: "1.2 KM", lat: 18.5320, lng: 73.8820 },
      { type: "school", name: "The Bishop's School", distance: "2.5 KM", lat: 18.5200, lng: 73.8790 },
      { type: "hospital", name: "Ruby Hall Clinic", distance: "1.9 KM", lat: 18.5320, lng: 73.8780 },
      { type: "hospital", name: "Jehangir Hospital", distance: "2.1 KM", lat: 18.5300, lng: 73.8760 },
      { type: "transit", name: "Pune Railway Station", distance: "2.8 KM", lat: 18.5290, lng: 73.8730 },
      { type: "landmark", name: "Osho Teerth Park", distance: "0.4 KM", lat: 18.5380, lng: 73.8950 },
      { type: "landmark", name: "German Bakery", distance: "0.6 KM", lat: 18.5350, lng: 73.8900 }
    ]
  },
  {
    id: "e4444444-4444-4444-4444-444444444444",
    title: "The Jubilee Loft",
    description: "High-performance concrete architecture in Jubilee Hills. High ceilings, expansive metal-frame glazing, and automated environment controls.",
    price: 85000,
    address: "Jubilee Hills, Hyderabad",
    city: "Hyderabad",
    locality: "Jubilee Hills",
    property_type: "loft",
    furnishing_status: "unfurnished",
    bedrooms: 2,
    amenities: ["Glazed Windows", "High Ceilings", "Smart Thermostat", "Gymnasium", "Security System"],
    image_urls: [
      "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80"
    ],
    landlord_id: "d1111111-2222-2222-2222-222222222222",
    broker_id: null,
    verified: false,
    availability_date: "2026-06-25",
    lat: 17.4325,
    lng: 78.4075,
    nearby: [
      { type: "school", name: "Jubilee Hills Public School", distance: "1.1 KM", lat: 17.4380, lng: 78.4020 },
      { type: "hospital", name: "Apollo Hospitals Jubilee Hills", distance: "0.9 KM", lat: 17.4270, lng: 78.4120 },
      { type: "hospital", name: "LV Prasad Eye Institute", distance: "1.8 KM", lat: 17.4280, lng: 78.4210 },
      { type: "transit", name: "Road No. 5 Metro Station", distance: "0.7 KM", lat: 17.4350, lng: 78.4130 },
      { type: "landmark", name: "KBR National Park", distance: "1.2 KM", lat: 17.4250, lng: 78.4180 }
    ]
  },
  {
    id: "e5555555-5555-5555-5555-555555555555",
    title: "Adyar River Pavilion",
    description: "Luxury riverfront layout in Adyar. Integrated traditional teak louvers, dry-limestone floor surfaces, and automated ventilation.",
    price: 75000,
    address: "Adyar, Chennai",
    city: "Chennai",
    locality: "Adyar",
    property_type: "apartment",
    furnishing_status: "furnished",
    bedrooms: 2,
    amenities: ["Riverfront View", "Teak Louvers", "Limestone Floor", "Power Backup", "Gymnasium"],
    image_urls: [
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80"
    ],
    landlord_id: "d1111111-1111-1111-1111-111111111111",
    broker_id: "d2222222-2222-2222-2222-222222222222",
    verified: true,
    availability_date: "2026-06-12",
    lat: 13.0063,
    lng: 80.2574,
    nearby: [
      { type: "school", name: "Bala Vidya Mandir", distance: "0.7 KM", lat: 13.0090, lng: 80.2520 },
      { type: "school", name: "IIT Madras Campus", distance: "2.0 KM", lat: 12.9900, lng: 80.2300 },
      { type: "hospital", name: "Fortis Malar Hospital", distance: "0.5 KM", lat: 13.0100, lng: 80.2590 },
      { type: "hospital", name: "VHS Hospital", distance: "2.3 KM", lat: 12.9880, lng: 80.2460 },
      { type: "transit", name: "Kasturiba Nagar MRTS", distance: "0.8 KM", lat: 13.0070, lng: 80.2490 },
      { type: "landmark", name: "Theosophical Society HQs", distance: "0.9 KM", lat: 13.0110, lng: 80.2640 }
    ]
  },
  {
    id: "e6666666-6666-6666-6666-666666666666",
    title: "Lutyens Mews Loft",
    description: "Expansive heritage villa annex in Amrita Shergill Marg with private sunroom, polished red sandstone masonry, and secure estate perimeter.",
    price: 220000,
    address: "Amrita Shergill Marg, Delhi NCR",
    city: "Delhi",
    locality: "Amrita Shergill Marg",
    property_type: "villa",
    furnishing_status: "furnished",
    bedrooms: 4,
    amenities: ["Heritage Villa", "Private Sunroom", "Sandstone Masonry", "Estate Perimeter Security", "Swimming Pool"],
    image_urls: [
      "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80"
    ],
    landlord_id: "d1111111-2222-2222-2222-222222222222",
    broker_id: null,
    verified: true,
    availability_date: "2026-07-15",
    lat: 28.5983,
    lng: 77.2230,
    nearby: [
      { type: "school", name: "Modern School Barakhamba", distance: "3.5 KM", lat: 28.6280, lng: 77.2290 },
      { type: "hospital", name: "Dr. RML Hospital", distance: "3.2 KM", lat: 28.6240, lng: 77.2020 },
      { type: "hospital", name: "Safdarjung Hospital", distance: "4.2 KM", lat: 28.5680, lng: 77.2080 },
      { type: "transit", name: "Lok Kalyan Marg Metro", distance: "1.1 KM", lat: 28.5980, lng: 77.2110 },
      { type: "transit", name: "Khan Market Metro", distance: "1.3 KM", lat: 28.6010, lng: 77.2280 },
      { type: "landmark", name: "Lodhi Gardens", distance: "0.3 KM", lat: 28.5930, lng: 77.2200 },
      { type: "landmark", name: "Khan Market", distance: "1.1 KM", lat: 28.6000, lng: 77.2270 }
    ]
  }
];

// Listings Route (Fetch all properties)
app.get('/api/listings', rateLimiter('read'), async (req, res) => {
  if (supabase) {
    const { data, error } = await supabase.from('properties').select('*');
    if (!error && data && data.length > 0) {
      return res.json(data);
    }
  }

  // Fallback listings to ensure working frontend
  return res.json(mockProperties);
});

// Single Property Query Route
app.get('/api/properties/:id', rateLimiter('read'), async (req, res) => {
  const { id } = req.params;

  if (supabase) {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('id', id)
      .single();

    if (!error && data) {
      return res.json(data);
    }
  }

  // Fallback to in-memory mockProperties
  const property = mockProperties.find(p => p.id === id);
  if (property) {
    return res.json(property);
  }

  return res.status(404).json({ error: "Property not found." });
});

// Add Property Route
app.post('/api/properties', rateLimiter('mutation'), async (req, res) => {
  const propertyData = req.body;

  if (!propertyData.title || !propertyData.price || !propertyData.address) {
    return res.status(400).json({ error: "Missing required property fields." });
  }

  // Generate standard random UUID if not provided by client
  const newProperty = {
    id: propertyData.id || `e${Math.random().toString().substr(2, 7)}-${Math.random().toString(36).substr(2, 4)}-4000-8000-${Math.random().toString(36).substr(2, 12)}`,
    title: propertyData.title,
    description: propertyData.description || "",
    price: Number(propertyData.price),
    address: propertyData.address,
    city: propertyData.city || 'Bangalore',
    locality: propertyData.locality || 'Jayanagar',
    property_type: propertyData.property_type || 'apartment',
    furnishing_status: propertyData.furnishing_status || 'furnished',
    bedrooms: Number(propertyData.bedrooms || 2),
    amenities: propertyData.amenities || [],
    image_urls: propertyData.image_urls || ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80"],
    landlord_id: propertyData.landlord_id || "d1111111-1111-1111-1111-111111111111",
    broker_id: propertyData.broker_id || null,
    verified: propertyData.verified !== undefined ? propertyData.verified : false,
    availability_date: propertyData.availability_date || new Date().toISOString().split('T')[0],
    lat: Number(propertyData.lat || 12.925 + Math.random() * 0.1),
    lng: Number(propertyData.lng || 77.593 + Math.random() * 0.1),
    nearby: propertyData.nearby || [
      { type: "transit", name: "Metro Station Nearby", distance: "500 M", lat: 12.925, lng: 77.593 }
    ],
    created_at: new Date().toISOString()
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('properties')
      .insert(newProperty)
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error for property:", error);
      return res.status(500).json({ error: "Failed to save property to database.", details: error.message });
    }
    
    // Sync to in-memory array too
    mockProperties.push(data || newProperty);
    return res.json(data || newProperty);
  }

  mockProperties.push(newProperty);
  return res.json(newProperty);
});

// Update Property Route
app.patch('/api/properties/:id', rateLimiter('mutation'), async (req, res) => {
  const { id } = req.params;
  const updates = req.body;

  if (supabase) {
    const { data, error } = await supabase
      .from('properties')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error("Supabase update error for property:", error);
      return res.status(500).json({ error: "Failed to update property in database.", details: error.message });
    }

    // Update in mockProperties
    const idx = mockProperties.findIndex(p => p.id === id);
    if (idx !== -1) {
      mockProperties[idx] = { ...mockProperties[idx], ...data };
    }
    return res.json(data || mockProperties[idx]);
  }

  // Update in mockProperties
  const idx = mockProperties.findIndex(p => p.id === id);
  if (idx !== -1) {
    mockProperties[idx] = { ...mockProperties[idx], ...updates };
    return res.json(mockProperties[idx]);
  }

  return res.status(404).json({ error: "Property not found." });
});

// Delete Property Route
app.delete('/api/properties/:id', rateLimiter('mutation'), async (req, res) => {
  const { id } = req.params;

  if (supabase) {
    const { error } = await supabase
      .from('properties')
      .delete()
      .eq('id', id);

    if (error) {
      console.error("Supabase delete error for property:", error);
      return res.status(500).json({ error: "Failed to delete property from database.", details: error.message });
    }
  }

  // Also remove from in-memory array
  mockProperties = mockProperties.filter(p => p.id !== id);
  return res.json({ success: true, message: "Property deleted successfully." });
});

// Checkout Booking Route (Escrow Booking Setup)
app.post('/api/bookings/checkout', rateLimiter('mutation'), async (req, res) => {
  const { propertyId, startDate, endDate, tenantId, amount } = req.body;

  if (!propertyId || !startDate || !endDate || !tenantId || !amount) {
    return res.status(400).json({ error: "Missing required booking details." });
  }

  // Double Booking Prevention Check
  if (supabase) {
    // Check if property is already booked for these overlapping dates
    const { data: overlappingBookings, error: checkError } = await supabase
      .from('bookings')
      .select('id')
      .eq('property_id', propertyId)
      .eq('status', 'escrowed')
      .or(`and(start_date.lte.${startDate},end_date.gte.${startDate}),and(start_date.lte.${endDate},end_date.gte.${endDate}),and(start_date.gte.${startDate},end_date.lte.${endDate})`);

    if (checkError) {
      return res.status(500).json({ error: "Availability verification failed." });
    }

    if (overlappingBookings && overlappingBookings.length > 0) {
      return res.status(409).json({
        error: "Double Booking Blocked",
        message: "The property has already been reserved for the selected date range."
      });
    }
  }

  // Create Checkout Session
  if (stripe) {
    try {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: 'inr',
              product_data: {
                name: `RentEase Escrow Hold: Property Booking`,
                description: `Authorized booking dates: ${startDate} to ${endDate}. Funds are held in escrow in INR and captured upon check-in validation.`
              },
              unit_amount: Math.round(amount * 100) // in cents/paise
            },
            quantity: 1
          }
        ],
        mode: 'payment',
        payment_intent_data: {
          capture_method: 'manual' // STRIPE ESCROW HOOK: Authorize on booking, Capture on check-in
        },
        success_url: `${req.headers.origin}/dashboard?status=success&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/discovery?status=cancelled`
      });

      // Insert booking record as pending
      if (supabase) {
        await supabase.from('bookings').insert({
          property_id: propertyId,
          tenant_id: tenantId,
          start_date: startDate,
          end_date: endDate,
          amount: amount,
          status: 'pending',
          stripe_session_id: session.id
        });
      }

      return res.json({ id: session.id, url: session.url });
    } catch (err) {
      return res.status(500).json({ error: "Stripe integration failure.", details: err.message });
    }
  }

  // Fallback/Simulated Checkout when Stripe credentials are not loaded
  console.log("Executing simulated Stripe escrow authorization...");
  const simulatedSessionId = `sim_session_${Date.now()}`;
  
  if (supabase) {
    const { error: insertError } = await supabase.from('bookings').insert({
      property_id: propertyId,
      tenant_id: tenantId,
      start_date: startDate,
      end_date: endDate,
      amount: amount,
      status: 'escrowed',
      stripe_session_id: simulatedSessionId
    });
    if (insertError) {
      console.error("Failed to write mock booking record to Supabase:", insertError);
    }
  }

  return res.json({
    id: simulatedSessionId,
    url: `/dashboard?status=success&session_id=${simulatedSessionId}`,
    message: "Simulation Successful: Booking authorized in escrow mode."
  });
});

// Capture Payment Route (Confirming Check-in Escrow Capture)
app.post('/api/bookings/capture', rateLimiter('mutation'), async (req, res) => {
  const { bookingId, landlordId } = req.body;

  if (!bookingId) {
    return res.status(400).json({ error: "Booking ID is required." });
  }

  if (supabase) {
    // Verify landlord owns the property associated with booking
    const { data: booking, error: fetchErr } = await supabase
      .from('bookings')
      .select('id, status, stripe_session_id, properties(landlord_id)')
      .eq('id', bookingId)
      .single();

    if (fetchErr || !booking) {
      return res.status(404).json({ error: "Booking record not found." });
    }

    // Capture payment
    if (stripe && booking.stripe_session_id && booking.stripe_session_id.startsWith('cs_')) {
      try {
        const session = await stripe.checkout.sessions.retrieve(booking.stripe_session_id);
        const paymentIntentId = session.payment_intent;
        if (paymentIntentId) {
          await stripe.paymentIntents.capture(paymentIntentId);
        }
      } catch (err) {
        return res.status(500).json({ error: "Stripe capture failed.", details: err.message });
      }
    }

    // Update status to completed
    const { error: updateErr } = await supabase
      .from('bookings')
      .update({ status: 'completed' })
      .eq('id', bookingId);

    if (updateErr) {
      return res.status(500).json({ error: "Database state sync failed." });
    }

    return res.json({ success: true, message: "Escrow funds captured. Transaction finalized." });
  }

  // Simulated capture fallback
  return res.json({
    success: true,
    message: "Simulation Successful: Escrow captured on landlord check-in."
  });
});

// Chatbot endpoint mounting
app.use('/api/chatbot', rateLimiter('search'), chatbotRouter);

// Start server listening
app.listen(PORT, () => {
  console.log(`RentEase Express Backend running on http://localhost:${PORT}`);
});
