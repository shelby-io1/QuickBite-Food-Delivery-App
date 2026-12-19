// Display data only. Cloud Functions owns the authoritative price catalog.
export const menuByMealId = {
  '52772': {
    mealId: '52772',
    name: 'Teriyaki Chicken Casserole',
    image: 'https://www.themealdb.com/images/media/meals/wvpsxx1468256321.jpg',
    unitPriceMinor: 185000,
    currency: 'PKR',
  },
  '52795': {
    mealId: '52795',
    name: 'Chicken Handi',
    image: 'https://www.themealdb.com/images/media/meals/wyxwsp1486979827.jpg',
    unitPriceMinor: 145000,
    currency: 'PKR',
  },
  '53358': {
    mealId: '53358',
    name: 'Chicken Mandi',
    image: null,
    unitPriceMinor: 165000,
    currency: 'PKR',
  },
};

export const formatPrice = (minor, currency = 'PKR') =>
  new Intl.NumberFormat('en-PK', { style: 'currency', currency }).format(minor / 100);

export const getMenuItem = (mealId) => menuByMealId[String(mealId)] || null;
