/**
 * The ShipSEO screen. Plain JavaScript, no build step: this file is the source.
 * All text from the site goes in as text, never as HTML.
 */
( function () {
	'use strict';

	const { __, _n, sprintf } = wp.i18n;
	const root = document.getElementById( 'shipseo-app' );
	const setup = window.shipseo;
	let report = setup.report;
	let message = null;
	// Which problems are open, so a refresh after a fix does not close what the owner is working on.
	const open = new Set();
	// Text typed but not saved yet, by field id. Saving one fix redraws the screen and must not lose the others.
	const drafts = new Map();
	root.addEventListener( 'input', ( e ) => e.target.id && drafts.set( e.target.id, e.target.value ) );

	const LEVELS = {
		critical: __( 'Fix now', 'shipseo' ),
		high: __( 'Important', 'shipseo' ),
		medium: __( 'Worth fixing', 'shipseo' ),
		low: __( 'Nice to have', 'shipseo' ),
	};

	/** Make an element. Attributes starting with "on" are event handlers. */
	function el( tag, attrs, ...children ) {
		const node = document.createElement( tag );
		Object.entries( attrs || {} ).forEach( ( [ key, value ] ) => {
			if ( key.startsWith( 'on' ) ) {
				node.addEventListener( key.slice( 2 ), value );
			} else if ( value === true ) {
				node.setAttribute( key, '' );
			} else if ( value !== false && value !== null && value !== undefined ) {
				node.setAttribute( key, value );
			}
		} );
		node.append( ...children.flat().filter( ( c ) => c !== null && c !== undefined && c !== '' ) );
		return node;
	}

	function call( path, data ) {
		return wp.apiFetch( { path: '/shipseo/v1' + path, method: 'POST', data: data || {} } );
	}

	function errorText( error ) {
		return ( error && error.message ) || __( 'Something went wrong. Please try again.', 'shipseo' );
	}

	/** A link that opens in a new tab, and says so to screen readers. */
	function outside( href, text ) {
		return el( 'a', { href, target: '_blank', rel: 'noopener' }, text, el( 'span', { class: 'screen-reader-text' }, ' ' + __( '(opens in a new tab)', 'shipseo' ) ) );
	}

	/** Show a message at the top and read it out. */
	function say( type, text ) {
		message = { type, text };
		wp.a11y.speak( text, type === 'error' ? 'assertive' : 'polite' );
	}

	async function check( keepMessage ) {
		if ( ! keepMessage ) {
			message = null;
		}
		const bar = el( 'progress', { max: 100, value: 2, 'aria-label': __( 'Progress', 'shipseo' ) } );
		const status = el( 'p', {}, __( 'Opening your home page...', 'shipseo' ) );
		root.replaceChildren( ...notice(), el( 'div', { class: 'shipseo-card shipseo-running' }, el( 'h2', {}, __( 'Checking your site', 'shipseo' ) ), bar, status, el( 'p', { class: 'shipseo-quiet' }, __( 'Keep this page open until it finishes.', 'shipseo' ) ) ) );
		try {
			let state = await call( '/start' );
			let misses = 0;
			while ( ! state.report ) {
				bar.value = state.links ? 95 : Math.max( 2, ( state.done / state.total ) * 90 );
				status.textContent = state.links
					? __( 'Checking the links between your pages...', 'shipseo' )
					: /* translators: 1: pages done, 2: pages in total. */
					  sprintf( __( 'Checked %1$d of %2$d pages', 'shipseo' ), state.done, state.total );
				try {
					state = await call( '/step' );
					misses = 0;
				} catch ( error ) {
					// One slow page can time out on cheap hosting. The work so far is saved, so try again a few times.
					if ( ++misses >= 3 ) {
						throw error;
					}
				}
			}
			report = state.report;
			open.clear();
			if ( ! keepMessage ) {
				drafts.clear();
			}
			if ( report.groups[ 0 ] ) {
				open.add( report.groups[ 0 ].id );
			}
			wp.a11y.speak( heading() );
		} catch ( error ) {
			say( 'error', errorText( error ) );
		}
		draw();
	}

	/** Open the changed pages again. A second request, because other plugins finish their part as the first one ends. */
	function verify( { type, post, pages }, id ) {
		return call( '/verify', { type, post, pages, check: id } );
	}

	/** Send a fix and show what the page says afterwards. */
	async function fix( button, group, data ) {
		const box = button.closest( 'form' ) || button.parentNode;
		const label = button.textContent;
		box.querySelectorAll( '.shipseo-problem' ).forEach( ( p ) => p.remove() );
		button.disabled = true;
		button.textContent = __( 'Fixing, then checking the page...', 'shipseo' );
		try {
			const change = await call( '/fix', data );
			box.querySelectorAll( '[id]' ).forEach( ( field ) => drafts.delete( field.id ) );
			const result = await verify( change, group.id );
			report = result.report;
			if ( result.fixed ) {
				say( 'success', __( 'Fixed. ShipSEO opened the page again and the problem has gone.', 'shipseo' ) );
			} else {
				say( 'warning', __( 'Saved, but the page still shows the old version. If you use a caching plugin, clear its cache and check again. If your theme or another plugin sets this, it may need changing there.', 'shipseo' ) );
			}
			if ( change.rescan ) {
				await check( true );
			} else {
				draw();
			}
			focusMessage();
		} catch ( error ) {
			button.disabled = false;
			button.textContent = label;
			box.append( el( 'p', { class: 'shipseo-problem', role: 'alert' }, errorText( error ) ) );
		}
	}

	async function undo( button, id ) {
		button.disabled = true;
		try {
			const change = await call( '/undo', { id } );
			report = ( await verify( change, '' ) ).report;
			say( 'success', __( 'Undone. It is back to how it was.', 'shipseo' ) );
			if ( change.rescan ) {
				await check( true );
			}
		} catch ( error ) {
			say( 'error', errorText( error ) );
		}
		draw();
		focusMessage();
	}

	function focusMessage() {
		const box = root.querySelector( '.shipseo-message' );
		if ( box ) {
			box.focus( { preventScroll: true } );
			box.scrollIntoView( { block: 'nearest' } );
		}
	}

	function notice() {
		return message ? [ el( 'div', { class: `notice notice-${ message.type } inline shipseo-message`, tabindex: -1 }, el( 'p', {}, message.text ) ) ] : [];
	}

	function heading() {
		const n = report.groups.length;
		if ( ! n ) {
			return __( 'No problems found', 'shipseo' );
		}
		const urgent = report.groups.filter( ( g ) => g.severity === 'critical' || g.severity === 'high' ).length;
		if ( ! urgent ) {
			/* translators: %d: number of things. */
			return sprintf( _n( 'Nothing urgent. %d thing could be better', 'Nothing urgent. %d things could be better', n, 'shipseo' ), n );
		}
		/* translators: 1: number of things to improve, 2: how many are important. */
		return sprintf( _n( '%1$d thing to improve, %2$d of them important', '%1$d things to improve, %2$d of them important', n, 'shipseo' ), n, urgent );
	}

	/** A text box with a live character count. */
	function textFix( group, item ) {
		const { type, post, value } = item.fix;
		const long = type === 'description';
		const ideal = { title: [ 30, 60 ], description: [ 120, 155 ] }[ type ];
		const names = {
			title: __( 'New title', 'shipseo' ),
			description: __( 'New description', 'shipseo' ),
			alt: __( 'What is in this picture?', 'shipseo' ),
		};
		const id = `shipseo-${ type }-${ post }-${ group.id.replace( /\W/g, '-' ) }`;
		const input = long ? el( 'textarea', { id, rows: 3 } ) : el( 'input', { id, type: 'text', autocomplete: 'off' } );
		input.value = value || '';
		const count = el( 'span', { class: 'shipseo-count' } );
		const update = () => {
			const n = Array.from( input.value.trim() ).length;
			const good = n >= ideal[ 0 ] && n <= ideal[ 1 ];
			count.classList.toggle( 'is-good', good );
			count.textContent = good
				? /* translators: %d: number of characters. */
				  sprintf( __( '%d characters, a good length', 'shipseo' ), n )
				: /* translators: 1: number of characters, 2: lowest good number, 3: highest good number. */
				  sprintf( __( '%1$d characters, aim for %2$d to %3$d', 'shipseo' ), n, ideal[ 0 ], ideal[ 1 ] );
		};
		if ( ideal ) {
			input.addEventListener( 'input', update );
			update();
		}
		const button = el( 'button', { type: 'submit', class: 'button button-primary' }, __( 'Save', 'shipseo' ) );
		return el(
			'form',
			{
				class: 'shipseo-form',
				onsubmit: ( e ) => {
					e.preventDefault();
					fix( button, group, { type, post, value: input.value } );
				},
			},
			el( 'label', { for: id }, names[ type ] ),
			input,
			el( 'div', { class: 'shipseo-row' }, button, ideal ? count : null )
		);
	}

	function binFix( group, item ) {
		const button = el( 'button', { type: 'button', class: 'button', onclick: () => fix( button, group, { type: 'bin', post: item.fix.post } ) }, __( 'Move to the Bin', 'shipseo' ) );
		return el( 'div', { class: 'shipseo-form' }, button );
	}

	/** One tap fixes for the whole site. */
	function siteFix( group ) {
		const words = {
			visibility: [ __( 'Let Google show my site', 'shipseo' ), __( 'Only do this when your site is ready for visitors.', 'shipseo' ) ],
			social: [ __( 'Add sharing details to my pages', 'shipseo' ), __( 'Uses each page\'s title, text and first picture. Your logo is used when a page has no picture.', 'shipseo' ) ],
		}[ group.action ];
		const button = el( 'button', { type: 'button', class: 'button button-primary', onclick: () => fix( button, group, { type: group.action } ) }, words[ 0 ] );
		return el( 'div', { class: 'shipseo-form' }, button, el( 'p', { class: 'shipseo-quiet' }, words[ 1 ] ) );
	}

	function businessFix( group ) {
		const b = report.business;
		const fields = {};
		const field = ( key, label, attrs ) => {
			fields[ key ] = el( 'input', { type: 'text', id: 'shipseo-b-' + key, ...attrs } );
			fields[ key ].value = b[ key ] || '';
			return el( 'div', {}, el( 'label', { for: 'shipseo-b-' + key }, label ), fields[ key ] );
		};
		const type = el( 'select', { id: 'shipseo-b-type' }, Object.entries( setup.types ).map( ( [ value, name ] ) => el( 'option', { value, selected: value === b.type }, name ) ) );
		const hours = {};
		const rows = setup.days.map( ( [ day, name ] ) => {
			const saved = ( b.hours && b.hours[ day ] ) || {};
			/* translators: %s: day of the week. */
			const from = el( 'input', { type: 'time', id: `shipseo-b-${ day }-open`, value: saved.open || '', 'aria-label': sprintf( __( '%s, opens', 'shipseo' ), name ) } );
			/* translators: %s: day of the week. */
			const to = el( 'input', { type: 'time', id: `shipseo-b-${ day }-close`, value: saved.close || '', 'aria-label': sprintf( __( '%s, closes', 'shipseo' ), name ) } );
			hours[ day ] = [ from, to ];
			return el( 'div', { class: 'shipseo-day' }, el( 'span', {}, name ), from, el( 'span', { 'aria-hidden': 'true' }, __( 'to', 'shipseo' ) ), to );
		} );
		const button = el( 'button', { type: 'submit', class: 'button button-primary' }, __( 'Add these details', 'shipseo' ) );
		return el(
			'form',
			{
				class: 'shipseo-form',
				onsubmit: ( e ) => {
					e.preventDefault();
					const value = { type: type.value, hours: {} };
					Object.entries( fields ).forEach( ( [ key, input ] ) => ( value[ key ] = input.value ) );
					Object.entries( hours ).forEach( ( [ day, [ from, to ] ] ) => ( value.hours[ day ] = { open: from.value, close: to.value } ) );
					fix( button, group, { type: 'business', value } );
				},
			},
			el( 'p', { class: 'shipseo-quiet' }, __( 'Check these match your website and your Google Business Profile. Leave anything out that you would not want public, such as a home address.', 'shipseo' ) ),
			el(
				'div',
				{ class: 'shipseo-grid' },
				field( 'name', __( 'Business name', 'shipseo' ), { required: true } ),
				el( 'div', {}, el( 'label', { for: 'shipseo-b-type' }, __( 'Kind of business', 'shipseo' ) ), type ),
				field( 'phone', __( 'Phone', 'shipseo' ) ),
				field( 'street', __( 'Street address', 'shipseo' ) ),
				field( 'town', __( 'Town or city', 'shipseo' ) ),
				field( 'postcode', __( 'Postcode', 'shipseo' ) ),
				field( 'country', __( 'Country code, such as GB', 'shipseo' ), { maxlength: 2 } )
			),
			el( 'fieldset', {}, el( 'legend', {}, __( 'Opening hours (leave closed days empty)', 'shipseo' ) ), rows ),
			button
		);
	}

	function itemRow( group, item ) {
		let form = null;
		if ( item.fix ) {
			form = item.fix.type === 'bin' ? binFix( group, item ) : textFix( group, item );
		}
		const picture = item.image && /^https?:/i.test( item.image ) ? el( 'img', { src: item.image, alt: '', loading: 'lazy' } ) : null;
		return el(
			'li',
			{ class: picture ? 'has-picture' : null },
			picture,
			el(
				'div',
				{},
				item.label
					? el( 'div', { class: 'shipseo-page' }, el( 'strong', {}, item.label ), outside( item.url, __( 'View', 'shipseo' ) ), item.edit ? el( 'a', { href: item.edit }, __( 'Edit', 'shipseo' ) ) : null )
					: null,
				item.detail ? el( 'p', { class: 'shipseo-detail' }, item.detail ) : null,
				form
			)
		);
	}

	function groupCard( group ) {
		const hasFix = group.action || group.items.some( ( i ) => i.fix );
		const items = group.items.filter( ( i ) => i.label || i.detail );
		const steps = el( 'ol', {}, group.steps.map( ( s ) => el( 'li', {}, s ) ) );
		const card = el(
			'details',
			{ class: `shipseo-card shipseo-group is-${ group.severity }`, open: open.has( group.id ) },
			el(
				'summary',
				{},
				el( 'span', { class: 'shipseo-level' }, LEVELS[ group.severity ] ),
				el( 'span', { class: 'shipseo-title' }, group.title ),
				group.count > 1 ? el( 'span', { class: 'shipseo-number' }, String( group.count ) ) : null
			),
			el( 'p', {}, group.why ),
			group.action ? ( group.action === 'business' ? businessFix( group ) : siteFix( group ) ) : null,
			hasFix ? null : el( 'div', { class: 'shipseo-steps' }, el( 'h3', {}, __( 'How to fix it', 'shipseo' ) ), steps ),
			items.length && group.action !== 'business' && group.action !== 'social' ? el( 'ul', { class: 'shipseo-items' }, items.map( ( i ) => itemRow( group, i ) ) ) : null,
			/* translators: %d: number of pages not shown. */
			group.count > group.items.length ? el( 'p', { class: 'shipseo-quiet' }, sprintf( __( 'And %d more. Fix these, then check again to see the rest.', 'shipseo' ), group.count - group.items.length ) ) : null,
			hasFix ? el( 'details', { class: 'shipseo-manual' }, el( 'summary', {}, __( 'Rather do it yourself?', 'shipseo' ) ), steps ) : null
		);
		card.addEventListener( 'toggle', () => ( card.open ? open.add( group.id ) : open.delete( group.id ) ) );
		return card;
	}

	/** The list as plain text, for sending to a web designer. */
	function asText() {
		const lines = [ sprintf( /* translators: %s: website address. */ __( 'Things to fix on %s', 'shipseo' ), setup.site ), '' ];
		report.groups.forEach( ( g ) => {
			lines.push( `[ ] ${ LEVELS[ g.severity ] }: ${ g.title }`, `    ${ g.why }` );
			g.items.slice( 0, 10 ).forEach( ( i ) => {
				const line = [ i.url, i.detail ].filter( Boolean ).join( ' - ' );
				if ( line ) {
					lines.push( `    * ${ line }` );
				}
			} );
			lines.push( '' );
		} );
		return lines.join( '\n' );
	}

	function copyButton() {
		const button = el( 'button', { type: 'button', class: 'button' }, __( 'Copy the list to send to someone', 'shipseo' ) );
		button.addEventListener( 'click', async () => {
			const text = asText();
			try {
				await navigator.clipboard.writeText( text );
				button.textContent = __( 'Copied', 'shipseo' );
				wp.a11y.speak( __( 'Copied', 'shipseo' ) );
			} catch ( e ) {
				// Browsers refuse the clipboard on sites without https, so show the text to copy by hand.
				const area = el( 'textarea', { rows: 10, readonly: true, class: 'shipseo-copy', 'aria-label': __( 'Your list', 'shipseo' ) } );
				area.value = text;
				button.replaceWith( area );
				area.select();
			}
		} );
		return button;
	}

	function changes() {
		if ( ! report.changes.length ) {
			return null;
		}
		return el(
			'div',
			{ class: 'shipseo-card' },
			el( 'h2', {}, __( 'Changes you have made', 'shipseo' ) ),
			el(
				'ul',
				{ class: 'shipseo-changes' },
				report.changes.map( ( c ) => {
					const button = el( 'button', { type: 'button', class: 'button button-small', onclick: () => undo( button, c.id ) }, __( 'Undo', 'shipseo' ), el( 'span', { class: 'screen-reader-text' }, ': ' + c.label ) );
					return el( 'li', {}, el( 'span', {}, c.label, el( 'span', { class: 'shipseo-quiet' }, ' ' + c.when ) ), c.undone ? el( 'span', { class: 'shipseo-quiet' }, __( 'Undone', 'shipseo' ) ) : button );
				} )
			)
		);
	}

	function footer() {
		return el(
			'p',
			{ class: 'shipseo-quiet' },
			__( 'ShipSEO is free and open source. Your pages are checked on your own website and nothing is sent anywhere.', 'shipseo' ),
			' ',
			outside( 'https://nate-dawg-519.github.io/shipseo/', __( 'About ShipSEO', 'shipseo' ) )
		);
	}

	function draw() {
		if ( ! report ) {
			root.replaceChildren(
				...notice(),
				el(
					'div',
					{ class: 'shipseo-card shipseo-welcome' },
					el( 'h2', {}, __( 'Can customers find your website?', 'shipseo' ) ),
					el( 'p', {}, __( 'ShipSEO opens your pages the way Google does and tells you, in plain English, what is holding them back. Many problems can be fixed right here, and every change can be undone.', 'shipseo' ) ),
					el( 'button', { type: 'button', class: 'button button-primary button-hero', onclick: () => check() }, __( 'Check my site', 'shipseo' ) ),
					el( 'p', { class: 'shipseo-quiet' }, __( 'Usually takes a minute or two. Nothing on your site changes until you say so.', 'shipseo' ) )
				),
				footer()
			);
			return;
		}
		const n = report.pages;
		root.replaceChildren(
			...notice(),
			el(
				'div',
				{ class: 'shipseo-card shipseo-summary' },
				el(
					'div',
					{},
					el( 'h2', {}, heading() ),
					el(
						'p',
						{ class: 'shipseo-quiet' },
						report.total > n
							? /* translators: 1: when, 2: pages checked, 3: pages on the site. */
							  sprintf( __( '%1$s. Looked at %2$d of your %3$d pages, most recently changed first.', 'shipseo' ), report.checked, n, report.total )
							: /* translators: 1: when, 2: pages checked. */
							  sprintf( _n( '%1$s. Looked at %2$d page.', '%1$s. Looked at %2$d pages.', n, 'shipseo' ), report.checked, n ),
						/* translators: %s: name of an SEO plugin. */
						report.seoPlugin ? ' ' + sprintf( __( 'You use %s, so ShipSEO works alongside it.', 'shipseo' ), report.seoPlugin ) : ''
					)
				),
				el( 'div', { class: 'shipseo-row' }, el( 'button', { type: 'button', class: 'button button-primary', onclick: () => check() }, __( 'Check again', 'shipseo' ) ), report.groups.length ? copyButton() : null )
			),
			...report.groups.map( groupCard ),
			...[ changes() ].filter( Boolean ),
			el( 'details', { class: 'shipseo-card shipseo-passed' }, el( 'summary', {}, /* translators: %d: number of checks. */ sprintf( _n( '%d thing is already right', '%d things are already right', report.passed.length, 'shipseo' ), report.passed.length ) ), el( 'ul', {}, report.passed.map( ( p ) => el( 'li', {}, p ) ) ) ),
			footer()
		);
		drafts.forEach( ( value, id ) => {
			const field = document.getElementById( id );
			if ( field && field.value !== value ) {
				field.value = value;
				field.dispatchEvent( new Event( 'input', { bubbles: true } ) );
			}
		} );
	}

	if ( report && report.groups[ 0 ] ) {
		open.add( report.groups[ 0 ].id );
	}
	draw();
} )();
