const MAX_LENGTH = 160;

function clean(value: string | undefined) {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

/** A short, job-specific lead, with text from the same ad only. */
export function jobSearchDescription({ title, location, summary, ad }: {
  title: string;
  location: string | null;
  summary?: string;
  ad?: string;
}) {
  const lead = location ? `${clean(title)} في ${location}` : clean(title);
  const details = clean(summary) || clean(ad);
  const text = details ? `${lead}. ${details}` : lead;
  if (text.length <= MAX_LENGTH) return text;

  const prefix = text.slice(0, MAX_LENGTH - 1);
  const lastSpace = prefix.lastIndexOf(" ");
  const cutoff = lastSpace >= Math.max(lead.length, MAX_LENGTH - 24) ? lastSpace : prefix.length;
  return `${prefix.slice(0, cutoff).trimEnd()}…`;
}
