function parseImageMetadata(value) {
  const rawValue = String(value || "");
  const parts = rawValue.split("|").map((part) => part.trim());
  const originalAlt = parts.shift() || "";

  let width = null;
  const possibleWidth = parts[parts.length - 1];
  const widthMatch = possibleWidth && possibleWidth.match(/^(\d+)(?:px)?$/i);
  if (widthMatch) {
    const parsedWidth = Number(widthMatch[1]);
    width = parsedWidth > 0 ? parsedWidth : null;
    parts.pop();
  }

  const caption = parts.filter(Boolean).join(" | ").trim();

  return {
    alt: caption || originalAlt,
    caption,
    width,
  };
}

module.exports = { parseImageMetadata };
