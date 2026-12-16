import { connectDatabase } from './config/database.js';
import { createTicketModel } from './models/ticketModel.js';
import { createApp } from './app.js';

const { MONGO_URI, MONGO_DB = 'campusfix', STAFF_KEY, PORT = '3002', HOST = '127.0.0.1', FRONTEND_ORIGIN } = process.env;
if (!MONGO_URI || !STAFF_KEY || STAFF_KEY.length < 16 || STAFF_KEY === 'replace-with-a-long-random-key') {
  console.error('Set MONGO_URI and a random STAFF_KEY (at least 16 characters) in .env.');
  process.exit(1);
}

let connection;
try {
  connection = await connectDatabase(MONGO_URI, MONGO_DB);
  const { db, client } = connection;
  const model = createTicketModel(db.collection('tickets'));
  await model.initialize();
  const app = createApp({ model, staffKey: STAFF_KEY, checkDatabase: () => db.command({ ping: 1 }), frontendOrigin: FRONTEND_ORIGIN });
  const server = app.listen(Number(PORT), HOST, () => console.log('CampusFix API: http://' + HOST + ':' + PORT));
  server.on('error', async (error) => {
    console.error('Could not listen on port ' + PORT + ': ' + (error.code ?? error.name));
    await client.close();
    process.exitCode = 1;
  });
  const stop = () => server.close(async () => { await client.close(); });
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('Could not start CampusFix (' + error.name + '). Check MONGO_URI, database-user permissions and network access.');
  await connection?.client.close();
  process.exitCode = 1;
}
