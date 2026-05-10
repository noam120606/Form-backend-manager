import { Router } from 'express';
import submitRoute from './submit';

const router : Router = Router();

router.use('/submit', submitRoute);

export default router;