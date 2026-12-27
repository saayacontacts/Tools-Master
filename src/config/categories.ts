export type CategorySlug =
  | 'pdf-tools'
  | 'image-tools'
  | 'calculator-tools'
  | 'text-tools'
  | 'developer-tools'
  | 'seo-tools'
  | 'writing-productivity-tools'
  | 'business-tools'
  | 'student-tools'
  | 'social-media-tools';

export interface CategoryFAQ {
  question: string;
  answer: string;
}

export interface ToolCategory {
  id: CategorySlug;
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  icon: string;
  accentColor: string;
  accentBgLight: string;
  accentBgDark: string;
  cardSurfaceClass: string;
  phase: number;
  toolCount: number;
  faqs: CategoryFAQ[];
}

export const CATEGORIES: ToolCategory[] = [
  {
    id: 'pdf-tools',
    slug: 'pdf-tools',
    name: 'PDF Tools',
    shortName: 'PDF',
    description: 'Merge, split, compress, rotate, extract, number, and inspect PDF documents locally in your browser without uploading files.',
    seoTitle: 'Free PDF Tools Online – Merge, Split & Edit Locally | Tools Master',
    seoDescription: 'Use free browser-side PDF tools to merge, split, compress, convert, rotate, and inspect PDF files privately without server uploads.',
    icon: 'FileText',
    accentColor: 'text-[#EF4444] dark:text-red-400',
    accentBgLight: 'bg-red-100/75',
    accentBgDark: 'dark:bg-red-950/55',
    cardSurfaceClass:
      'border-red-200/70 bg-red-50/50 hover:border-red-300/90 hover:bg-red-50/85 dark:border-red-900/40 dark:bg-red-950/20 dark:hover:border-red-700/60 dark:hover:bg-red-950/30',
    phase: 2,
    toolCount: 11,
    faqs: [
      {
        question: 'Are PDF files uploaded to a server?',
        answer: 'No. Every Tools Master PDF utility is architected to process files inside your browser memory using PDF-lib and PDF.js so documents stay on your device.',
      },
      {
        question: 'Is there a file size limit for browser PDF tools?',
        answer: 'Practical limits depend on your device memory and browser. Most standard office PDFs under 50 MB process smoothly on modern laptops and phones.',
      },
    ],
  },
  {
    id: 'image-tools',
    slug: 'image-tools',
    name: 'Image Tools',
    shortName: 'Image',
    description: 'Compress, resize, crop, convert formats, generate passport photos, inspect dimensions, and encode Base64 images directly with Canvas.',
    seoTitle: 'Free Image Tools Online – Compress, Resize & Convert | Tools Master',
    seoDescription: 'Free browser-based image utilities to compress, resize, crop, convert JPG/PNG/WebP, check dimensions, and make passport photos locally.',
    icon: 'Image',
    accentColor: 'text-[#2563EB] dark:text-blue-400',
    accentBgLight: 'bg-blue-100/75',
    accentBgDark: 'dark:bg-blue-950/55',
    cardSurfaceClass:
      'border-blue-200/70 bg-blue-50/50 hover:border-blue-300/90 hover:bg-blue-50/85 dark:border-blue-900/40 dark:bg-blue-950/20 dark:hover:border-blue-700/60 dark:hover:bg-blue-950/30',
    phase: 3,
    toolCount: 10,
    faqs: [
      {
        question: 'Does image compression reduce visual quality?',
        answer: 'Adjustable quality sliders let you preview the balance between file size reduction and visual clarity before downloading.',
      },
      {
        question: 'Which image formats are supported?',
        answer: 'Standard web formats including JPG/JPEG, PNG, and WebP are handled natively through the HTML5 Canvas API.',
      },
    ],
  },
  {
    id: 'calculator-tools',
    slug: 'calculator-tools',
    name: 'Calculator Tools',
    shortName: 'Calculators',
    description: 'Fast everyday calculators for age, percentages, GST, loan EMI, simple and compound interest, date differences, BMI, salary, and discounts.',
    seoTitle: 'Free Online Calculators – GST, EMI, Age & BMI | Tools Master',
    seoDescription: 'Run accurate calculations for age, percentages, GST, EMI, interest, date differences, BMI, salary breakdowns, and discounts right in your browser.',
    icon: 'Calculator',
    accentColor: 'text-[#16A34A] dark:text-green-400',
    accentBgLight: 'bg-green-100/75',
    accentBgDark: 'dark:bg-green-950/55',
    cardSurfaceClass:
      'border-green-200/70 bg-green-50/50 hover:border-green-300/90 hover:bg-green-50/85 dark:border-green-900/40 dark:bg-green-950/20 dark:hover:border-green-700/60 dark:hover:bg-green-950/30',
    phase: 4,
    toolCount: 10,
    faqs: [
      {
        question: 'Are financial calculator results stored anywhere?',
        answer: 'No. Every calculation executes immediately in client-side JavaScript and disappears when you reset or close the tab.',
      },
      {
        question: 'Should I verify tax or loan estimates professionally?',
        answer: 'Yes. Calculator outputs provide planning estimates based on standard formulas and your inputs; consult your lender or advisor for binding figures.',
      },
    ],
  },
  {
    id: 'text-tools',
    slug: 'text-tools',
    name: 'Text Tools',
    shortName: 'Text',
    description: 'Count words and characters, convert text casing, deduplicate lines, clean whitespace, reverse text, diff passages, and create slugs.',
    seoTitle: 'Free Online Text Tools – Word Counter & Formatter | Tools Master',
    seoDescription: 'Clean, analyze, transform, and compare text with free browser-side utilities including word count, case converter, diff checker, and lorem ipsum.',
    icon: 'Type',
    accentColor: 'text-[#0891B2] dark:text-[#06B6D4]',
    accentBgLight: 'bg-cyan-100/75',
    accentBgDark: 'dark:bg-cyan-950/55',
    cardSurfaceClass:
      'border-cyan-200/70 bg-cyan-50/50 hover:border-cyan-300/90 hover:bg-cyan-50/85 dark:border-cyan-900/40 dark:bg-cyan-950/20 dark:hover:border-cyan-700/60 dark:hover:bg-cyan-950/30',
    phase: 5,
    toolCount: 10,
    faqs: [
      {
        question: 'Does the word counter handle long documents?',
        answer: 'Yes. Modern browsers evaluate tens of thousands of words instantaneously without sending text over the network.',
      },
      {
        question: 'Can I preserve formatting when cleaning extra spaces?',
        answer: 'Options will allow removing duplicate spaces while choosing whether to retain paragraph breaks or flatten into a single line.',
      },
    ],
  },
  {
    id: 'developer-tools',
    slug: 'developer-tools',
    name: 'Developer Tools',
    shortName: 'Developer',
    description: 'Format and validate JSON, beautify HTML, minify CSS and JavaScript, encode/decode Base64 and URLs, and generate RFC UUIDs.',
    seoTitle: 'Free Developer Tools – JSON, HTML, CSS & Base64 | Tools Master',
    seoDescription: 'Essential browser-side developer utilities for formatting JSON, minifying CSS/JS, encoding Base64 and URLs, and generating UUIDs privately.',
    icon: 'Code2',
    accentColor: 'text-[#7C3AED] dark:text-violet-400',
    accentBgLight: 'bg-violet-100/75',
    accentBgDark: 'dark:bg-violet-950/55',
    cardSurfaceClass:
      'border-violet-200/70 bg-violet-50/50 hover:border-violet-300/90 hover:bg-violet-50/85 dark:border-violet-900/40 dark:bg-violet-950/20 dark:hover:border-violet-700/60 dark:hover:bg-violet-950/30',
    phase: 5,
    toolCount: 10,
    faqs: [
      {
        question: 'Is it safe to paste config snippets into Developer Tools?',
        answer: 'All formatting, validation, and encoding run locally in JavaScript with zero logging or outbound requests. Avoid pasting live secret keys anywhere unnecessarily.',
      },
      {
        question: 'Which UUID version is generated?',
        answer: 'Standard UUID v4 identifiers using the browser Web Crypto API (crypto.randomUUID) when supported.',
      },
    ],
  },
  {
    id: 'seo-tools',
    slug: 'seo-tools',
    name: 'SEO Tools',
    shortName: 'SEO',
    description: 'Generate meta titles, descriptions, robots.txt, XML sitemaps, Open Graph and Schema markup, check keyword density, and preview SERP snippets.',
    seoTitle: 'Free SEO Tools – Meta Tags, Sitemap & Schema Generators | Tools Master',
    seoDescription: 'Build technical SEO assets including meta tags, robots.txt, XML sitemaps, Open Graph tags, Schema JSON-LD, slugs, and SERP previews for free.',
    icon: 'SearchCheck',
    accentColor: 'text-sky-700 dark:text-sky-300',
    accentBgLight: 'bg-sky-100/75',
    accentBgDark: 'dark:bg-sky-950/55',
    cardSurfaceClass:
      'border-sky-200/70 bg-sky-50/50 hover:border-sky-300/90 hover:bg-sky-50/85 dark:border-sky-900/40 dark:bg-sky-950/20 dark:hover:border-sky-700/60 dark:hover:bg-sky-950/30',
    phase: 6,
    toolCount: 10,
    faqs: [
      {
        question: 'Do these SEO generators guarantee search rankings?',
        answer: 'No tool can guarantee rankings. These utilities help you follow technical best practices, preview snippet truncation, and produce clean markup.',
      },
      {
        question: 'Can I copy generated markup directly into HTML?',
        answer: 'Yes. Every generator outputs clean, copy-ready HTML, XML, JSON-LD, or robots.txt syntax.',
      },
    ],
  },
  {
    id: 'writing-productivity-tools',
    slug: 'writing-productivity-tools',
    name: 'Writing & Productivity',
    shortName: 'Writing',
    description: 'Draft email and cover letter templates, build resumes, plan daily tasks, organize notes, test typing speed, and estimate reading time.',
    seoTitle: 'Free Writing & Productivity Tools – Resume, Planner & Typing | Tools Master',
    seoDescription: 'Free productivity tools including resume builder, email and cover letter templates, daily planner, to-do list, notes organizer, and typing speed test.',
    icon: 'PenTool',
    accentColor: 'text-amber-700 dark:text-amber-300',
    accentBgLight: 'bg-amber-100/75',
    accentBgDark: 'dark:bg-amber-950/55',
    cardSurfaceClass:
      'border-amber-200/70 bg-amber-50/50 hover:border-amber-300/90 hover:bg-amber-50/85 dark:border-amber-900/40 dark:bg-amber-950/20 dark:hover:border-amber-700/60 dark:hover:bg-amber-950/30',
    phase: 6,
    toolCount: 10,
    faqs: [
      {
        question: 'Where are my to-do lists, planners, and notes saved?',
        answer: 'Browser localStorage keeps your drafts on your own device without requiring an account. Clearing browser data will remove local drafts.',
      },
      {
        question: 'Are writing templates powered by paid AI services?',
        answer: 'No. Templates are structured, deterministic forms built right in the browser with no API keys or external AI calls.',
      },
    ],
  },
  {
    id: 'business-tools',
    slug: 'business-tools',
    name: 'Business Tools',
    shortName: 'Business',
    description: 'Create printable invoices, quotations, business cards, QR codes, barcodes, and calculate margins, markups, tax, break-even, and stock.',
    seoTitle: 'Free Business Tools – Invoice, QR Code & Margin Calculators | Tools Master',
    seoDescription: 'Generate invoices, quotations, QR codes, barcodes, and run profit margin, markup, break-even, and inventory calculations free in your browser.',
    icon: 'Briefcase',
    accentColor: 'text-navy-700 dark:text-navy-200',
    accentBgLight: 'bg-navy-100/75',
    accentBgDark: 'dark:bg-navy-900/70',
    cardSurfaceClass:
      'border-navy-200/70 bg-navy-50/50 hover:border-navy-300/90 hover:bg-navy-50/85 dark:border-navy-800/60 dark:bg-navy-950/35 dark:hover:border-navy-700/70 dark:hover:bg-navy-900/45',
    phase: 7,
    toolCount: 10,
    faqs: [
      {
        question: 'Do invoices and quotations include Tools Master watermarks?',
        answer: 'No. Generated invoices, quotations, and printable layouts stay clean for direct client sharing.',
      },
      {
        question: 'Are QR codes and barcodes generated locally?',
        answer: 'Yes. Standard libraries generate downloadable SVG or PNG outputs entirely in the browser with no tracking redirects.',
      },
    ],
  },
  {
    id: 'student-tools',
    slug: 'student-tools',
    name: 'Student Tools',
    shortName: 'Student',
    description: 'Calculate exam percentages, GPA, CGPA, and grades, plan study timetables, practice with flashcards, score quizzes, and run Pomodoro sessions.',
    seoTitle: 'Free Student Tools – GPA, CGPA, Timetable & Pomodoro | Tools Master',
    seoDescription: 'Free study utilities including GPA and CGPA calculators, grade converters, study timetable maker, flashcard builder, quiz scorer, and Pomodoro timer.',
    icon: 'GraduationCap',
    accentColor: 'text-teal-700 dark:text-teal-300',
    accentBgLight: 'bg-teal-100/75',
    accentBgDark: 'dark:bg-teal-950/55',
    cardSurfaceClass:
      'border-teal-200/70 bg-teal-50/50 hover:border-teal-300/90 hover:bg-teal-50/85 dark:border-teal-900/40 dark:bg-teal-950/20 dark:hover:border-teal-700/60 dark:hover:bg-teal-950/30',
    phase: 7,
    toolCount: 10,
    faqs: [
      {
        question: 'Can I customize grading scales for GPA and CGPA?',
        answer: 'Yes. Calculators will support common 4.0 and 10.0 scales along with configurable grade-to-point mappings.',
      },
      {
        question: 'Does the Pomodoro timer work while switching browser tabs?',
        answer: 'Timestamp-based countdown logic prevents timer drift even when background tabs are throttled by browsers.',
      },
    ],
  },
  {
    id: 'social-media-tools',
    slug: 'social-media-tools',
    name: 'Social Media Tools',
    shortName: 'Social Media',
    description: 'Format YouTube titles and descriptions, resize thumbnails and Instagram posts, organize hashtags, build WhatsApp links, and plan content calendars.',
    seoTitle: 'Free Social Media Tools – YouTube, Instagram & WhatsApp | Tools Master',
    seoDescription: 'Format YouTube titles, resize thumbnails and Instagram posts, check character limits, organize hashtags, and generate WhatsApp links free online.',
    icon: 'Share2',
    accentColor: 'text-fuchsia-700 dark:text-fuchsia-300',
    accentBgLight: 'bg-fuchsia-100/75',
    accentBgDark: 'dark:bg-fuchsia-950/55',
    cardSurfaceClass:
      'border-fuchsia-200/70 bg-fuchsia-50/50 hover:border-fuchsia-300/90 hover:bg-fuchsia-50/85 dark:border-fuchsia-900/40 dark:bg-fuchsia-950/20 dark:hover:border-fuchsia-700/60 dark:hover:bg-fuchsia-950/30',
    phase: 8,
    toolCount: 10,
    faqs: [
      {
        question: 'Do image resizers match recommended platform dimensions?',
        answer: 'Presets will target standard specifications such as 1280×720 for YouTube thumbnails and 1080×1080 / 1080×1350 for Instagram posts.',
      },
      {
        question: 'Do WhatsApp links track clicks through Tools Master?',
        answer: 'No. Links point directly to the official wa.me format containing your phone number and URL-encoded message.',
      },
    ],
  },
];

export const CATEGORY_MAP: Record<CategorySlug, ToolCategory> = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.slug] = category;
    return acc;
  },
  {} as Record<CategorySlug, ToolCategory>
);

export const LIVE_CATEGORIES: ToolCategory[] = CATEGORIES.filter((cat) => cat.phase <= 5);

export function getCategoryBySlug(slug: string): ToolCategory | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}
