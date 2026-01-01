/**
 * Slug generation utility
 * Converts strings to URL-friendly slugs
 */
const generateSlug = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/[^\w\-]+/g, '') // Remove non-word chars
    .replace(/\-\-+/g, '-') // Replace multiple hyphens with single
    .replace(/^-+/, '') // Remove leading hyphens
    .replace(/-+$/, ''); // Remove trailing hyphens
};

/**
 * Generate unique slug by appending number if needed
 * @param {String} baseSlug - Base slug
 * @param {Model} Model - Mongoose model to check uniqueness
 * @param {String} excludeId - ID to exclude from check (for updates)
 * @returns {String} Unique slug
 */
const generateUniqueSlug = async (baseSlug, Model, excludeId = null) => {
  let slug = baseSlug;
  let counter = 1;
  let isUnique = false;

  while (!isUnique) {
    const query = { slug };
    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existing = await Model.findOne(query);
    if (!existing) {
      isUnique = true;
    } else {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }
  }

  return slug;
};

module.exports = {
  generateSlug,
  generateUniqueSlug,
};

