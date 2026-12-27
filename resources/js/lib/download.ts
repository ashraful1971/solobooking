/**
 * Save a CSV built by the server as a file download.
 * @param filename
 * @param csv
 */
export function downloadCsv( filename: string, csv: string ) {
	const url = URL.createObjectURL( new Blob( [ csv ], { type: 'text/csv;charset=utf-8' } ) );
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = filename;
	link.click();
	setTimeout( () => URL.revokeObjectURL( url ), 0 );
}
