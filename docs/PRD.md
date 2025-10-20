TheTies – Product Requirements Document (PRD)
Version 1.0 | April 2025
Product: TheTies – A platonic friendship app
Owner: Product Lead
Status: Approved for MVP Development
Target Launch: July 2025 (Pilot in Austin, TX)

1. 🎯 Overview & Vision
1.1 Purpose
To help adults make real, local, platonic friends through safe, structured, and joyful experiences — reducing loneliness in a scalable, ethical way.
1.2 Vision
“To become the most trusted platform for adult friendship — where connection is safe, simple, and sustainable.”
1.3 Problem Statement
1 in 2 adults report feeling lonely (U.S. Surgeon General, 2023)
Dating apps don’t solve friendship — they often make people feel more isolated
Existing apps (Bumble BFF, Meetup) lack behavioral design, safety, and follow-through support
Adults lack structured, low-pressure ways to meet new friends
1.4 Goals
GOAL
METRIC
Target(6 Month)
Reduce loneliness
% users reporting “I made a friend”
≥ 15%
Drive engagement
30-day retention
≥ 40%
Ensure safety
Safety incidents
0
Achieve product-market fit
NPS
≥ 50
Launch sustainable model
MRR
$10,000


2. 🧑‍🤝‍🧑 Target Users
USER SEGMENT
Needs
Pain Points
Remote Workers
Social connection outside work
No office buddies
City Transplants
Rebuild social circle
Left friends behind
Introverts
Low-pressure interaction
Hate networking events
Neurodivergent Adults
Predictable social structure
Overwhelmed by unstructured hangouts
Divorced/Widowed
Adult friendship
Lost shared social life

Primary Persona:
Alex, 29, moved to Austin for a remote job. Misses deep talks with friends. Tries Bumble BFF but feels awkward. Wants connection — not a date.

3. 🧩 Core Features (MVP + Phase 2)
✅ MVP Features (Launch v1.0)
FEATURE
DESRCIPTION
PRIORITY
Platonic-Only Onboarding
Users confirm: “I’m here for friendship, not dating.”
P0
Voice Intro (15-sec)
Record a voice message instead of writing a bio
P0
Group Hangouts Only
No 1-on-1s. Max 4 people per event
P0
Micro-Hangout Suggestions
“Coffee Walk,” “Board Game Night” — time-boxed, public
P0
Hangout RSVP & Calendar
Join, get reminder, see attendees
P0
Safety System
1-tap report, no DMs until 2 group hangouts, public venues only
P0
Follow-Up Nudges
“Send a voice note: ‘That was fun!’” after hangout
P1
Local Circles
Join: “Remote Workers,” “New in NYC,” “Introvert Hangouts”
P1

🚀 Phase 2 Features (v1.5 – 3 Months Post-Launch)
FEATURE
DESCRIPTION
PRIORITY
Friendship Chemistry Quiz
5-question personality quiz for better matching
P0
Your Squad
Repeat groups after 2 shared hangouts
P1
Progress Tracker
“You’ve made a friend!” milestones
P2
Freemium Model
Free: 3 RSVPs/month → Premium: $4.99/month
P0
Employer Wellness Program
B2B plan for remote-first companies
P1


4. 📱 User Flows
4.1 Onboarding Flow
text
Phone Verify → Platonic Intent → Voice Intro → Join Circles → Browse Hangouts
4.2 Hangout Flow
text
1
See “Coffee Walk” → Tap → View Details → RSVP → Get Reminder → Attend → Receive Nudge
4.3 Follow-Up Flow
text
1
After Hangout → Nudge Appears → Tap “Record” → Send Voice Note → “Sent! 🎉”
4.4 Safety Flow
text
1
Profile → Report User → Select Reason → Add Details → Submit → Confirmation

5. 🗃️ Data Models (Key Entities)
ENTITY
KEY FIELDS
NOTES
users
id, phone_verified, created_at
Phone-first auth
profiles
user_id, name, voice_intro_url, circles[]
Public identity
hangouts
title, location, time, max_attendees=4
Only public venues
hangout_attendees
hangout_id, user_id, rsvp_status
Join table
circles
name, description, member_count
Moderated
nudges
type, target_id, status
Prevents ghosting
reports
reporter_id, reported_user_id, reason
Human-reviewed
premium_subscriptions
user_id, status, trial_end
Stripe-backed

Full schema: See Data Models & API Design (linked)

6. 🔌 API Overview
ENDPOINT
METHOD
PURPOSE
POST /auth/phone-verify
Phone login


POST /profiles/me/voice
Upload voice intro


GET /hangouts
List nearby hangouts


POST /hangouts/{id}/rsvp
Join a hangout


POST /reports
Submit safety report


POST /premium/subscribe
Start 7-day trial



Full API spec: See API Design (linked)

7. 🧪 Testing Plan
7.1 Functional Testing
Unit tests for auth, RSVP, voice upload
Integration tests for nudge delivery
Tools: Jest, Postman, Detox
7.2 Usability Testing
8–10 target users
Tasks: Sign up, record voice, RSVP, receive nudge
Success: >85% task completion, NPS > 50
7.3 Safety & Edge Case Testing
Red team scenarios (see Edge Cases Guide)
Rate limiting, no DMs, report flow
Pilot: 100 users, 50+ hangouts
7.4 Performance Testing
Load test: 1K concurrent RSVPs
Voice upload latency < 3s
Tools: k6, Sentry, Amplitude

8. ⚠️ Edge Cases & Risk Mitigation
RISK
MITIGATION
Ghosting
Nudges + no shame
Harassment
No DMs early + reporting
Low turnout
Founder hosts, reminders
Emotional harm
Voice moderation, crisis resources
Stigma
Branding: “For connection seekers”
Burnout
Volunteer hosts, no pressure

Full edge case list: See Edge Case Guide (linked)

9. 🛠️ Tech Stack
LAYER
TECHNOLOGY
Frontend
React Native (iOS + Android)
Backend
Supabase (PostgreSQL + Auth + Realtime)
Storage
AWS S3 (encrypted voice files)
Auth
Supabase Phone Auth
Analytics
Amplitude
Payments
Stripe
Hosting
Vercel (frontend), Supabase (backend)


10. 📅 Roadmap & Milestones
PHASE
TIMELINE
GOALS
Validate
Month 1–3
Host 5 real hangouts, 100 waitlist
Build MVP
Month 4–6
Launch app in 1 city, 1K downloads
Grow
Month 7–9
25K users, 40% retention, nudge engagement
Scale
Month 10–12
Premium launch, B2B pilot, 10K active users


11. 📊 Success Metrics
METRIC
TARGET 12 MONTHS
Active Users
10,000
Monthly Hangouts
100+
Friendships Formed (user-reported)
1,000+
30-Day Retention
45%
NPS
≥ 60
Revenue (MRR)
$15,000
Safety Incidents
0


12. 🚫 Out of Scope (v1.0)
1-on-1 matching
In-app chat (beyond nudges)
Dating or networking
International launch
AI-generated voice replies

13. 📎 Appendices
A. Glossary
Micro-Hangout: 30–60 min public meetup
Squad: Repeat group of 3–4 people
Platonic Mode: No romantic intent allowed
Nudge: In-app prompt to follow up
B. References
U.S. Surgeon General on Loneliness (2023)
Cigna Loneliness Index
Mental Models: First Principles, Inversion, Red Teaming
Competitive Analysis: Bumble BFF, Meetup, Patook
C. Approvals
NAME
ROLE
DATE
STATUS
[Your Name]
Product Lead
Apr 5, 2025
✅ Approved
[CTO Name]
Tech Lead
TBD
⬜ Pending
[Advisor]
Mental Health Advisor
TBD
⬜ Pending


📥 How to Use This PRD
Share with developers as the source of truth
Break down into sprints (e.g., Sprint 1: Auth + Profiles)
Link to Figma designs, API docs, and QA plan
Revisit monthly — update as you learn

