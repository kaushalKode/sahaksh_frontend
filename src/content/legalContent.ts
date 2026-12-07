export interface LegalSubSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
}

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  orderedItems?: string[];
  bullets?: string[];
  callout?: string;
  subsections?: LegalSubSection[];
  detailsList?: Array<{ label: string; value: string; href?: string }>;
}

export interface LegalDocumentData {
  eyebrow: string;
  title: string;
  effectiveDate: string;
  lastUpdated: string;
  introParagraphs: string[];
  sections: LegalSection[];
}

export const legalMeta = {
  effectiveDate: "7 December 2026",
  lastUpdated: "7 December 2026",
  organiser: "Lakhan Machine Tools",
  brand: "Sahaksh League",
  email: "info@sahaksh.com",
  phone: "9625442023",
  website: "sahaksh.com",
  websiteUrl: "https://sahaksh.com",
  jurisdiction: "Delhi",
} as const;

export const termsContent: LegalDocumentData = {
  eyebrow: "Sahaksh League · Legal",
  title: "Terms & Conditions",
  effectiveDate: legalMeta.effectiveDate,
  lastUpdated: legalMeta.lastUpdated,
  introParagraphs: [
    "Welcome to Sahaksh League. These Terms & Conditions govern your access to and participation in the Sahaksh League website, events, competitions, registrations and related services.",
    "By accessing our website, registering for an event, purchasing a ticket or participating in any activity organised by Sahaksh League, you agree to these Terms & Conditions.",
    "If you do not agree with these terms, please do not proceed with registration or participation.",
  ],
  sections: [
    {
      id: "about",
      title: "1. About Sahaksh League",
      paragraphs: [
        "Sahaksh League is a fitness and sports event platform that aims to bring gyms, athletes, fitness enthusiasts, coaches, partners and communities together through organised competitions and related activities.",
        "The event may include fitness competitions, participant registrations, visitor access, promotional activities, partner stalls, sponsorship activities and other associated experiences.",
        "The event organiser and responsible entity is:",
      ],
      detailsList: [
        { label: "Organised by", value: legalMeta.organiser },
        { label: "Brand", value: legalMeta.brand },
        { label: "Contact", value: legalMeta.email, href: `mailto:${legalMeta.email}` },
        { label: "Website", value: legalMeta.website, href: legalMeta.websiteUrl },
      ],
    },
    {
      id: "eligibility-registration",
      title: "2. Eligibility and Registration",
      orderedItems: [
        "Participants and visitors must complete the applicable registration process to attend or participate in an event.",
        "Registrations may be facilitated through participating gyms or authorised registration channels.",
        "Participants must provide accurate and complete information during registration.",
        "Each participant is responsible for ensuring that their registration details, selected competitions and other submitted information are correct.",
        "Registration is subject to availability, eligibility requirements and event-specific rules.",
        "The organiser reserves the right to reject, suspend or cancel registrations containing inaccurate, misleading or incomplete information.",
        "Participants may be required to provide valid identification or other documents for verification.",
        "Participants below the applicable legal age must have consent from a parent or legal guardian wherever required.",
      ],
    },
    {
      id: "tickets-payments",
      title: "3. Tickets and Payments",
      orderedItems: [
        "All ticket prices, registration fees, applicable taxes and additional charges will be displayed during the registration or payment process.",
        "Registrations will be considered confirmed only after successful payment and confirmation from the organiser or authorised payment system.",
        "Participants are responsible for selecting the correct ticket and competition category.",
        "Additional competition participation, where offered, may require an additional fee.",
        "The organiser is not responsible for failed transactions caused by payment gateways, banks, network interruptions or other third-party systems. Any amount debited without successful registration will be handled through the relevant payment provider and applicable procedures.",
      ],
    },
    {
      id: "cancellation-refund",
      title: "4. Cancellation and Refund Policy",
      callout: "All ticket purchases and registrations are generally non-refundable and non-transferable.",
      paragraphs: ["Refunds will be considered only under the following circumstances:"],
      subsections: [
        {
          title: "4.1 Event Cancellation",
          paragraphs: [
            "If Sahaksh League cancels the entire event, eligible participants and visitors will be entitled to a refund of the applicable ticket or registration amount paid for that event.",
          ],
        },
        {
          title: "4.2 Cancellation of a Specific Competition",
          paragraphs: [
            "If a particular competition is cancelled by the organiser and an affected participant is consequently unable to participate in that competition, the participant will be eligible for a refund of the applicable fee paid for that cancelled competition.",
            "Where a participant has registered for multiple competitions, cancellation of one competition will not automatically entitle the participant to a refund for other competitions that continue as scheduled.",
          ],
        },
        {
          title: "4.3 No Other Refunds",
          paragraphs: ["Refunds will not ordinarily be provided for:"],
          bullets: [
            "Personal reasons or changes in plans.",
            "Failure to attend the event.",
            "Late arrival or failure to report within the prescribed reporting time.",
            "Disqualification due to violation of competition rules.",
            "Incorrect registration details submitted by the participant.",
            "Voluntary withdrawal from the event or competition.",
            "Change of mind after successful registration.",
            "Inability to attend due to personal circumstances.",
          ],
        },
      ],
    },
    {
      id: "refund-processing",
      title: "4.4 Refund Processing & Statutory Rights",
      paragraphs: [
        "Any refund will be processed through the original payment method or another method determined by the organiser, subject to verification and applicable legal requirements.",
        "The organiser will communicate the applicable refund process and expected processing timeline when a qualifying cancellation occurs.",
        "Nothing in this policy limits any refund or consumer rights that cannot legally be excluded under applicable law.",
      ],
    },
    {
      id: "schedule-changes",
      title: "5. Event Schedule and Changes",
      orderedItems: [
        "The organiser will make reasonable efforts to conduct the event according to the published schedule.",
        "Event dates, timings, venue, competition categories, rules, schedules and other arrangements may be modified when necessary.",
        "Changes may occur due to operational requirements, safety concerns, weather conditions, regulatory instructions or circumstances beyond the organiser's reasonable control.",
        "Participants and visitors are responsible for checking official event communications for updates.",
        "A schedule or venue change does not automatically qualify for a refund unless the event or the participant's specific competition is cancelled, or a refund is otherwise required by applicable law.",
      ],
    },
    {
      id: "competition-rules",
      title: "6. Competition Rules and Fair Participation",
      orderedItems: [
        "Participants must follow the competition rules, eligibility criteria, weight categories, judging standards and instructions communicated by the organiser.",
        "The organiser may appoint judges, officials, referees and other authorised personnel to supervise competitions.",
        "Decisions relating to scoring, performance validation, disqualification and competition management will be governed by the applicable event rules.",
        "Unsportsmanlike conduct, cheating, deliberate rule violations, harassment or disruptive behaviour may result in disqualification or removal from the event.",
        "The organiser reserves the right to modify competition procedures when reasonably necessary for fairness, safety or operational purposes.",
      ],
    },
    {
      id: "health-safety",
      title: "7. Health, Fitness and Safety",
      orderedItems: [
        "Participants are responsible for assessing their own physical fitness and suitability before participating in any competition or physical activity.",
        "Participants should seek appropriate medical advice where they have concerns about their ability to participate safely.",
        "Participants must immediately inform event officials about any injury, illness or condition that may affect safe participation.",
        "Participants must follow safety instructions issued by event officials, judges and authorised personnel.",
        "The organiser may refuse or discontinue participation where an individual appears medically unfit, poses a safety risk or fails to follow safety instructions.",
        "Participation in physical activities carries inherent risks. Nothing in these terms excludes liability where it cannot legally be excluded under applicable law.",
      ],
    },
    {
      id: "code-of-conduct",
      title: "8. Code of Conduct",
      paragraphs: [
        "All participants, visitors, gym representatives, partners and other attendees are expected to:",
      ],
      bullets: [
        "Treat athletes, staff, officials and other attendees with respect.",
        "Maintain discipline and sportsmanship.",
        "Avoid harassment, discrimination, intimidation, violence or abusive behaviour.",
        "Follow venue rules and safety instructions.",
        "Avoid damaging event property or equipment.",
        "Refrain from unauthorised activities that disrupt the event.",
      ],
      callout: "The organiser may remove individuals who violate this code of conduct, subject to applicable law.",
    },
    {
      id: "media",
      title: "9. Photography, Videography and Media",
      paragraphs: [
        "The event may be photographed, recorded or livestreamed for documentation, promotional, marketing and publicity purposes.",
        "By attending the event, you acknowledge that you may appear in event photographs, videos or other media.",
        "Where required by applicable law, separate consent will be obtained for identifiable promotional use or other uses requiring consent.",
        "Participants and visitors who do not wish to be featured in identifiable promotional material should contact the organiser before the event. The organiser will make reasonable efforts to accommodate such requests where practicable.",
      ],
    },
    {
      id: "belongings",
      title: "10. Personal Belongings and Property",
      paragraphs: [
        "Attendees are responsible for their personal belongings and valuables.",
        "The organiser is not responsible for loss, theft or damage to personal property, except where liability cannot legally be excluded under applicable law.",
      ],
    },
    {
      id: "third-party",
      title: "11. Third-Party Services and Partners",
      paragraphs: [
        "The event may involve third-party vendors, sponsors, payment providers, stall operators, gyms and other service providers.",
        "Their products and services may be governed by separate terms and policies.",
        "Sahaksh League is not responsible for independent third-party services, products or representations, except where responsibility is imposed by applicable law.",
      ],
    },
    {
      id: "intellectual-property",
      title: "12. Intellectual Property",
      paragraphs: [
        "The Sahaksh League name, logo, branding, website content, designs, graphics, photographs and other original materials are owned by or used with permission by the organiser.",
        "No person may reproduce, distribute, modify or commercially exploit these materials without prior written permission, except where permitted by applicable law.",
      ],
    },
    {
      id: "liability",
      title: "13. Limitation of Liability",
      paragraphs: [
        "To the extent permitted by applicable law, the organiser shall not be responsible for indirect or consequential losses arising from participation in or attendance at the event.",
        "Nothing in these Terms & Conditions excludes or limits liability for fraud, wilful misconduct, negligence or any other liability that cannot legally be excluded or limited.",
      ],
    },
    {
      id: "force-majeure",
      title: "14. Force Majeure",
      paragraphs: [
        "The organiser shall not be held responsible for delays, interruptions or inability to conduct the event caused by circumstances beyond its reasonable control, including natural disasters, severe weather, government restrictions, public emergencies, venue restrictions, civil disturbances or other unforeseen circumstances.",
        "The organiser will communicate relevant changes or cancellation decisions through official communication channels.",
        "Any applicable refund will be governed by the Cancellation and Refund Policy and applicable law.",
      ],
    },
    {
      id: "amendments",
      title: "15. Amendments",
      paragraphs: [
        "The organiser reserves the right to update these Terms & Conditions when necessary.",
        "Updated terms will be published on the official website with the revised effective or updated date.",
        "Continued use of the website or participation in future events after an update will be subject to the revised terms, to the extent permitted by law.",
      ],
    },
    {
      id: "governing-law",
      title: "16. Governing Law and Jurisdiction",
      paragraphs: [
        "These Terms & Conditions shall be governed by the laws of India.",
        `Subject to applicable consumer protection laws and other mandatory legal requirements, disputes shall be subject to the jurisdiction of the competent courts in ${legalMeta.jurisdiction}.`,
      ],
    },
    {
      id: "contact",
      title: "17. Contact Information",
      paragraphs: ["For questions, concerns, registration issues or refund-related queries, contact:"],
      detailsList: [
        { label: "Brand", value: legalMeta.brand },
        { label: "Organiser", value: legalMeta.organiser },
        { label: "Email", value: legalMeta.email, href: `mailto:${legalMeta.email}` },
        { label: "Phone", value: legalMeta.phone, href: `tel:${legalMeta.phone}` },
        { label: "Website", value: legalMeta.website, href: legalMeta.websiteUrl },
      ],
    },
  ],
};

export const privacyContent: LegalDocumentData = {
  eyebrow: "Sahaksh League · Privacy",
  title: "Privacy Policy",
  effectiveDate: legalMeta.effectiveDate,
  lastUpdated: legalMeta.lastUpdated,
  introParagraphs: [
    "Sahaksh League respects your privacy and is committed to protecting the personal information shared with us through our website, registration forms, events and related services.",
    "This Privacy Policy explains what information we collect, how we use it, when it may be shared and how we protect it.",
    "By accessing our website or registering for an event, you acknowledge this Privacy Policy.",
  ],
  sections: [
    {
      id: "information-collected",
      title: "1. Information We Collect",
      paragraphs: [
        "Depending on your interaction with Sahaksh League, we may collect the following information:",
      ],
      subsections: [
        {
          title: "1.1 Personal Information",
          bullets: [
            "Full name.",
            "Email address.",
            "Mobile number.",
            "Age or date of birth, where required.",
            "Gender, where required for competition categories.",
            "City or residential area.",
            "Identification or verification details, where necessary.",
          ],
        },
        {
          title: "1.2 Registration and Competition Information",
          paragraphs: ["For participants, we may collect:"],
          bullets: [
            "Selected event and competition.",
            "Gym or organisation affiliation.",
            "Registration and ticket details.",
            "Weight category and other eligibility information.",
            "Competition results, scores and rankings.",
            "Attendance and check-in records.",
            "Other information required to administer the competition.",
          ],
        },
        {
          title: "Visitor Information",
          paragraphs: ["For visitors, we may collect:"],
          bullets: [
            "Ticket and registration details.",
            "Voting or participation information, where applicable.",
            "Check-in and attendance records.",
          ],
        },
        {
          title: "1.3 Payment Information",
          paragraphs: [
            "Payments may be processed through third-party payment gateways or authorised payment providers.",
            "We may receive transaction references, payment status, transaction amounts and other information necessary to verify registrations and manage payments.",
            "We do not intend to store complete card numbers, CVV details, UPI PINs, banking passwords or other confidential payment credentials on our servers.",
          ],
        },
        {
          title: "1.4 Technical Information",
          paragraphs: ["When you access our website, we may collect:"],
          bullets: [
            "IP address.",
            "Browser and device information.",
            "Operating system.",
            "Website usage information.",
            "Cookies and similar technical identifiers.",
            "Security and diagnostic logs.",
          ],
        },
        {
          title: "1.5 Media and Event Information",
          paragraphs: [
            "We may collect or create photographs, videos, recordings and other media during event activities for documentation, reporting and promotional purposes.",
          ],
        },
      ],
    },
    {
      id: "how-we-use",
      title: "2. How We Use Your Information",
      paragraphs: ["We may use collected information for the following purposes:"],
      orderedItems: [
        "Creating and managing registrations.",
        "Verifying participant and visitor details.",
        "Processing and confirming payments.",
        "Managing gym affiliations and event participation.",
        "Organising competitions and maintaining results.",
        "Managing attendance, check-ins and event operations.",
        "Communicating important event updates, schedule changes and cancellation information.",
        "Managing customer support and registration enquiries.",
        "Preventing fraud, misuse and unauthorised access.",
        "Improving our website, services and future events.",
        "Meeting applicable legal, regulatory and administrative requirements.",
        "Sharing event highlights and promotional content, subject to applicable consent requirements.",
      ],
    },
    {
      id: "sharing",
      title: "3. Sharing of Information",
      callout: "We do not sell personal information to third parties.",
      paragraphs: ["However, information may be shared where reasonably necessary with:"],
      subsections: [
        {
          title: "3.1 Participating Gyms",
          paragraphs: [
            "Relevant registration and participation information may be shared with the gym through which a participant is registered for coordination, verification and event administration.",
          ],
        },
        {
          title: "3.2 Payment Service Providers",
          paragraphs: [
            "Payment-related information may be shared with payment gateways, banks or other authorised payment service providers to process and verify transactions.",
          ],
        },
        {
          title: "3.3 Event Partners and Service Providers",
          paragraphs: [
            "Information may be shared with authorised vendors and service providers who assist with event operations, registration systems, communications, technology, security and other administrative functions.",
            "Only information necessary for their assigned services should be shared.",
          ],
        },
        {
          title: "3.4 Legal and Government Authorities",
          paragraphs: [
            "Information may be disclosed where required by applicable law, legal process, court orders or lawful requests from competent authorities.",
          ],
        },
        {
          title: "3.5 Sponsors and Marketing Partners",
          paragraphs: [
            "Personal contact details will not be provided to sponsors or marketing partners for their independent promotional activities without the appropriate consent or other lawful basis.",
          ],
        },
      ],
    },
    {
      id: "storage-security",
      title: "4. Data Storage and Security",
      paragraphs: [
        "We take reasonable technical and organisational measures to protect personal information against unauthorised access, disclosure, alteration, loss or misuse.",
        "These measures may include:",
      ],
      bullets: [
        "Access controls and authentication.",
        "Secure data transmission.",
        "Restricted administrative access.",
        "Appropriate server and database security.",
        "Monitoring and security procedures.",
        "Regular review of data-handling practices.",
      ],
      callout: "No internet-based system can be guaranteed to be completely secure.",
    },
    {
      id: "retention",
      title: "5. Data Retention",
      paragraphs: [
        "We retain personal information only for as long as reasonably necessary for the purposes described in this Privacy Policy, including:",
      ],
      bullets: [
        "Event administration.",
        "Registration and payment records.",
        "Competition records and historical results.",
        "Legal, accounting and regulatory requirements.",
        "Handling disputes and enquiries.",
      ],
      callout:
        "Information that is no longer required may be deleted, anonymised or securely disposed of, subject to applicable legal obligations.",
    },
    {
      id: "cookies",
      title: "6. Cookies and Website Technologies",
      paragraphs: ["Our website may use cookies and similar technologies to:"],
      bullets: [
        "Maintain website functionality.",
        "Remember user preferences.",
        "Improve website performance.",
        "Understand website usage.",
        "Support security and analytics.",
      ],
      callout: "You may manage cookies through your browser settings. Disabling certain cookies may affect some website features.",
    },
    {
      id: "communications",
      title: "7. Communication and Notifications",
      paragraphs: [
        "We may contact registered users through email, phone calls, SMS or messaging platforms for purposes such as:",
      ],
      bullets: [
        "Registration confirmation.",
        "Payment confirmation.",
        "Event reminders.",
        "Schedule or venue updates.",
        "Cancellation notifications.",
        "Important operational announcements.",
        "Responses to support requests.",
      ],
      callout: "Promotional communications will be handled in accordance with applicable consent and communication requirements.",
    },
    {
      id: "media-content",
      title: "8. Photography, Videography and Public Event Content",
      paragraphs: [
        "Sahaksh League may photograph, record or livestream events.",
        "Event media may be used for:",
      ],
      bullets: [
        "Event documentation.",
        "Website and social media updates.",
        "Promotional campaigns.",
        "Future event presentations.",
        "Public event highlights.",
      ],
      callout:
        "Where required, consent will be obtained for identifiable promotional use. If you have concerns about the use of identifiable photographs or recordings, you may contact us using the details below.",
    },
    {
      id: "privacy-rights",
      title: "9. Your Privacy Rights",
      paragraphs: ["Subject to applicable law, you may have the right to:"],
      bullets: [
        "Request information about personal data held by us.",
        "Request correction of inaccurate or incomplete information.",
        "Request deletion of personal information where legally permissible.",
        "Withdraw consent where processing is based on consent.",
        "Raise concerns about the handling of your information.",
        "Submit privacy-related complaints or requests.",
      ],
      callout:
        "Certain information may need to be retained to meet legal, accounting, security or dispute-resolution requirements.",
    },
    {
      id: "third-party-sites",
      title: "10. Third-Party Websites and Services",
      paragraphs: [
        "Our website may contain links to third-party websites, payment gateways, social media platforms or partner services.",
        "We are not responsible for the privacy practices, content or security of independent third-party websites.",
        "Users should review the privacy policies of those services before sharing information with them.",
      ],
    },
    {
      id: "childrens-privacy",
      title: "11. Children's Privacy",
      paragraphs: [
        "Our services are not intended to independently collect personal information from children without appropriate parental or guardian involvement where required.",
        "Where a participant is below the applicable legal age, registration and participation may require parent or legal guardian consent.",
        "Parents or guardians may contact us regarding personal information submitted in connection with a minor's registration.",
      ],
    },
    {
      id: "policy-changes",
      title: "12. Changes to This Privacy Policy",
      paragraphs: [
        "We may update this Privacy Policy periodically to reflect changes in our services, operations, technology or applicable legal requirements.",
        "Any revised version will be published on our official website with an updated date.",
      ],
    },
    {
      id: "contact-privacy",
      title: "13. Contact and Privacy Requests",
      paragraphs: ["For privacy-related questions, requests or complaints, contact:"],
      detailsList: [
        { label: "Brand", value: legalMeta.brand },
        { label: "Organiser", value: legalMeta.organiser },
        { label: "Email", value: legalMeta.email, href: `mailto:${legalMeta.email}` },
        { label: "Phone", value: legalMeta.phone, href: `tel:${legalMeta.phone}` },
        { label: "Website", value: legalMeta.website, href: legalMeta.websiteUrl },
      ],
      callout: "We will review and respond to requests in accordance with applicable legal requirements.",
    },
  ],
};
