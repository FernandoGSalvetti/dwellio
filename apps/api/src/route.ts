import type { FastifyInstance } from "fastify"

export const baseRoutes = async (app: FastifyInstance) => {
    app.get('/health', (req, res,) => {
        res.send({ status: 'ok' })
    });
    app.post('/health', (req, res) => {
        res.send({ status: 'refresh' })
    })
}
