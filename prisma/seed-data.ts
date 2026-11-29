import { DEMO_USER_ID } from "../src/lib/constants";

export type HairLook = "long" | "short" | "bun" | "curly" | "buzz";

export interface SeedProfile {
  id: string;
  name: string;
  age: number;
  location: string;
  bio: string;
  interests: string[];
  /** Only used by scripts/generate-avatars.ts to draw a matching illustration. */
  look: HairLook;
  glasses?: boolean;
}

export const DEMO_USER = {
  id: DEMO_USER_ID,
  name: "You",
  age: 25,
  location: "Bengaluru",
  bio: "The logged-in demo user.",
  interests: ["Coffee", "Travel"],
};

/**
 * DEMO ONLY: these profiles have already liked the demo user, so swiping right on them
 * produces a match. They are scattered through the feed on purpose so that position in the
 * feed reveals nothing. The API never exposes this list.
 */
export const LIKED_DEMO_USER = [3, 5, 9, 12, 14, 18, 21, 25, 28, 33].map(idFor);

/** DEMO ONLY: these profiles passed on the demo user, so liking them must not create a match. */
export const PASSED_DEMO_USER = [2, 7, 16].map(idFor);

function idFor(n: number): string {
  return `user_${String(n).padStart(3, "0")}`;
}

const rows: Omit<SeedProfile, "id">[] = [
  {
    name: "Aanya",
    age: 24,
    location: "Bengaluru",
    look: "long",
    bio: "Product designer by day, amateur potter by weekend. Will rate your filter coffee.",
    interests: ["Pottery", "Filter coffee", "Design", "Indie music"],
  },
  {
    name: "Kabir",
    age: 26,
    location: "IIT Bombay",
    look: "short",
    glasses: true,
    bio: "Grad student teaching robots to fold laundry. Still can't fold my own.",
    interests: ["Robotics", "Chess", "Cycling", "Ramen"],
  },
  {
    name: "Meera",
    age: 23,
    location: "Christ University, Bengaluru",
    look: "bun",
    bio: "Psychology major, serial bookstore wanderer. Ask me about my to-read pile.",
    interests: ["Books", "Psychology", "Journaling", "Tea"],
  },
  {
    name: "Tenzin",
    age: 27,
    location: "Dharamshala",
    look: "short",
    bio: "Trek guide who prefers a mountain to a meeting room. Momos are a love language.",
    interests: ["Trekking", "Photography", "Momos", "Meditation"],
  },
  {
    name: "Zoya",
    age: 25,
    location: "Mumbai",
    look: "curly",
    bio: "Stand-up open mics, street food, and one very judgmental cat.",
    interests: ["Comedy", "Street food", "Cats", "Theatre"],
  },
  {
    name: "Arjun",
    age: 28,
    location: "Hyderabad",
    look: "buzz",
    glasses: true,
    bio: "Backend engineer. Weekend biryani critic. I will absolutely beat you at Catan.",
    interests: ["Board games", "Biryani", "Cricket", "Podcasts"],
  },
  {
    name: "Ishita",
    age: 22,
    location: "St. Stephen's College, Delhi",
    look: "long",
    bio: "History nerd who gives unrequested walking tours of Mehrauli.",
    interests: ["History", "Heritage walks", "Poetry", "Chai"],
  },
  {
    name: "Rohan",
    age: 24,
    location: "Pune",
    look: "curly",
    bio: "Drummer in a band that has played exactly four gigs. All sold out (to friends).",
    interests: ["Drums", "Live music", "Biking", "Vinyl"],
  },
  {
    name: "Naina",
    age: 26,
    location: "Chennai",
    look: "bun",
    bio: "Bharatanatyam dancer and part-time data analyst. Sunrise beach walks only.",
    interests: ["Dance", "Data", "Beaches", "Carnatic music"],
  },
  {
    name: "Joseph",
    age: 27,
    location: "Kochi",
    look: "short",
    bio: "Chef who cooks seafood and opinions. Dinner is on me if you like prawns.",
    interests: ["Cooking", "Seafood", "Backwaters", "Football"],
  },
  {
    name: "Gurleen",
    age: 25,
    location: "Chandigarh",
    look: "long",
    glasses: true,
    bio: "Runs half-marathons and recovers with parathas. Balance, honestly.",
    interests: ["Running", "Parathas", "Fitness", "Travel"],
  },
  {
    name: "Dev",
    age: 23,
    location: "BITS Pilani",
    look: "buzz",
    bio: "Third-year CS. Currently building an app nobody asked for. It is going great.",
    interests: ["Coding", "Hackathons", "Anime", "Gaming"],
  },
  {
    name: "Sana",
    age: 24,
    location: "Hyderabad",
    look: "long",
    bio: "Architect-in-training. I judge buildings and nothing else, promise.",
    interests: ["Architecture", "Sketching", "Irani chai", "Film photography"],
  },
  {
    name: "Vikram",
    age: 29,
    location: "Mumbai",
    look: "short",
    glasses: true,
    bio: "Doctor on call, human on weekends. Looking for someone who laughs at bad puns.",
    interests: ["Medicine", "Puns", "Running", "Jazz"],
  },
  {
    name: "Tara",
    age: 22,
    location: "Manipal",
    look: "curly",
    bio: "Marine biology student who talks about octopuses more than is strictly normal.",
    interests: ["Marine life", "Scuba", "Reading", "Sunsets"],
  },
  {
    name: "Aditya",
    age: 26,
    location: "Bengaluru",
    look: "short",
    bio: "Startup founder, mediocre cook, excellent dog dad. Dog is a golden retriever named Dosa.",
    interests: ["Startups", "Dogs", "Cooking", "Badminton"],
  },
  {
    name: "Mira",
    age: 25,
    location: "Kolkata",
    look: "bun",
    glasses: true,
    bio: "Editor at a small publishing house. Adda over cha is my idea of a perfect evening.",
    interests: ["Publishing", "Adda", "Bengali cinema", "Rain"],
  },
  {
    name: "Imran",
    age: 28,
    location: "Lucknow",
    look: "short",
    bio: "Photographer chasing old Lucknow lanes and the perfect kebab.",
    interests: ["Photography", "Kebabs", "Urdu poetry", "Old cities"],
  },
  {
    name: "Priya",
    age: 24,
    location: "NIT Trichy",
    look: "long",
    bio: "Mechanical engineer who fixes bikes and dismantles assumptions.",
    interests: ["Bikes", "Engineering", "Kolam", "Road trips"],
  },
  {
    name: "Neil",
    age: 27,
    location: "Goa",
    look: "curly",
    bio: "Surf instructor, part-time baker. Mornings are for waves, afternoons for pao.",
    interests: ["Surfing", "Baking", "Beach cleanups", "Reggae"],
  },
  {
    name: "Ananya",
    age: 23,
    location: "Symbiosis, Pune",
    look: "long",
    bio: "Journalism student with a podcast that has twelve loyal listeners. Hi, mom.",
    interests: ["Podcasting", "Journalism", "Coffee", "Zines"],
  },
  {
    name: "Harsh",
    age: 25,
    location: "Ahmedabad",
    look: "buzz",
    glasses: true,
    bio: "Chartered accountant who actually enjoys spreadsheets, and garba even more.",
    interests: ["Garba", "Spreadsheets", "Street food", "Travel"],
  },
  {
    name: "Lakshmi",
    age: 26,
    location: "Bengaluru",
    look: "bun",
    bio: "ML engineer. I will explain transformers or the plot of Kantara, your choice.",
    interests: ["Machine learning", "Cinema", "Yoga", "Filter coffee"],
  },
  {
    name: "Samar",
    age: 24,
    location: "Jaipur",
    look: "short",
    bio: "Heritage hotel intern who knows every fort worth the climb.",
    interests: ["Forts", "Hospitality", "Folk music", "Cycling"],
  },
  {
    name: "Riya",
    age: 22,
    location: "SRCC, Delhi",
    look: "curly",
    bio: "Economics honours, debate society, and a playlist for every mood.",
    interests: ["Debate", "Economics", "Playlists", "Momos"],
  },
  {
    name: "Karan",
    age: 29,
    location: "Gurugram",
    look: "short",
    bio: "Product manager who bakes sourdough and is weirdly proud of it.",
    interests: ["Sourdough", "Product", "Tennis", "Documentaries"],
  },
  {
    name: "Fatima",
    age: 25,
    location: "Bhopal",
    look: "long",
    glasses: true,
    bio: "Wildlife biologist. If you hear a tiger story, it is probably mine.",
    interests: ["Wildlife", "Conservation", "Birdwatching", "Film"],
  },
  {
    name: "Siddharth",
    age: 26,
    location: "Bengaluru",
    look: "curly",
    bio: "UX researcher who asks great questions and keeps terrible plant-watering schedules.",
    interests: ["UX", "Plants", "Pickleball", "Brunch"],
  },
  {
    name: "Pooja",
    age: 23,
    location: "Mysuru",
    look: "bun",
    bio: "Yoga teacher with a soft spot for dosas and slow mornings.",
    interests: ["Yoga", "Dosa", "Mindfulness", "Gardening"],
  },
  {
    name: "Aarav",
    age: 24,
    location: "IISc, Bengaluru",
    look: "buzz",
    glasses: true,
    bio: "Physics PhD. Yes, I will explain it. No, you cannot stop me.",
    interests: ["Physics", "Stargazing", "Chess", "Hiking"],
  },
  {
    name: "Nisha",
    age: 27,
    location: "Hyderabad",
    look: "long",
    bio: "Illustrator who sketches strangers on the metro. You might already be in a drawing.",
    interests: ["Illustration", "Metro rides", "Comics", "Irani chai"],
  },
  {
    name: "Rahul",
    age: 28,
    location: "Indore",
    look: "short",
    bio: "Sells poha for a living, in the best way. Foodie to the core.",
    interests: ["Street food", "Cricket", "Food blogging", "Bike rides"],
  },
  {
    name: "Elena",
    age: 25,
    location: "Puducherry",
    look: "curly",
    bio: "Moved here for a month, stayed for the croissants. Learning Tamil, badly.",
    interests: ["Languages", "Cafes", "Cycling", "Sea swims"],
  },
  {
    name: "Yash",
    age: 23,
    location: "Manipal",
    look: "short",
    bio: "Football goalkeeper who is far better at saving shots than replying to texts.",
    interests: ["Football", "Gaming", "Stand-up", "Ramen"],
  },
  {
    name: "Divya",
    age: 26,
    location: "Bengaluru",
    look: "long",
    glasses: true,
    bio: "Climate researcher, weekend boulderer. Let's climb something small together.",
    interests: ["Bouldering", "Climate", "Sustainability", "Cooking"],
  },
];

export const PROFILES: SeedProfile[] = rows.map((row, index) => ({
  id: idFor(index + 1),
  ...row,
}));

export function photoPath(id: string): string {
  return `/images/profiles/${id}.svg`;
}
