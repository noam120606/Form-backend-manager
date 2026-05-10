import 'dotenv/config';
import express, { Application, Request, Response } from 'express';
import path from 'path';
import cors from 'cors';

import log from './utils/logger';
import loadData from './utils/loadData';
import config from './config';

const app : Application = express();
app.use(cors(config.cors));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', process.env.TRUST_PROXY === 'true');
app.set('data', loadData(undefined)); // Load data on startup and store it in app locals

import logMiddleware from './middlewares/log';
import apiRoutes from './api';

app.use(logMiddleware());
app.use('/api', apiRoutes);

app.use(express.static(path.join(__dirname, '../frontend')));

app.get(/.*/, (req: Request, res: Response) => { // Catchall unknown routes
    res.status(404).json({ ok: false, error: 'Not found' });
});

app.listen(config.port, () => {
    log({
        level: 'info',
        message: `Webserver is running on port ${config.port}`
    });
});