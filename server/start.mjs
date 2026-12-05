import { createCatalogServer } from './index.mjs';

const host = process.env.HOST ?? '127.0.0.1';
const port = Number(process.env.PORT ?? 8780);
createCatalogServer().listen(port, host, () => {
  console.log(`Tienda4U disponible en http://${host}:${port}/`);
});
