# Farm Management System — Project Kickoff Prompt

You are helping me design and build a custom **Farm Management System** from scratch. Before you do anything, follow these strict working rules for this entire chat:

* **Do NOT** start building, generate code, or jump ahead without asking me first.

* Walk me through everything step by step. I do not know coding, so keep the setup simple, modular, and easy to maintain.

* Make the user interface as simple as possible for low-tech field entry.

* First, read this entire specification carefully. Confirm you understand all rules, ask me to finalize the 4 small open questions at the bottom, and flag any gaps or contradictions you spot before we start building.

## 1. Core Platform & Phased Roadmap

* **Primary Tools Mentioned So Far:** Google Sheets (database), Google Forms (data entry), Google Calendar (color-coded task calendar) — open to recommending the best automation/platform approach without relying on complex coding.

* **Future Integrations:** External Weather API (e.g., OpenWeatherMap), external AI/API services for crop image disease diagnosis, GPS mapping, and an Admin-exclusive AI chatbot.

### Phased Implementation

* **Phase 1 (Core Operations):** Dynamic crop activity scheduling and reminders (linked to planting dates and crop cycles), FIFO input inventory management with lead-time reorder alerts, detailed field/crop/variety expense and produce tracking (including cost per quintal/ton and net profit/loss), and separated Attendance/Payroll and Daily Activity costing systems.

* **Phase 2 (Integrations & Automation):** Separate Land Leasing and contract ledger, Google Calendar task integration, dynamic dashboards, hybrid custom alerts, automated Weather API rules and rework approvals, dedicated Field Scout disease logging with predictive outbreak alerts, daily machinery hour-meter/fuel/maintenance/repair tracking, and automated weekly Drive backups.

* **Phase 3 (Smart Features & Intelligence):** GPS field mapping and spatial disease tracking, crop photo uploads for AI disease diagnosis and treatment suggestions, yield prediction models (historical field/variety data + weather), "what-if" scenario planning, automated crop variety recommendations per field, multi-language UX (interfaces, notifications, reports), and an Admin-exclusive AI chatbot.

## 2. Non-Negotiable System Rules

1. **Strict Pricing Privacy:** Staff and supervisors must **NEVER** see consumable purchase prices, lessee selling prices, contracted crop selling rates, or in-kind crop market valuations. All pricing and revenue entry stays strictly Admin-only.

2. **Terminology Rule:** **NEVER** abbreviate "Days After Planting" as "DAP" anywhere in forms, sheets, or alerts, because DAP is also a fertilizer. Always write **Days After Planting** in full.

3. **Historical Snapshotting:** Freeze critical values onto the log row at the moment of entry so future edits never rewrite past accounts. This applies to:

   * Active Crop Names and Intercropping % Splits (on Activity Logs)

   * Staff Wage Rates (on Attendance/Activity Logs)

   * Field Acreage (on Harvest Logs)

   * Hired Transport Rates (on Harvest Logs)

   * Chemical Recipes (if any preset recipes are used)

4. **Chemical Flexibility:** Not all field tasks involve chemicals (e.g., sowing), so chemical inputs must be optional on task forms.

5. **Admin Audits:** Physical audits will be conducted regularly by the Admin across almost all areas of the farm (inventory, fuel, cash, and records).

## 3. User Roles, Device Access & Data Entry Protocol

* **Two Access Roles:**

  * **Admin:** Full access to all data, pricing tables, dashboards, approvals, edits, physical audits, and the future AI chatbot.

  * **Staff / Supervisor:** Restricted strictly to forms for data entry. Cannot view financial sheets or rates.

* **Device & Entry Setup:** Shared Farm Tablet/Phone (Kiosk Mode) with Staff Name dropdowns. Workers do not use smartphones, so 1 designated on-site supervisor (living at the farm) enters all data on everyone's behalf. This supervisor only knows smartphone basics and will be trained, so forms must stay simple and dropdown-driven. Because only 1 person enters data, there is no multi-supervisor race condition.

* **Connectivity & Batch Entry:** Field internet coverage is spotty. The supervisor records work in a pocket notebook during the day and performs Batch Entry at the shed/office where signal is stable. Tractor meter and fuel checks happen at fixed morning and evening times.

* **Mandatory Date Picker:** Every batch-entry form must require the supervisor to select the actual Date of Activity (never default silently to "Today").

* **Staff Turnover Protection:** Use an `Active / Inactive` status column in the master Staff list. Never delete former workers—marking them Inactive hides them from Form dropdowns while preserving past history (preventing reference errors).

* **Error Correction:** Direct Admin Edit inside the database (no daily approval queue for standard field logs).

* **Revision Tracking:** No custom audit-trail automation needed; rely on built-in revision history alongside Admin physical audits.

* **Sheet Protection:** Protect Log tabs so new rows are only appended automatically by form entries (preventing accidental bulk deletion of history while allowing targeted Admin edits).

* **Data Retention:** Continuous database (keep adding rows across years rather than forcing an April 1st file split).

* **Automated Backups:** An automated weekly Monday morning backup saves a PDF/Excel copy into a `Backups` folder in Google Drive.

## 4. Field Register, Intercropping & Crop Scheduling

* **Field Register:** The farm is divided into permanent, static fields (Field ID + Total Acreage). Crops and varieties change every cycle. Do **NOT** include soil health columns (pH, Organic Carbon, Nitrogen). Snapshot acreage on every Harvest entry.

* **Intercropping (Mixed Planting):**

  * A single field can grow two crops simultaneously (Main Crop + Secondary Crop, e.g., 80% Wheat, 20% Mustard).

  * Admin enters the percentage split once per season in the Field Register.

  * All shared field costs split automatically by that percentage (no per-task crop override needed).

  * The Harvest Form must show specific Field-Crop options (e.g., `North-1: Wheat` and `North-1: Mustard`).

  * **Partial Crop Failure** (e.g., secondary crop dies): Admin manually edits the Field Register split to 100% Main Crop for future entries.

  * **Total Crop Failure:** Admin manually clears/resets the active crop in the Field Register.

  * **Field Unlock Logic (Main Crop Trigger):** The field remains locked until the Main Crop is marked Finished. Harvesting the secondary crop does not unlock the field for next-season ploughing.

* **Dynamic Crop Schedules:**

  * Maintain unique, customizable templates for each Crop and Variety (must be easy to update since new crops and varieties are introduced regularly).

  * Templates cover Pre-Planting tasks (e.g., harrowing before planting), Planting, Watering, Spraying, Fertilizing, Harvesting, and Post-Harvest activities.

  * Post-planting tasks use **Days After Planting Windows** (e.g., 28 to 32 Days After Planting) rather than rigid single dates, while harvesting and other operations stay dynamic based on weather.

  * **Starting a Cycle:** Admin submits a "New Planting Form" (Field ID + Crop Variety + Planting Date) which starts the clock and auto-generates future scheduled tasks and reminders.

  * **Pre-Planting Costs:** Tillage or preparation expenses logged on an empty field automatically roll forward and attach to the Next Crop planted in that field.

* **Task Entry & Strict Flow Dependencies:**

  * Free Entry is allowed so the supervisor can log both scheduled tasks and urgent ad-hoc work.

  * Task Status uses a 3-option dropdown: `Not Started`, `In Progress`, `Finished`.

  * **Strict Lock Dependency:** Task B is blocked until Task A is marked Finished (no partial-completion override).

  * **Forgotten Task Recovery:** Allow Backdating so if the supervisor finished Ploughing yesterday but forgot to log it, they can backdate "Ploughing Finished" today to immediately unlock Sowing.

  * **False Complete Reset:** If a task is accidentally marked Finished, Admin deletes the wrong row and triggers a "Recalculate Field Status" action that scans the logs and resets the field status automatically.

  * **Chemical Safety Lock (Pre-Harvest Interval / PHI):** Do **NOT** build PHI warnings or harvest locks (Admin manages safety periods manually).

## 5. Weather Automation & Two-Step Rework Logic

* **Weather Data & Rules:** The system auto-fetches daily weather data via an external Weather API (e.g., OpenWeatherMap) and checks it against custom Admin-Defined Weather Rules stored in a dedicated Rules tab (e.g., Rain > X mm, Temp > 40°C).

* **Two-Step Weather Rework (Redo) Workflow:**

  * **Step 1 (Schedule Control):** If the Weather API detects rain after a recent spray, the system alerts the Admin. Only if the Admin confirms "Repeat Spray" does the redo task get added to the staff schedule.

  * **Step 2 (Execution & Cost Control):** When the supervisor completes the repeat spray, they check "Is this a Rework/Redo?" on the form. The entry routes to the Pending Approvals Queue. Once Admin clicks Approve, the labor and chemical costs are finalized and tagged separately as "Weather Loss" in financial reports.

## 6. Inventory Management, FIFO Costing & Chemical Mixes

* **Scope:** Track physical stock for **Farm Inputs ONLY** (seeds, fertilizers, pesticides, chemicals, diesel). Do **NOT** track harvested crops or sugarcane fodder in warehouse inventory.

* **Units & Auto-Conversion:** Track items in their natural Unit of Measure (Bags, Liters, Kg, Bottles). Admin defines conversion ratios (e.g., 1 Bag = 45kg or 50kg). The Admin Purchase Form has a Unit Selector dropdown so the system auto-converts purchases accurately.

* **Combo Packs / Kits:** Use **Break Bulk**—throw away the kit box and enter individual bottles/packets separately into inventory.

* **Cost Valuation (FIFO):** Use **Full Batch Tracking (First-In, First-Out)**. Each purchase batch stores its exact unit price, and usage deducts mathematically from the oldest batch first.

* **Lead-Time Reorder Alerts:** Calculate required input quantities from field acreage and Admin-entered dosage recommendations, compare against current stock and delivery lead times, and send advance reorder alerts.

* **Multi-Chemical Tank Mixes:** Provide **5 Input Slots** on the Activity Form (Chemical 1–5 + Quantity 1–5), each paired with a Unit Dropdown (`ml` / `L` / `g` / `kg`) so liquids and powders can be mixed cleanly in one submission.

* **Ghost Stock, Spillage & Stock Audits:** For minor leftover dust/spillage ("ghost stock"), the supervisor calls the Admin, or it is cleared during physical audits. Build a Stock Audit Form where Admin enters actual Physical Counts; the system highlights variances and logs missing stock value as an "Inventory Loss" expense in the Profit & Loss report.

## 7. Machinery, Fuel & Maintenance

* **Three Machinery Categories:**

  1. **Owned Machinery** (e.g., Farm Tractors): Track starting machine hours + daily meter readings, daily fuel levels/refuels, diesel stock deduction, fuel efficiency, and maintenance triggers.

  2. **Hired Tractor Only** (where farm pays for fuel, repairs, and maintenance): Track fuel and repair costs, but do **NOT** track scheduled service-due reminders.

  3. **External / Full-Contract Machinery** (e.g., rented JCB or Harvester where rate includes diesel): Flag as `External` in Admin Lists so forms automatically hide Fuel and Maintenance questions.

* **Tractor Attachments (Rotavator, Plough, Trolley):** Log which attachment was used alongside the tractor for accurate fuel efficiency tracking. Attachments follow Time-based maintenance schedules only.

* **Daily Real-Time / Fixed-Time Logging (3 Submissions):**

  * **Morning Check:** Start Hour Meter + Fuel Level.

  * **Mid-day Refuel (whenever fueled):** Fuel Added (Liters).

  * **Evening Check:** End Hour Meter + Fuel Level.

  * Every log captures **Which Driver** operated the machine and **Which Attachment** was used.

* **Fuel Source Rules:**

  * Refills from farm diesel storage automatically deduct from Diesel Inventory.

  * Direct refills at an external Petrol Pump use 2-step **Purchase & Fill** logic: (1) Stock Purchase (In), (2) Refill (Out).

* **Tank Level Reconciliation:** Include a "Dipstick Check" form where actual physical fuel tank level can be entered to reset logging/gauge drift and record the variance as an adjustment.

* **Maintenance Triggers & Service Reset:**

  * Owned machinery uses dual triggers: **Time-based OR Usage-based**—whichever comes first (e.g., every 6 months or 500 hours). Some equipment is time-only.

  * Supervisors can submit a "Service Completed" form (Log Only) to clear the alert and reset the timer; Admin enters the actual service bill later.

* **Breakdowns & Depreciation:**

  * Unexpected breakdowns (e.g., broken axle) are logged as **Machine-Specific Repairs** against that tractor ID (not lumped into general overhead) so Admin can track annual repair costs per machine.

  * Ignore machinery depreciation (stick to cash-in/cash-out profit analysis).

## 8. Harvesting, Post-Harvest, Sales & Transport

* **Weighing & Two-Step Reality:** We do not have modern on-field weighing equipment; produce is weighed off-field at a weighing station or point of sale. Harvesting and Selling are two separate tasks (crops may be held briefly or undergo post-harvest processing like drying/cleaning). However, we do **NOT** track crop stock or fodder stock in warehouse inventory—staff logs quantities harvested/sold, and Admin enters final sale amounts.

* **Buyer Contracts:** We hold pre-agreed minimum-quantity buyer contracts that pay above-market prices. Keep all contract pricing strictly invisible to staff.

* **Comprehensive Daily Harvest Log (Supervisor):**

  * Field-Crop selection (supports intercropping)

  * Harvest Quantity

  * Labor Cost Type: `Paid` vs. `Exchange for Leaves` (covers sugarcane's two models: Model 1 = pay labor + keep leaves to sell as cattle feed, logged as Other Income with no stock tracking; Model 2 = free labor + workers keep the leaves)

  * Destination: `Field` / `Mill` / `Other locations`

  * Transport Mode: `Own` vs. `Hired`

* **Variable Harvest Costing (Hybrid):**

  * Prices and harvest costs fluctuate frequently across long harvests (like 2–3 month sugarcane seasons) and across nearly all crops.

  * Support both **Manual Total** entry and **Rate-per-Ton** calculation.

  * The form defaults to Manual Total when opened.

  * When Admin sets a Rate-per-Ton, it stays active indefinitely until Admin enters a new rate (not locked to days or weeks).

* **Transport Costing:**

  * **Hired Transport:** System adds Admin's pre-set Transport Rate (snapshotted at entry) on top of the harvest labor cost.

  * **Own Tractor Transport:** System calculates actual Driver Wage plus round-trip Diesel consumed to the mill and back (avoiding double counting against hired transport rates).

* **One-Time / Walk-In Sales:** Use a generic `Cash Sale / Walk-in` profile for ad-hoc sales (scrap metal, extra fodder) without creating a formal account.

## 9. Attendance, Payroll, Advances & Petty Cash

* **Strict System Separation:**

  * **Attendance Log (For Salary Only):** Tracks Full-Time Salaried and Part-Time Project workers with `Present` / `Half-Day` / `Absent`. Includes Staff Leave Tracking (tracks annual leave balance and deducts on Absent). Snapshots wage rates at entry. Gross Pay Only (TDS, PF, ESI handled outside the system).

  * **Daily Activity Log (For Crop Costing Only):** Uses a flexible time selector where the supervisor chooses either `Start/End Time` OR `Total Duration` to calculate labor cost per crop/field. Any "idle labor" gap between paid attendance hours and logged field hours is ignored.

* **Supervisor Salary Allocation:** Divide the supervisor's salary equally across all active fields.

* **Worker Financial Ledger:** Select a worker and enter any Paid or Advance amount; the system automatically deducts it from their total payable balance and tracks payment history.

* **Supervisor Petty Cash Wallet:**

  * Track lump sums transferred from Admin to the supervisor and every expense/advance paid out.

  * Supervisors have **NO authority** to hand out money without confirming with Admin via phone call or message first.

  * If a supervisor returns unused cash to Admin, Admin logs it as a **Negative Transfer** (`-₹Amount`) in the same ledger.

  * **Daily Wage Spot Payments** (1-day temp worker paid cash from petty cash): Log using the "Advance" logic so Admin clears it later.

## 10. Land Leasing & Lessee Credit Sales

* **Separate System:** Keep leased fields completely separate from owned-farm operations inside a dedicated Lease Ledger.

* **Lease Contracts:** Track lessee info, lease terms/duration, percentage-based installment schedules (e.g., 20% advance + harvest payments in cash or kind), and send automated payment due-date and renewal reminders.

* **Credit Sales of Inputs to Lessees (Seeds, Fertilizers, Pesticides):**

  * Dedicated form linked to Input Inventory (deducts stock).

  * Staff enters Lessee Name, Item, and Quantity **ONLY** (never sees price; selling price differs from purchase price).

  * Entry goes to the Pending Approvals Queue. Admin manually types the exact selling price for each transaction and clicks Approve.

  * **Rejections / Typos:** Admin simply deletes the wrong row from the Pending sheet so the supervisor re-submits it.

  * **Lessee Returns** (e.g., returning unused bags): Logged as a **Negative Entry** (same workflow as petty cash returns) to add stock back and reduce lessee debt.

  * **Credit Limit Warnings:** None (keep lessee balances hidden from staff).

* **Cash Debt Collections:** Admin Only. Supervisors are forbidden from collecting cash payments from lessees.

* **In-Kind Rent Payments (Crop for Rent):** When lessees pay in crop, we value it at market price (while selling onward under our higher buyer contracts—strictly hidden from staff). Admin logs the crop quantity and manually enters the exact cash deduction to subtract from the lessee's debt.