// Seeds the database with demo food items that include lat/lng for Bangalore
import dbConnect from '../lib/db.js';
import FoodItem from '../lib/models/FoodItem.js';
import User from '../lib/models/User.js';
import Request from '../lib/models/Request.js';
import Offer from '../lib/models/Offer.js';
import Order from '../lib/models/Order.js';
import bcrypt from 'bcryptjs';

const FOOD_TITLES = [
  'Fresh Organic Vegetables Pack', 'Home-cooked Biryani', 'Bakery Bread & Pastries', 
  'Mixed Fruit Basket', 'Restaurant Leftover Meals', 'Dairy Products Bundle', 
  'Party Food Surplus', 'Canned Goods & Non-perishables', 'Freshly Brewed Coffee',
  'Fruit Smoothies', 'Organic Honey Jar', 'Homemade Muffins', 'Vegetable Soup',
  'Pasta Salad Bowl', 'Cheese Platter', 'Artisan Sourdough', 'Roasted Nuts Mix',
  'Green Tea Pack', 'Dark Chocolate Bars', 'Fresh Orange Juice'
];

const CATEGORIES = ['vegetables', 'cooked', 'bakery', 'fruits', 'dairy', 'snacks', 'grocery'];
const IMAGES = [
  'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400&q=80',
  'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80',
  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80',
  'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=400&q=80',
  'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80',
  'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400&q=80',
  'https://images.unsplash.com/photo-1555244162-803834f70033?w=400&q=80',
  'https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?w=400&q=80'
];

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ message: 'Method not allowed' });
  
  await dbConnect();

  try {
    // Clear all existing data for a fresh start
    await FoodItem.deleteMany({});
    await Request.deleteMany({});
    await Offer.deleteMany({});
    await Order.deleteMany({});
    
    // Create Donor
    let donor = await User.findOne({ email: 'donor@foodshare.com' });
    if (!donor) {
      const hashed = await bcrypt.hash('password123', 12);
      donor = await User.create({
        name: 'John Donor',
        email: 'donor@foodshare.com',
        password: hashed,
        role: 'donor',
        avatar: 'JD',
        location: 'Indiranagar, Bangalore',
        phone: '+91 90000 11111',
        donationsCount: 20
      });
    } else {
      // Ensure role is donor
      donor.role = 'donor';
      await donor.save();
    }

    // Create Requester for demo
    let requester = await User.findOne({ email: 'user@foodshare.com' });
    if (!requester) {
      const hashed = await bcrypt.hash('password123', 12);
      requester = await User.create({
        name: 'Alice Requester',
        email: 'user@foodshare.com',
        password: hashed,
        role: 'requester',
        avatar: 'AR',
        location: 'Koramangala, Bangalore',
        phone: '+91 90000 22222',
        requestsCount: 5
      });
    }

    const items = [];
    const now = Date.now();

    for (let i = 0; i < 20; i++) {
      const title = FOOD_TITLES[i % FOOD_TITLES.length];
      const category = CATEGORIES[i % CATEGORIES.length];
      const image = IMAGES[i % IMAGES.length];
      
      items.push({
        title: `${title} #${i + 1}`,
        description: `This is a fresh donation of ${title.toLowerCase()}. Hygienically packed and ready for pickup.`,
        category,
        quantity: `${Math.floor(Math.random() * 5) + 1} kg/units`,
        expiryDate: new Date(now + (Math.random() * 72 + 12) * 60 * 60 * 1000),
        location: 'Indiranagar, Bangalore',
        lat: 12.9784 + (Math.random() - 0.5) * 0.01,
        lng: 77.6408 + (Math.random() - 0.5) * 0.01,
        donorId: donor._id,
        donorName: donor.name,
        donorAvatar: donor.avatar,
        status: 'available',
        image,
        price: i % 5 === 0 ? 50 : 0, // Every 5th item is paid
        servings: Math.floor(Math.random() * 10) + 2,
        isVeg: true,
        postedAt: new Date(now - Math.random() * 24 * 60 * 60 * 1000)
      });
    }

    const created = await FoodItem.insertMany(items);
    
    res.status(200).json({ 
      message: `Seeded ${created.length} items and reset database.`,
      donor: { email: 'donor@foodshare.com', password: 'password123' },
      user: { email: 'user@foodshare.com', password: 'password123' }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
}
