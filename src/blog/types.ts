export type BlogStatus = 'draft' | 'published';

export type BlogCategorySlug =
  | 'pdf-guides'
  | 'image-tutorials'
  | 'calculator-guides'
  | 'developer-guides'
  | 'seo-digital-marketing'
  | 'student-guides'
  | 'business-guides'
  | 'technology-tips';

export interface BlogCategory {
  slug: BlogCategorySlug;
  name: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  icon: string;
  accentColor: string;
  accentBgLight: string;
  accentBgDark: string;
}

export interface BlogAuthor {
  name: string;
  type: 'Organization' | 'Person';
  role?: string;
}

export interface BlogImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
}

export interface BlogFAQ {
  question: string;
  answer: string;
}

export type BlogBlock =
  | { type: 'paragraph'; text: string }
  | { type: 'subheading'; text: string; id: string }
  | { type: 'list'; ordered?: boolean; items: string[] }
  | { type: 'steps'; items: { title: string; detail: string }[] }
  | { type: 'callout'; title: string; text: string; tone?: 'info' | 'tip' }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'image'; src: string; alt: string; caption?: string; width?: number; height?: number }
  | { type: 'toolLink'; slug: string; label: string; description: string }
  | { type: 'cta'; title: string; description: string; buttonLabel: string; href: string };

export interface BlogSection {
  id: string;
  heading: string;
  blocks: BlogBlock[];
}

export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  excerpt: string;
  status: BlogStatus;
  category: BlogCategorySlug;
  tags: string[];
  author: BlogAuthor;
  publishedAt: string; // ISO YYYY-MM-DD
  updatedAt: string; // ISO YYYY-MM-DD
  readingMinutes?: number;
  featured?: boolean;
  popular?: boolean;
  featuredImage: BlogImage;
  introduction: string[];
  sections: BlogSection[];
  relatedToolSlugs: string[];
  relatedPostSlugs?: string[];
  faqs: BlogFAQ[];
}
