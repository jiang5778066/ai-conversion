export function parsePdfPageSelection(selection: string | undefined, maxPages: number): number[] {
  if (!Number.isInteger(maxPages) || maxPages <= 0) {
    throw new Error("The PDF does not contain any pages.");
  }

  const trimmedSelection = selection?.trim();

  if (!trimmedSelection) {
    return Array.from({ length: maxPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>();
  const segments = trimmedSelection.split(",");

  for (const rawSegment of segments) {
    const segment = rawSegment.trim();

    if (!segment) {
      continue;
    }

    const rangeMatch = segment.match(/^(\d+)\s*-\s*(\d+)$/);

    if (rangeMatch) {
      const start = Number.parseInt(rangeMatch[1] ?? "", 10);
      const end = Number.parseInt(rangeMatch[2] ?? "", 10);

      if (start > end) {
        throw new Error(`Invalid page range "${segment}". Use ascending ranges such as 2-4.`);
      }

      for (let page = start; page <= end; page += 1) {
        validatePdfPage(page, maxPages, segment);
        pages.add(page);
      }

      continue;
    }

    const page = Number.parseInt(segment, 10);

    if (!Number.isInteger(page)) {
      throw new Error(`Invalid page selection "${segment}".`);
    }

    validatePdfPage(page, maxPages, segment);
    pages.add(page);
  }

  return Array.from(pages).sort((left, right) => left - right);
}

function validatePdfPage(page: number, maxPages: number, token: string) {
  if (page < 1 || page > maxPages) {
    throw new Error(`Page "${token}" is outside the PDF page range 1-${maxPages}.`);
  }
}
