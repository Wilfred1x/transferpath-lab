interface Props {
  title: string
  message: string
  role?: 'alert' | 'status'
}

export function ErrorAlert({ title, message, role = 'alert' }: Props) {
  return (
    <div
      role={role}
      className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/40 dark:text-red-100"
    >
      <p className="font-medium">{title}</p>
      <p className="mt-1">{message}</p>
    </div>
  )
}