import { z } from 'zod';

// An empty string or empty list means "not in the resume". The template hides it.
const text = z.string().trim().default('');
const list = (item) => z.array(item).default([]);

export const linkSchema = z.object({ label: text, url: text });

export const profileSchema = z.object({
  name: text,
  headline: text,
  about: text,
  contact: z
    .object({ email: text, phone: text, location: text, links: list(linkSchema) })
    .prefault({}),
  experience: list(
    z.object({ role: text, company: text, location: text, dates: text, bullets: list(text) }),
  ),
  projects: list(
    z.object({
      name: text,
      tagline: text,
      dates: text,
      bullets: list(text),
      technologies: list(text),
      links: list(linkSchema),
    }),
  ),
  skills: list(z.object({ group: text, items: list(text) })),
  education: list(z.object({ institution: text, degree: text, dates: text, score: text })),
  certifications: list(z.object({ name: text, issuer: text, date: text })),
  achievements: list(text),
  activities: list(text),
});

/** The same schema in the form the LLM needs. */
export function profileJsonSchema() {
  const schema = z.toJSONSchema(profileSchema);
  delete schema.$schema;
  return schema;
}
