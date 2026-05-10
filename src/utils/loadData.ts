import path from 'path';
import fs from 'fs';
import { isCompiled } from './utils';

export function loadData(actualPath: string | undefined): any {

    actualPath = actualPath || path.resolve(__dirname, isCompiled() ? '.' : '..', 'data');

    const files = fs.readdirSync(actualPath);

    const data: any = {};

    for (const file of files) {

        const filePath = path.join(actualPath, file);

        if (fs.statSync(filePath).isDirectory()) {
            data[file] = loadData(filePath);

        } else if (file.endsWith('.json')) {
            const fileData = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
            data[file] = fileData;
        } else if (file.endsWith('.html')) {
            const fileData = fs.readFileSync(filePath, 'utf-8');
            data[file] = fileData;
        }
    }

    return data;
}

export default loadData;