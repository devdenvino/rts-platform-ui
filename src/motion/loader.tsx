/** Waiting, in the three colours of the theme. It only shows when the wait is long enough to notice. */
export function Loader({ message = 'Loading' }: { message?: string }) {
  return (
    <div role="status" className="rts-loader">
      <span aria-hidden>
        <i />
        <i />
        <i />
      </span>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  )
}
