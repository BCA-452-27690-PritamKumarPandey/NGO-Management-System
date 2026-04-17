// Pricing configuration for donations and services

// Calculate donation amount based on type and quantity
export const calculateDonationAmount = (type, quantity = 1) => {
  const pricing = {
    food: 100,
    education: 200,
    medical: 500,
    clothing: 50,
    shelter: 1000,
    general: 100
  };

  const baseAmount = pricing[type] || pricing.general;
  return baseAmount * quantity;
};

// Available donation categories with descriptions
export const donationCategories = [
  {
    id: 'food',
    name: 'Food & Nutrition',
    description: 'Provide meals for those in need',
    icon: 'Utensils',
    defaultAmount: 100
  },
  {
    id: 'education',
    name: 'Education',
    description: 'Support educational programs',
    icon: 'BookOpen',
    defaultAmount: 200
  },
  {
    id: 'medical',
    name: 'Medical Support',
    description: 'Help with medical expenses',
    icon: 'Heart',
    defaultAmount: 500
  },
  {
    id: 'clothing',
    name: 'Clothing',
    description: 'Provide clothes to those in need',
    icon: 'Package',
    defaultAmount: 50
  },
  {
    id: 'shelter',
    name: 'Shelter',
    description: 'Support housing and shelter programs',
    icon: 'Home',
    defaultAmount: 1000
  },
  {
    id: 'general',
    name: 'General Donation',
    description: 'General fund for all causes',
    icon: 'Gift',
    defaultAmount: 100
  }
];

// Predefined donation amounts
export const predefinedAmounts = [50, 100, 200, 500, 1000, 2000];

// Format currency
export const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};
