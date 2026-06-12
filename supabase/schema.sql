-- RentEase Supabase SQL Schema
-- Sets up the database tables, relations, and row-level security (RLS) policies.

-- Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT NOT NULL,
    role TEXT CHECK (role IN ('tenant', 'landlord', 'broker', 'admin')) DEFAULT 'tenant',
    avatar_url TEXT,
    verified BOOLEAN DEFAULT false,
    commission_balance NUMERIC DEFAULT 0 CHECK (commission_balance >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to profiles" 
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Allow users to update their own profile" 
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Allow users to insert their own profile" 
    ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Trigger to automatically create a profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role, avatar_url, verified)
    VALUES (
        new.id,
        COALESCE(new.raw_user_meta_data->>'full_name', 'New User'),
        COALESCE(new.raw_user_meta_data->>'role', 'tenant'),
        new.raw_user_meta_data->>'avatar_url',
        COALESCE((new.raw_user_meta_data->>'role' = 'admin'), false) -- auto-verify admins
    );
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- Create properties table
CREATE TABLE IF NOT EXISTS public.properties (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price NUMERIC NOT NULL CHECK (price >= 0),
    address TEXT NOT NULL,
    city TEXT NOT NULL DEFAULT 'Bangalore',
    locality TEXT NOT NULL DEFAULT 'Jayanagar',
    property_type TEXT CHECK (property_type IN ('apartment', 'villa', 'loft', 'penthouse')) DEFAULT 'apartment',
    furnishing_status TEXT CHECK (furnishing_status IN ('furnished', 'semi-furnished', 'unfurnished')) DEFAULT 'furnished',
    bedrooms INTEGER DEFAULT 2 CHECK (bedrooms > 0),
    amenities TEXT[] DEFAULT '{}'::TEXT[],
    image_urls TEXT[] DEFAULT '{}'::TEXT[],
    landlord_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    broker_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    verified BOOLEAN DEFAULT false,
    availability_date DATE DEFAULT CURRENT_DATE,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS on properties
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to properties"
    ON public.properties FOR SELECT USING (true);

CREATE POLICY "Allow landlords or brokers to insert properties"
    ON public.properties FOR INSERT WITH CHECK (
        (auth.uid() = landlord_id OR auth.uid() = broker_id) AND 
        EXISTS (
            SELECT 1 FROM public.profiles 
            WHERE id = auth.uid() AND role IN ('landlord', 'broker')
        )
    );

CREATE POLICY "Allow owners to update properties"
    ON public.properties FOR UPDATE USING (
        auth.uid() = landlord_id OR auth.uid() = broker_id OR 
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "Allow owners to delete properties"
    ON public.properties FOR DELETE USING (
        auth.uid() = landlord_id OR auth.uid() = broker_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );


-- Create bookings/reservations table
CREATE TABLE IF NOT EXISTS public.bookings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE NOT NULL,
    tenant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    broker_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    amount NUMERIC NOT NULL CHECK (amount >= 0),
    monthly_rent NUMERIC NOT NULL CHECK (monthly_rent >= 0),
    security_deposit NUMERIC NOT NULL CHECK (security_deposit >= 0),
    brokerage_fee NUMERIC DEFAULT 0 CHECK (brokerage_fee >= 0),
    platform_fee NUMERIC NOT NULL CHECK (platform_fee >= 0),
    taxes NUMERIC DEFAULT 0 CHECK (taxes >= 0),
    status TEXT CHECK (status IN ('pending', 'escrowed', 'completed', 'cancelled')) DEFAULT 'pending',
    stripe_session_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT check_dates CHECK (start_date < end_date)
);

-- Enable RLS on bookings
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow parties or admin to view bookings"
    ON public.bookings FOR SELECT USING (
        auth.uid() = tenant_id OR 
        auth.uid() = (SELECT landlord_id FROM public.properties WHERE id = property_id) OR
        auth.uid() = broker_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "Allow tenants to insert bookings"
    ON public.bookings FOR INSERT WITH CHECK (
        auth.uid() = tenant_id
    );

CREATE POLICY "Allow parties to update bookings"
    ON public.bookings FOR UPDATE USING (
        auth.uid() = tenant_id OR 
        auth.uid() = (SELECT landlord_id FROM public.properties WHERE id = property_id) OR
        auth.uid() = broker_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );


-- Create payments table
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
    payer_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    payee_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    amount NUMERIC NOT NULL CHECK (amount >= 0),
    type TEXT CHECK (type IN ('rent', 'deposit', 'brokerage', 'platform_fee', 'taxes')),
    status TEXT CHECK (status IN ('pending', 'escrowed', 'completed', 'failed')) DEFAULT 'pending',
    stripe_payment_intent_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow related users to view payments"
    ON public.payments FOR SELECT USING (
        auth.uid() = payer_id OR auth.uid() = payee_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "Allow inserts from authorized roles"
    ON public.payments FOR INSERT WITH CHECK (
        auth.uid() = payer_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );


-- Create escrow transactions table
CREATE TABLE IF NOT EXISTS public.escrow_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
    amount NUMERIC NOT NULL CHECK (amount >= 0),
    status TEXT CHECK (status IN ('held', 'released', 'refunded')) DEFAULT 'held',
    release_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.escrow_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow related users to view escrow"
    ON public.escrow_transactions FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.bookings b
            WHERE b.id = booking_id AND (
                b.tenant_id = auth.uid() OR 
                b.broker_id = auth.uid() OR
                auth.uid() = (SELECT landlord_id FROM public.properties WHERE id = b.property_id)
            )
        ) OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );


-- Create notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT CHECK (type IN ('booking', 'payment', 'escrow', 'message', 'approval', 'maintenance')),
    read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow users to read own notifications"
    ON public.notifications FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Allow users to update own notifications"
    ON public.notifications FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Allow inserts of notifications"
    ON public.notifications FOR INSERT WITH CHECK (true);


-- Create reviews table
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE NOT NULL,
    author_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    comment TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read of reviews"
    ON public.reviews FOR SELECT USING (true);

CREATE POLICY "Allow logged in user to post review"
    ON public.reviews FOR INSERT WITH CHECK (auth.uid() = author_id);


-- Create maintenance requests table
CREATE TABLE IF NOT EXISTS public.maintenance_requests (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE NOT NULL,
    tenant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT CHECK (status IN ('pending', 'in_progress', 'resolved')) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.maintenance_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow related users to view maintenance"
    ON public.maintenance_requests FOR SELECT USING (
        auth.uid() = tenant_id OR
        auth.uid() = (SELECT landlord_id FROM public.properties WHERE id = property_id) OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "Allow tenant to create maintenance"
    ON public.maintenance_requests FOR INSERT WITH CHECK (auth.uid() = tenant_id);

CREATE POLICY "Allow landlord or admin to update status"
    ON public.maintenance_requests FOR UPDATE USING (
        auth.uid() = (SELECT landlord_id FROM public.properties WHERE id = property_id) OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );


-- Conversations table
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    participants UUID[] NOT NULL,
    last_message TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow participants to view conversations"
    ON public.conversations FOR SELECT USING (auth.uid() = ANY(participants));

CREATE POLICY "Allow participants to create conversations"
    ON public.conversations FOR INSERT WITH CHECK (auth.uid() = ANY(participants));


-- Messages table
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    conversation_id UUID REFERENCES public.conversations(id) ON DELETE CASCADE NOT NULL,
    sender_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    text TEXT,
    image_url TEXT,
    status TEXT CHECK (status IN ('sending', 'delivered', 'seen')) DEFAULT 'sending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow participants to view messages"
    ON public.messages FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.conversations c 
            WHERE c.id = conversation_id AND auth.uid() = ANY(c.participants)
        )
    );

CREATE POLICY "Allow participant to send messages"
    ON public.messages FOR INSERT WITH CHECK (
        auth.uid() = sender_id AND
        EXISTS (
            SELECT 1 FROM public.conversations c 
            WHERE c.id = conversation_id AND auth.uid() = ANY(c.participants)
        )
    );

CREATE POLICY "Allow participant to update message status"
    ON public.messages FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.conversations c 
            WHERE c.id = conversation_id AND auth.uid() = ANY(c.participants)
        )
    );


-- RentEase Plus Subscription & Receipts Extensions

-- 1. Add columns to profiles if they do not exist
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_premium BOOLEAN DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS membership_tier TEXT DEFAULT 'free' CHECK (membership_tier IN ('free', 'monthly', 'annual'));

-- 2. Create receipts table
CREATE TABLE IF NOT EXISTS public.receipts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    payment_id UUID REFERENCES public.payments(id) ON DELETE CASCADE NOT NULL,
    booking_id UUID REFERENCES public.bookings(id) ON DELETE CASCADE NOT NULL,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE NOT NULL,
    tenant_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    receipt_number TEXT UNIQUE NOT NULL,
    transaction_id TEXT NOT NULL,
    booking_reference TEXT NOT NULL,
    tenant_name TEXT NOT NULL,
    property_name TEXT NOT NULL,
    property_address TEXT NOT NULL,
    monthly_rent NUMERIC NOT NULL,
    security_deposit NUMERIC NOT NULL,
    brokerage_fee NUMERIC NOT NULL,
    platform_fee NUMERIC NOT NULL,
    taxes NUMERIC NOT NULL,
    total_paid NUMERIC NOT NULL,
    payment_date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    payment_method TEXT NOT NULL,
    escrow_status TEXT NOT NULL
);

-- 3. Enable RLS on receipts
ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow related users to view receipts"
    ON public.receipts FOR SELECT USING (
        auth.uid() = tenant_id OR
        auth.uid() = (SELECT landlord_id FROM public.properties WHERE id = property_id) OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

CREATE POLICY "Allow inserts of receipts from verified tenants or admin"
    ON public.receipts FOR INSERT WITH CHECK (
        auth.uid() = tenant_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- ==========================================
-- SEED DATA FOR TESTING
-- ==========================================

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Seed default profiles (via auth.users insertion)
-- Seed Landlord 1 (Adrian Vance)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
VALUES 
('d1111111-1111-1111-1111-111111111111', 'landlord1@test.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Adrian Vance","role":"landlord"}', now(), now(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, role, avatar_url, verified, commission_balance, is_premium, membership_tier)
VALUES 
('d1111111-1111-1111-1111-111111111111', 'Adrian Vance', 'landlord', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80', true, 0, false, 'free')
ON CONFLICT (id) DO NOTHING;

-- Seed Landlord 2 (Elena Rostova)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
VALUES 
('d1111111-2222-2222-2222-222222222222', 'landlord2@test.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Elena Rostova","role":"landlord"}', now(), now(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, role, avatar_url, verified, commission_balance, is_premium, membership_tier)
VALUES 
('d1111111-2222-2222-2222-222222222222', 'Elena Rostova', 'landlord', 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80', true, 0, false, 'free')
ON CONFLICT (id) DO NOTHING;

-- Seed Broker (Marcus Kane)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
VALUES 
('d2222222-2222-2222-2222-222222222222', 'broker@test.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Marcus Kane","role":"broker"}', now(), now(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, role, avatar_url, verified, commission_balance, is_premium, membership_tier)
VALUES 
('d2222222-2222-2222-2222-222222222222', 'Marcus Kane', 'broker', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=100&q=80', true, 15400, false, 'free')
ON CONFLICT (id) DO NOTHING;

-- Seed Admin (Sarah Connor)
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, role, aud)
VALUES 
('d4444444-4444-4444-4444-444444444444', 'admin@test.com', crypt('password123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Sarah Connor","role":"admin"}', now(), now(), 'authenticated', 'authenticated')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, full_name, role, avatar_url, verified, commission_balance, is_premium, membership_tier)
VALUES 
('d4444444-4444-4444-4444-444444444444', 'Sarah Connor', 'admin', 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80', true, 0, false, 'free')
ON CONFLICT (id) DO NOTHING;


-- 2. Seed properties (listings) with valid UUIDs
INSERT INTO public.properties (id, title, description, price, address, city, locality, property_type, furnishing_status, bedrooms, amenities, image_urls, landlord_id, broker_id, verified, availability_date, lat, lng)
VALUES 
(
  'e1111111-1111-1111-1111-111111111111', 
  'The Gulmohar Pavilion', 
  'A modern low-rise sanctuary in Jayanagar. Features a private courtyard garden, handcrafted teak woodwork, and open-plan light corridors.', 
  95000, 
  'Jayanagar, Bangalore', 
  'Bangalore', 
  'Jayanagar', 
  'villa', 
  'furnished', 
  3, 
  ARRAY['Courtyard Garden', 'Teak Woodwork', 'Modular Kitchen', 'Power Backup', 'Gymnasium', 'Security System'], 
  ARRAY['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80'], 
  'd1111111-1111-1111-1111-111111111111', 
  'd2222222-2222-2222-2222-222222222222', 
  true, 
  '2026-06-20', 
  12.9250, 
  77.5938
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, description, price, address, city, locality, property_type, furnishing_status, bedrooms, amenities, image_urls, landlord_id, broker_id, verified, availability_date, lat, lng)
VALUES 
(
  'e2222222-2222-2222-2222-222222222222', 
  'Marine Vista Suite', 
  'Art-deco inspired sea-facing duplex in Nariman Point. Polished terrazzo surfaces, high-ceilings, and private elevator access.', 
  180000, 
  'Nariman Point, Mumbai', 
  'Mumbai', 
  'Nariman Point', 
  'penthouse', 
  'furnished', 
  4, 
  ARRAY['Sea View', 'Private Elevator', 'Terrazzo Flooring', 'Swimming Pool', 'Automation System', 'Security System'], 
  ARRAY['https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80'], 
  'd1111111-2222-2222-2222-222222222222', 
  NULL, 
  true, 
  '2026-07-01', 
  18.9256, 
  72.8242
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, description, price, address, city, locality, property_type, furnishing_status, bedrooms, amenities, image_urls, landlord_id, broker_id, verified, availability_date, lat, lng)
VALUES 
(
  'e3333333-3333-3333-3333-333333333333', 
  'Koregaon Park Estate', 
  'Classy minimalist villa in Koregaon Park bordered by mature banyan trees. Features double-height living room and zero-edge pool.', 
  110000, 
  'Koregaon Park, Pune', 
  'Pune', 
  'Koregaon Park', 
  'villa', 
  'semi-furnished', 
  3, 
  ARRAY['Private Pool', 'Banyan Garden', 'Double Height Ceilings', 'Modular Kitchen', 'Power Backup'], 
  ARRAY['https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80'], 
  'd1111111-1111-1111-1111-111111111111', 
  'd2222222-2222-2222-2222-222222222222', 
  true, 
  '2026-06-15', 
  18.5362, 
  73.8930
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, description, price, address, city, locality, property_type, furnishing_status, bedrooms, amenities, image_urls, landlord_id, broker_id, verified, availability_date, lat, lng)
VALUES 
(
  'e4444444-4444-4444-4444-444444444444', 
  'The Jubilee Loft', 
  'High-performance concrete architecture in Jubilee Hills. High ceilings, expansive metal-frame glazing, and automated environment controls.', 
  85000, 
  'Jubilee Hills, Hyderabad', 
  'Hyderabad', 
  'Jubilee Hills', 
  'loft', 
  'unfurnished', 
  2, 
  ARRAY['Glazed Windows', 'High Ceilings', 'Smart Thermostat', 'Gymnasium', 'Security System'], 
  ARRAY['https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80'], 
  'd1111111-2222-2222-2222-222222222222', 
  NULL, 
  false, 
  '2026-06-25', 
  17.4325, 
  78.4075
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, description, price, address, city, locality, property_type, furnishing_status, bedrooms, amenities, image_urls, landlord_id, broker_id, verified, availability_date, lat, lng)
VALUES 
(
  'e5555555-5555-5555-5555-555555555555', 
  'Adyar River Pavilion', 
  'Luxury riverfront layout in Adyar. Integrated traditional teak louvers, dry-limestone floor surfaces, and automated ventilation.', 
  75000, 
  'Adyar, Chennai', 
  'Chennai', 
  'Adyar', 
  'apartment', 
  'furnished', 
  2, 
  ARRAY['Riverfront View', 'Teak Louvers', 'Limestone Floor', 'Power Backup', 'Gymnasium'], 
  ARRAY['https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80'], 
  'd1111111-1111-1111-1111-111111111111', 
  'd2222222-2222-2222-2222-222222222222', 
  true, 
  '2026-06-12', 
  13.0063, 
  80.2574
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, title, description, price, address, city, locality, property_type, furnishing_status, bedrooms, amenities, image_urls, landlord_id, broker_id, verified, availability_date, lat, lng)
VALUES 
(
  'e6666666-6666-6666-6666-666666666666', 
  'Lutyens Mews Loft', 
  'Expansive heritage villa annex in Amrita Shergill Marg with private sunroom, polished red sandstone masonry, and secure estate perimeter.', 
  220000, 
  'Amrita Shergill Marg, Delhi NCR', 
  'Delhi', 
  'Amrita Shergill Marg', 
  'villa', 
  'furnished', 
  4, 
  ARRAY['Heritage Villa', 'Private Sunroom', 'Sandstone Masonry', 'Estate Perimeter Security', 'Swimming Pool'], 
  ARRAY['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80'], 
  'd1111111-2222-2222-2222-222222222222', 
  NULL, 
  true, 
  '2026-07-15', 
  28.5983, 
  77.2230
)
ON CONFLICT (id) DO NOTHING;

