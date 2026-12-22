import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import Edit, { type BlockAttributes } from './edit';
import './editor.css';

registerBlockType< BlockAttributes >( metadata.name, { edit: Edit, save: () => null } );
