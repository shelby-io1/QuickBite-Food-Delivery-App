const MEALDB_BASE = 'https://www.themealdb.com/api/json/v1/1';

export const fetchMeals = async (search = '') => {
  const endpoint = `${MEALDB_BASE}/search.php?s=${encodeURIComponent(search.trim())}`;
  const response = await fetch(endpoint);
  if (!response.ok) throw new Error('Failed to fetch meals');
  const data = await response.json();
  return data.meals || [];
};

export const fetchMealById = async (id) => {
  const response = await fetch(`${MEALDB_BASE}/lookup.php?i=${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Failed to fetch meal details');
  const data = await response.json();
  return data.meals ? data.meals[0] : null;
};
