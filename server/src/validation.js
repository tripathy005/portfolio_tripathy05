import { z } from 'zod';
const line = (max) => z.string().trim().min(1).max(max);
const url = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => !v || /^https?:\/\//i.test(v), 'Use a valid HTTP or HTTPS URL')
  .refine((v) => {
    if (!v) return true;
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, 'Invalid URL');
const asset = z
  .string()
  .trim()
  .max(2000)
  .refine(
    (v) => v === '' || /^\/(?!\/)[\w./-]+$/.test(v) || url.safeParse(v).success,
    'Invalid asset URL',
  );
const cloudAsset = z
  .object({
    url: z
      .string()
      .url()
      .max(2000)
      .refine((v) => {
        try {
          const u = new URL(v);
          return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com';
        } catch {
          return false;
        }
      }, 'Invalid Cloudinary URL'),
    publicId: z.string().regex(/^portfolio\/(screenshots|logos|resume)\/[a-f0-9-]+(?:\.pdf)?$/),
    resourceType: z.enum(['raw', 'image']),
    originalName: z.string().max(200),
  })
  .strict();
const kindAsset = (kind, resource) =>
  cloudAsset.refine(
    (v) =>
      v.publicId.startsWith('portfolio/' + kind + '/') &&
      v.resourceType === resource &&
      new URL(v.url).pathname.includes('/' + resource + '/upload/'),
    'Invalid asset type',
  );
export const contactSchema = z
  .object({
    name: line(100),
    email: z.string().trim().email().max(254),
    subject: line(150),
    message: line(3000),
    website: z.string().max(200).optional(),
  })
  .strict();
export const loginSchema = z
  .object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(200) })
  .strict();
export const projectSchema = z
  .object({
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(100),
    title: line(100),
    category: z.enum(['Full Stack', 'Frontend', 'Backend', 'Other']),
    description: line(280),
    stack: z.array(line(50)).max(15),
    details: z.string().trim().max(5000),
    features: z.array(line(200)).max(15),
    github: url,
    demo: url,
    image: asset,
    images: z.array(kindAsset('screenshots', 'image')).max(12).optional(),
    featured: z.boolean(),
  })
  .strict();
export const profileSchema = z
  .object({
    name: line(100),
    role: line(100),
    intro: line(400),
    about: line(2000),
    github: url,
    linkedin: url,
    resumeUrl: asset,
    resumeAsset: kindAsset('resume', 'raw').nullable().optional(),
    portraitUrl: asset,
    skills: z.array(z.object({ label: line(70), value: line(300) })).max(20),
    experience: z
      .array(
        z.object({
          company: line(160),
          role: line(100),
          date: line(70),
          description: line(1000),
          logo: kindAsset('logos', 'image').nullable().optional(),
        }),
      )
      .max(20),
    education: z.array(z.object({ title: line(150), detail: line(300) })).max(20),
    certifications: z.array(line(300)).max(30),
    achievements: z.array(line(300)).max(30),
  })
  .strict();
export const statusSchema = z
  .object({
    read: z.boolean().optional(),
    starred: z.boolean().optional(),
    archived: z.boolean().optional(),
  })
  .strict()
  .refine((x) => Object.keys(x).length > 0);
