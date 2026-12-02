/**
 * A tiny terminal window in pixel art, 16×14 pixels: stepped corners, a title bar and a dark
 * screen with a green prompt. Each rect is whole pixels and crispEdges keeps them sharp at any size.
 */
export function TerminalIcon() {
    return (
        <svg className="terminal-icon" viewBox="0 0 16 14" shapeRendering="crispEdges" aria-hidden="true">
            {/* Outline, one pixel in from each corner */}
            <rect x="1" y="0" width="14" height="1" fill="#000" />
            <rect x="0" y="1" width="1" height="12" fill="#000" />
            <rect x="15" y="1" width="1" height="12" fill="#000" />
            <rect x="1" y="13" width="14" height="1" fill="#000" />
            {/* Title bar, like the site's buttons, with a close box */}
            <rect x="1" y="1" width="14" height="2" fill="#f0f0f0" />
            <rect x="12" y="1" width="2" height="2" fill="#808080" />
            <rect x="1" y="3" width="14" height="1" fill="#000" />
            {/* Screen with ">" and a blinking "_" */}
            <rect x="1" y="4" width="14" height="9" fill="#0d0f0d" />
            <rect x="3" y="6" width="1" height="1" fill="#4dff88" />
            <rect x="4" y="7" width="1" height="1" fill="#4dff88" />
            <rect x="5" y="8" width="1" height="1" fill="#4dff88" />
            <rect x="4" y="9" width="1" height="1" fill="#4dff88" />
            <rect x="3" y="10" width="1" height="1" fill="#4dff88" />
            <rect className="terminal-icon-cursor" x="7" y="10" width="4" height="1" fill="#4dff88" />
        </svg>
    )
}
