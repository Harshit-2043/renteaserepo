# Implementation Plan - RentEase Marketplace Transformation

This plan outlines the architecture, database schema, component changes, and new features required to transform RentEase from a premium UI prototype into a production-ready rental marketplace with multi-role dashboards (Tenant, Landlord, Broker, Admin), robust escrow checkouts, advanced searches, and live telemetry.

## User Review Required

> [!IMPORTANT]
> **Supabase Key Integration & Fallback Mode**: The system will support full production-ready Supabase tables and RLS rules. To allow local development and testing without credentials, the client-side `supabaseClient.js` will feature an extended local storage mock database mapping 1-to-1 to the production schema.
> **Scope of Dashboards**: Four distinct dashboard interfaces will be created in the application, and the user's role metadata will dynamically control routing, available actions, and sidebar analytics.

---

## Proposed Database Schema & RLS Policies

We will update [supabase/schema.sql](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/supabase/schema.sql) to add or enrich the following tables:

1. **`profiles`**: Enrichment to support roles: `'tenant'`, `'landlord'`, `'broker'`, `'admin'`. Includes `verified`, `commission_balance`.
2. **`properties`**: Add columns for furnishing status, bedrooms, detailed specs, amenities text array, city, locality, availability date, broker ID, verification status.
3. **`bookings`**: Add monthly rent, security deposit, platform fee, brokerage fee, taxes, custom status checking.
4. **`payments`**: Track transaction histories with categories (rent, deposit, brokerage, platform fee) and success/failure logs.
5. **`escrow_transactions`**: Trace security holding dates and capture releases.
6. **`notifications`**: User alerts for booking updates, payments, escrows, approvals, maintenance, messages.
7. **`reviews`**: Ratings and comments for listings.
8. **`maintenance_requests`**: Tenant requests to landlords with status updates.

Row Level Security (RLS) policies will be added to restrict edit/insert operations to verified role-clearances while allowing public reads on approved listings.

---

## Proposed Changes

### Database & Client-Side Configuration

#### [MODIFY] [schema.sql](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/supabase/schema.sql)
- Redefine roles and add new tables (`payments`, `escrow_transactions`, `notifications`, `reviews`, `maintenance_requests`).
- Set up RLS triggers on new user creation to auto-populate the database user profiles.

#### [MODIFY] [supabaseClient.js](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/utils/supabaseClient.js)
- Extend mock query builders to fully support multi-role logins, listings addition/deletion, booking creations, payments insertion, chat histories, notifications, and reviews.
- Populate detailed dummy properties with realistic locations, furnishing stats, bedroom counts, nearby schools, metro status, and landlord/broker assignments.

---

### Core UI Pages & Component Restructure

#### [MODIFY] [Navbar.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/components/Navbar.jsx)
- Update visual triggers to add a dynamic real-time **Notification Center** dropdown showing unread status alerts.
- Filter tab selections depending on role:
  - Tenants see: discovery, chat, dashboard.
  - Landlords/Brokers see: listings manager, chat, dashboard.
  - Admins see: moderation queue, analytics desk, escrow audits.

#### [MODIFY] [Auth.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/pages/Auth.jsx)
- Extend registration role selection to include Broker and Admin.
- Add quick-login hints for all four test profiles (Tenant, Landlord, Broker, Admin).

#### [NEW] [PropertyDetail.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/pages/PropertyDetail.jsx)
- High-resolution slider/carousel for multi-images.
- Nearby amenities summary (schools, transit, hospitals) with high-end premium icons.
- Availability calendar and interactive location card.
- Broker/Landlord details block and "Verified Property" badge.
- Similar properties matching algorithm.

#### [MODIFY] [Discovery.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/pages/Discovery.jsx)
- Add advanced search overlays: filter by city, locality, budget, bedrooms, furnishing status, availability date, and amenities.
- Connect card selection directly to the new `PropertyDetail` panel.

#### [NEW] [Checkout.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/pages/Checkout.jsx)
- Complete transaction builder calculating Rent, Security Deposit, Brokerage, and Platform Fee.
- Simulated payment checkout interface matching Stripe UI.
- Success, failure, and printable/downloadable invoice receipts.
- Visual escrow timeline tracking holds, release dates, and verification updates.

#### [MODIFY] [Dashboard.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/pages/Dashboard.jsx)
- Re-architect into four separate sub-dashboard dashboards:
  1. **Tenant Dashboard**: View active rentals, saved properties, booking histories, invoice history, lease agreements, and submit/track maintenance requests.
  2. **Landlord Dashboard**: Real-time income telemetry graphs, listing management (add listing modal, upload multi-images), check-in audits, tenant profile previews, and check-in confirmation to release escrow funds.
  3. **Broker Dashboard**: Commision tracking balance, property leads, broker-listed listings, and direct chat channels.
  4. **Admin Dashboard**: Moderation queue for unverified listings/brokers, platform analytics (revenue volumes, platform fees captured), escrow release overrides, and fraud flags check.

#### [MODIFY] [Chat.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/components/Chat.jsx)
- Add dynamic conversation routing linking tenants, brokers, and landlords.
- Implement typing indicators and mock image/file attachment workflows with progressive blur skeleton updates.

#### [MODIFY] [ChatbotDrawer.jsx](file:///c:/Users/huihui/Documents/clg%20stuff/Project%20Rent/client/src/components/ChatbotDrawer.jsx)
- Enrich AI assistant context to explain payment breakdowns, escrow releasing rules, maintenance scheduling, and navigation tips.

---

## Verification Plan

### Automated Tests
- Build verification tests to validate that mock query states (localStorage) correctly resolve for all roles.
- Run `npm run build` locally in the client directory to check that there are no compilation errors or broken links.

### Manual Verification
- Launch the application locally and log in as each of the four roles to test specific dashboard paths.
- Simulate the complete booking lifecycle:
  1. Tenant searches, selects a property, completes checkout, and authorizes escrow payment.
  2. Landlord sees pending application, verifies details, approves check-in, releasing the funds.
  3. Broker tracks the commission percentage.
  4. Admin verifies the broker, reviews payment telemetry, and overrides escrow if a dispute arises.
