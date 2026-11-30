import { Router } from 'express';
import { itemController } from '../controllers/items.js';

export function itemRoutes(store) {
  const routes = Router();
  const items = itemController(store);
  routes.route('/').get(items.list).post(items.create);
  routes.route('/:id').get(items.get).put(items.update).delete(items.remove);
  return routes;
}
