import { CATEGORIES, getCategoryMeta } from '../constants/categories';
import { DhikrCategory } from '../types';

export function useCategories() {
  return {
    categories: CATEGORIES,
    getCategoryByKey: (key: DhikrCategory) => getCategoryMeta(key),
  };
}
