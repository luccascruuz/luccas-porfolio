import { useImperativeHandle, useRef, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref, type RefObject } from "react"
import { useLanguage } from "../i18n/languageContext"
import { EASE_OUT, prefersReducedMotion } from "../lib/motion"
import {
    playWindowZoom,
    ZOOM_CLOSE_DURATION,
    ZOOM_CLOSE_EASING,
    ZOOM_OPEN_DURATION,
    ZOOM_OPEN_EASING,
    type ZoomAnimation,
} from "../lib/windowZoom"

const FADE_OUT_DURATION = 150
/** The window shows up just before its outline lands, so the hand-off reads as one gesture */
const REVEAL_AT = 0.8
/** Part of a dragged window that always stays on screen, so it can be grabbed back */
const KEEP_VISIBLE = 80

export type ZoomDialogHandle = {
    open: () => void
    close: () => void
    isOpen: () => boolean
}

type ZoomDialogProps = {
    ref?: Ref<ZoomDialogHandle>
    title: string
    /** The button that opens the dialog: the window grows out of it and goes back into it */
    openerRef: RefObject<HTMLElement | null>
    /**
     * A modal window dims the page and holds the focus. A non-modal one floats over the page,
     * which stays usable behind it, and closes with Esc while the focus is inside it.
     */
    modal?: boolean
    /** Never changes, so React never touches the animation classes added to the element */
    className?: string
    /** Called once the window is open, e.g. to move the focus into it */
    onOpen?: () => void
    children: ReactNode
}

/**
 * A native <dialog> that opens and closes like a window in old operating systems.
 * The animation classes are toggled on the element directly: React sets its className only once.
 */
export function ZoomDialog({ ref, title, openerRef, modal = true, className, onOpen, children }: ZoomDialogProps) {
    const { t } = useLanguage()
    const dialogRef = useRef<HTMLDialogElement>(null)
    const openingZoomRef = useRef<ZoomAnimation | null>(null)
    const fadeOutRef = useRef<Animation | null>(null)
    const dragRef = useRef<{ pointerId: number; startX: number; startY: number; offsetX: number; offsetY: number; rect: DOMRect } | null>(null)
    const offsetRef = useRef({ x: 0, y: 0 })

    function moveTo(x: number, y: number) {
        offsetRef.current = { x, y }
        const dialog = dialogRef.current
        if (dialog) dialog.style.translate = x === 0 && y === 0 ? "" : `${x}px ${y}px`
    }

    /** The window is dragged by its title, like in old operating systems */
    function handleTitlePointerDown(event: ReactPointerEvent<HTMLElement>) {
        const dialog = dialogRef.current
        if (event.button !== 0 || !dialog || dialog.classList.contains("is-closing")) return
        event.currentTarget.setPointerCapture(event.pointerId)
        dragRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            offsetX: offsetRef.current.x,
            offsetY: offsetRef.current.y,
            rect: dialog.getBoundingClientRect(),
        }
    }

    function handleTitlePointerMove(event: ReactPointerEvent<HTMLElement>) {
        const drag = dragRef.current
        if (!drag || drag.pointerId !== event.pointerId) return
        let deltaX = event.clientX - drag.startX
        let deltaY = event.clientY - drag.startY
        // Keeps the title reachable: never above the screen, and a piece always inside it
        deltaX = Math.max(KEEP_VISIBLE - drag.rect.right, Math.min(window.innerWidth - KEEP_VISIBLE - drag.rect.left, deltaX))
        deltaY = Math.max(-drag.rect.top, Math.min(window.innerHeight - KEEP_VISIBLE - drag.rect.top, deltaY))
        moveTo(drag.offsetX + deltaX, drag.offsetY + deltaY)
    }

    function handleTitlePointerUp(event: ReactPointerEvent<HTMLElement>) {
        if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
    }

    useImperativeHandle(ref, () => ({
        async open() {
            const dialog = dialogRef.current
            const opener = openerRef.current
            if (!dialog || dialog.open) return
            moveTo(0, 0)
            const show = () => {
                if (modal) dialog.showModal()
                else dialog.show()
                onOpen?.()
            }

            // With reduced motion the CSS still fades the dialog in, without the zoom
            if (prefersReducedMotion() || !opener) {
                show()
                return
            }

            dialog.classList.add("is-zooming")
            show()
            const zoom = playWindowZoom(
                opener.getBoundingClientRect(),
                dialog.getBoundingClientRect(),
                ZOOM_OPEN_DURATION,
                ZOOM_OPEN_EASING
            )
            openingZoomRef.current = zoom
            await Promise.race([
                zoom.finished,
                new Promise((resolve) => setTimeout(resolve, ZOOM_OPEN_DURATION * REVEAL_AT)),
            ])
            // Closed (or reopened) in the meantime
            if (openingZoomRef.current !== zoom) return
            openingZoomRef.current = null
            dialog.classList.remove("is-zooming")
        },
        close,
        isOpen: () => dialogRef.current?.open ?? false,
    }))

    /** Stops any open or close animation, so the next opening starts clean */
    function resetAnimationState() {
        openingZoomRef.current?.cancel()
        openingZoomRef.current = null
        dialogRef.current?.classList.remove("is-zooming", "is-closing")
        fadeOutRef.current?.cancel()
        fadeOutRef.current = null
    }

    function closeImmediately() {
        dialogRef.current?.close()
        resetAnimationState()
        dragRef.current = null
    }

    /** The window fades away while its outline goes back into the button: the opening, reversed and faster */
    async function close() {
        const dialog = dialogRef.current
        if (!dialog?.open || dialog.classList.contains("is-closing")) return

        // Still zooming in, nothing visible to animate out yet
        if (dialog.classList.contains("is-zooming")) {
            closeImmediately()
            return
        }

        const opener = openerRef.current
        const dialogRect = dialog.getBoundingClientRect()
        dialog.classList.add("is-closing")

        const fadeOut = dialog.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: FADE_OUT_DURATION,
            easing: EASE_OUT,
            fill: "forwards",
        })
        fadeOutRef.current = fadeOut

        const zoom = prefersReducedMotion() || !opener
            ? null
            : playWindowZoom(dialogRect, opener.getBoundingClientRect(), ZOOM_CLOSE_DURATION, ZOOM_CLOSE_EASING)

        await Promise.all([fadeOut.finished.catch(() => {}), zoom?.finished])

        // Skip if the browser already closed it in the meantime (see onClose)
        if (fadeOutRef.current === fadeOut) closeImmediately()
    }

    return (
        <dialog
            ref={dialogRef}
            className={className}
            onClick={(event) => {
                // Only a click on the backdrop lands on the dialog itself
                if (modal && event.target === event.currentTarget) close()
            }}
            onKeyDown={(event) => {
                // A non-modal dialog has no cancel event
                if (!modal && event.key === "Escape") close()
            }}
            onCancel={(event) => {
                // Esc closes with the same animation as the ✖ button
                event.preventDefault()
                close()
            }}
            onClose={() => {
                // Browsers let a page hold back Esc only once per user interaction: a second Esc
                // closes the dialog natively, mid-animation. Clean up so it doesn't reopen faded out.
                resetAnimationState()
            }}
        >
            <div className="container-button-close">
                <button className="button button-close" aria-label={t("close")} onClick={close}>
                    ✖
                </button>
            </div>
            <h2
                className="title-dialog"
                onPointerDown={handleTitlePointerDown}
                onPointerMove={handleTitlePointerMove}
                onPointerUp={handleTitlePointerUp}
                onPointerCancel={handleTitlePointerUp}
                // Back to the middle of the screen
                onDoubleClick={() => moveTo(0, 0)}
            >
                {title}
            </h2>
            {children}
        </dialog>
    )
}
