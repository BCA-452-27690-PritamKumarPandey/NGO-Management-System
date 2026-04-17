import app from '../index.js';

export default async function handler(req, res) {
    // Express app is a request handler; call it directly
    return app(req, res);
}
