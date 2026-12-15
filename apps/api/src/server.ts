import { app } from "./app.js";

const server = app.listen({ port: 3000 }).then(() => console.log('App on the air'));

export default server;

