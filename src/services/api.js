const MEALDB_BASE = 'https://www.themealdb.com/api/json/v1/1';
const ORDERABLE_MEAL_IDS = ['52772', '52795', '53358'];

export const fetchMeals = async (search = '') => {
  const results = await Promise.all(ORDERABLE_MEAL_IDS.map(async (id) => {
    const meal = await fetchMealById(id);
    return meal;
  }));
  const available = results.filter(Boolean);
  const term = search.trim().toLowerCase();
  return term ? available.filter((meal) => `${meal.strMeal} ${meal.strCategory} ${meal.strArea}`.toLowerCase().includes(term)) : available;
};

export const fetchMealById = async (id) => {
  const response = await fetch(`${MEALDB_BASE}/lookup.php?i=${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Failed to fetch meal details');
  const data = await response.json();
  return data.meals ? data.meals[0] : null;
};
