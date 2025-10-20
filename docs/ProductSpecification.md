TheTies – Product Specification Package
Version 1.0 | April 2025
Prepared for: Founders, Developers, Designers
Purpose: Build a friendship app that solves loneliness — not just matches.

📁 Table of Contents
Overview & Vision
Core Features (Detailed)
Figma Wireframe Descriptions
Developer Handoff: User Flows & Logic
Tech Stack & Dependencies
Appendix: Glossary & Notes

1. Overview & Vision
🎯 Mission
Help adults make real, local, platonic friends through safe, structured, and joyful experiences.
🧩 Core Philosophy
“Don’t optimize for matches. Optimize for friendships.”
🎯 Key Differentiators
Voice-first intros (not photos)
Group hangouts only at first
No DMs until trust is built
Behavioral nudges to prevent ghosting
Designed for emotional safety, not virality

2. Core Features (Detailed)
Each feature includes:
Name
Description
User Flow
Rules & Logic
UI Notes

🔐 Feature 1: Platonic-Only Mode
Description: Users confirm they’re here for friendship only.
User Flow:
Onboarding screen: “Are you here for friendship, not dating?”
Tap ✅ “Yes, platonic only”
Proceed to profile setup
Rules:
Cannot opt out after signup
Displayed on profile: “Here for friends only”
UI Notes:
Use warm, clear language: “No romance. Just real connection.”
Icon: 🤝

🎙️ Feature 2: Voice Intros
Description: 15-second voice recording to introduce yourself.
User Flow:
After name/photo, screen: “Record a quick voice intro”
Tap mic → record → stop → play back → confirm
Optional text fallback
Rules:
Max 15 seconds
Stored locally first, uploaded after confirmation
Can re-record anytime
UI Notes:
Visual waveform animation
Prompt: “Say: ‘Hi, I’m Alex. I just moved here and miss having someone to rant to.’”

👥 Feature 3: Group Hangouts First
Description: Only group events (3–4 people) for new users.
User Flow:
Home screen: “Upcoming Hangouts”
Tap “Coffee Walk – Sat 10 AM, Downtown”
RSVP → get reminder + meetup tips
Rules:
No 1-on-1 matching for first 30 days
Events limited to public places
Max 4 people per hangout
UI Notes:
Badge: “Group-Only Mode (Safe & Low-Pressure)”

🧩 Feature 4: Friendship Chemistry Quiz
Description: 5-question personality quiz to improve matching.
User Flow:
After onboarding: “Take the Friendship Quiz”
Answer 5 sliding-scale questions
See “Your Friendship Style” (e.g., “Deep Talker”)
Questions:
I recharge by: Alone 🟡──────🟢 With People
I prefer: Silly Banter 🟡──────🟢 Deep Talks
I show up: Early 🟡──────🟢 10 Min Late
I initiate plans: Rarely 🟡──────🟢 Often
I handle conflict: Avoid 🟡──────🟢 Address
Logic:
Match users with complementary styles
Weight: Compatibility > location > interests

📅 Feature 5: Micro-Hangout Suggestions
Description: Time-boxed, low-effort events.
Examples:
“30-min Coffee Walk”
“Board Game Night (Café Luna)”
“Dog Park Hang (Bring Your Pup!)”
Rules:
Duration: 30–60 mins
Location: Public, well-lit, accessible
Host: Volunteer or algorithm
UI Notes:
Cards with time, location, vibe (“Chill”, “Energetic”)
“Suggest a Hangout” button for users

🤝 Feature 6: Follow-Up Nudges & Auto-Replies
Description: In-app prompts to send a message after a hangout.
User Flow:
1 hour after event ends:
“Send a voice note: ‘That was fun!’”
→ Tap to record (10 sec max)
If no reply in 48 hrs:
“Want to suggest another meetup?”
Logic:
Nudges only for attended hangouts
One nudge per event
Auto-snooze if user is active
UI Notes:
Friendly tone: “Just a nudge to keep the connection going 💬”

🧑‍🤝‍🧑 Feature 7: “Your Squad” (Repeat Groups)
Description: Keep the same group for 3+ hangouts.
Logic:
After 1 hangout: “This group liked you. Want to meet again?”
After 2: “You’re becoming a squad!”
After 3: “Your Squad is official 🎉”
Rules:
Max 6 sessions together
Then rotate in a new person
UI Notes:
Squad name: “The Downtown Coffee Crew”
Progress bar: “3/6 Hangouts”

🏙️ Feature 8: Local Circles
Description: Join communities based on identity or interest.
Examples:
“New in NYC”
“Introvert Hangouts”
“Remote Workers”
“Overthinkers Anonymous”
User Flow:
Profile → “Join Circles”
Tap to join (max 3 at a time)
See circle-specific hangouts
Rules:
Moderated by TheTies team or volunteers
No private DMs between members
UI Notes:
Badge on profile: “Member: Remote Workers”

🛡️ Feature 9: Safety & Moderation System
Components:
Report Button: 1-tap, with reason (harassment, ghosting, unsafe)
No DMs: Until 2 group hangouts completed
Check-In: “I arrived safely” button for events
Verification: Phone number required
Backend Logic:
Reports go to moderation queue
3 strikes → account suspended
Auto-flag suspicious behavior (e.g., spam invites)

🌱 Feature 10: Progress Tracker
Description: Visual journey of friendship-building.
Milestones:
“First Hangout Attended 🎉”
“First Voice Reply Sent 💬”
“You’ve Made a Friend!” (user-confirmed)
UI Notes:
Trophy case style
Shareable: “I made a friend on TheTies!”

💰 Feature 11: Freemium Model
Free Tier:
3 hangout RSVPs/month
Basic matching
1 Circle
No advanced filters
Premium ($4.99/month):
Unlimited RSVPs
Advanced filters (personality, vibe)
“Squad” features
Event reminders + calendar sync
Logic:
Free users see “Upgrade” after 3rd RSVP
7-day free trial

🏢 Feature 12: B2B/B2G Partnerships
Employer Plan:
$5/user/year
“TheTies for Employees” wellness benefit
Dashboard: engagement, NPS
City Plan:
Funded by public health budget
“TheTies for [City Name]” campaign
Reduce loneliness metrics

Feature 13:  Neighborhood-Based Matching (Not Exact Address)  
✅ 1. Neighborhood-Based Matching (Not Exact Address)
Don’t show: “This person is 1.2 miles from you.”
Do show: “Alex is in East Austin — close to you.”
How It Works:
Use geofencing or neighborhood boundaries (e.g., ZIP code, city district)
Match users within the same or adjacent neighborhoods
Example:
You: “East Austin”
Match: “East Austin” or “Downtown”
Not: “Northwest Austin” (too far)
✅ This reduces anxiety about privacy while still enabling proximity.

✅ 2. Two Location Inputs: “Near Home” and “Near Work”
Many people live in one area and work in another.
Let users set:
Home zone (e.g., “East Austin”)
Work zone (e.g., “Downtown”)
Then:
Suggest hangouts near home in evenings
Suggest hangouts near work during lunch or after work
🔍 This aligns with real-life routines — not just tech assumptions.

✅ 3. Distance-Based Event Suggestions (Smart Radius)
When suggesting a hangout, use a dynamic radius:






Urban (NYC, Austin)
3–5 miles
Dense, public transit, walkable
Suburban
5–8 miles
May need to drive
Rural
10–15 miles
Fewer people, lower density

Use Google Maps API or Mapbox to calculate travel time, not just distance.
💡 Better to say: “This hangout is a 15-minute walk or drive” than “5 miles away.”

✅ 4. “I’m Open to Nearby Cities” (Optional Expansion)
For users in smaller cities or suburbs:
Add a toggle:
“Open to hangouts in nearby areas” (e.g., “Austin + Round Rock”)
This helps in low-density regions without sacrificing intent.

✅ 5. Privacy-First Location Handling
People are rightfully cautious about sharing location.
So:
❌ Never show exact address or real-time GPS
❌ Never track users when the app is closed
✅ Only collect neighborhood-level location at signup
✅ Let users update or hide their zone anytime
✅ Store location encrypted, not in plain text
🔐 This builds trust — critical for a platonic, safety-first app.

✅ 6. Auto-Suggest Hangout Spots (Public, Safe, Iconic)
Use location data to suggest real venues:
“Coffee Walk at Brew & Co (East 6th)”
“Board Game Night at The Hideout Café”
“Dog Park Hang at Shoal Creek Trail”
Pull from Google Places API or Yelp to auto-populate suggestions.
This makes planning effortless — a key reason people give up on social apps.

✅ 7. Travel Time, Not Just Distance
Use Google Maps Directions API to calculate:
Walking time
Driving time
Public transit time
Then show:
“This hangout is a 12-minute walk from you.”
Or: “A 10-minute bus ride from your work.”
🚶 This is more human than “3.2 miles.

3. Figma Wireframe Descriptions
(Use these to build actual screens in Figma)
🔹 Screen 1: Onboarding – Platonic Mode
Layout: Full-screen illustration (people laughing)
Text: “Looking for friends — not dates?”
Button: “Yes, I’m here for friendship” → Next
Bottom: “100% platonic. Always.”

🔹 Screen 2: Voice Intro
Mic Icon (center, large)
Text: “Record a 15-second intro”
Prompt: “Say: ‘Hi, I’m Sam — I miss having someone to watch bad TV with.’”
Buttons: Record → Stop → Play → Confirm

🔹 Screen 3: Home – Upcoming Hangouts
Header: “Your Hangouts”
Cards:
“☕ Coffee Walk – Sat 10 AM, Downtown”
“🎲 Board Game Night – Fri 7 PM, Café Luna”
CTA: “Suggest a Hangout” (floating button)

🔹 Screen 4: Hangout Detail
Title: “Coffee Walk – Downtown”
Time: Sat, 10–10:45 AM
Location: Central Park Bench (map pin)
People: 3/4 spots filled (profile pics)
CTA: “RSVP” → “You’re in! Here’s what to say: ‘Hey, I’m Sam — we matched on TheTies!’”

🔹 Screen 5: Post-Hangout Nudge
Modal Pop-up:
“How was it?”
“Send a quick voice note: ‘That was fun!’”
[🎤 Record] [Skip]

🔹 Screen 6: Progress Tracker
Title: “Your Friendship Journey”
Badges:
🎉 First Hangout
💬 First Reply
🤝 Made a Friend (user-confirmed)
Text: “You’re building real connections!”

4. Developer Handoff: User Flows & Logic
🔁 Main User Flow
text
1
Onboarding → Voice Intro → Browse Hangouts → RSVP → Attend → Nudge → Repeat → Squad → Friend
🔄 Key Logic Rules




No DMs
Disabled until 2 group hangouts attended
Matching
Based on Chemistry Quiz + location + circle
Nudges
Triggered 1hr after hangout ends; only if attended
Squad
Auto-form after 2 hangouts; max 6 sessions
Reports
Manual review within 24hrs; auto-suspend after 3 strikes
Freemium
Count RSVPs server-side; block after 3 unless premium

📡 API Needs
Voice Upload: AWS S3 or Firebase Storage
Notifications: Firebase Cloud Messaging
Geolocation: Google Maps API
Authentication: Firebase Auth or Supabase

5. Tech Stack & Dependencies




Frontend
React Native (iOS + Android)
Backend
Supabase (PostgreSQL + Auth + Storage)
Voice
Web Audio API → AWS Transcribe (optional)
Analytics
Amplitude or Mixpanel
Hosting
Vercel (frontend), Supabase (backend)
Prototyping
Figma, Glide (no-code MVP)


6. Appendix: Glossary & Notes




Micro-Hangout
30–60 min public meetup
Squad
Repeat group of 3–4 people
Platonic Mode
No romantic intent allowed
Nudge
In-app prompt to follow up
Circle
Interest/identity-based community

🔐 Privacy Note:
Voice notes stored encrypted
No data sold
Minimal tracking
🚫 No Features:
No swiping
No private DMs early
No ads
No “hot or not” design

📥 How to Use This Package
Share with Developers: This is your spec doc.
Build in Figma: Use wireframe descriptions to create UI.
Start MVP: Use no-code tools (Glide + Airtable) to test.
Iterate: Launch in one neighborhood, learn, then scale.

🚀 Final Note
This isn’t just an app.
It’s a new ritual for human connection in the digital age.
With this document, you have everything needed to:
Build the app
Pitch to investors
Recruit a team
Change lives

