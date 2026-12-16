export const nextStatus = { Open: 'In Progress', 'In Progress': 'Resolved' };

function publicTicket(document) {
  if (!document) return null;
  const { _id, ...ticket } = document;
  return ticket;
}

export function createTicketModel(collection) {
  return {
    async initialize() {
      await collection.createIndex({ reference: 1 }, { unique: true });
      await collection.createIndex({ createdAt: -1 });
    },
    async create(ticket) {
      await collection.insertOne({ ...ticket });
      return ticket;
    },
    async find(reference) {
      return publicTicket(await collection.findOne({ reference }));
    },
    async list() {
      const records = await collection.find().sort({ createdAt: -1, _id: -1 }).limit(100).toArray();
      return records.map(publicTicket);
    },
    async advance(reference, expectedStatus, at) {
      const status = nextStatus[expectedStatus];
      return publicTicket(await collection.findOneAndUpdate(
        { reference, status: expectedStatus },
        { $set: { status }, $push: { history: { status, at } } },
        { returnDocument: 'after' },
      ));
    },
  };
}
