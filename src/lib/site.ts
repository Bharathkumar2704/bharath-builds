import { profile } from "./profile";

// Name, links and intro text live in content/profile.json.
export const site = {
  name: profile.name,
  initials: profile.initials,
  role: profile.title,
  tagline: profile.openToWork.text,
  description: profile.intro,
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  github: profile.links.github,
  linkedin: profile.links.linkedin,
  email: profile.links.email,
};
