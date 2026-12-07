import data from '../data/exploratoire.json';
export interface Resource {
  slug: string; title: string; author: string; url: string; description: string;
  why: string; format: string; theme: string; audience: string; language: string;
  access: string; license: string; checkedAt: string;
  status: 'published' | 'draft';
}
export const resources = (data as Resource[]).filter(r => r.status === 'published' && /^https:\/\//.test(r.url));
