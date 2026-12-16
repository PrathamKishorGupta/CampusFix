import { randomBytes } from 'node:crypto';
import { nextStatus } from '../models/ticketModel.js';

const categories = new Set(['Water', 'Electrical', 'Internet', 'Cleaning', 'Other']);
const text = (value) => typeof value === 'string' ? value.trim() : '';
const within = (value, min, max) => value.length >= min && value.length <= max;

function parseTicket(body) {
  const ticket = {
    title: text(body?.title),
    location: text(body?.location),
    category: text(body?.category),
    description: text(body?.description),
  };
  if (!within(ticket.title, 5, 80)) return { error: 'Enter a title between 5 and 80 characters.' };
  if (!within(ticket.location, 3, 80)) return { error: 'Enter a location between 3 and 80 characters.' };
  if (!categories.has(ticket.category)) return { error: 'Select a valid category.' };
  if (!within(ticket.description, 10, 500)) return { error: 'Enter a description between 10 and 500 characters.' };
  return { ticket };
}

const referenceFrom = (req) => text(req.params.reference).toUpperCase();
const validReference = (reference) => /^CF-[0-9A-F]{24}$/.test(reference);
const notFound = (res) => res.status(404).json({ message: 'Ticket not found. Check the reference and try again.' });

export function createTicketController(model) {
  return {
    async create(req, res) {
      const { ticket, error } = parseTicket(req.body);
      if (error) return res.status(400).json({ message: error });

      const createdAt = new Date().toISOString();
      const record = {
        ...ticket, reference: 'CF-' + randomBytes(12).toString('hex').toUpperCase(),
        createdAt, status: 'Open', history: [{ status: 'Open', at: createdAt }],
      };
      return res.status(201).json(await model.create(record));
    },
    async get(req, res) {
      const reference = referenceFrom(req);
      if (!validReference(reference)) return notFound(res);
      const ticket = await model.find(reference);
      return ticket ? res.json(ticket) : notFound(res);
    },
    async list(_req, res) {
      return res.json(await model.list());
    },
    async updateStatus(req, res) {
      const reference = referenceFrom(req);
      if (!validReference(reference)) return notFound(res);
      const expectedStatus = req.body?.expectedStatus;
      if (typeof expectedStatus !== 'string' || !Object.hasOwn(nextStatus, expectedStatus)) {
        return res.status(400).json({ message: 'Only Open or In Progress tickets can be advanced.' });
      }
      const updated = await model.advance(reference, expectedStatus, new Date().toISOString());
      if (updated) return res.json(updated);
      if (!(await model.find(reference))) return notFound(res);
      return res.status(409).json({ message: 'Ticket status changed. Reload the queue and try again.' });
    },
  };
}
