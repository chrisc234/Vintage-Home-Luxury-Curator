# Vintage-Home-Luxury-Curator
Online reselling organizer 
# Partner Discovery Status

## Stage 1: Partner and scope

**Status:** Complete

| Checklist item | Status | Notes |
|---|---|---|
| Real partner confirmed | Complete | A friend who resells clothing, shoes, jewelry, and furniture. |
| Partner runs the activity | Complete | They source, photograph, and list items themselves. |
| Reachable twice | Complete | You have your own way to contact them. |
| Repeating work | Complete | Items are found and listed regularly. |
| Partner conversations | Complete | You confirmed that both conversations have happened. |
| Partner's name and business details protected | Complete | Keep their name and private details out of the AI tool and repo. |
| Due date | Reported | You said the project is due December 17; confirm with the instructor if this is an extension or changed deadline. |

**Current scope:** A solo online reseller of clothing, shoes, furniture, collectibles, and other found items. “Vintage, Home & Luxury Curator” is a project pseudonym, not a confirmed business name.

## Stage 2: Discovery debrief

**Status:** Notes captured; a few details still need confirmation

### Confirmed goals

- Clear out items through reselling.
- Treat finding and reselling older/vintage and modern items as a hobby.
- Earn income through reselling.
- Keep a large and changing collection organized.

### Known workflow

1. The partner finds or acquires items through thrift shopping or shopping online, and also finds free or abandoned furniture.
2. The partner photographs items with an iPhone.
3. Photos go into one general photo album containing clothes, shoes, furniture, and other items together.
4. The partner decides or researches what to list, although the exact method is not yet confirmed.
5. Items are listed on eBay, Etsy, or Facebook Marketplace.
6. Listing usually happens weekly to every two weeks.
7. A normal batch is typically 1 to 3 items, sometimes up to about a dozen after a major find.
8. Buyers arrange in-person pickup or the partner ships items through UPS.

### Partner-confirmed problem statement

When the reseller is keeping track of a growing collection of items they find and sell online, they struggle to find the right photos, keep notes current, and remember which items have been photographed or listed. This costs them time and storage space; long delays may also risk sales or item value. Photos of different item types are mixed together, separating them takes time, and notebooks eventually fill up. They currently use a general photo album and notebooks or a spreadsheet, and re-check photos and listings when unsure. The partner described the experience as overwhelming.

### Five Whys

- Why are items sometimes missed or forgotten? The partner has difficulty finding the right photo, keeping notes current, and remembering item status.
- Why is it difficult to keep those things current? The collection grows, and photos of different item types are together in one album.
- Why are the photos not separated more easily? Organizing photos by item type means creating and maintaining multiple albums, and photo cleanup takes a long time.
- Why doesn't the notebook solve tracking by itself? It records item names, photo status, and prices, but notebooks fill up and need to be replaced; the partner still sometimes has to re-check.
- Why does the process become hard to sustain as the collection grows? The partner has to manually organize photos and keep notebook records current as inventory increases. The current methods take ongoing effort and do not scale well for a growing collection. This is the deepest cause supported by the partner's answers; they have not identified a deeper reason.

The partner confirmed that the problem statement describes their experience. The Five Whys chain is complete to the deepest cause supported by discovery; it does not invent a deeper personal reason.

### Three recent examples

1. A high-value pair of designer pants was already listed on eBay but was forgotten there for at least three months. The partner rarely uses that platform and has many items and photos to keep track of.
2. Items such as an autographed skateboard take up storage space while waiting to sell.
3. A recently acquired item was forgotten before it was photographed.

### Confirmed pain points

- Starting can be difficult; the partner benefits from an external prompt or "shove."
- They forget to create listings.
- They forget which items they have photographed.
- They forget which items are already listed.
- They repeatedly check the photo album and listing platforms to verify status.
- Large quantities of accumulated items make organization more difficult.
- Photographs are mixed into a shared general album rather than grouped by item.
- They try to remember information in a notebook or spreadsheet, but this is not sufficient.

### Tools in use

- iPhone camera
- One photo album
- Notes app (tried; partner did not like it)
- eBay
- Etsy
- Facebook Marketplace
- Notebook or spreadsheet
- UPS for shipping

### Partner's stated wish

An easier way to organize existing and new photos and keep track of items.

### What is still unknown

- How often items or listings are forgotten and how long each remains unnoticed.
- What an effective reminder or "shove" looks like for the partner.
- How the spreadsheet is used, if at all, and what information it contains.
- What the partner means by keeping "things together."
- How long one item takes from finding to listing.
- How titles, descriptions, sizes, conditions, and prices are researched or written.
- How items are tracked across eBay, Etsy, and Facebook Marketplace.
- How sold, pending, and unsold items are tracked.
- How furniture differs from clothing and jewelry in listing and fulfillment.
- How many items are waiting to be listed.
- How much time is spent checking and whether any actual sales or item value have been lost. The partner described value/sales loss as a risk, not a confirmed loss.
- Whether the partner wants their real name or business name included in the project.

## Stage 3: Workflow map

**Status:** Workflow map drafted from both conversations; exact research and post-sale steps remain unknown

The map needs a repeatable item-level workflow and post-listing steps.

```text
FIND / ACQUIRE ITEM
   |
   v
PHOTOGRAPH ITEM WITH IPHONE
   |
   v
STORE PHOTO IN GENERAL ALBUM  <-- painful: mixed with all other item types
   |
   v
FORGET / TRY TO REMEMBER ITEM STATUS  <-- painful: unsure if photographed or listed
   |
   v
RESEARCH OR CREATE LISTING DETAILS  <-- method not fully known
   |
   v
POST ON eBay / Etsy / FACEBOOK MARKETPLACE
   |
   v
BUYER CONTACTS PARTNER
   |
   v
IN-PERSON PICKUP OR UPS SHIPMENT
   |
   v
MARK SOLD / RELIST / ARCHIVE  <-- method not fully known
```

The core workflow is confirmed. Any later details about research, relisting, or post-sale tracking can be added as follow-up observations without changing the main painful steps.

## Stage 4: Features and benefits

**Status:** Proposal reviewed; post-build MVP feedback pending

### MVP

1. Keep one item's photos and details together.
2. Show whether each item has been photographed.
3. Show whether each item has been listed.

These match the partner's stated wish for better photo organization and item tracking. The intended benefit is less forgetting, searching, and repeated checking.

### Later

- **Optional in-app reminder panel (stretch feature):** Show items that need photos and items that need listings, with separate on/off controls for each reminder type. Keep it to a simple panel/dropdown while the app is open; no push notifications or scheduled alerts.
- **Sold, pickup, and shipping status:** Could show what still needs to be handed off or shipped.
- **Unsold-item follow-up:** Could make items that need another listing attempt easier to notice.
- **Batch photo organization:** Could make it less overwhelming to process many newly acquired items.

### Not doing

- Marketplace login or automatic cross-posting.
- Buyer information, payments, or banking details.
- Shipping labels, accounting, or direct buyer messaging.

**Partner feedback:** They liked the proposed MVP features and requested optional prompts for items needing photos and items needing listings, with a separate on/off choice for each. The requested behavior is captured above. Treat it as a stretch feature after the core MVP works.

**Partner-readable solution brief:** [partner-solution-brief.md](./partner-solution-brief.md). The partner reviewed the proposed features; obtain feedback again after they try the working MVP.

## Stage 5: Tech stack and architecture

**Status:** Drafted; instructor approved the selected stack

- **Front end:** Next.js responsive web app to add items and review their photos/status.
- **Back end:** Next.js API routes to handle item and status requests.
- **Data:** Supabase Postgres for item records and statuses; private Supabase Storage for photos.
- **Access control:** Partner-only app access and database/storage policies are needed so uploaded inventory photos are not public. This is separate from marketplace logins, which are out of scope.
- **Hosting:** Vercel for the Next.js app.
- **Outside services:** iPhone photo upload; eBay, Etsy, and Facebook Marketplace remain manually used and are not integrated in the MVP.
- **Course approval:** Instructor approved Next.js, Supabase, and Vercel.
- **Build order:** item records and list; photo upload linked to each item; photographed/listed statuses; partner testing and revision.

```text
iPhone browser
    |
    v
Vercel: Next.js web app + API routes
    |                         |
    v                         v
Supabase Postgres      Private Supabase Storage
item/status records    item photos
```

**Still to do:** Make sure you can explain each technology, including partner-only access and private photo storage, and confirm the security setup before uploading real item photos.

## Next steps

1. Build the core item/photo/status flow first.
2. If time remains before December 17, add the simple in-app reminder panel and separate toggles. Do not add push notifications or scheduled alerts.
3. Demonstrate the working MVP to the partner and ask what works, what is confusing, and what they would change.
4. Record that post-build feedback in general terms; do not put buyer names, addresses, contact details, or exact money details into AI tools.
5. Apply partner feedback and any course-template requirements to the final spec before presenting it.

## Evidence needed

Stage 1 is complete: the partner is confirmed and you have a way to contact them. The deadline was reported as December 17.

Stage 3 is drafted from both conversations. Add corrections if the partner's walkthrough differs from the current map. Stage 4's feature proposal has been reviewed, but the partner must still try the working MVP and give post-build feedback. Stage 5's stack is approved; secure partner-only access and private photo storage still need to be implemented and explained.

The discovery notes and current workflow are drafted from both conversations. However, the time spent checking, exact income impact, and the reasons existing workarounds fall short have not been measured or confirmed. The partner liked the proposal and requested an optional reminder panel for items needing photos/listings, with separate toggles. Post-build MVP feedback is still required. The instructor approved the stack; private access and storage still need to be implemented safely. The exact Product 2 template is unavailable, so template-specific compliance remains unchecked.
