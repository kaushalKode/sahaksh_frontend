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
  "name": "Sahaksh League",
  "presentedBy": "LAKHAN MACHINE TOOLS",
  "presentedByLabel": "Presented by LAKHAN MACHINE TOOLS",
  "tagline": "SHOW UP · CHEER ON · GROW TOGETHER",
  "taglineSlash": "SHOW UP / CHEER ON / GROW TOGETHER",
  "positioning": "Friendly local fitness competitions for everyday passion.",
  "ambitionLine": "Local people. Local gyms. Shared progress.",
  "contactEmail": "info@sahaksh.com"
} as const;

export const aboutContent = {
  "hero": {
    "eyebrow": "Your local fitness community",
    "heading": "Your Everyday Passion. A Local Stage.",
    "subheading": "Make room for the fitness you love. Join a friendly local competition, bring your gym friends, and celebrate your effort in a positive, low-pressure atmosphere. No professional ambitions needed."
  },
  "about": {
    "eyebrow": "01 · Who We Are",
    "heading": "A Stage Close to Home",
    "paragraphs": [
      "You train around work, studies, family and everything else life brings. That passion deserves a place to be seen, shared and celebrated.",
      "Sahaksh League brings everyday fitness enthusiasts together for friendly local competition. Whether time, opportunity or other priorities have kept you away from professional events, you can enjoy a local challenge without making fitness your career.",
      "Come with your gym friends, try a challenge that suits you, cheer for someone new and enjoy the day. We value effort, personal progress and good sportsmanship alongside the results.",
      "We also want the whole neighbourhood fitness community to grow: gyms, trainers, nutrition businesses, fitness clothing brands, therapists and recovery professionals. Local events can help people discover and connect with the businesses and professionals around them."
    ]
  },
  "vision": {
    "eyebrow": "The community we want to build",
    "title": "Fitness That Brings Neighbours Together",
    "content": "A local fitness culture where everyday enthusiasts feel welcome to participate, friends encourage one another, and nearby gyms, businesses and professionals grow through lasting relationships."
  },
  "mission": {
    "eyebrow": "How we bring people together",
    "title": "Make Room for Everyday Passion",
    "content": "Create enjoyable local competitions with clear rules, fair judging and a supportive atmosphere. Bring gym communities together and help people connect with local fitness, nutrition, clothing, therapy and recovery businesses."
  },
  "corePurpose": {
    "eyebrow": "03 · Our Core Purpose",
    "heading": "Your Passion Deserves a Day Out",
    "content": "Give people who love fitness a local activity to look forward to: a chance to try, improve, meet neighbours and have fun with friends, even when professional competition does not fit their lives."
  },
  "values": {
    "eyebrow": "04 · What We Stand For",
    "heading": "The Spirit of Our Local Competition",
    "items": [
      {
        "id": "access",
        "number": "01",
        "title": "A Welcoming First Step",
        "description": "Make it easier for everyday enthusiasts and first-time competitors to take part. Clear event rules and eligibility help each person choose a suitable challenge."
      },
      {
        "id": "community",
        "number": "02",
        "title": "Friends on Every Side",
        "description": "Bring your gym friends, meet people from nearby gyms and cheer for one another. A shared love of fitness is a good reason to connect."
      },
      {
        "id": "progress",
        "number": "03",
        "title": "Celebrate Every Effort",
        "description": "Enjoy the challenge, notice your progress and celebrate showing up. A personal best and an encouraging word both deserve recognition."
      },
      {
        "id": "fair-play",
        "number": "04",
        "title": "Fair Play & Care",
        "description": "Keep competition positive through clear rules, fair judging, responsible participation and respect for everyone on the floor."
      },
      {
        "id": "opportunity",
        "number": "05",
        "title": "More Local Connections",
        "description": "Help people discover nearby gyms, trainers, nutrition businesses, fitness clothing brands, therapists and recovery professionals."
      },
      {
        "id": "local-roots",
        "number": "06",
        "title": "Local Community First",
        "description": "Build relationships close to home. Let the people, gyms and businesses in our neighbourhood shape how the league grows."
      }
    ] satisfies ValueItem[]
  },
  "pillars": {
    "eyebrow": "05 · Ways to be part of the community",
    "heading": "Compete, Connect and Enjoy Fitness Together",
    "items": [
      {
        "id": "compete",
        "title": "COMPETE",
        "description": "Try a local fitness challenge with clear rules and friendly encouragement. Bring your everyday training to the stage and enjoy the experience."
      },
      {
        "id": "connect",
        "title": "CONNECT",
        "description": "Meet enthusiasts from nearby gyms, share the day with friends and build relationships across your local fitness community."
      },
      {
        "id": "discover",
        "title": "DISCOVER",
        "description": "Get to know the local gyms, nutrition businesses, clothing brands, therapists and recovery professionals who support an active lifestyle."
      },
      {
        "id": "develop",
        "title": "IMPROVE",
        "description": "Set a personal goal, learn from the experience and return to your routine with fresh motivation. Progress can fit around the rest of your life."
      },
      {
        "id": "grow",
        "title": "GROW TOGETHER",
        "description": "Help local participation and local businesses thrive through repeat events, community support and lasting connections."
      }
    ] satisfies PillarItem[]
  },
  "journey": {
    "eyebrow": "06 · Building our local community",
    "heading": "Start Nearby. Keep Coming Together.",
    "subheading": "Our focus is a local fitness community people want to return to: enjoyable events, familiar faces and connections that last beyond competition day.",
    "disclaimer": "Starting in Mohan Garden and West Delhi. These are our community-building priorities; future events and partnerships will be announced as they are confirmed.",
    "stages": [
      {
        "stage": "STAGE 01",
        "stepNumber": "01",
        "badgeLabel": "Starting here",
        "title": "A Stage Close to Home",
        "subtitle": "Mohan Garden & West Delhi",
        "story": "Bring everyday fitness enthusiasts and nearby gyms together for a friendly local event.",
        "details": [
          "A chance to compete around work, studies and family life.",
          "Clear rules and eligibility for choosing your challenge.",
          "Friends and neighbours cheering for every effort."
        ],
        "highlight": "Bring your passion. Enjoy your moment.",
        "current": true
      },
      {
        "stage": "STAGE 02",
        "stepNumber": "02",
        "badgeLabel": "Our aim",
        "title": "Friendships Across Gyms",
        "subtitle": "Meet your fitness neighbours",
        "story": "Help people connect beyond their own gym, with friendly competition as a reason to meet.",
        "details": [
          "Encouragement across gym communities.",
          "Shared experiences for participants and supporters.",
          "A positive atmosphere that makes trying feel worthwhile."
        ],
        "highlight": "Compete together. Cheer for each other."
      },
      {
        "stage": "STAGE 03",
        "stepNumber": "03",
        "badgeLabel": "Our aim",
        "title": "A Stronger Local Ecosystem",
        "subtitle": "Support the people around fitness",
        "story": "Use the event to introduce people to local businesses and professionals who are part of an active community.",
        "details": [
          "Visibility for local gyms, trainers and nutrition businesses.",
          "Connections with fitness clothing brands and shops.",
          "Opportunities to meet therapy and recovery professionals."
        ],
        "highlight": "Discover local. Build local relationships."
      },
      {
        "stage": "STAGE 04",
        "stepNumber": "04",
        "badgeLabel": "Our aim",
        "title": "More Reasons to Return",
        "subtitle": "Keep the local spirit growing",
        "story": "Build towards more local occasions that people look forward to, with friendships and personal progress at the centre.",
        "details": [
          "Listen to participants, supporters and local partners.",
          "Celebrate returning participants and first-time efforts.",
          "Grow at a pace that keeps events welcoming and well organised."
        ],
        "highlight": "A day of competition. A community beyond it."
      }
    ] satisfies JourneyStage[]
  },
  "stakeholders": {
    "eyebrow": "07 · Who We Bring Together",
    "heading": "The People Behind a Fitter Neighbourhood",
    "items": [
      {
        "id": "athletes",
        "title": "Everyday Fitness Enthusiasts",
        "description": "A local stage for the passion you fit around everyday life. Try a challenge, enjoy friendly competition and celebrate the work you put in."
      },
      {
        "id": "beginners",
        "title": "First-Time Participants",
        "description": "A supportive place to explore local competition. Read the rules, choose an appropriate challenge and take your first step with encouragement."
      },
      {
        "id": "gyms",
        "title": "Local Gyms & Trainers",
        "description": "Bring your members together, meet neighbouring gym communities and give people a shared goal to enjoy beyond their usual routine."
      },
      {
        "id": "coaches",
        "title": "Therapy & Recovery Professionals",
        "description": "Connect with your local fitness community and introduce your practice to people interested in supporting their active lives."
      },
      {
        "id": "aspiring",
        "title": "Nutrition & Fitness Clothing Businesses",
        "description": "Meet local fitness enthusiasts, introduce your products or services and build relationships within the neighbourhood.",
        "note": "Interested in taking part as a local business? Contact us to discuss partnership opportunities."
      },
      {
        "id": "sponsors",
        "title": "Local Partners & Supporters",
        "description": "Help make community fitness events possible and introduce your business to people who share your local roots."
      },
      {
        "id": "families",
        "title": "Friends, Families & Neighbours",
        "description": "Come along, cheer for familiar faces and new ones, and turn competition day into a shared local outing."
      }
    ] satisfies StakeholderGroup[]
  },
  "commitments": {
    "eyebrow": "08 · Our Commitments",
    "heading": "Keep It Friendly. Keep It Fair.",
    "items": [
      {
        "id": "trust",
        "title": "Care for Our Community",
        "description": "Prioritise clear information, responsible event organisation and respectful treatment of everyone who takes part."
      },
      {
        "id": "meaningful",
        "title": "Recognise the Effort",
        "description": "Celebrate participation, improvement, encouragement and good sportsmanship alongside competition results."
      },
      {
        "id": "door-open",
        "title": "Make Joining Clear",
        "description": "Explain eligibility, fees, rules and registration so first-time participants can decide whether an event is right for them."
      },
      {
        "id": "partners",
        "title": "Build With Local People",
        "description": "Listen to gyms, enthusiasts and nearby fitness businesses. Shape partnerships around real local connections."
      },
      {
        "id": "measure",
        "title": "Listen and Improve",
        "description": "Use feedback from participants, supporters and partners to make future local events more welcoming and enjoyable."
      }
    ] satisfies CommitmentItem[]
  },
  "manifesto": {
    "eyebrow": "09 · Our Manifesto",
    "heading": "Bring Your Passion. Bring Your Friends.",
    "paragraphs": [
      "There is a place here for the fitness you fit around everyday life.",
      "The early gym session before work. The training after class. The friends who keep you going. Sahaksh League gives that everyday dedication a local stage.",
      "Come to compete, come to cheer, or connect as a local fitness business. Enjoy a positive challenge, celebrate progress and get to know the people who make your neighbourhood active.",
      "Together, we can create more local opportunities for enthusiasts, gyms, nutrition businesses, clothing brands, therapists and recovery professionals. It starts with showing up for one another."
    ]
  }
} as const;
