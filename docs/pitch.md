# Pitch: Tender in the Pocket

> Simple, fast tender management for all players.

## One-liner

**Tender in the Pocket** puts the whole tender, from the first request to the award, in one place
for everyone involved, and Claude does the writing, reading and comparing.

## Who it is for

| Audience | Their pain today | What Tender in the Pocket gives them |
| --- | --- | --- |
| **Tender owners** (project developers, utilities, municipalities) | Writing the project description takes days. Offers, questions and certificates are spread across e-mail, shared drives and spreadsheets, and comparing vendors takes even longer. | Claude drafts the project description from a short request, one portal shows every stage of the tender, and the evaluation ends with a Claude-drafted award recommendation with reasons and risks. |
| **Vendors** (EPC contractors, component suppliers, service providers) | Every tender asks for the same documents in a different format. Deadlines and changed requirements get missed. | One submission view: which attachments are complete, which expire before the award, the deadline and a direct line for questions. |
| **Consultants** (owner's engineers, advisory firms) | They work inside the client's process but often see too much or too little. | Their own role: they edit documents and answer questions, but never see prices or the award. |
| **Management and funders** | No quick answer to "Where are we, and why did we choose this vendor?" | A complete audit trail and award reasons that can be exported. |

## Demo setup

Two browser tabs are open before the demo starts:

1. **Tab 1, the agent**: the tender request form (`/owner/tenders/new`), filled with a short
   request for the EPC contract of Solarpark Hofwiesen.
2. **Tab 2, the portal**: the tender owner's portal (`/owner`), signed in.

Naming: **Company ABC** is the tender owner. The bidders are **Vendor A, Vendor B and Vendor C**.

## Two-minute demo script

Live, no slides. Times are cumulative.

**0:00 – Problem and who it helps (one sentence)**
"Building a solar park means running a dozen tenders at once, and today owners and vendors manage
them through e-mail and spreadsheets. Tender in the Pocket gives both sides one place for the
whole process, and Claude does the heavy lifting."

**0:10 – Tab 1: the agent writes the project description** (`/owner/tenders/new`)
"I'm Company ABC, developer of Solarpark Hofwiesen, 20 megawatts in Bavaria. I need an EPC
contractor. I type a short request." *(click)* "Claude turns it into a complete project
description: scope, technical requirements, required certificates, deadlines. What used to take
days is a draft in seconds, and I stay in charge of every line."

**0:40 – Tab 2: the portal, one tender at its current stage** (`/owner/tenders/a1`)
"Now the tender is live. In the portal I see every stage, from RfI to RfQ, and every vendor's
status at a glance: who answered, which certificates are in, which expire too early."

**1:05 – The evaluation** (`/owner/tenders/a1/evaluation`)
"Time to decide. Vendor A, B and C are listed with weighted scores: price per kWp, guaranteed
performance ratio, references, certificates. I ask Claude for a recommendation." *(click)*
"Below, Claude summarises the result: it recommends Vendor A, drafts the reasons I can send to all
bidders, and warns me that A's inverter certificate expires before the award."

**1:35 – Built with Claude, and data privacy**
"We built it today with Claude Code. At runtime the app calls the Claude API on the server only.
Every call is logged with its cost, and the data stays fictional and on our server."

**1:50 – What comes next**
"Next: Claude compares incoming offers line by line and checks every certificate automatically.
Tender in the Pocket: your whole tender, in your pocket."

## Demo risks and fallbacks

- **Waiting time:** each live Claude call can take 10–20 seconds. Keep the request in tab 1 short,
  and talk over the wait (explain what Claude is doing).
- **API failure:** have a prepared result ready for both Claude steps, so the demo path keeps
  working.
- **Open item:** the project description generation in tab 1 still has to be built
  (today `/owner/tenders/new` is a form without a Claude call).

## Short versions

- **Tender owners:** "From request to award faster, and with reasons that hold up."
- **Vendors:** "Never miss a document or a deadline again."
- **Consultants:** "Work in the client's tender without seeing what you shouldn't."
