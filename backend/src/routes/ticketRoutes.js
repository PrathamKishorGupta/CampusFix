import { Router } from 'express';

export function ticketRoutes(controller, requireStaff) {
  const router = Router();
  router.post('/tickets', controller.create);
  router.get('/tickets/:reference', controller.get);
  router.get('/staff/tickets', requireStaff, controller.list);
  router.patch('/staff/tickets/:reference/status', requireStaff, controller.updateStatus);
  return router;
}
