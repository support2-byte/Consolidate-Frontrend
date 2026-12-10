export const toggleId = (prev, id) =>
  prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];

export const togglePageIds = (prev, idsOnPage, selectedIds) => {
  const allSelected = idsOnPage.every((id) => selectedIds.includes(id));
  return allSelected
    ? prev.filter((id) => !idsOnPage.includes(id))
    : [...new Set([...prev, ...idsOnPage])];
};
