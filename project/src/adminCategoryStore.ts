import rendang from './assets/food-kits/rendang.png';
import practical from './assets/categories/practical.jpg';
import healthy from './assets/categories/healthy.png';
import family from './assets/categories/family.png';
import student from './assets/categories/student.jpeg';
import { foodKitProducts } from './foodKitCatalog';

export type AdminCategory = {
  slug: string;
  name: string;
  description: string;
  image: string;
  active: boolean;
};

export const ADMIN_CATEGORY_STORAGE_KEY = 'dapo-admin-categories';

export const adminCategoryImageOptions = [
  { slug: 'food-kit', name: 'Food Kit', image: rendang },
  { slug: 'menu-praktis', name: 'Menu Praktis', image: practical },
  { slug: 'menu-sehat', name: 'Menu Sehat', image: healthy },
  { slug: 'menu-keluarga', name: 'Menu Keluarga', image: family },
  { slug: 'menu-mahasiswa', name: 'Menu Mahasiswa', image: student },
];

export function getAdminCategoryImage(imageKey: string): string {
  return adminCategoryImageOptions.find((option) => option.slug === imageKey)?.image
    ?? adminCategoryImageOptions[0].image;
}

export function getAdminCategoryImageKey(image: string): string {
  return adminCategoryImageOptions.find((option) => option.image === image)?.slug
    ?? adminCategoryImageOptions[0].slug;
}

export const defaultAdminCategories: AdminCategory[] = [
  { slug: 'food-kit', name: 'Food Kit', description: 'Pilihan paket bahan dan resep siap dimasak.', image: rendang, active: true },
  { slug: 'menu-praktis', name: 'Menu Praktis', description: 'Masak kurang dari 15 menit untuk hari yang sibuk.', image: practical, active: true },
  { slug: 'menu-sehat', name: 'Menu Sehat', description: 'Keseimbangan nutrisi dalam setiap suapan.', image: healthy, active: true },
  { slug: 'menu-keluarga', name: 'Menu Keluarga', description: 'Porsi yang cocok untuk dinikmati bersama.', image: family, active: true },
  { slug: 'menu-mahasiswa', name: 'Menu Mahasiswa', description: 'Pilihan hemat, praktis, dan lezat.', image: student, active: true },
];

const defaultProductCategoryCounts = { 'Food Kit': foodKitProducts.length };

function isAdminCategory(value: unknown): value is AdminCategory {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  return 'slug' in value && typeof value.slug === 'string'
    && 'name' in value && typeof value.name === 'string'
    && 'description' in value && typeof value.description === 'string'
    && 'image' in value && typeof value.image === 'string'
    && 'active' in value && typeof value.active === 'boolean';
}

export function readAdminCategories(): AdminCategory[] {
  const savedCategories = window.localStorage.getItem(ADMIN_CATEGORY_STORAGE_KEY);
  if (!savedCategories) {
    return defaultAdminCategories;
  }

  try {
    const parsed: unknown = JSON.parse(savedCategories);
    if (!Array.isArray(parsed) || !parsed.every(isAdminCategory)) {
      throw new TypeError('Saved admin categories have an invalid shape.');
    }

    return parsed;
  } catch (error) {
    console.error('Unable to read saved admin categories.', error);
    return defaultAdminCategories;
  }
}

export function saveAdminCategories(categories: AdminCategory[]) {
  window.localStorage.setItem(ADMIN_CATEGORY_STORAGE_KEY, JSON.stringify(categories));
}

export function readAdminProductCategoryCounts(): Record<string, number> {
  const savedProducts = window.localStorage.getItem('dapo-admin-products');
  if (!savedProducts) {
    return defaultProductCategoryCounts;
  }

  try {
    const parsed: unknown = JSON.parse(savedProducts);
    if (!Array.isArray(parsed)) {
      throw new TypeError('Saved admin products have an invalid shape.');
    }

    return parsed.reduce<Record<string, number>>((counts, product) => {
      if (typeof product === 'object' && product !== null && 'category' in product && typeof product.category === 'string') {
        counts[product.category] = (counts[product.category] ?? 0) + 1;
      }

      return counts;
    }, {});
  } catch (error) {
    console.error('Unable to count saved admin products by category.', error);
    return defaultProductCategoryCounts;
  }
}
