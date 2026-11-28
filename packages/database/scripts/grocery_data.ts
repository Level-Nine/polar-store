/**
 * scripts/grocery_data.ts — THROWAWAY test fixtures for `seed_grocery.ts`.
 *
 * TEST DATA ONLY (dev/tests/demos) — never the main/production dataset.
 * Real data enters through live usage and the admin CSV import (task 5.11).
 */

export interface SeedDepartment {
  name: string
  slug: string
  position: number
}

export interface SeedCategory {
  department: string // department slug
  name: string
  slug: string
  position: number
}

export interface SeedBrand {
  name: string
  slug: string
}

export interface SeedStore {
  name: string
  slug: string
  description: string
  contact_email: string
}

export interface SeedProduct {
  slug: string
  title: string
  description: string
  department: string // slug
  category: string // slug
  brand: string // slug
  store: string // slug
  price: number // minor units
  compare_at_price?: number
  stock: number
  badges?: string[]
  is_wholesale?: boolean
  min_order_qty?: number
  volumeTiers?: { min_qty: number; max_qty?: number; price: number }[]
}

export interface SeedArticle {
  title: string
  slug: string
  excerpt: string
  body: string
  category: string
  tags: string[]
  featured?: boolean
}

export const DEMO_USER = {
  email: 'demo@example.com',
  password: 'Demo12345',
  name: 'Demo Shopper'
}

export const DEPARTMENTS: SeedDepartment[] = [
  { name: 'Fresh Produce', slug: 'fresh-produce', position: 1 },
  { name: 'Dairy & Eggs', slug: 'dairy-eggs', position: 2 },
  { name: 'Bakery', slug: 'bakery', position: 3 },
  { name: 'Meat & Seafood', slug: 'meat-seafood', position: 4 },
  { name: 'Pantry Staples', slug: 'pantry-staples', position: 5 },
  { name: 'Beverages', slug: 'beverages', position: 6 },
  { name: 'Household', slug: 'household', position: 7 }
]

export const CATEGORIES: SeedCategory[] = [
  { department: 'fresh-produce', name: 'Fruit', slug: 'fruit', position: 1 },
  { department: 'fresh-produce', name: 'Vegetables', slug: 'vegetables', position: 2 },
  { department: 'dairy-eggs', name: 'Milk', slug: 'milk', position: 1 },
  { department: 'dairy-eggs', name: 'Cheese', slug: 'cheese', position: 2 },
  { department: 'dairy-eggs', name: 'Eggs', slug: 'eggs', position: 3 },
  { department: 'bakery', name: 'Bread', slug: 'bread', position: 1 },
  { department: 'bakery', name: 'Pastries', slug: 'pastries', position: 2 },
  { department: 'meat-seafood', name: 'Poultry', slug: 'poultry', position: 1 },
  { department: 'meat-seafood', name: 'Beef', slug: 'beef', position: 2 },
  { department: 'meat-seafood', name: 'Fish', slug: 'fish', position: 3 },
  { department: 'pantry-staples', name: 'Oils & Vinegar', slug: 'oils-vinegar', position: 1 },
  { department: 'pantry-staples', name: 'Grains & Pasta', slug: 'grains-pasta', position: 2 },
  { department: 'beverages', name: 'Juice', slug: 'juice', position: 1 },
  { department: 'beverages', name: 'Coffee & Tea', slug: 'coffee-tea', position: 2 },
  { department: 'beverages', name: 'Water', slug: 'water', position: 3 },
  { department: 'household', name: 'Cleaning', slug: 'cleaning', position: 1 },
  { department: 'household', name: 'Paper Goods', slug: 'paper-goods', position: 2 }
]

export const BRANDS: SeedBrand[] = [
  { name: 'Green Valley Organics', slug: 'green-valley-organics' },
  { name: 'Sunrise Farms', slug: 'sunrise-farms' },
  { name: 'Harbor Catch', slug: 'harbor-catch' },
  { name: 'Mill & Grain', slug: 'mill-grain' },
  { name: 'Pure Home', slug: 'pure-home' },
  { name: 'Valley Direct Estates', slug: 'valley-direct-estates' }
]

export const STORES: SeedStore[] = [
  {
    name: 'Fresh Basket Market',
    slug: 'fresh-basket-market',
    description: 'Neighborhood grocer with same-day delivery of fresh produce, dairy and pantry essentials.',
    contact_email: 'hello@freshbasket.test'
  },
  {
    name: 'Valley Direct',
    slug: 'valley-direct',
    description: 'Farm-to-door staples — organic produce, grains and cold-pressed oils shipped from the valley.',
    contact_email: 'sales@valleydirect.test'
  }
]

export const PRODUCTS: SeedProduct[] = [
  // Fresh Produce
  { slug: 'organic-bananas-bunch', title: 'Organic Bananas (Bunch)', description: 'Naturally ripened organic bananas — sweet, creamy and perfect for breakfast or smoothies.', department: 'fresh-produce', category: 'fruit', brand: 'green-valley-organics', store: 'fresh-basket-market', price: 199, stock: 120, badges: ['bestseller'] },
  { slug: 'honeycrisp-apples-1kg', title: 'Honeycrisp Apples 1kg', description: 'Crisp, juicy Honeycrisp apples with a sweet-tart bite. Sold by the kilo bag.', department: 'fresh-produce', category: 'fruit', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 499, compare_at_price: 599, stock: 80, badges: ['sale'] },
  { slug: 'cherry-tomatoes-punnet', title: 'Cherry Tomatoes Punnet', description: 'Glossy vine-ripened cherry tomatoes — snacking size, burst-in-your-mouth sweet.', department: 'fresh-produce', category: 'vegetables', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 349, stock: 64 },
  { slug: 'baby-spinach-200g', title: 'Baby Spinach 200g', description: 'Triple-washed baby spinach, ready for salads, pastas and smoothies.', department: 'fresh-produce', category: 'vegetables', brand: 'green-valley-organics', store: 'valley-direct', price: 299, stock: 45, badges: ['new'] },
  { slug: 'hass-avocados-2pk', title: 'Hass Avocados 2-pack', description: 'Creamy Hass avocados, ripened to perfection. Two per pack.', department: 'fresh-produce', category: 'fruit', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 399, stock: 70 },

  // Dairy & Eggs
  { slug: 'whole-milk-1l', title: 'Whole Milk 1L', description: 'Fresh whole milk from grass-fed herds — rich, creamy and locally pasteurized.', department: 'dairy-eggs', category: 'milk', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 249, stock: 96, badges: ['bestseller'] },
  { slug: 'greek-yogurt-500g', title: 'Greek Yogurt 500g', description: 'Thick, protein-packed plain Greek yogurt with live cultures.', department: 'dairy-eggs', category: 'milk', brand: 'green-valley-organics', store: 'fresh-basket-market', price: 449, stock: 52 },
  { slug: 'free-range-eggs-12', title: 'Free-Range Eggs (12 pack)', description: 'Twelve large free-range eggs from certified humane farms.', department: 'dairy-eggs', category: 'eggs', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 549, stock: 60, badges: ['bestseller'] },
  { slug: 'aged-cheddar-250g', title: 'Aged Cheddar 250g', description: '12-month aged cheddar block — sharp, crumbly and deeply savory.', department: 'dairy-eggs', category: 'cheese', brand: 'green-valley-organics', store: 'valley-direct', price: 649, stock: 38 },

  // Bakery
  { slug: 'sourdough-loaf', title: 'Sourdough Loaf', description: 'Naturally leavened sourdough with a crackling crust and open crumb.', department: 'bakery', category: 'bread', brand: 'mill-grain', store: 'fresh-basket-market', price: 499, stock: 30, badges: ['new'] },
  { slug: 'butter-croissants-4pk', title: 'Butter Croissants 4-pack', description: 'Flaky, all-butter croissants baked fresh every morning.', department: 'bakery', category: 'pastries', brand: 'mill-grain', store: 'fresh-basket-market', price: 599, stock: 24 },
  { slug: 'everything-bagels-6pk', title: 'Everything Bagels 6-pack', description: 'Chewy New York style bagels topped with sesame, poppy and garlic.', department: 'bakery', category: 'bread', brand: 'mill-grain', store: 'fresh-basket-market', price: 449, stock: 36 },

  // Meat & Seafood
  { slug: 'chicken-breast-500g', title: 'Chicken Breast 500g', description: 'Boneless skinless chicken breast, antibiotic-free and freshly trimmed.', department: 'meat-seafood', category: 'poultry', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 799, stock: 40 },
  { slug: 'atlantic-salmon-fillet', title: 'Atlantic Salmon Fillet', description: 'Portioned Atlantic salmon fillet — rich in omega-3, freshly cut.', department: 'meat-seafood', category: 'fish', brand: 'harbor-catch', store: 'valley-direct', price: 1299, compare_at_price: 1499, stock: 22, badges: ['sale'] },
  { slug: 'grass-fed-ground-beef', title: 'Grass-Fed Ground Beef 500g', description: '80/20 grass-fed ground beef, freshly ground for burgers and sauces.', department: 'meat-seafood', category: 'beef', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 899, stock: 34 },

  // Pantry Staples
  { slug: 'extra-virgin-olive-oil-500ml', title: 'Extra Virgin Olive Oil 500ml', description: 'Cold-pressed first-harvest olive oil with a peppery finish.', department: 'pantry-staples', category: 'oils-vinegar', brand: 'valley-direct-estates', store: 'valley-direct', price: 1099, compare_at_price: 1299, stock: 48, badges: ['sale'] },
  { slug: 'penne-pasta-500g', title: 'Bronze-Cut Penne 500g', description: 'Bronze-die extruded penne with rough texture that holds sauce beautifully.', department: 'pantry-staples', category: 'grains-pasta', brand: 'mill-grain', store: 'valley-direct', price: 299, stock: 110 },
  { slug: 'jasmine-rice-2kg', title: 'Jasmine Rice 2kg', description: 'Fragrant long-grain jasmine rice — fluffy every time. Bulk-friendly.', department: 'pantry-staples', category: 'grains-pasta', brand: 'mill-grain', store: 'valley-direct', price: 1299, stock: 75, is_wholesale: true, min_order_qty: 1, volumeTiers: [{ min_qty: 5, max_qty: 9, price: 1199 }, { min_qty: 10, price: 1099 }] },
  { slug: 'smooth-peanut-butter-400g', title: 'Smooth Peanut Butter 400g', description: 'Just peanuts and a pinch of salt — no palm oil, no added sugar.', department: 'pantry-staples', category: 'grains-pasta', brand: 'green-valley-organics', store: 'fresh-basket-market', price: 549, stock: 58 },

  // Beverages
  { slug: 'orange-juice-1l', title: 'Orange Juice 1L', description: 'Not-from-concentrate orange juice, squeezed and chilled within hours.', department: 'beverages', category: 'juice', brand: 'sunrise-farms', store: 'fresh-basket-market', price: 449, stock: 66, badges: ['bestseller'] },
  { slug: 'cold-brew-coffee-250ml', title: 'Cold Brew Coffee 250ml', description: 'Slow-steeped 18-hour cold brew — smooth, low acid, lightly sweet.', department: 'beverages', category: 'coffee-tea', brand: 'mill-grain', store: 'valley-direct', price: 399, stock: 50, badges: ['new'] },
  { slug: 'sparkling-water-6pk', title: 'Sparkling Water 6-pack', description: 'Crisp mineral sparkling water with natural citrus essence.', department: 'beverages', category: 'water', brand: 'harbor-catch', store: 'fresh-basket-market', price: 599, stock: 84 },

  // Household
  { slug: 'paper-towels-6-rolls', title: 'Paper Towels (6 rolls)', description: 'Recycled, extra-absorbent paper towels — household workhorse.', department: 'household', category: 'paper-goods', brand: 'pure-home', store: 'fresh-basket-market', price: 899, stock: 62, is_wholesale: true, min_order_qty: 1, volumeTiers: [{ min_qty: 4, max_qty: 11, price: 849 }, { min_qty: 12, price: 799 }] },
  { slug: 'dish-soap-500ml', title: 'Dish Soap 500ml', description: 'Plant-based grease-cutting dish soap, lemon-fresh and gentle on hands.', department: 'household', category: 'cleaning', brand: 'pure-home', store: 'fresh-basket-market', price: 349, stock: 74 }
]

export const ARTICLES: SeedArticle[] = [
  {
    title: 'How to Store Fresh Produce So It Lasts Longer',
    slug: 'store-fresh-produce-longer',
    excerpt: 'Simple fridge-and-counter rules that keep fruits and vegetables crisp for days.',
    body: 'Different produce thrives in different conditions.\n\n**Counter-friendly:** bananas, tomatoes, onions and potatoes prefer room temperature and should never go in the fridge.\n\n**Fridge winners:** leafy greens, berries, carrots and celery keep best in the crisper drawer with a paper towel to absorb moisture.\n\n**Freeze for later:** bread, ripe bananas and herbs freeze beautifully — slice herbs with a little olive oil into an ice cube tray.\n\nFollow these rules and most of your weekly shop will stay fresh until the next delivery.',
    category: 'grocery-tips',
    tags: ['storage', 'fresh-produce', 'tips'],
    featured: true
  },
  {
    title: 'Weekly Meal Prep Guide for Busy Households',
    slug: 'weekly-meal-prep-guide',
    excerpt: 'A one-hour Sunday routine that turns a full grocery haul into five weeknight dinners.',
    body: 'Start with a plan: pick five dinners that share ingredients so nothing gets wasted.\n\n1. Wash and chop vegetables the moment you unpack.\n2. Cook your grains in bulk — rice, pasta and quinoa all reheat well.\n3. Marinate proteins in labeled containers.\n4. Portion snacks into reusable bags.\n\nWith an hour of prep, weeknight cooking becomes assembly instead of a project.',
    category: 'recipes',
    tags: ['meal-prep', 'planning']
  },
  {
    title: 'Understanding Organic and Sustainability Labels',
    slug: 'understanding-organic-labels',
    excerpt: 'What "organic", "non-GMO" and "fair trade" actually mean on the shelf.',
    body: 'Organic certification prohibits synthetic pesticides and fertilizers and requires documented farming practices.\n\nNon-GMO means the ingredient has not been genetically engineered — but says nothing about pesticide use.\n\nFair trade certification focuses on worker pay and community premiums.\n\nWhen you see our Green Valley Organics badge, the product has passed the full organic audit chain from field to shelf.',
    category: 'guides',
    tags: ['organic', 'labels']
  },
  {
    title: 'Delivery Slots Explained: Getting the Most From Your Window',
    slug: 'delivery-slots-explained',
    excerpt: 'How capacity works, when slots open, and how to change a booked window.',
    body: 'Every delivery day has a fixed capacity per three-hour window. Slots open three days ahead at midnight local time.\n\nYou can move or cancel a slot up to two hours before the window starts from Account → Orders.\n\nPeak slots (evenings and weekends) fill first — morning windows usually have the most availability.',
    category: 'guides',
    tags: ['delivery', 'slots']
  },
  {
    title: 'Do you deliver to my area?',
    slug: 'faq-delivery-areas',
    excerpt: 'Same-day delivery covers the metro area; next-day covers surrounding regions.',
    body: 'Same-day delivery covers the metro area for orders placed before 2pm. Surrounding regions receive next-day delivery seven days a week. Enter your postal code at checkout to confirm eligibility.',
    category: 'faq',
    tags: ['delivery', 'faq']
  },
  {
    title: 'What is your returns policy?',
    slug: 'faq-returns-policy',
    excerpt: 'Fresh items are guaranteed; everything else has a 30-day return window.',
    body: 'If any fresh item arrives below standard, message support with a photo for an instant refund. Non-food items can be returned within 30 days in original condition via Account → Orders.',
    category: 'faq',
    tags: ['returns', 'faq']
  },
  {
    title: 'Which payment methods are accepted?',
    slug: 'faq-payment-methods',
    excerpt: 'Cards, cash on delivery, gift cards and loyalty points.',
    body: 'We accept all major cards, cash on delivery, store gift cards and loyalty point redemptions. Wholesale buyers on approved terms can pay by invoice.',
    category: 'faq',
    tags: ['payments', 'faq']
  }
]




