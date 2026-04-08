import fs from 'fs';
import path from 'path';

export function loadJsonFile<T>(relativeFilePath: string): T {
    const absolutePath = path.resolve(__dirname, '..', relativeFilePath);
    const raw = fs.readFileSync(absolutePath, 'utf-8');
    return JSON.parse(raw) as T;
}
