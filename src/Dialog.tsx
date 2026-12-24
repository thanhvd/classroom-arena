import type { ComponentChildren } from 'preact'
import { useLayoutEffect, useRef } from 'preact/hooks'
import { useDropRestOfDoubleClick } from './doubleClick'

interface Props {
  title: string
  /** Text of the button that carries out the action. */
  action: string
  /** Returns false to keep the dialog open, for example when a name is missing. */
  onAction: () => boolean | void
  onClose: () => void
  children: ComponentChildren
}

/** Asks for an answer before anything else can be done. Esc and "Hủy" close it without action. */
export function Dialog({ title, action, onAction, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const guard = useDropRestOfDoubleClick()
  const close = () => dialog.current?.close() // also returns the focus

  useLayoutEffect(() => dialog.current?.showModal(), [])

  return (
    <dialog class="dialog" aria-labelledby="dialog-title" ref={dialog} onClose={onClose} {...guard}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (onAction() !== false) close()
        }}
      >
        <h2 id="dialog-title">{title}</h2>
        {children}
        <div class="buttons">
          {/* First, so that a question starts with the focus on the safe answer. */}
          <button type="button" class="button" onClick={close}>
            Hủy
          </button>
          <button type="submit" class="button primary">
            {action}
          </button>
        </div>
      </form>
    </dialog>
  )
}

/** True while a dialog is open, which then handles Esc itself. */
export const dialogOpen = () => document.querySelector('dialog[open]') !== null
