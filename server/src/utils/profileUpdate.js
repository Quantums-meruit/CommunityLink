const editableFields = ["name", "bio", "location"];

export function buildProfileUpdate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, message: "A profile update object is required." };
  }

  const update = {};

  for (const field of editableFields) {
    if (!Object.hasOwn(body, field)) continue;

    const value = body[field];

    if (field === "name") {
      if (typeof value !== "string" || !value.trim() || value.trim().length > 80) {
        return { ok: false, message: "Name must be between 1 and 80 characters." };
      }

      update.name = value.trim();
      continue;
    }

    if (field === "bio") {
      if (typeof value !== "string" || value.length > 500) {
        return { ok: false, message: "Bio must be a string of at most 500 characters." };
      }

      update.bio = value;
      continue;
    }

    if (typeof value !== "string") {
      return { ok: false, message: "Location must be a string." };
    }

    update.location = value;
  }

  if (!Object.keys(update).length) {
    return { ok: false, message: "At least one valid profile field is required." };
  }

  return { ok: true, update };
}
