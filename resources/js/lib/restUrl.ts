// With plain permalinks the REST root is "…/?rest_route=/", so a query string
// must be joined with "&" or WordPress reads it as part of the route.
export function restUrl( root: string, path: string ): string {
	const [ route, query ] = path.split( '?' );
	const url = `${ root }solo-booking/v1/${ route }`;
	if ( ! query ) {
		return url;
	}
	return url + ( url.includes( '?' ) ? '&' : '?' ) + query;
}
