import dbConnect from '../../lib/db.js';
import Request from '../../lib/models/Request.js';
import FoodItem from '../../lib/models/FoodItem.js';
import Order from '../../lib/models/Order.js';
import { getAuthUser } from '../../lib/auth.js';

export default async function handler(req, res) {
  await dbConnect();
  const id = req.query.id || req.params.id;

  if (req.method === 'PUT') {
    try {
      const auth = getAuthUser(req);
      if (!auth) return res.status(401).json({ message: 'Unauthorized' });

      const { status, pickupDetails } = req.body;
      const request = await Request.findById(id).populate('foodId');

      if (!request) return res.status(404).json({ message: 'Request not found' });

      // Logic: 
      // 1. Only donor can approve/reject
      // 2. Only requester can mark as 'completed'
      
      const isDonor = request.foodId && request.foodId.donorId.toString() === auth.id;
      const isRequester = request.requesterId.toString() === auth.id;

      if (status === 'approved' || status === 'rejected') {
        if (!isDonor) return res.status(403).json({ message: 'Only donor can approve/reject' });
        
        request.status = status;
        if (status === 'approved' && pickupDetails) {
          request.pickupDetails = pickupDetails;
          // If approved, mark food as claimed
          await FoodItem.findByIdAndUpdate(request.foodId._id, { status: 'claimed' });
          
          // Also create an Order to track the status in the orders tab
          await Order.create({
            requestId: request._id,
            requesterId: request.requesterId,
            donorId: request.foodId.donorId,
            amount: request.foodId.price || 0,
            paymentStatus: (request.foodId.price || 0) > 0 ? 'pending' : 'none',
            orderStatus: 'accepted'
          });
        } else if (status === 'rejected') {
          // If rejected, mark food back as available
          await FoodItem.findByIdAndUpdate(request.foodId._id, { status: 'available' });
        }
      } else if (status === 'completed') {
        if (!isRequester) return res.status(403).json({ message: 'Only requester can mark as completed' });
        request.status = 'completed';
        if (request.foodId) {
          await FoodItem.findByIdAndUpdate(request.foodId._id, { status: 'completed' });
        }
        await Order.findOneAndUpdate({ requestId: request._id }, { orderStatus: 'completed' });
      }

      await request.save();
      
      // Real-time notification
      if (req.io) {
        req.io.emit('request-updated', { 
          id: request._id, 
          status: request.status,
          requesterId: request.requesterId,
          donorId: request.foodId?.donorId
        });
      }

      res.status(200).json(request);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Internal server error' });
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' });
  }
}
