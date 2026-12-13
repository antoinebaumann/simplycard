// Petit serveur MQTT local (websocket) pour tester les tables en ligne sans internet : node tests/broker.js 8899
const aedes = require('aedes')();
const http = require('http');
const ws = require('websocket-stream');
const port = +(process.argv[2] || 8899);
const server = http.createServer();
ws.createServer({ server }, aedes.handle);
server.listen(port, () => console.log('broker ws://127.0.0.1:' + port));
