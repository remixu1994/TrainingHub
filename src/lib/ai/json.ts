export function parseJsonOrMarkdown(text: string) {
  const trimmed = text.trim();
  try {
    return {
      json: JSON.parse(trimmed) as unknown,
      markdown: null,
    };
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return {
          json: JSON.parse(match[0]) as unknown,
          markdown: null,
        };
      } catch {
        // Fall through to markdown storage.
      }
    }
  }

  return {
    json: null,
    markdown: trimmed,
  };
}
