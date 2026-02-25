import express from 'express';
import * as homeController from '../controllers/homeController';

const router = express.Router();

router.get('/', homeController.getHome);

export default router;
