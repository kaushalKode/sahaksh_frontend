# Sahaksh League — Role-Based Standard Operating Procedure

**Document version:** 1.0  
**Prepared:** 21 December 2026  
**Audience:** platform owners, event administrators, gym administrators, participants, visitors, and support staff  
**Scope:** workflows visible in the current frontend and relevant rules reviewed in the local backend source. Screen availability and behavior depend on the deployed version, configuration, event status, and permissions.

---

## 1. Purpose and operating principles

This SOP explains how to set up, run, and participate in a Sahaksh League event. Use the role-specific sections for detailed instructions and the event checklist for the recommended order of work.

The system distinguishes **an account**, **an organization membership**, **an event registration**, **an order/payment**, and **a ticket**. Creating one does not necessarily create or confirm the others. Always verify the status shown by the system before telling someone they are registered or allowed entry.

The Owner controls platform configuration and event finances. Event Admins operate only within their assigned event and applicable duties. Organization Admins manage their own gyms. Participants and visitors use their own accounts and tickets. Public pages do not require sign-in for viewing, but interactive actions can require an eligible signed-in account.

### 1.1 Role and responsibility matrix

| Role | Main responsibilities | Principal workspace |
| --- | --- | --- |
| **Public / prospective gym** | Explore public event information; submit a gym participation enquiry; begin registration through a gym invite. | Home `/`, event pages, `/join` |
| **Owner** | Create and configure events, pricing, commissions and gym approvals; assign event staff and duties; manage sponsors, operations and eligible users; review records. | `/admin` |
| **Event Admin** | Perform assigned, event-scoped duties such as check-in, judging, photo moderation, organization onboarding and attendee account creation. | `/admin/workspace` and permitted admin screens |
| **Organization Admin / Gym Admin** | Maintain a gym profile, share its invite, manage its roster and use the available attendee onboarding flow. | `/organization` |
| **Participant** | Maintain athlete information; access registrations, competition rules and QR passes; view event details and results. | `/participant` |
| **Visitor** | Access passes and event history; support eligible athletes, submit live audience scores and comments when permitted. | `/visitor` |

A user may hold more than one role. The Owner can access role-specific areas in the frontend, but **some actions explicitly require an Event Admin assignment for the event**. A visible screen or button is not proof that a particular action is authorized: the backend makes the final decision.

### 1.2 Important terms

- **Event:** the overall competition occasion. Its visible statuses include Draft, Published, Live, Completed and Cancelled.
- **Competition:** a discipline within an event, such as bench press, deadlift, pull-ups or push-ups. Competition availability depends on its configuration and status.
- **Category / division:** a class within a competition, potentially defined by weight. A registration-time category can be provisional until official weigh-in.
- **Event–organization association:** a gym's link to a particular event. A newly linked gym is generally **Pending** until the Owner configures the relevant commission amounts and approves it.
- **Registration / entry:** a participant's event registration and selected competition entries. A pending registration is not the same as a confirmed, paid entry.
- **Order / payment / ticket:** the financial record, its payment status and the resulting QR pass. Check each status rather than assuming success.
- **Duty:** a permission granted to an Event Admin for a specific event. A task assignment is a work item and does **not** grant a duty.

---

## 2. Access, accounts and common navigation

### 2.1 Sign in and find the correct workspace

1. Open **Sign in** (`/login`). Enter the account's email, phone number or username and password.
2. After sign-in, `/home` directs the user according to assigned roles: Owner, Event Admin, Organization Admin, Participant, then Visitor. Users with multiple roles can use the available workspace navigation to reach other permitted areas.
3. In an admin workspace, select the **active event** before opening an event-specific page or submitting a change. Confirm the displayed event and competition before saving.
4. If a page shows **Unauthorized**, a control is disabled, or the backend returns an access error, check account status, event/organization scope and duty assignment with the Owner. Do not assume a task assignment grants access.
5. Use **Account / Profile settings** (`/account`) to review assigned access, edit available personal details and profile image, change a known password, view uploaded photos and tickets, or sign out.

The account screen provides a password-change form for a signed-in user. The public **Forgot password** / reset pages currently say recovery is unavailable; a user who cannot sign in should contact the league administrator.

### 2.2 Public account creation

1. Open `/register`, choose **Participant** or **Visitor**, and enter the requested name, optional username, profile details and contact information.
2. Provide an email address or phone number and a password of at least eight characters. Follow the email-code and/or WhatsApp OTP prompts for the contact details supplied. The interface states that codes expire after five minutes; availability depends on the server's delivery configuration.
3. Submit the form and sign in or continue to the role home as directed.
4. Creating a general account does **not** by itself buy an event ticket or complete event registration. Use the relevant gym invite/registration flow and confirm payment and ticket status.

When an administrator creates an account using a temporary password, share it through an appropriate private channel and ask the user to change it after signing in. Never put passwords or verification codes into an event task or public comment.

---

## 3. Public users and prospective gyms

### 3.1 Explore the league and event

1. Open the home page to see the gym invitation, featured event links, participating gyms, sponsors and league information. Open a gym card to view available public gym details.
2. Use an event link such as `/events/<event-slug>` to inspect published event details, competition information, participant cards, standings, gym information and available event media.
3. Use the event's search and filter controls to narrow athletes by name, gym, competition or category. Open an athlete or gym card for details. Published information depends on data returned by the backend.
4. Open a competition or public athlete profile for its available entries, rules, results and public profile information. Gallery actions include viewing, searching, sharing and downloading available media; posting, liking or uploading can require sign-in and authorization.
5. Review **Terms & Conditions** (`/terms`) and **Privacy Policy** (`/privacy`) when applicable.

### 3.2 Request that a gym join an event

1. On the home page, choose **Register your gym for the event** in the top banner or the **Gym Track** registration card.
2. Select a published/live event. Enter the gym name, contact person, phone, email, location, estimated participants and estimated visitors; add optional notes if useful.
3. Choose **Prepare request email**. The site opens the user's email application with a message addressed to `info@sahaksh.com`. **The requester must send that email**. If an email application does not open, contact the address directly with the same details.
4. The league team reviews the email and contacts the gym. The Owner or suitably authorized Event Admin performs the normal organization onboarding; the Owner configures commissions and approves the event association.

This is an email handoff, not an in-app request inbox or an automatic event registration. The form does not confirm email delivery. If no open event is shown, or events cannot be loaded, contact the league team.

### 3.3 Register through a gym invite

1. Obtain the gym's invite link, QR code or invite code from its Organization Admin. Open the link, scan the code, or enter it at `/join` and load the organization.
2. Choose **Participant** or **Visitor**, then select an available event. Enter the required name, unique username, age, weight, email and password, plus any applicable optional contact/profile details.
3. Request the email verification code and verify it before continuing. If the email address changes, verify the new address. The join screen requires a verified email.
4. A participant selects one or more available competitions and reviews the displayed estimated fee and provisional weight category. A visitor chooses the ticket quantity and reviews the displayed total.
5. Continue to payment. Where configured, the public invite flow uses Razorpay. Complete the provider checkout and wait for the application to verify the payment. Do not treat closing the checkout or a bank debit alone as confirmation.
6. Once the application shows captured/paid status and issued pass information, download the QR pass and open the appropriate portal. The organizer makes the final weight-category decision at weigh-in.
7. If checkout is cancelled, fails, or verification is uncertain, follow the on-screen retry/support instructions. If money was charged but the app has not confirmed payment, contact support with the order and payment references before making another payment.

Registration availability depends on the event, an approved gym association, the participant registration window, competition availability, pricing and the backend configuration. A category preview is not an official weigh-in result.

---

## 4. Owner SOP

### 4.1 Start an event and assign staff

1. Sign in as Owner and open **Event Management** (`/admin/events`).
2. In **Create event**, enter the name, public name/slug, type, start and end times and description. Save and verify the event in **Configured events**.
3. Use **Edit or cancel event** to update available details and status. Check dates carefully and save. Cancellation preserves operational records; the screen does not offer permanent event deletion.
4. Create an Event Admin or assign an existing user to the correct event using the event-admin controls. In **Event workspace** (`/admin/workspace`), use **Event team** to review the assignment and select the required duties.
5. Save duties, then confirm the staff member can perform the expected action on the correct event. A new assignment has no duties until granted. Revoke an assignment from the same area when it is no longer needed.

The event-admin navigation is not a complete display of duty-specific permissions. The backend checks duties when an action is attempted; the Owner should validate the actual workflow before event day.

### 4.2 Configure registration, competitions and prices

1. In **Event Management**, select the event and set the **Participant registration window** opening and closing date/time. Confirm it is open at the intended time and ends appropriately before the event start.
2. In **Competitions & Scoring** (`/admin/competitions`), select the active event. Create each required competition with its name, public name, type, status and rules/procedure. The league's common disciplines include bench press, deadlift, pull-ups and push-ups; configure only those actually offered for that event.
3. Add the appropriate competition categories and weight bounds where applicable. Check for gaps or overlaps in weight divisions and review each competition's rules.
4. If audience participation is intended, enable voting and set the pre-event support and live-voting windows and the permitted live score range. Check the event date, competition status and voting times before publishing.
5. In **Pricing & Tickets** (`/admin/pricing`) or the Owner pricing controls in Event Management, configure the event registration, additional competition entry and visitor ticket charges. Apply any available competition/category scope only when intended. Review the active rule and currency.
6. Use the application's current configured amounts as the source of truth. The first selected participant competition uses the event-registration price; additional entries use the competition-entry price. The displayed estimate is not a substitute for checking the final order. Changes to prices do not rewrite historical snapshots.
7. Publish the event when its setup is ready; verify the public event, competition, gym and price information from a public view. Move it to **Live** and **Completed** as appropriate for the event.

### 4.3 Review a gym enquiry and onboard the gym

1. Monitor `info@sahaksh.com` for gym-request emails. The website does not create an in-app queue. Record the event, gym name, contact details, location and attendance estimates in the team's own operating process.
2. Contact the gym and validate the intended event, designated gym administrator and agreed terms.
3. Open **Organizations & Gyms** (`/admin/organizations`). In **Register organization & Org Admin**, select the event and enter the organization name, public name, type and contact details. Enter the designated administrator's name, username, contact and temporary password, then submit.
4. For an existing organization, use the page's event-linking controls rather than creating a duplicate. Confirm the association appears for the correct event.
5. In **Organization approval & commissions** on Event Management, select the event, set the agreed fixed participant and visitor commission amounts and choose **Save & approve**. These are fixed amounts; do not assume values from an old example are current commercial terms.
6. Confirm the association is **Approved**. Give the designated Organization Admin their access details privately and ask them to check their profile, event and invite link. Registration is not available to a gym until the required prerequisites are met.

### 4.4 Monitor the event and its people

- **Command Center** (`/admin`) provides the selected event's summary, available registration/competition/ticket information and analytics. Counts are based on the returned backend data.
- **Participants & Rosters** (`/admin/participants`) provides event registrations, competition entries, participant profile information and the weigh-in desk. See section 5.3 for the operational procedure.
- **Pricing & Tickets** (`/admin/pricing`, `/admin/checkins`) provides pricing history, ticket issuance, QR inspection, check-in and a check-in log. See section 5.4.
- **Leaderboard & Results** (`/admin/results`) displays official results, verification controls and separate audience metrics. See section 5.5 for verification restrictions.
- **Tasks & Operations** (`/admin/operations`) provides tasks, attendee exports, sponsor administration, user creation and transaction information. Select the correct event first.

### 4.5 Sponsors, tasks and staff operations

**Sponsors:** In **Tasks & Operations → Home-banner sponsors**, enter the sponsor name, logo URL or upload an image, and optional website, contact and social links. If both a URL and upload are supplied, the upload is used. Save, inspect the sponsor on the home banner, and use Edit/Delete where necessary. The home banner displays sponsors for which the public feed supplies a logo.

**Tasks:** In **Common task list**, enter a task and assign it to the Owner or an Event Admin assigned to the active event, or leave it unassigned. Track its status as Need to do, Done or Cancelled. Event Admins see their assigned tasks and can update their own task status. Tasks are not permission grants; use Event workspace to manage duties. The current frontend does not provide full Owner task editing.

**Attendee exports:** Use **Branded attendee roster** to download event CSV or PDF. Downloads can include personal details; limit access and distribute only to authorized staff.

### 4.6 User directory and cleanup

1. Open **User Data Cleanup** (`/admin/users`), which is Owner-only. Search by name, username, contact, role, gym or status and inspect the exact record and ID.
2. Use **Edit** to update the available profile fields or status, then save and verify the result.
3. Use **Delete & clean** only after verifying that the selected account is eligible and that deletion is intended. The confirmation warns that deletion can permanently remove the account and related participant/visitor records, orders, tickets, activity, memberships, roles and verification records. The backend can reject protected or ineligible accounts. Do not use deletion as a routine fix for an uncertain payment or duplicate.

### 4.7 Orders, refunds and reconciliation

1. Open **Financials & Commerce** (`/admin/commerce`) and select the event. Review orders, payment records, commissions and the transaction ledger.
2. The **Dummy payment gateway** and Organization Admin's **Mock payment simulation** are test-oriented flows. Do not use a simulated or manually recorded payment as evidence that a real customer payment was received. Mock actions require the appropriate backend configuration and are unavailable when disabled. The public gym-invite registration uses a separate Razorpay flow when configured; the dummy-screen wording should not be read as the status of that public integration.
3. Before recording or processing a refund, inspect the paid order, exact item, reason, amount and applicable cancellation status. The backend restricts visitor-ticket refunds to event cancellation and participant competition-entry refunds to the specified competition/event cancellation conditions. It rejects amounts exceeding the item or remaining refundable amount.
4. The available refund processing action marks records as completed/refunded and updates related records. **The reviewed processing code does not itself demonstrate a live provider payout/refund call.** Follow the organization's payment-provider process separately and reconcile its reference and actual settlement before telling the customer money has been returned.
5. Review the resulting order, item, ticket, entry and commission statuses. If payment or refund state is unclear, escalate rather than repeating a transaction.

---

## 5. Event Admin and event-day duties

### 5.1 Before accepting work

1. Sign in, open **Event workspace**, and verify the active event. If the event is missing, ask the Owner to check the event-scoped assignment.
2. Ask the Owner to grant the duties needed for the work. The available duty names are **Check-in**, **Public media moderation**, **Judging and disputes**, **Organization registration**, **Participant account creation**, **Visitor account creation**, and **Event and competition settings**.
3. Consult **Tasks & Operations** for assigned work. Update task status when appropriate; a task does not provide the corresponding application permission.
4. If an action fails, capture its error and the active event and contact the Owner. Some older administrative screens can display controls that the duty-enforcing backend rejects. Do not rely on visibility as a permission guarantee.

### 5.2 Organization onboarding and attendee account creation

**Organization registration:** With the appropriate assignment/duty, open **Organizations & Gyms**, select the assigned event and use **Register organization & Org Admin**. Provide the gym and designated admin details. An Event Admin must designate a separate organization administrator, not themselves. The Owner handles financial configuration and approval before gym registration opens.

**Create attendee account:** In **Event workspace → Create attendee account**, choose Participant or Visitor, select an approved organization, and enter name, contact, optional username and a password of at least eight characters. If the approved-organization list cannot be loaded, the screen offers an organization-ID fallback; the backend still validates that the organization is approved for the event.

Creating an attendee account creates the user and organization membership, and a participant profile when applicable. **It does not create an event entry, payment or ticket.** Direct the person to an authorized registration/payment flow and verify completion separately.

### 5.3 Participant roster, competition entries and weigh-in

1. Open **Participants & Rosters** and select the event. Search/select the registration to inspect the athlete and their existing competition entries.
2. Where authorized, use the selected-registration controls to review or update available registration details and competition entries. Confirm the event, participant and competition before saving; backend status and permission rules apply.
3. For weigh-in, open **Weigh-in & category validation**, filter by status, competition or category and select **Validate** for the correct entry.
4. Enter the official weight. Review the suggested category or choose an allowed category. Use **Override weight bounds** only when the event's authorized officials have approved a manual exception; record relevant notes.
5. Choose **Validate & Finalize Category**, then confirm the entry shows **Category Validated / Finalized** and the correct official weight and division.

The screen describes a late-registration override with a mandatory reason and requires an explicit event-scoped Event Admin assignment in the frontend. Some backend/older-contract behavior differs, and duty mapping can block older registration/weigh-in actions even when their screens are visible. Test the deployed permissions before relying on these controls; escalate blocked cases to the Owner.

### 5.4 Ticket issuance and gate check-in

1. Open **Check-in** (`/admin/checkins`) or the **Pricing & Tickets** page and confirm the active event.
2. For the gate, open **Gate QR check-in desk**. Use the camera scanner with permission, or enter/paste a QR token in the manual field. A ticket can also be selected by ID where that control is available.
3. Check the success/error response and **Gate check-in log** before admitting the attendee. Do not admit someone merely because a QR image is visible. An invalid, wrong-event, cancelled/refunded or already-used pass can be rejected.
4. Use **Issued tickets & QR inspector** to inspect permitted ticket information, and use **Issue visitor ticket** only for an eligible paid order item where issuance is needed.
5. If the camera cannot scan, check browser camera access and lighting, then use the authorized manual path. Escalate duplicates or disputed passes rather than creating replacement payments/tickets without verification.

### 5.5 Competition scoring and official results

1. Open **Competitions & Scoring**, select the active event and competition, and check the athlete entry and category.
2. In **Floor scoring pad**, enter the available official score, performance/rank/points fields as applicable and submit. Review the resulting entry/result list.
3. In **Leaderboard & Results**, compare the official leaderboard with the entry results. **Audience pre-event support and live audience scores are separate engagement metrics; they are not a substitute for official judging results.**
4. Result verification and edits to an already verified result require the explicit event-scoped Event Admin assignment in the frontend; the backend also checks the relevant judging permission. An Owner role alone does not satisfy the explicit verifier check. For an allowed verified edit, enter the required reason and save; the operation is audited.
5. The UI labels a duty as “Judging and disputes,” but the complete judge/participant dispute workflow remains unfinished. Handle disputes under the event's established offline procedure until that workflow is implemented.

### 5.6 Public photo moderation and event-day display

**Photo pool:** Open the event gallery from the event page or home quick links. Review pending uploads in the managed view and choose **Approve** or **Reject** where authorized. Approved public media can appear in the public pool; participants/visitors can search by tag or uploader, view comments, like, share or download as the applicable permissions allow. The public-media moderation duty is not identity-photo verification.

**Display:** In **Event workspace → Event-day display**, toggle the display itself and the available participants, competitions, scores and approved-media sections, then save. Open `/events/<event-slug>/event-day` to check the display. It refreshes approximately every 10 seconds while in the foreground and indicates when the connection is lost. These settings control the dedicated event-day display only; they do not control every other public endpoint. Judge results appear there only when returned by that endpoint.

---

## 6. Organization Admin / Gym Admin SOP

### 6.1 Confirm access and maintain the public gym profile

1. Sign in and open **Organization** (`/organization`). Select the correct managed gym. If the event is absent, ask the Owner to check the gym's event association and approval.
2. In **Gym branding**, upload an appropriate logo and verify the preview.
3. In **Public organization profile**, update the address, Google Maps link and available social/WhatsApp details, then save. These details can be shown publicly; enter only information the gym intends to share.

### 6.2 Share the invite link or QR

1. Open **Self-registration link & QR** for the selected gym.
2. Copy or share the invite link/code, or download/share its QR image using the available controls. Ask recipients to verify the displayed gym and event before registering.
3. If regenerating the invite code, communicate the change to the gym's staff and distribute the new link/QR. Previously shared codes may no longer work; test the new one before sending it widely.

### 6.3 Direct attendee onboarding and checkout

1. In **Create account, order & checkout**, select the organization and account type: Participant or Visitor.
2. Enter the requested attendee information, including username, age, weight, contact and temporary password. Provide the optional participant social details only where appropriate.
3. Select an **approved event**. For a participant, select competitions and review the estimated price and provisional category; for a visitor, select ticket quantity and review the estimated price.
4. Start the workflow. The application can create an account, registration/entries or ticket order, and checkout in multiple steps. If an intermediate step fails, inspect the status and use the available retry/resume behavior rather than immediately creating another account.
5. The current Organization Admin screen labels its payment stage **MOCK** and offers simulated capture/failure. Use those actions only in an authorized test environment where mock payments are enabled. It is not proof of a real payment. For actual customer payments, use the configured production flow and confirm the order, payment and ticket states with the Owner.
6. After a confirmed capture in the applicable environment, check the receipt, entries and issued QR passes. Provide the user their account access privately. The final participant division is confirmed by organizers at weigh-in.

### 6.4 Roster, passes and exports

1. Open **Participants & visitors roster**. Search by name/contact/ticket and use role or category filters as needed. Inspect the event, competitions, provisional/final category and ticket status where shown.
2. Use the available QR download/share actions for the appropriate member/pass. Do not expose a person's ticket to an unrelated recipient.
3. Export the organization roster as Excel, PDF or CSV using the available buttons. Treat exports as personal data, verify recipients, and store them only as required by the organization's policies.
4. Use **Recent orders & tickets** to inspect the available queue and retry an eligible checkout if shown. If the status or real payment is uncertain, contact the Owner rather than simulating capture.

---

## 7. Participant SOP

1. Register via the approved gym invite or receive account access from the gym/event team. Complete the applicable payment flow and confirm that the registration/entry and QR pass are issued.
2. Sign in and open `/participant`. In **Edit athlete profile**, update available personal/profile information, bio, statistics, photo and social links, then save. Information designated public can appear on athlete/event pages.
3. In **My QR tickets**, open/download the relevant pass. Present the correct event pass at the gate and retain it until the event is complete.
4. In **Registered event details & competition rules**, review the event schedule, venue, gym, each competition's rules, entry status, registered weight and provisional/validated category. Use category filters/grouping if useful.
5. Attend the official weigh-in as instructed. The organizer's validated category controls the finalized division; the initial preview is provisional.
6. View supporter comments and public athlete/event results where available. Eligible signed-in users with a qualifying paid participant entry may also use the available support/live-voting controls, subject to the backend's eligibility and voting windows.
7. Use **Account** to update a known password, see assigned roles and available tickets, or sign out.

---

## 8. Visitor SOP

1. Register through the gym invite or receive access from the authorized team. Complete the appropriate payment flow and confirm a valid visitor pass has been issued.
2. Sign in and open `/visitor`. Use **My QR tickets** to download the pass and present it at check-in. **My events history** displays available visiting/participating history.
3. In **Votes & competition desk**, select the event and competition, then search/filter or group athletes by category.
4. During the configured pre-event window, use the support control for an eligible participant. During the live window, use the available stars to submit an audience score. Voting requires a qualifying paid participant entry or visitor ticket, an enabled competition and an open window; the target must have an eligible confirmed entry. The current backend limits each voter to one support and one live score per participant per competition.
5. Use the comment form to post an appropriate message where enabled. Review available history in **My votes & comments**. Public event and competition pages also expose available athlete details and engagement controls; sign-in and eligibility rules apply.

Audience voting is separate from the official score/rank. If a vote is refused, check the eligibility, selected competition, window and whether it was already submitted; contact event staff if the issue remains.

---

## 9. Event lifecycle checklist

### Before opening registration

- [ ] Owner creates the event and checks name, public slug, schedule and status.
- [ ] Owner assigns Event Admins and their duties; test each critical event-day action.
- [ ] Configure competitions, rules and categories/weight ranges.
- [ ] Configure registration window and current event, additional-entry and ticket prices.
- [ ] Create or link gyms, agree fixed commissions and approve each event association.
- [ ] Gym Admin checks gym details and shares the current invite link/QR.
- [ ] Confirm email delivery, the payment provider and relevant QR/checkout flows in the intended environment.
- [ ] Publish the event and review the public details, sponsor logos and available event links.

### Before and during the event

- [ ] Review registrations, pending payments, tickets and roster exports for the active event.
- [ ] Confirm staff duties, scanner/camera access, gate connectivity, and the process for disputed passes.
- [ ] Record official weigh-ins and finalize categories as authorized.
- [ ] Check competition status and voting windows; ensure judges understand that audience votes are separate.
- [ ] Record and verify official results with an appropriately assigned Event Admin.
- [ ] Moderate public event media and configure/check the dedicated event-day display if used.
- [ ] Track operational tasks and escalate blocked actions to the Owner.

### After the event

- [ ] Complete/verify result and leaderboard review and update the event status as appropriate.
- [ ] Reconcile paid orders, attendance, refunds and commissions with the actual payment-provider records.
- [ ] Complete cancellation/refund handling only under the applicable conditions and verify real provider settlement separately.
- [ ] Download and securely handle the reports that are needed; remove access to staff who no longer require it.

---

## 10. Troubleshooting and escalation

| Situation | First checks / next action |
| --- | --- |
| **No events in a gym request form** | Wait for loading; check whether a public published/live event exists. If loading fails or none is available, email `info@sahaksh.com`. |
| **Gym enquiry appears to do nothing** | The form prepares an email; the requester must have a mail application and send it. Check the sent folder or contact the league directly. No in-app request queue is provided. |
| **Gym/event unavailable for registration** | Confirm correct invite code, active gym membership, approved event association, event status, registration window and required prices. Ask the Owner to review. |
| **Email/WhatsApp code not received or expired** | Check the address/number and delivery channel, wait for the resend option, and request a new code. Delivery depends on server configuration. Contact the administrator if it continues. |
| **Account created but no entry or ticket** | Account creation alone is insufficient. Verify organization membership, event registration, order/payment and ticket issuance separately. |
| **Checkout or payment verification failed** | Inspect order status and the on-screen error. If charged, provide the order and provider references to support before retrying or paying again. |
| **Mock payment unavailable** | Mock payments require the appropriate non-production configuration. Do not use simulation to mark a real payment as received. |
| **QR rejected or already used** | Confirm event, ticket status, payment and previous check-in. Use the check-in log and escalate disputes; do not create duplicate tickets blindly. |
| **Wrong category or weight** | Check the registration's provisional category and official weigh-in. An authorized official can validate the category or use an approved override with notes. |
| **Action denied despite a visible button** | Check the active event, account status, exact event assignment and required duty. Some older screens do not reflect the backend's duty checks. |
| **Result cannot be verified/edited** | Use an explicitly assigned Event Admin with appropriate judging access; verified edits require a reason. Owner-only access is not enough for the explicit verifier check. |
| **Photo missing from public gallery** | Check whether it is pending review, rejected, private or associated with another event. Public media moderation is separate from identity-photo verification. |
| **Event-day display unavailable** | Check that the display is enabled for the correct event, public status and connection. Its controls do not configure other public pages. |
| **Forgotten password** | Public password recovery is currently unavailable; contact the administrator. A signed-in user can change a known password from Account. |

---

## 11. Current limitations and handoff notes

1. **Gym requests:** the public form uses a `mailto:` email handoff. It does not store a request, prove delivery, or show a request list to an Owner/Event Admin.
2. **Payments:** the public join form has a Razorpay integration when enabled; the Organization Admin direct onboarding UI presents mock simulation. Payment integrations and notifications must be configured and tested in the deployed environment. The older Commerce screen contains dummy-gateway language that does not describe every payment flow.
3. **Refunds:** the reviewed processing implementation updates application records; it should not be assumed to execute a live gateway refund. Reconcile provider settlement independently.
4. **Duty enforcement:** the frontend cannot reliably filter every control by duty, and several older admin workflows need duty-compatibility review. The server is authoritative and can reject a visible action. Verify critical workflows with assigned staff before an event.
5. **Task management:** staff update assigned task status; the current frontend does not expose complete Owner task editing. Tasks and permissions remain separate.
6. **Disputes and identity photos:** the complete judge/participant dispute process is unfinished; public-media moderation does not verify identity photos.
7. **Recovery:** the public forgot/reset-password screen is a placeholder. Signed-in password change is separate.
8. **Data and deployment:** this SOP is based on source inspection, not a live walkthrough or an audit of a running environment. Exact available events, values, features and integrations may differ by deployment. The repository's older `API_CONTRACT.md` and `FEATURES_IMPLEMENTED.md` contain historical assumptions; reconcile them against current frontend and backend code before treating them as authoritative.

### Source references for maintainers

- Frontend routing and role guards: `src/app/router.tsx`, `src/features/auth/RouteGuards.tsx`, `src/features/auth/permissions.ts`.
- Public registration and gym request: `src/pages/public/JoinOrganizationPage.tsx`, `src/components/GymEventBanner.tsx`.
- Owner and event staff: `src/pages/admin/EventsPage.tsx`, `EventWorkspacePage.tsx`, `OrganizationsPage.tsx`, `ParticipantsPage.tsx`, `CompetitionsPage.tsx`, `ResultsPage.tsx`, `PricingTicketsPage.tsx`, `CommercePage.tsx`, `OperationsPage.tsx`, `OwnerUsersPage.tsx`.
- Role portals and public display: `src/pages/organization/OrganizationPortalPage.tsx`, `src/pages/participant/ParticipantPortalPage.tsx`, `src/pages/visitor/VisitorPortalPage.tsx`, `src/pages/public/EventDayPage.tsx`.
- Known integration limitations: `EVENT_OPERATIONS_NOTES.md`.
- The sibling `sahaksh_backend` source was reviewed read-only for current duty, voting, registration, media, payment and refund rules. Confirm the deployed backend version before applying these details operationally.
