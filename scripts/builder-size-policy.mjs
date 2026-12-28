export const fullInitialLimit = 79_300;
export const settingsLimit = 12_700;
export const settingsRetryLimit = 12_700;
export const bulkEditorLimit = 4_850;

export function exceedsLimit(actual, limit) {
  return actual > limit;
}
