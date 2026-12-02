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
const REVEAL_AT = 0.8
const KEEP_VISIBLE = 80

export type ZoomDialogHandle = {
    open: () => void
    close: () => void
    isOpen: () => boolean
}

type ZoomDialogProps = {
    ref?: Ref<ZoomDialogHandle>
    title: string
    openerRef: RefObject<HTMLElement | null>
    modal?: boolean
    className?: string
    onOpen?: () => void
    children: ReactNode
}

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
            if (openingZoomRef.current !== zoom) return
            openingZoomRef.current = null
            dialog.classList.remove("is-zooming")
        },
        close,
        isOpen: () => dialogRef.current?.open ?? false,
    }))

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

    async function close() {
        const dialog = dialogRef.current
        if (!dialog?.open || dialog.classList.contains("is-closing")) return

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

        if (fadeOutRef.current === fadeOut) closeImmediately()
    }

    return (
        <dialog
            ref={dialogRef}
            className={className}
            onClick={(event) => {
                if (modal && event.target === event.currentTarget) close()
            }}
            onKeyDown={(event) => {
                if (!modal && event.key === "Escape") close()
            }}
            onCancel={(event) => {
                event.preventDefault()
                close()
            }}
            onClose={() => {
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
                onDoubleClick={() => moveTo(0, 0)}
            >
                {title}
            </h2>
            {children}
        </dialog>
    )
}
