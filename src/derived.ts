import { asset, profile } from "./data";

function extractPathTail(url: string): string {
  try {
    const cleaned = url.replace(/\/+$/, "");
    const u = new URL(cleaned);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || cleaned;
  } catch {
    const parts = url.replace(/\/+$/, "").split("/").filter(Boolean);
    return parts[parts.length - 1] || url;
  }
}

export const linkedinHandle = `in/${extractPathTail(profile.links.linkedin)}`;
export const githubHandle = extractPathTail(profile.links.github);
export const resumeFilename = `${profile.name.trim().replace(/\s+/g, "-")}-Resume.pdf`;
export const city = profile.location.split(",")[0].trim();

/** Public asset URLs kept in one place (BASE_URL aware, see /src/data.ts). */
export const profilePhoto = asset("/images/profile-v3.png");
export const resumePreview = asset("/images/resume-page-v2.png");
