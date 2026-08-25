# SOP-AGT-02: Managing AI-Booked Site Visits & Calendar Consultations

**Audience:** Sales Consultants, Site Visit Managers, Telecallers  
**Portal Access:** `https://heirviewhq.com/dashboard/[clientSlug]/meetings`  
**Version:** 2.0 (PDF & Print Ready)  

---

## 1. Overview & Automated Booking Flow

HeirView HQ eliminates the friction of scheduling real estate property viewings and online video consultations. By integrating natively with **Google Calendar**, the AI assistant checks your team's real-time free/busy availability and presents interactive booking slots directly on WhatsApp.

```
[ Lead: "Can I visit the site tomorrow at 11 AM?" ]
                        │
                        ▼
   [ AI queries Google Calendar free/busy availability ]
                        │
                        ▼
  [ AI sends 3 interactive WhatsApp slot choice buttons ]
                        │
                        ▼
       [ Lead taps "Tomorrow @ 11:00 AM" ]
                        │
                        ▼
 [ AI creates Google Calendar Event + Google Meet Link ]
                        │
                        ▼
[ Confirmation sent on WhatsApp + Added to Dashboard /meetings ]
                        │
                        ▼
 [ Automated WhatsApp Reminders dispatched 24h & 2h before ]
```

---

## 2. Navigating the Meetings Dashboard

Navigate to `https://heirviewhq.com/dashboard/[clientSlug]/meetings` to review upcoming appointments:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ 📅 SCHEDULED SITE VISITS & CONSULTATIONS               [All] [Confirmed] [Cancelled]   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 👤 Rajesh Sharma (+91 98765 43210)       Status: [ CONFIRMED ]   Badge: UPCOMING       │
│    Project: Aurum Sky 3BHK Site Visit                                                  │
│    Time: Tomorrow, 11:00 AM – 11:45 AM (IST)                                           │
│    [ 🎥 Join Google Meet ]    [ ❌ Cancel Appointment ]    [ 💬 Open WhatsApp Chat ]   │
│ ────────────────────────────────────────────────────────────────────────────────────── │
│ 👤 Priya Nair (+91 98111 22334)          Status: [ CONFIRMED ]                         │
│    Project: Lodha Park Virtual Video Consultation                                      │
│    Time: Friday, 3:30 PM – 4:00 PM (IST)                                               │
│    [ 🎥 Join Google Meet ]    [ ❌ Cancel Appointment ]    [ 💬 Open WhatsApp Chat ]   │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Key Meeting Actions for Agents

### 1. Launching Google Meet Video Consultations
If the appointment is a virtual NRI or outstation video walkthrough:
- Click the blue **"Join Google Meet"** button on the meeting card.
- It opens the auto-generated Google Meet room in a new browser tab.
- The lead has the same link in their WhatsApp confirmation message.

### 2. Opening the Buyer's Chat Thread
- Click **"Open WhatsApp Chat"** to jump straight into the live conversation history to review previous qualification answers (budget, BHK interest, timeline).

### 3. Canceling an Appointment
If a buyer calls to cancel:
- Click **"Cancel Appointment"** on the meeting card.
- Confirm the cancellation dialog.
- The status updates to **CANCELLED** in the dashboard and syncs back to Google Calendar to free up the time slot.

---

## 4. Automated WhatsApp Meeting Reminders

To minimize no-shows (a major pain point in real estate), HeirView HQ runs background automated cron jobs that send WhatsApp reminder alerts:

1. **24 Hours Before Meeting**:
   ```text
   Hi Rajesh! This is a reminder for your upcoming site visit at Aurum Sky Residences tomorrow at 11:00 AM. 
   
   📍 Site Address: Survey 45, Outer Ring Road, Whitefield, Bangalore.
   Google Maps: https://maps.google.com/?q=12.9716,77.5946
   
   Need to reschedule? Just reply to this message!
   ```

2. **2 Hours Before Meeting**:
   ```text
   Hi Rajesh! Our sales consultant Rahul Verma is expecting you at 11:00 AM today at the Aurum Sky Experience Center. 
   
   If you need gate entry assistance, our reception is at Tower A. See you shortly!
   ```

---

## 5. Sales Best Practices for High Site Visit Conversion

1. **Review Notes Prior to Arrival**: Open the lead's profile in the CRM to note specific amenities they asked about (e.g. EV charger, clubhouse, vastu compliance).
2. **Post-Visit Follow-Up**: Within 1 hour after the site visit concludes, open the Live Chat Inbox, update lead status to `QUALIFIED` or `CONVERTED`, and send the customized payment schedule PDF via the attachment tool (`📎`).
