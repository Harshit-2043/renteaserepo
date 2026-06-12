import express from 'express';
import { createClient } from '@supabase/supabase-js';

const router = express.Router();

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// Instantiate a Supabase admin client for server-side queries
const supabase = (supabaseUrl && supabaseServiceKey) 
  ? createClient(supabaseUrl, supabaseServiceKey) 
  : null;

// Hardcoded classy properties for fallbacks when Supabase is not yet populated
const fallbackProperties = [
  {
    title: "The Gulmohar Pavilion",
    address: "Jayanagar, Bangalore",
    price: 95000,
    description: "A modern low-rise sanctuary in Jayanagar. Features a private courtyard garden, handcrafted teak woodwork, and open-plan light corridors."
  },
  {
    title: "Marine Vista Suite",
    address: "Nariman Point, Mumbai",
    price: 180000,
    description: "Art-deco inspired sea-facing duplex in Nariman Point. Polished terrazzo surfaces, high-ceilings, and private elevator access."
  },
  {
    title: "Koregaon Park Estate",
    address: "Koregaon Park, Pune",
    price: 110000,
    description: "Classy minimalist villa in Koregaon Park bordered by mature banyan trees. Features double-height living room and zero-edge pool."
  }
];

router.post('/', async (req, res) => {
  const { message, chatHistory = [] } = req.body;

  if (!message) {
    return res.status(400).json({ error: "Message is required." });
  }

  // 1. Fetch properties list to feed to the chatbot's context
  let properties = fallbackProperties;
  if (supabase) {
    try {
      const { data, error } = await supabase.from('properties').select('*').limit(5);
      if (!error && data && data.length > 0) {
        properties = data.map(p => ({
          title: p.title,
          address: p.address,
          price: p.price,
          description: p.description
        }));
      }
    } catch (err) {
      console.warn("Failed to fetch properties from Supabase for chatbot context, using fallbacks.", err);
    }
  }

  const apiKey = process.env.GEMINI_API_KEY;

  // 2. If Gemini API key is available, run generative AI
  if (apiKey) {
    try {
      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
      
      // Construct context prompt
      const systemPrompt = `You are RentEase AI, an elite, virtual real estate assistant on the RentEase rental platform.
You are professional, classy, concise, and helpful. You speak to clients with elegance and clarity.
Here is the real-time list of premium properties available on RentEase:
${JSON.stringify(properties, null, 2)}

Booking, Escrow, and Billing Rules:
- All reservations process under escrow ('Authorize on booking, Capture on check-in') via Stripe.
- Double bookings are prevented at the database transaction level.
- Messaging with landlords happens in real-time.
- Checkout Fee Breakdown: base monthly Rent, Security Deposit (1.5 months rent), Brokerage Fee (5% rent if broker-led), Platform Fee (flat ₹1,500), and 18% GST tax.
- Escrow Workflow: Tenant Payment -> RentEase Escrow holding -> Landlord capture release. If a check-in dispute arises, admins can perform dispute refunds or force releases.
- Maintenance requests: submitted by tenants from the dashboard, resolved by landlords.
- Clearances roles: Tenants (book, chat, view lease, maintenance requests), Landlords (approve check-ins, manage listings), Brokers (manage assigned listings, earn commissions), Admins (moderation, payments audit, escrow overrides).

Please respond to the user's message. Chat history is provided below for context.
`;
      
      const contents = [];
      chatHistory.forEach(item => {
        contents.push({
          role: item.role === 'user' ? 'user' : 'model',
          parts: [{ text: item.text }]
        });
      });
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      const response = await fetch(geminiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: systemPrompt }]
          },
          generationConfig: {
            maxOutputTokens: 500,
            temperature: 0.7
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API returned status ${response.status}`);
      }

      const responseData = await response.json();
      const botReply = responseData.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (botReply) {
        return res.json({ reply: botReply.trim() });
      }
    } catch (e) {
      console.error("Gemini API call failed, falling back to simulated bot logic:", e);
    }
  }

  // 3. Simulated intelligent property-chatbot fallback responses (so it always works)
  const lowerMsg = message.toLowerCase();
  let reply = "";

  if (lowerMsg.includes("hello") || lowerMsg.includes("hi ") || lowerMsg.includes("hey")) {
    reply = "Greetings. Welcome to RentEase. I am your virtual property assistant. How may I assist your search for elite rentals today?";
  } else if (lowerMsg.includes("payment") || lowerMsg.includes("breakdown") || lowerMsg.includes("charge") || lowerMsg.includes("fee") || lowerMsg.includes("cost") || lowerMsg.includes("tax")) {
    reply = "RentEase checkouts compile 5 core payment factors: 1. Monthly Rent, 2. Refundable Security Deposit (1.5x Rent), 3. Brokerage Fee (5% Rent if broker-led), 4. Flat Platform Service Fee (₹1,500), and 5. GST (18% on service charges). You can view the computed billing summaries on our checkout page before authorizing escrow holds.";
  } else if (lowerMsg.includes("escrow") || lowerMsg.includes("hold") || lowerMsg.includes("release") || lowerMsg.includes("capture")) {
    reply = "RentEase implements a secure Stripe Connect Escrow workflow: 1. Tenant authorizes payment on checkout, 2. Funds are held in a RentEase Escrow account, 3. Landlord validates the tenant's check-in via their dashboard, which captures and releases the held funds to the landlord. If check-in is rejected, the funds are refunded to the tenant.";
  } else if (lowerMsg.includes("maintenance") || lowerMsg.includes("request") || lowerMsg.includes("repair") || lowerMsg.includes("ticket")) {
    reply = "Tenants can submit maintenance tickets via their Escrow Desk. Go to your dashboard, select the property, input the ticket details, and submit. Landlords will be notified instantly and can update status to 'Begin Repair' and 'Resolved' as the work completes.";
  } else if (lowerMsg.includes("role") || lowerMsg.includes("clearance") || lowerMsg.includes("dashboard") || lowerMsg.includes("broker") || lowerMsg.includes("admin") || lowerMsg.includes("tenant") || lowerMsg.includes("landlord")) {
    reply = "RentEase supports four security clearances: Tenants browse, save favorites, submit maintenance, and verify check-in. Landlords list properties and capture escrows. Brokers track leads and earn commissions. Admins moderate unverified listings and override escrow holds in case of disputes.";
  } else if (lowerMsg.includes("property") || lowerMsg.includes("list") || lowerMsg.includes("rent") || lowerMsg.includes("gulmohar") || lowerMsg.includes("marine") || lowerMsg.includes("koregaon")) {
    const listStr = properties.map(p => `• **${p.title}** in ${p.address} (₹${p.price.toLocaleString()}/mo) — *${p.description}*`).join("\n");
    reply = `Currently, we feature these premium, handpicked listings on RentEase:\n\n${listStr}\n\nWould you like me to connect you to a landlord or initiate the secure Stripe escrow booking for any of these?`;
  } else {
    reply = `I appreciate your query regarding: "${message}". RentEase offers high-performance property discovery, secure escrow holding checkout pipelines, and dedicated workspace desks for landlords, tenants, brokers, and administrators. Let me know if you would like fee or checkout breakdowns.`;
  }

  return res.json({ reply });
});

export default router;
