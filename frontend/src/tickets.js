export const categories = ['Water', 'Electrical', 'Internet', 'Cleaning', 'Other'];
export const statuses = ['Open', 'In Progress', 'Resolved'];
export const nextStatus = { Open: 'In Progress', 'In Progress': 'Resolved' };

export function validate({ title, location, category, description }) {
  if (title.trim().length < 5 || title.trim().length > 80) return 'Enter a title between 5 and 80 characters.';
  if (location.trim().length < 3 || location.trim().length > 80) return 'Enter a location between 3 and 80 characters.';
  if (!categories.includes(category)) return 'Select a valid category.';
  if (description.trim().length < 10 || description.trim().length > 500) return 'Enter a description between 10 and 500 characters.';
  return '';
}

