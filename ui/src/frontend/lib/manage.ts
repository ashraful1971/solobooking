export function manageTokenFromSearch( search: string ): string {
	const token = new URLSearchParams( search ).get( 'sb_manage' ) ?? '';
	return /^[A-Za-z0-9_-]+$/.test( token ) ? token : '';
}

export function bookAgainUrl( href: string ): string {
	const url = new URL( href );
	url.searchParams.delete( 'sb_manage' );
	return url.toString();
}
