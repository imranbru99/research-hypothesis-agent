export const siteName = "Hypothesis Bench";

export const siteDescription =
  "A lab notebook for research questions, variables, and sources. Drafts are assembled from the fields you stored, then accepted, edited, or rejected by you.";

export function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
}
