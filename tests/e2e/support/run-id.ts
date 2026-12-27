export const runId = Math.random().toString( 36 ).slice( 2, 8 );

export const EMAIL_PREFIX = 'e2e-';

export function uniqueEmail( label: string ): string {
	return `${ EMAIL_PREFIX }${ runId }-${ label }@example.test`;
}

export function uniqueName( label: string ): string {
	return `${ EMAIL_PREFIX }${ runId } ${ label }`;
}
