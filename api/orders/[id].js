import dbConnect from '../../lib/db.js';
import Order from '../../lib/models/Order.js';
import Request from '../../lib/models/Request.js';
import { getAuthUser } from '../../lib/auth.js';

export default async function handler(req, res) {
  await dbConnect();
  const id = req.query.id || req.params.id;

  if (req.method === 'PUT') {
    try {
      const auth = getAuthUser(req);
      if (!auth) return res.status(401).json({ message: 'Unauthorized' });

      const { orderStatus, paymentStatus } = req.body;
      const order = await Order.findById(id);

      if (!order) return res.status(404).json({ message: 'Order not found' });

      // Validate ownership (requester or donor)
      if (order.requesterId.toString() !== auth.id && order.donorId.toString() !== auth.id) {
        return res.status(403).json({ message: 'Forbidden' });
      }

      if (orderStatus) order.orderStatus = orderStatus;
      if (paymentStatus) order.paymentStatus = paymentStatus;

      await order.save();
      
      if (orderStatus === 'completed' && order.requestId) {
         // Also close the request if the order is completed.
         await Request.findByIdAndUpdate(order.requestId, { status: 'completed' });
      }

      res.status(200).json(order);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: 'Internal server error' });
    }
  } else {
    res.status(405).json({ message: 'Method not allowed' });
  }
}
