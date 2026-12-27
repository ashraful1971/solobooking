/**
 * The page to step back to when a change emptied the current one, else null.
 * @param page
 * @param count   rows on the current page
 * @param total
 * @param perPage
 */
export const clampedPage = (
	page: number,
	count: number,
	total: number,
	perPage: number,
): number | null =>
	count === 0 && total > 0 && perPage > 0 && page > 1
		? Math.min( page - 1, Math.ceil( total / perPage ) )
		: null;
