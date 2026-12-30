import { apiRequest, type ApiProduct } from './api';
import rendang from './assets/food-kits/rendang.png';
import salmonPokeBowl from './assets/food-kits/salmon-poke-bowl.webp';
import nasiGoreng from './assets/food-kits/nasi-goreng.png';
import udangBalado from './assets/food-kits/udang-balado.png';
import ayamTaliwang from './assets/food-kits/ayam-taliwang.png';
import spaghettiCarbonara from './assets/food-kits/spaghetti-carbonara.webp';
import ayamKatsu from './assets/food-kits/ayam-katsu.png';
import gado from './assets/food-kits/gado.png';

export const foodKitProducts = [
  { slug: 'rendang-dapo', name: 'Rendang DAPO', description: 'Bumbu rendang khas, bahan segar pilihan', price: 135000, image: rendang },
  { slug: 'salmon-poke-bowl', name: 'Salmon Poke Bowl', description: 'Salmon segar, alpukat, dan saus wijen', price: 60000, image: salmonPokeBowl },
  { slug: 'nasi-goreng-kampung', name: 'Nasi Goreng Kampung', description: 'Bumbu rumahan dengan bahan pilihan', price: 45000, image: nasiGoreng },
  { slug: 'udang-telur-balado', name: 'Udang Telor Balado', description: 'Udang segar dengan sambal balado', price: 40000, image: udangBalado },
  { slug: 'ayam-taliwang-dapo', name: 'Ayam Taliwang DAPO', description: 'Bumbu khas Lombok yang kaya rasa', price: 90000, image: ayamTaliwang },
  { slug: 'authentic-carbonara', name: 'Spaghetti Carbonara', description: 'Pasta creamy dengan parmesan pilihan', price: 50000, image: spaghettiCarbonara },
  { slug: 'ayam-katsu-kari', name: 'Ayam Katsu Kari', description: 'Ayam renyah dengan kuah kari gurih', price: 45000, image: ayamKatsu },
  { slug: 'gado-gado-premium', name: 'Gado-Gado Premium', description: 'Sayuran segar dan saus kacang premium', price: 42000, image: gado },
];

export type StoreProduct = (typeof foodKitProducts)[number] & {
  category?: string;
  categorySlug?: string;
  ingredients: string;
  tools: string;
  steps: string;
  stock?: number;
  rating: string;
  reviewCount: number;
  active?: boolean;
};

export function getFoodKitImage(imageKey: string, slug?: string): string {
  if (/^photo-[a-f0-9]{64}$/.test(imageKey)) return '/api/index.php?route=product-image&image=' + imageKey;
  return foodKitProducts.find((product) => product.slug === imageKey)?.image
    ?? foodKitProducts.find((product) => product.slug === slug)?.image
    ?? foodKitProducts[0].image;
}

export async function fetchFoodKitProducts(category?: string): Promise<StoreProduct[]> {
  const { products } = await apiRequest<{ products: ApiProduct[] }>(
    'products',
    category ? { query: { category } } : {},
  );
  return products.map((product) => ({
    slug: product.slug,
    name: product.name,
    description: product.description,
    price: product.price,
    image: getFoodKitImage(product.image, product.slug),
    category: product.category,
    categorySlug: product.category_slug,
    ingredients: product.ingredients ?? '',
    tools: product.tools ?? '',
    steps: product.steps ?? '',
    stock: product.stock,
    rating: product.rating === null ? '—' : Number(product.rating).toFixed(1),
    reviewCount: Number(product.reviewCount),
    active: product.active,
  }));
}

