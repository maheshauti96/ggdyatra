/**
 * ============================================================================
 * GGD YATRA 2027 — TIRUPATI & KANCHIPURAM YATRA — SITE CONFIGURATION
 * ============================================================================
 * Organized by: GGD VOICE Alumni Yatra Department (Giri Govardhan Dham)
 * Coordinators: Update any value below without touching HTML or CSS!
 */

window.YATRA_CONFIG = {
  // 1. GOOGLE SHEETS REGISTRATION WEBHOOK (Google Apps Script Web App URL)
  // Follow SETUP.md (takes ~3 minutes) to generate your Web App URL and paste it below.
  // Leave empty ("") while previewing locally — the form runs in Preview Mode with CSV download.
  googleSheetWebhookUrl: "",

  // 2. OFFICIAL POSTER & YATRA ESSENTIALS
  dhamName: "Giri Govardhan Dham",
  yatraName: "GGD Yatra 2027",
  bannerTitle: "GGD Voice Alumni Yatra 2027",
  departmentName: "GGD VOICE Alumni Yatra Department",
  tagline: "A Divine Yatra with our GGD Voice Family",
  subtitle: "Tirupati and Kanchipuram Yatra — For GGD Alumni and Families",
  datesDisplay: "28th Feb – 5th Mar 2027",
  datesLongDisplay: "28th February to 5th March 2027 (Approx.)",
  durationDisplay: "6 Days / 5 Nights",
  routeDisplay: "Pune • Tirupati • Tirumala • Kanchipuram • Pune",
  targetGroupSize: 100,

  // Registration Advance & Early-Bird Gift (from official poster)
  advancePerPersonINR: 5000,
  earlyBirdOffer: "First 10 Families will get a Special Gift!",
  contributionNote:
    "Confirm your family's seats by paying ₹5,000/- advance per person. Final total yatra contribution (adjusted against this advance) will be shared once TTD Special Entry Darshan (Dec 18–24) and IRCTC bulk train tickets (Dec 30) are confirmed.",

  // Optional UPI details shown in the registration payment box (replace with real Yatra UPI ID)
  payment: {
    upiId: "ggdyatra@upi",
    accountName: "GGD VOICE Alumni Yatra Seva",
    instructions:
      "Pay ₹5,000/- per person via UPI/GPay/PhonePe to the Yatra coordinator account (or coordinate with Mohan Sakha Prabhu / Satyanarayan Sahoo Prabhu / Mahesh Auti) and enter your UPI Reference / UTR number below if paid already."
  },

  // Strict Data Freeze Deadline (IST: +05:30)
  registrationDeadlineISO: "2026-12-10T23:59:59+05:30",
  registrationDeadlineDisplay: "December 10, 2026",

  // 3. WHATSAPP COMMUNITY LINK
  // Replace with your actual 2027 GGD Yatra WhatsApp Group invite link
  whatsappGroupUrl: "https://chat.whatsapp.com/REPLACE_WITH_YOUR_GROUP_INVITE",

  // 4. OUR SPIRITUAL GUIDES (Carried forward from GGD Yatra 2026)
  spiritualGuides: [
    {
      name: "HG Amshu Prabhu",
      image: "assets/images/guide-amshu.png"
    },
    {
      name: "HG Kadamba Kanan Prabhu",
      image: "assets/images/guide-kadamba-kanan.png"
    },
    {
      name: "HG Subal Priya Prabhu",
      image: "assets/images/guide-subal-priya.png"
    }
  ],

  // 5. MANAGEMENT TEAM CONTACTS (Tap-to-call & WhatsApp)
  managementContacts: [
    {
      name: "Mohan Sakha Prabhu",
      phoneDisplay: "+91 84219 36455",
      telHref: "+918421936455",
      whatsapp: "918421936455"
    },
    {
      name: "Satyanarayan Sahoo Prabhu",
      phoneDisplay: "+91 72761 85127",
      telHref: "+917276185127",
      whatsapp: "917276185127"
    },
    {
      name: "Mahesh Auti",
      phoneDisplay: "+91 87888 93150",
      telHref: "+918788893150",
      whatsapp: "918788893150"
    }
  ],

  // 6. ORGANIZING SEVA TEAMS (Shown in Seva & Contacts Modal)
  sevaTeams: [
    {
      id: "transport",
      teamName: "Train & Bus Transport Seva",
      coordinator: "Volunteers Welcome (Coordinated with Management Team)",
      responsibilities:
        "IRCTC bulk group railway booking (CRS application & multi-ID coordination), coach/berth allocation, luggage tags, and Tirupati–Kanchipuram–station luxury buses."
    },
    {
      id: "ttd-darshan",
      teamName: "TTD Darshan & Temple Seva",
      coordinator: "Volunteers Welcome (Coordinated with Management Team)",
      responsibilities:
        "Multi-ID TTD ₹300 Special Entry Darshan booking (batches of 15–20 across 5–6 accounts at 9:50 AM sharp), Aadhaar verification, Laddu Prasadam, and temple queue coordination."
    },
    {
      id: "accommodation",
      teamName: "Accommodation & Prasadam Seva",
      coordinator: "Volunteers Welcome (Coordinated with Management Team)",
      responsibilities:
        "TTD/mutt/hotel room blocks in Tirupati & Kanchipuram, family & prabhu/mataji room allotment, and pure sattvic Krishna Prasadam (tea, breakfast, lunch & dinner)."
    },
    {
      id: "finance",
      teamName: "Finance & Registration Seva",
      coordinator: "Volunteers Welcome (Coordinated with Management Team)",
      responsibilities:
        "Master Aadhaar database freeze by Dec 10, ₹5,000/person advance tracking, First-10-Families gift list, and printed Yatra ID badges/lanyards for all ~100 yatris."
    }
  ]
};
