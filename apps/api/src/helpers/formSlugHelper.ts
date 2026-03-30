import { Repository } from 'typeorm';
import { Form } from '../entities/Form';

export function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD')                   // split accented characters
    .replace(/[\u0300-\u036f]/g, '')   // remove accents
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')       // replace spaces and non‑alphanumeric with hyphens
    .replace(/^-+|-+$/g, '');          // trim leading/trailing hyphens
}

export async function generateUniqueSlug(
  formRepo: Repository<Form>,
  baseSlug: string,
  excludeId?: number
): Promise<string> {
  let slug = baseSlug;
  let counter = 1;
  let exists = true;

  while (exists) {
    const existing = await formRepo.findOne({
      where: { slug },
      ...(excludeId ? { where: { id: excludeId } } : {}),
    });
    if (!existing) {
      exists = false;
    } else {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }
  }
  return slug;
}