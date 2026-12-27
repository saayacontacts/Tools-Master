import type { BlogCategory, BlogCategorySlug } from './types.ts';

export const BLOG_CATEGORIES: BlogCategory[] = [
  {
    slug: 'pdf-guides',
    name: 'PDF Guides',
    description:
      'Step-by-step tutorials for merging, splitting, compressing, rotating, and converting PDF documents privately in your browser.',
    seoTitle: 'PDF Guides & Tutorials | Tools Master Blog',
    seoDescription:
      'Practical PDF guides covering how to merge, split, compress, organize, and convert documents safely in your web browser without uploads.',
    icon: 'FileText',
    accentColor: 'text-rose-600 dark:text-rose-400',
    accentBgLight: 'bg-rose-50',
    accentBgDark: 'dark:bg-rose-950/40',
  },
  {
    slug: 'image-tutorials',
    name: 'Image Tutorials',
    description:
      'Clear guides on compressing photos, resizing dimensions, choosing JPG vs PNG vs WebP, and preparing crisp graphics for the web.',
    seoTitle: 'Image Tutorials & Optimization Guides | Tools Master Blog',
    seoDescription:
      'Learn how to compress images, resize photos, and convert between JPG, PNG, and WebP while keeping sharp visual quality.',
    icon: 'Image',
    accentColor: 'text-blue-600 dark:text-blue-400',
    accentBgLight: 'bg-blue-50',
    accentBgDark: 'dark:bg-blue-950/40',
  },
  {
    slug: 'calculator-guides',
    name: 'Calculator Guides',
    description:
      'Plain-language walkthroughs explaining GST, loan EMI, simple and compound interest, percentages, BMI, and salary calculations.',
    seoTitle: 'Calculator Guides & Formula Explainers | Tools Master Blog',
    seoDescription:
      'Understand everyday financial, tax, and math formulas with practical step-by-step examples from the Tools Master Blog.',
    icon: 'Calculator',
    accentColor: 'text-emerald-600 dark:text-emerald-400',
    accentBgLight: 'bg-emerald-50',
    accentBgDark: 'dark:bg-emerald-950/40',
  },
  {
    slug: 'developer-guides',
    name: 'Developer Guides',
    description:
      'Reference guides for JSON formatting and validation, HTML/CSS/JS minification, Base64, URL encoding, and UUID generation.',
    seoTitle: 'Developer Guides & Web Utility Tips | Tools Master Blog',
    seoDescription:
      'Technical guides for web developers working with JSON, HTML, CSS, JavaScript, Base64, URL encoding, and browser-based utilities.',
    icon: 'Code2',
    accentColor: 'text-violet-600 dark:text-violet-400',
    accentBgLight: 'bg-violet-50',
    accentBgDark: 'dark:bg-violet-950/40',
  },
  {
    slug: 'seo-digital-marketing',
    name: 'SEO & Digital Marketing',
    description:
      'Practical tips on clean URL slugs, image performance, meta tags, structured content, and technical hygiene for growing websites.',
    seoTitle: 'SEO & Digital Marketing Guides | Tools Master Blog',
    seoDescription:
      'Actionable technical SEO and digital marketing guides covering site speed, image compression, clean URLs, and content quality.',
    icon: 'SearchCheck',
    accentColor: 'text-cyan-600 dark:text-cyan-400',
    accentBgLight: 'bg-cyan-50',
    accentBgDark: 'dark:bg-cyan-950/40',
  },
  {
    slug: 'student-guides',
    name: 'Student Guides',
    description:
      'Helpful workflows for combining assignments, preparing scanned exam notes, sizing application photos, and checking word counts.',
    seoTitle: 'Student Guides – Document & Study Tips | Tools Master Blog',
    seoDescription:
      'Free practical guides helping students merge assignments, compress PDFs, resize passport photos, and format essays quickly.',
    icon: 'GraduationCap',
    accentColor: 'text-amber-600 dark:text-amber-400',
    accentBgLight: 'bg-amber-50',
    accentBgDark: 'dark:bg-amber-950/40',
  },
  {
    slug: 'business-guides',
    name: 'Business Guides',
    description:
      'Workflow guides for organizing invoices, contracts, client presentations, GST math, and secure browser-based document prep.',
    seoTitle: 'Business Guides & Document Workflows | Tools Master Blog',
    seoDescription:
      'Streamline everyday business tasks with guides on PDF packaging, image sizing, pricing math, and privacy-first file handling.',
    icon: 'Briefcase',
    accentColor: 'text-indigo-600 dark:text-indigo-400',
    accentBgLight: 'bg-indigo-50',
    accentBgDark: 'dark:bg-indigo-950/40',
  },
  {
    slug: 'technology-tips',
    name: 'Technology Tips',
    description:
      'Everyday privacy habits, browser-side processing concepts, file format basics, and cross-device document sharing tips.',
    seoTitle: 'Technology Tips & Privacy Guides | Tools Master Blog',
    seoDescription:
      'Practical technology tips covering browser privacy, file formats, troubleshooting uploads, and safer digital workflows.',
    icon: 'Layers',
    accentColor: 'text-sky-600 dark:text-sky-400',
    accentBgLight: 'bg-sky-50',
    accentBgDark: 'dark:bg-sky-950/40',
  },
];

export const BLOG_CATEGORY_MAP = BLOG_CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.slug] = cat;
    return acc;
  },
  {} as Record<BlogCategorySlug, BlogCategory>
);

export function getBlogCategoryBySlug(slug: string): BlogCategory | undefined {
  return BLOG_CATEGORIES.find((cat) => cat.slug === slug);
}
