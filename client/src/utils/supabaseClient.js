import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

let client = null;
let isMocked = false;

if (supabaseUrl && supabaseAnonKey && supabaseUrl.includes('supabase.co')) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
    console.log("Supabase Client initialized on frontend.");
  } catch (e) {
    console.error("Failed to initialize Supabase client, running in mock mode:", e);
    isMocked = true;
  }
} else {
  console.warn("Supabase credentials missing on frontend. Emulating client-side actions.");
  isMocked = true;
}

if (isMocked) {
  const initializeLocalStorage = () => {
    // 1. Profiles (Tenant, Landlord, Broker, Admin)
    if (!localStorage.getItem('rentease_profiles')) {
      localStorage.setItem('rentease_profiles', JSON.stringify([
        { 
          id: 'd3333333-3333-3333-3333-333333333333', 
          full_name: 'Julian Cole', 
          role: 'tenant', 
          avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
          verified: true,
          commission_balance: 0,
          is_premium: false,
          membership_tier: 'free'
        },
        { 
          id: 'd1111111-1111-1111-1111-111111111111', 
          full_name: 'Adrian Vance', 
          role: 'landlord', 
          avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80',
          verified: true,
          commission_balance: 0,
          is_premium: false,
          membership_tier: 'free'
        },
        { 
          id: 'd1111111-2222-2222-2222-222222222222', 
          full_name: 'Elena Rostova', 
          role: 'landlord', 
          avatar_url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80',
          verified: true,
          commission_balance: 0,
          is_premium: false,
          membership_tier: 'free'
        },
        { 
          id: 'd2222222-2222-2222-2222-222222222222', 
          full_name: 'Marcus Kane', 
          role: 'broker', 
          avatar_url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80',
          verified: true,
          commission_balance: 15400,
          is_premium: false,
          membership_tier: 'free'
        },
        { 
          id: 'd4444444-4444-4444-4444-444444444444', 
          full_name: 'Sarah Connor', 
          role: 'admin', 
          avatar_url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80',
          verified: true,
          commission_balance: 0,
          is_premium: false,
          membership_tier: 'free'
        }
      ]));
    }

    // 2. Properties (with locality, type, specs, amenities, broker mappings)
    if (!localStorage.getItem('rentease_properties')) {
      localStorage.setItem('rentease_properties', JSON.stringify([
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
      ]));
    }

    // 3. Bookings
    if (!localStorage.getItem('rentease_bookings')) {
      localStorage.setItem('rentease_bookings', JSON.stringify([
        {
          id: 'booking-1-id',
          property_id: 'e1111111-1111-1111-1111-111111111111',
          tenant_id: 'd3333333-3333-3333-3333-333333333333',
          broker_id: 'd2222222-2222-2222-2222-222222222222',
          start_date: '2026-06-20',
          end_date: '2026-07-20',
          amount: 113050,
          monthly_rent: 95000,
          security_deposit: 15000,
          brokerage_fee: 1500,
          platform_fee: 1000,
          taxes: 550,
          status: 'escrowed',
          stripe_session_id: 'sim_session_initial',
          created_at: new Date().toISOString()
        }
      ]));
    }

    // 4. Payments
    if (!localStorage.getItem('rentease_payments')) {
      localStorage.setItem('rentease_payments', JSON.stringify([
        {
          id: 'pay-1-id',
          booking_id: 'booking-1-id',
          payer_id: 'd3333333-3333-3333-3333-333333333333',
          payee_id: 'd1111111-1111-1111-1111-111111111111',
          amount: 113050,
          type: 'deposit',
          status: 'escrowed',
          stripe_payment_intent_id: 'pi_mock_1',
          created_at: new Date().toISOString()
        }
      ]));
    }

    // 5. Escrow Transactions
    if (!localStorage.getItem('rentease_escrow_transactions')) {
      localStorage.setItem('rentease_escrow_transactions', JSON.stringify([
        {
          id: 'escrow-1-id',
          booking_id: 'booking-1-id',
          amount: 113050,
          status: 'held',
          release_date: '2026-06-27',
          created_at: new Date().toISOString()
        }
      ]));
    }

    // 6. Conversations
    if (!localStorage.getItem('rentease_conversations')) {
      localStorage.setItem('rentease_conversations', JSON.stringify([
        { 
          id: 'conv-1-id', 
          participants: ['d1111111-1111-1111-1111-111111111111', 'd3333333-3333-3333-3333-333333333333'], 
          last_message: 'Is the pavilion available for viewing?', 
          updated_at: new Date().toISOString() 
        },
        {
          id: 'conv-2-id',
          participants: ['d2222222-2222-2222-2222-222222222222', 'd3333333-3333-3333-3333-333333333333'],
          last_message: 'Hi Julian, I can assist you with your viewing requests.',
          updated_at: new Date(Date.now() - 3600000).toISOString()
        }
      ]));
    }

    // 7. Messages
    if (!localStorage.getItem('rentease_messages')) {
      localStorage.setItem('rentease_messages', JSON.stringify([
        { id: 'msg-1-id', conversation_id: 'conv-1-id', sender_id: 'd3333333-3333-3333-3333-333333333333', text: 'Greetings. I am interested in The Gulmohar Pavilion.', created_at: new Date(Date.now() - 3600000).toISOString(), status: 'seen' },
        { id: 'msg-2-id', conversation_id: 'conv-1-id', sender_id: 'd1111111-1111-1111-1111-111111111111', text: 'Hello, Julian. Yes, it is open for bookings. What dates are you considering?', created_at: new Date(Date.now() - 1800000).toISOString(), status: 'seen' },
        { id: 'msg-3-id', conversation_id: 'conv-1-id', sender_id: 'd3333333-3333-3333-3333-333333333333', text: 'Is the pavilion available for viewing?', created_at: new Date().toISOString(), status: 'seen' },
        { id: 'msg-4-id', conversation_id: 'conv-2-id', sender_id: 'd2222222-2222-2222-2222-222222222222', text: 'Hi Julian, I can assist you with your viewing requests.', created_at: new Date(Date.now() - 3600000).toISOString(), status: 'seen' }
      ]));
    }

    // 8. Notifications
    if (!localStorage.getItem('rentease_notifications')) {
      localStorage.setItem('rentease_notifications', JSON.stringify([
        {
          id: 'notif-1-id',
          user_id: 'tenant-1-id',
          title: 'Escrow Confirmed',
          message: 'Your payment of ₹113,050 for The Gulmohar Pavilion is secured in escrow.',
          type: 'escrow',
          read: false,
          created_at: new Date().toISOString()
        },
        {
          id: 'notif-2-id',
          user_id: 'landlord-1-id',
          title: 'New Booking Request',
          message: 'Julian Cole has initiated an escrow checkout for The Gulmohar Pavilion.',
          type: 'booking',
          read: false,
          created_at: new Date().toISOString()
        }
      ]));
    }

    // 9. Reviews
    if (!localStorage.getItem('rentease_reviews')) {
      localStorage.setItem('rentease_reviews', JSON.stringify([
        {
          id: 'rev-1-id',
          property_id: 'obsidian-loft-id',
          author_id: 'tenant-1-id',
          rating: 5,
          comment: 'Exquisite low-rise architect design. The courtyard banyan views are breathtaking.',
          created_at: new Date(Date.now() - 86400000 * 5).toISOString()
        }
      ]));
    }

    // 10. Maintenance Requests
    if (!localStorage.getItem('rentease_maintenance_requests')) {
      localStorage.setItem('rentease_maintenance_requests', JSON.stringify([
        {
          id: 'maint-1-id',
          property_id: 'obsidian-loft-id',
          tenant_id: 'tenant-1-id',
          title: 'Teak Louver Repair',
          description: 'The balcony teak panels are sticking during high humidity periods. Needs polishing or sanding alignment.',
          status: 'pending',
          created_at: new Date().toISOString()
        }
      ]));
    }

    // 11. Receipts
    if (!localStorage.getItem('rentease_receipts')) {
      localStorage.setItem('rentease_receipts', JSON.stringify([
        {
          id: 'rec-1-id',
          payment_id: 'pay-1-id',
          booking_id: 'booking-1-id',
          property_id: 'obsidian-loft-id',
          tenant_id: 'tenant-1-id',
          receipt_number: 'RE-REC-930281',
          transaction_id: 'txn_Stripe_3290182',
          booking_reference: 'BK-RE-99201',
          tenant_name: 'Julian Cole',
          property_name: 'The Gulmohar Pavilion',
          property_address: 'Jayanagar, Bangalore',
          monthly_rent: 95000,
          security_deposit: 15000,
          brokerage_fee: 1500,
          platform_fee: 1000,
          taxes: 550,
          total_paid: 113050,
          payment_date: new Date().toISOString(),
          payment_method: 'Card ending in 4242',
          escrow_status: 'held'
        }
      ]));
    }
  };

  initializeLocalStorage();

  const getDB = (table) => JSON.parse(localStorage.getItem(`rentease_${table}`) || '[]');
  const setDB = (table, data) => localStorage.setItem(`rentease_${table}`, JSON.stringify(data));

  // Mock builder pattern to mimic Supabase client syntax
  const mockQueryBuilder = (tableName) => {
    let data = getDB(tableName);
    let selectFields = '*';
    let filters = [];
    let isSingle = false;

    const builder = {
      select: (fields) => {
        selectFields = fields || '*';
        return builder;
      },
      eq: (column, value) => {
        filters.push({ column, value, type: 'eq' });
        return builder;
      },
      neq: (column, value) => {
        filters.push({ column, value, type: 'neq' });
        return builder;
      },
      in: (column, valuesArray) => {
        filters.push({ column, value: valuesArray, type: 'in' });
        return builder;
      },
      gte: (column, value) => {
        filters.push({ column, value, type: 'gte' });
        return builder;
      },
      lte: (column, value) => {
        filters.push({ column, value, type: 'lte' });
        return builder;
      },
      or: (conditionString) => {
        // Fallback filter bypass helper
        return builder;
      },
      single: () => {
        isSingle = true;
        return builder;
      },
      order: (column, { ascending = true } = {}) => {
        data.sort((a, b) => {
          if (a[column] < b[column]) return ascending ? -1 : 1;
          if (a[column] > b[column]) return ascending ? 1 : -1;
          return 0;
        });
        return builder;
      },
      limit: (count) => {
        data = data.slice(0, count);
        return builder;
      },
      insert: async (payload) => {
        const payloadArray = Array.isArray(payload) ? payload : [payload];
        const newRecords = payloadArray.map(item => ({
          id: item.id || `mock-${tableName}-${Math.random().toString(36).substr(2, 9)}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...item
        }));
        
        const currentData = getDB(tableName);
        setDB(tableName, [...currentData, ...newRecords]);

        // Triggers for chatbot / last messages sync
        if (tableName === 'messages') {
          const msg = newRecords[0];
          const convs = getDB('conversations');
          const matchedIndex = convs.findIndex(c => c.id === msg.conversation_id);
          if (matchedIndex !== -1) {
            convs[matchedIndex].last_message = msg.text || '[Attachment]';
            convs[matchedIndex].updated_at = new Date().toISOString();
            setDB('conversations', convs);
          }
        }

        return { data: isSingle ? newRecords[0] : newRecords, error: null };
      },
      update: async (payload) => {
        const currentData = getDB(tableName);
        let updatedCount = 0;
        const nextData = currentData.map(item => {
          const matches = filters.every(f => {
            if (f.type === 'eq') return item[f.column] === f.value;
            if (f.type === 'neq') return item[f.column] !== f.value;
            if (f.type === 'in') return Array.isArray(f.value) && f.value.includes(item[f.column]);
            if (f.type === 'gte') return item[f.column] >= f.value;
            if (f.type === 'lte') return item[f.column] <= f.value;
            return true;
          });
          if (matches) {
            updatedCount++;
            return { ...item, ...payload, updated_at: new Date().toISOString() };
          }
          return item;
        });
        setDB(tableName, nextData);
        return { data: null, error: null, count: updatedCount };
      },
      delete: async () => {
        const currentData = getDB(tableName);
        const nextData = currentData.filter(item => {
          const matches = filters.every(f => {
            if (f.type === 'eq') return item[f.column] === f.value;
            if (f.type === 'neq') return item[f.column] !== f.value;
            if (f.type === 'in') return Array.isArray(f.value) && f.value.includes(item[f.column]);
            if (f.type === 'gte') return item[f.column] >= f.value;
            if (f.type === 'lte') return item[f.column] <= f.value;
            return true;
          });
          return !matches;
        });
        setDB(tableName, nextData);
        return { data: null, error: null };
      },
      then: (resolve) => {
        let result = [...data];
        filters.forEach(f => {
          if (f.type === 'eq') {
            result = result.filter(item => item[f.column] === f.value);
          } else if (f.type === 'neq') {
            result = result.filter(item => item[f.column] !== f.value);
          } else if (f.type === 'in') {
            result = result.filter(item => Array.isArray(f.value) && f.value.includes(item[f.column]));
          } else if (f.type === 'gte') {
            result = result.filter(item => item[f.column] >= f.value);
          } else if (f.type === 'lte') {
            result = result.filter(item => item[f.column] <= f.value);
          }
        });

        // Resolve relations / Joins
        if (selectFields.includes('properties(*)') || selectFields.includes('properties')) {
          const props = getDB('properties');
          result = result.map(item => {
            const matchedProp = props.find(p => p.id === item.property_id);
            return { ...item, properties: matchedProp || null };
          });
        }
        if (selectFields.includes('profiles(*)') || selectFields.includes('profiles')) {
          const profiles = getDB('profiles');
          result = result.map(item => {
            const matchedProfile = profiles.find(p => p.id === (item.landlord_id || item.tenant_id || item.sender_id || item.payer_id || item.payee_id));
            return { ...item, profiles: matchedProfile || null };
          });
        }
        if (selectFields.includes('bookings(*)') || selectFields.includes('bookings')) {
          const bookings = getDB('bookings');
          result = result.map(item => {
            const matchedBooking = bookings.find(b => b.id === item.booking_id);
            return { ...item, bookings: matchedBooking || null };
          });
        }

        if (isSingle) {
          resolve({ data: result[0] || null, error: result.length === 0 ? { message: 'Not Found' } : null });
        } else {
          resolve({ data: result, error: null });
        }
      }
    };

    return builder;
  };

  client = {
    auth: {
      signUp: async ({ email, password, options = {} }) => {
        const profiles = getDB('profiles');
        const nextUserId = `usr-${Math.random().toString(36).substr(2, 9)}`;
        const userMetadata = options.data || {};
        
        const newProfile = {
          id: nextUserId,
          full_name: userMetadata.full_name || 'Guest User',
          role: userMetadata.role || 'tenant',
          email: email, // Store email to allow mock logins
          avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userMetadata.full_name || 'Guest')}`,
          verified: userMetadata.role === 'admin' ? true : false,
          commission_balance: userMetadata.role === 'broker' ? 5000 : 0,
          created_at: new Date().toISOString()
        };

        profiles.push(newProfile);
        setDB('profiles', profiles);

        const mockUser = {
          id: nextUserId,
          email,
          user_metadata: userMetadata,
          aud: 'authenticated',
          role: 'authenticated'
        };

        localStorage.setItem('rentease_session_user', JSON.stringify(mockUser));
        
        if (client.auth._listener) {
          client.auth._listener('SIGNED_IN', { user: mockUser, access_token: 'mock-jwt-token' });
        }

        return { data: { user: mockUser, session: { access_token: 'mock-jwt-token', user: mockUser } }, error: null };
      },
      signInWithPassword: async ({ email, password }) => {
        const profiles = getDB('profiles');
        
        // Search first for custom registered profiles by email
        let matchedProfile = profiles.find(p => p.email === email);
        
        // Fallback checks for test standard emails
        if (!matchedProfile) {
          if (email === 'tenant@test.com' || email.includes('tenant')) {
            matchedProfile = profiles.find(p => p.role === 'tenant');
          } else if (email === 'landlord@test.com' || email.includes('landlord')) {
            matchedProfile = profiles.find(p => p.role === 'landlord');
          } else if (email === 'broker@test.com' || email.includes('broker')) {
            matchedProfile = profiles.find(p => p.role === 'broker');
          } else if (email === 'admin@test.com' || email.includes('admin')) {
            matchedProfile = profiles.find(p => p.role === 'admin');
          } else {
            matchedProfile = profiles[0];
          }
        }

        if (!matchedProfile) {
          matchedProfile = {
            id: 'tenant-1-id',
            full_name: 'Julian Cole',
            role: 'tenant',
            avatar_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80',
            verified: true,
            commission_balance: 0,
            is_premium: false,
            membership_tier: 'free'
          };
        }

        const mockUser = {
          id: matchedProfile.id,
          email,
          user_metadata: {
            full_name: matchedProfile.full_name,
            role: matchedProfile.role,
            avatar_url: matchedProfile.avatar_url,
            is_premium: matchedProfile.is_premium || false,
            membership_tier: matchedProfile.membership_tier || 'free'
          },
          aud: 'authenticated',
          role: 'authenticated'
        };

        localStorage.setItem('rentease_session_user', JSON.stringify(mockUser));

        if (client.auth._listener) {
          client.auth._listener('SIGNED_IN', { user: mockUser, access_token: 'mock-jwt-token' });
        }

        return { data: { user: mockUser, session: { access_token: 'mock-jwt-token', user: mockUser } }, error: null };
      },
      signOut: async () => {
        localStorage.removeItem('rentease_session_user');
        if (client.auth._listener) {
          client.auth._listener('SIGNED_OUT', null);
        }
        return { error: null };
      },
      getSession: async () => {
        const user = JSON.parse(localStorage.getItem('rentease_session_user'));
        if (user) {
          return { data: { session: { user, access_token: 'mock-jwt-token' } }, error: null };
        }
        return { data: { session: null }, error: null };
      },
      getUser: async () => {
        const user = JSON.parse(localStorage.getItem('rentease_session_user'));
        if (user) {
          return { data: { user }, error: null };
        }
        return { data: { user: null }, error: null };
      },
      onAuthStateChange: (callback) => {
        client.auth._listener = callback;
        const user = JSON.parse(localStorage.getItem('rentease_session_user'));
        if (user) {
          callback('SIGNED_IN', { user, access_token: 'mock-jwt-token' });
        } else {
          callback('SIGNED_OUT', null);
        }
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                client.auth._listener = null;
              }
            }
          }
        };
      },
      _listener: null
    },
    from: (tableName) => mockQueryBuilder(tableName),
    channel: (channelName) => ({
      on: (type, options, callback) => {
        const storageCallback = (e) => {
          if (e.key === `rentease_${channelName}`) {
            const parsed = JSON.parse(e.newValue);
            callback({ new: parsed[parsed.length - 1] });
          }
        };
        window.addEventListener('storage', storageCallback);
        return {
          subscribe: () => {
            console.log(`Subscribed to mock Supabase channel: ${channelName}`);
            return {
              unsubscribe: () => {
                window.removeEventListener('storage', storageCallback);
              }
            };
          }
        };
      }
    }),
    removeChannel: (channel) => {
      console.log("Mock removing channel");
      if (channel && typeof channel.unsubscribe === 'function') {
        channel.unsubscribe();
      }
    }
  };
}

export const supabase = client;
export const isSupabaseMocked = isMocked;
