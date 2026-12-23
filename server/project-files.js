import { createHash, randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, mkdir, open, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const limit = 2 * 1024 * 1024;
const namePattern = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,80}\.(?:strudel\.js|json)$/u;
const etag = data => `"${createHash('sha256').update(data).digest('hex')}"`;

async function read(path) {
    const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
    try {
        const info = await handle.stat();
        if (!info.isFile() || info.size > limit) throw new Error('Expected a composition file under 2 MB.');
        const buffer = Buffer.alloc(limit + 1);
        let length = 0;
        while (length < buffer.length) {
            const { bytesRead } = await handle.read(buffer, length, buffer.length - length);
            if (!bytesRead) break;
            length += bytesRead;
        }
        if (length > limit) throw new Error('Expected a composition file under 2 MB.');
        return buffer.subarray(0, length);
    } finally { await handle.close(); }
}

export function projectFiles(directory, validate) {
    const locks = new Map();
    async function middleware(req, res, next) {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname !== '/api/compositions') return next();
        const reply = (status, data) => {
            res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
            res.end(JSON.stringify(data));
        };
        const host = req.headers.host ?? '';
        if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
            (req.headers.origin && req.headers.origin !== `http://${host}`)) {
            return reply(403, { error: 'Local same-origin access required.' });
        }
        try {
            await mkdir(directory, { recursive: true });
            if (!(await lstat(directory)).isDirectory()) throw new Error('The composition store must be a directory.');
            const name = url.searchParams.get('name');
            if (!name && req.method === 'GET') {
                const files = await readdir(directory, { withFileTypes: true });
                const valid = [];
                for (const file of files) {
                    if (!file.isFile() || !namePattern.test(file.name)) continue;
                    try {
                        const source = await read(join(directory, file.name));
                        validate(file.name, source.toString('utf8'));
                        valid.push(file.name);
                    } catch { /* Invalid and unreadable files cannot be opened. */ }
                }
                return reply(200, valid.sort());
            }
            if (!name || !namePattern.test(name)) return reply(400, { error: 'Use a simple composition filename ending in .strudel.js or .json.' });
            const path = join(directory, name);
            if (req.method === 'GET') {
                const data = await read(path);
                return reply(200, { source: data.toString('utf8'), revision: etag(data) });
            }
            if (req.method !== 'PUT') return reply(405, { error: 'Use GET or PUT.' });
            if (req.headers['content-type'] !== 'text/plain' || req.headers.origin !== `http://${host}`) {
                return reply(403, { error: 'A same-origin plain text save is required.' });
            }
            const expected = req.headers['if-match'];
            const create = req.headers['if-none-match'] === '*';
            if (!expected && !create) return reply(428, { error: 'A save revision is required.' });
            const chunks = [];
            let size = 0;
            for await (const chunk of req) {
                size += chunk.length;
                if (size > limit) return reply(413, { error: 'Composition exceeds 2 MB.' });
                chunks.push(chunk);
            }
            const data = Buffer.concat(chunks);
            validate(name, data.toString('utf8'));
            const previous = locks.get(name);
            const save = async () => {
                const current = await read(path).catch(error => { if (error.code !== 'ENOENT') throw error; });
                if (create ? current : !current || expected !== etag(current)) {
                    return reply(409, { error: 'This filename already exists or changed on disk. Save a copy or reopen it.' });
                }
                const temporary = join(directory, `.save-${randomUUID()}.tmp`);
                try {
                    await writeFile(temporary, data, { flag: 'wx' });
                    await rename(temporary, path);
                    reply(200, { revision: etag(data) });
                } finally { await unlink(temporary).catch(() => {}); }
            };
            const pending = (previous ?? Promise.resolve()).catch(() => {}).then(save);
            locks.set(name, pending);
            try { await pending; } finally { if (locks.get(name) === pending) locks.delete(name); }
        } catch (error) {
            reply(error.code === 'ENOENT' ? 404 : 400, { error: error.code === 'ENOENT' ? 'Composition file not found.' : error.message });
        }
    }
    return {
        name: 'superstrudel-files',
        configureServer(server) { server.middlewares.use(middleware); },
        configurePreviewServer(server) { server.middlewares.use(middleware); },
    };
}
