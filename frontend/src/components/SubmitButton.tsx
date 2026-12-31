interface Props {
  label: string
  isSending: boolean
}

export function SubmitButton({ label, isSending }: Props) {
  return (
    <button type="submit" className="btn btn-primary ms-auto" disabled={isSending}>
      {isSending && <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />}
      {isSending ? 'Sending…' : label}
    </button>
  )
}
