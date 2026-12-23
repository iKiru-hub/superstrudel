import { fileURLToPath } from 'node:url';
import { parseProject, parseProjectJson } from './src/composition.ts';
import { projectFiles } from './server/project-files.js';

export default {
    server: { host: '127.0.0.1', port: 5175 },
    preview: { host: '127.0.0.1' },
    plugins: [projectFiles(fileURLToPath(new URL('./store', import.meta.url)), (name, source) =>
        name.endsWith('.json') ? parseProjectJson(source) : parseProject(source))],
};
