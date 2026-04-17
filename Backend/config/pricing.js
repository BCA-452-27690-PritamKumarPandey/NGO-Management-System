/**
 * Pricing Configuration for Donations
 * ------------------------------------
 * Defines fixed prices for each donation type used to calculate invoice amounts
 */

const DONATION_FIXED_PRICES = {
    // Price per unit in INR
    clothes: 500,      // ₹500 per clothing item
    books: 200,        // ₹200 per book
    food: 300,         // ₹300 per food item/package
    money: 1,          // ₹1 per ₹1 (for monetary donations, quantity = amount)
    others: 250,       // ₹250 per other item (default)
};

/**
 * Calculate amount based on donation type and quantity
 * @param {String} type - Donation type (clothes, books, food, money, others)
 * @param {Number} quantity - Quantity of items or amount
 * @param {Number} paymentAmount - (Optional) Actual payment amount if already paid
 * @returns {Number} Calculated amount in INR
 */
const calculateDonationAmount = (type, quantity, paymentAmount = null) => {
    // If actual payment was made, use that amount (for money donations)
    if (paymentAmount) {
        return parseFloat(paymentAmount);
    }

    // Get fixed price for donation type
    const fixedPrice = DONATION_FIXED_PRICES[type] || DONATION_FIXED_PRICES.others;

    // Calculate amount = fixed price per unit * quantity
    const amount = fixedPrice * (quantity || 1);

    return Math.round(amount);
};

/**
 * Get price per unit for a donation type
 * @param {String} type - Donation type
 * @returns {Number} Price per unit
 */
const getPricePerUnit = (type) => {
    return DONATION_FIXED_PRICES[type] || DONATION_FIXED_PRICES.others;
};

export {
    DONATION_FIXED_PRICES,
    calculateDonationAmount,
    getPricePerUnit
};
