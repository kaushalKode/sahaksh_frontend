export interface ValueItem {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface PillarItem {
  id: "compete" | "connect" | "discover" | "develop" | "grow";
  title: string;
  description: string;
}

export interface JourneyStage {
  stage: string;
  stepNumber: string;
  badgeLabel: string;
  title: string;
  subtitle: string;
  story: string;
  details: string[];
  highlight: string;
  current?: boolean;
}

export interface StakeholderGroup {
  id: string;
  title: string;
  description: string;
  note?: string;
}

export interface CommitmentItem {
  id: string;
  title: string;
  description: string;
}

export const sahakshBrand = {
  name: "Sahaksh League",
  presentedBy: "LAKHAN MACHINE TOOLS",
  presentedByLabel: "Presented by LAKHAN MACHINE TOOLS",
  tagline: "COMPETE · IMPROVE · ELEVATE",
  taglineSlash: "COMPETE / IMPROVE / ELEVATE",
  positioning: "A community-driven fitness and sports development platform.",
  ambitionLine: "Local → District/City → State → National",
  contactEmail: "info@sahaksh.com",
} as const;

export const aboutContent = {
  hero: {
    eyebrow: "About Sahaksh League",
    heading: "More Than a League. A Movement for a Fitter Community.",
    subheading:
      "A community-driven fitness and sports development platform bringing gyms, athletes, coaches, fitness professionals, businesses and local communities together.",
  },
  about: {
    eyebrow: "01 · Who We Are",
    heading: "About Sahaksh League",
    paragraphs: [
      "Sahaksh League is a community-driven fitness and sports platform built to bring gyms, athletes, coaches, fitness professionals, businesses and local communities together.",
      "We believe fitness should not feel like a closed world reserved for experienced athletes or established fitness communities. Everyone should have an opportunity to discover fitness, participate in sports, develop their abilities and become part of a supportive ecosystem.",
      "Starting at the local level, Sahaksh League aims to create a common platform where people can compete, connect, learn and grow together.",
      "Our ambition goes beyond organising competitions. We want to build a sustainable fitness ecosystem that creates opportunities for individuals, strengthens local gyms and encourages more people to adopt healthier lifestyles.",
    ],
  },
  vision: {
    eyebrow: "Long-Term Direction",
    title: "Our Vision",
    content:
      "To build an inclusive, connected and nationally recognised fitness league ecosystem that inspires people to live healthier lives, creates pathways into sport and fitness careers, and brings communities together through participation, competition and shared progress.",
  },
  mission: {
    eyebrow: "What Drives Us Daily",
    title: "Our Mission",
    content:
      "To unite local gyms, athletes, coaches, fitness professionals, partners and communities on one trusted platform; make fitness and competitive sport more accessible; create meaningful opportunities to learn, participate and grow; and develop a sustainable league model that can expand from local communities to state and national levels.",
  },
  corePurpose: {
    eyebrow: "03 · Our Core Purpose",
    heading: "Why We Exist",
    content:
      "Make fitness easier to discover, easier to access and more rewarding to pursue — whether someone wants to build a healthy habit, represent their gym, compete as an athlete or explore a future career in the fitness and sports industry.",
  },
  values: {
    eyebrow: "04 · What We Stand For",
    heading: "Our Six Core Values",
    items: [
      {
        id: "access",
        number: "01",
        title: "Access for Everyone",
        description:
          "Create welcoming entry points for beginners, enthusiasts and competitive athletes. A person's starting point should never be a reason to feel excluded.",
      },
      {
        id: "community",
        number: "02",
        title: "Community Over Isolation",
        description:
          "Bring gyms, trainers, athletes, families, local businesses and supporters together so that the ecosystem grows through collaboration rather than working in silos.",
      },
      {
        id: "progress",
        number: "03",
        title: "Progress Over Perfection",
        description:
          "Celebrate consistency, learning, personal improvement and participation — not only podium finishes or elite performance.",
      },
      {
        id: "fair-play",
        number: "04",
        title: "Fair Play & Safety",
        description:
          "Promote transparent rules, responsible coaching, fair judging, safe participation and respect for every athlete.",
      },
      {
        id: "opportunity",
        number: "05",
        title: "Opportunity & Development",
        description:
          "Help people discover pathways into coaching, training, sports operations, event management, fitness entrepreneurship and other related fields.",
      },
      {
        id: "local-roots",
        number: "06",
        title: "Local Roots, Big Ambition",
        description:
          "Build trust and credibility at the community level first, then expand through strong partnerships, repeatable standards and measurable impact.",
      },
    ] satisfies ValueItem[],
  },
  pillars: {
    eyebrow: "05 · Five Pillars of the Sahaksh Platform",
    heading: "Built Around Five Core Pillars",
    items: [
      {
        id: "compete",
        title: "COMPETE",
        description:
          "Organised, fair and safe competitions that give athletes a goal, a stage and recognition for their effort.",
      },
      {
        id: "connect",
        title: "CONNECT",
        description:
          "A common platform for gyms, coaches, athletes, fitness businesses, sponsors and local communities to meet and collaborate.",
      },
      {
        id: "discover",
        title: "DISCOVER",
        description:
          "Beginner-friendly exposure to fitness and sport, helping people who are curious but unsure how or where to start.",
      },
      {
        id: "develop",
        title: "DEVELOP",
        description:
          "Learning, mentoring, workshops, volunteering and exposure to possible careers across coaching, sports science, nutrition, fitness operations and event delivery.",
      },
      {
        id: "grow",
        title: "GROW",
        description:
          "A sustainable league network that creates repeat participation, stronger gym communities, local partnerships and opportunities for expansion.",
      },
    ] satisfies PillarItem[],
  },
  journey: {
    eyebrow: "06 · Our Journey — Local to National",
    heading: "Where We Start. Where We're Headed.",
    subheading:
      "Every big movement begins on a local gym floor. Here is what our journey brings to athletes, gyms, and supporters at every step — from neighborhood roots to a national stage.",
    disclaimer:
      "Starting local in Mohan Garden & West Delhi today — Stages 02 to 04 share our long-term vision for how far this community can grow together.",
    stages: [
      {
        stage: "STAGE 01",
        stepNumber: "01",
        badgeLabel: "Starting Here",
        title: "LOCAL — Neighborhood Roots",
        subtitle: "Mohan Garden & West Delhi",
        story:
          "Kicking off right in Mohan Garden and West Delhi — bringing neighborhood gyms, trainers, families, and everyday athletes together on one welcoming stage.",
        details: [
          "Beginner-friendly and competitive fitness events hosted close to home.",
          "Local gyms and coaches united on one platform with transparent rules.",
          "Fan voting, live cheering, and community support for every participant.",
        ],
        highlight:
          "Safe, fair, high-energy local events where everyone can step up and belong.",
        current: true,
      },
      {
        stage: "STAGE 02",
        stepNumber: "02",
        badgeLabel: "Next Horizon",
        title: "CITY-WIDE — Greater Connectivity",
        subtitle: "Across West Delhi & Delhi",
        story:
          "Growing across West Delhi and into neighborhoods throughout the capital so more gyms and athletes can compete side by side.",
        details: [
          "Inter-gym events connecting communities across multiple city zones.",
          "Shared competition standards so every athlete competes on equal footing.",
          "More workshops, coaching exposure, and opportunities for fitness newcomers.",
        ],
        highlight:
          "Stronger inter-gym spirit, shared standards, and an even bigger community.",
      },
      {
        stage: "STAGE 03",
        stepNumber: "03",
        badgeLabel: "On The Way",
        title: "STATE — Regional Championships",
        subtitle: "State-Wide League Structure",
        story:
          "Creating regional events and qualifying pathways where standout local athletes can represent their gyms and neighborhoods at the state level.",
        details: [
          "Qualifying rounds that reward dedication and consistent progress.",
          "Credible state-wide leaderboards and athlete recognition.",
          "Deeper pathways for aspiring trainers, judges, and sports event organizers.",
        ],
        highlight:
          "Transparent rankings, fair judging, and real growth for athletes and coaches.",
      },
      {
        stage: "STAGE 04",
        stepNumber: "04",
        badgeLabel: "The Big Dream",
        title: "NATIONAL — One Unified Stage",
        subtitle: "All-India Fitness Movement",
        story:
          "Connecting state leagues into one nationwide movement — giving anyone from a neighborhood gym a clear route to a national platform.",
        details: [
          "State communities linked into an accessible national competition network.",
          "A showcase where grassroots athletes share the spotlight on a bigger floor.",
          "Nationwide partnerships supporting local gyms, coaches, and youth fitness.",
        ],
        highlight:
          "Accessible entry, unforgettable competition, and lifelong growth in fitness and sport.",
      },
    ] satisfies JourneyStage[],
  },
  stakeholders: {
    eyebrow: "07 · Who We Bring Together",
    heading: "An Ecosystem Built For Everyone",
    items: [
      {
        id: "athletes",
        title: "Athletes & Participants",
        description:
          "A stage to test themselves, earn recognition, build confidence, set goals and connect with a wider sporting community.",
      },
      {
        id: "beginners",
        title: "Beginners & Fitness Curious",
        description:
          "A welcoming first step into healthier habits, fitness education, local gym communities and recreational activity.",
      },
      {
        id: "gyms",
        title: "Gyms & Trainers",
        description:
          "Visibility, new relationships, member engagement, healthy competition between communities and a platform to showcase coaching and athlete development.",
      },
      {
        id: "coaches",
        title: "Coaches & Fitness Professionals",
        description:
          "Opportunities to share knowledge, demonstrate expertise, mentor newcomers and connect with potential clients or employers.",
      },
      {
        id: "aspiring",
        title: "Aspiring Sports & Fitness Professionals",
        description:
          "Exposure to possible pathways in personal training, strength and conditioning, nutrition, sports operations, event management and related fields.",
        note: "The league can help connect people to learning and mentorship; it does not promise jobs or qualifications.",
      },
      {
        id: "sponsors",
        title: "Sponsors & Local Businesses",
        description:
          "Meaningful engagement with an active community, opportunities to support local sport and health, and relevant brand visibility.",
      },
      {
        id: "families",
        title: "Families & Supporters",
        description:
          "A positive environment to encourage participation, celebrate effort and become part of a healthier local culture.",
      },
    ] satisfies StakeholderGroup[],
  },
  commitments: {
    eyebrow: "08 · Our Commitments",
    heading: "Standards We Hold Ourselves To",
    items: [
      {
        id: "trust",
        title: "Earn Trust Before Scale",
        description:
          "Grow only as fast as we can maintain safety, fairness, quality and transparency.",
      },
      {
        id: "meaningful",
        title: "Make Participation Meaningful",
        description:
          "Recognise effort, improvement, sportsmanship and contribution alongside winning.",
      },
      {
        id: "door-open",
        title: "Keep the Door Open",
        description:
          "Create beginner-friendly ways to learn about fitness and take part without lowering competition standards.",
      },
      {
        id: "partners",
        title: "Build With Partners",
        description:
          "Work with gyms, qualified professionals, educational organisations, businesses and community groups.",
      },
      {
        id: "measure",
        title: "Measure Our Impact",
        description:
          "Track participating gyms, athletes, first-time participants, repeat engagement, partnerships and development activities.",
      },
    ] satisfies CommitmentItem[],
  },
  manifesto: {
    eyebrow: "09 · Our Manifesto",
    heading: "Fitness Is Stronger When It Is Shared.",
    paragraphs: [
      "We believe fitness is stronger when it is shared.",
      "We believe every community has people with potential — athletes waiting for a stage, beginners waiting for a starting point, coaches ready to guide, and local gyms ready to grow together.",
      "Sahaksh League brings these people together on one common platform. We create opportunities to compete, learn, connect and improve. We celebrate effort as much as achievement, and we believe that a healthier community is built one person, one gym and one opportunity at a time.",
      "We start local, with the ambition to grow across the state and the nation. Our goal is not only to organise competitions, but to help build a culture where fitness and sport are accessible, respected and full of possibility for everyone.",
    ],
  },
} as const;
