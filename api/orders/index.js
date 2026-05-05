import dbConnect from '../../lib/db.js';
import Order from '../../lib/models/Order.js';
import { getAuthUser } from '../../lib/auth.js';

export default async function handler(req, res) {
  await dbConnect();

  if (req.method === 'GET') {
    try {
      const auth = getAuthUser(req);
      if (!auth) {
        return res.status(401).json({ message: 'Unauthorized' });
      }

      const orders = await Order.find({ 
        $or: [{ requesterId: auth.id }, { donorId: auth.id }] 
      }).sort({ createdAt: -1 });
      
      res.status(200).json(orders);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Internal server error' });
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' });
  }
}
