import { createHash, timingSafeEqual } from "node:crypto";

const hash = (value) => createHash("sha256").update(value).digest();

export function requireStaff(staffKey) {
  const expected = hash(staffKey);
  return (req, res, next) => {
    const header = req.get("authorization") ?? "";
    const candidate = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!candidate || !timingSafeEqual(hash(candidate), expected)) {
      return res.status(401).json({ message: "Enter a valid staff key." });
    }
    next();
  };
}
