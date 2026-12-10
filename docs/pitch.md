> **Deprecated.** This script describes the earlier click-through prototype; several of its pages no longer
> exist. The demo path is the chat flow described in the README ("What it does"). Kept for history only.

# Pitch: Tender in the Pocket

> Simple, fast tender management for all players.

## One-liner

**Tender in the Pocket** puts the whole tender, from the first RfI to the award, in one place for
everyone involved, and Claude does the reading, checking and comparing.

## Who it is for

| Audience | Their pain today | What Tender in the Pocket gives them |
| --- | --- | --- |
| **Tender owners** (project developers, utilities, municipalities) | Offers, questions and certificates are spread across e-mail, shared drives and spreadsheets. Comparing vendors takes days, and the award reasons must hold up later. | One view per tender with RfI, RfS, RfP and RfQ, a live status of every vendor, alerts for missing or expiring certificates, and a Claude-drafted award recommendation with reasons and risks. |
| **Vendors** (EPC contractors, component suppliers, service providers) | Every tender asks for the same documents in a different format. Deadlines and changed requirements get missed. | One submission view: which attachments are complete, which expire before the award, the deadline and a direct line for questions. Documents are reused from the company library. |
| **Consultants** (owner's engineers, advisory firms) | They work inside the client's process but often see too much or too little. | Their own role: they edit documents and answer questions, but never see prices or the award. |
| **Management and funders** | No quick answer to "Where are we, and why did we choose this vendor?" | A complete audit trail and award reasons that can be exported. |

## Two-minute demo script

Live, no slides. Times are cumulative.

**0:00 – Problem and who it helps (one sentence)**
"Building a solar park means running a dozen tenders at once, and today owners and vendors manage
them through e-mail and spreadsheets. Tender in the Pocket gives both sides one place for the
whole process, and Claude does the heavy reading."

**0:15 – The tender owner** (`/owner`)
"I'm the developer of Solarpark Hofwiesen, 20 megawatts in Bavaria. Here are all my tenders: the
EPC contract, O&M, transformer stations. Tender in the Pocket already flags the problem: Vendor C
is missing the grid certificate for its inverter."

**0:35 – One tender, every stage** (`/owner/tenders/a1`)
"For the EPC contract I see every stage, from RfI to RfQ, and every vendor's status at a glance:
who answered, which certificates are in, which expire too early."

**0:55 – Claude in the product** (`/owner/tenders/a1/evaluation`)
"Now the award. Scores are weighted: price per kWp, guaranteed performance ratio, references,
certificates. I ask Claude for a recommendation." *(click)* "Claude recommends Vendor A, drafts
the reasons I can send to all bidders, and warns me: A's inverter certificate expires before the
award. I stay in charge; Claude does the paperwork."

**1:20 – The vendor's side** (`/vendor/tenders/a1`)
"The same tender from Vendor A's side: what's still missing, what expires, how many days are
left. No more guessing."

**1:35 – Built with Claude, and data privacy**
"We built it today with Claude Code. At runtime the app calls the Claude API on the server only.
Every call is logged with its cost, and the data stays fictional and on our server in Frankfurt."

**1:45 – What comes next**
"Next: Claude drafts the specification from a short project description, compares incoming
offers line by line, and checks every certificate automatically. Tender in the Pocket: your whole
tender, in your pocket."

## Short versions 1

- **Tender owners:** "Award faster, and with reasons that hold up."
- **Vendors:** "Never miss a document or a deadline again."
- **Consultants:** "Work in the client's tender without seeing what you shouldn't."
