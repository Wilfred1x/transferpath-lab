export function DisclaimerBanner({ variant = 'default' }: { variant?: 'default' | 'audit' }) {
  const audit =
    variant === 'audit'
      ? ' Degree audits shown here are unofficial and do not replace an evaluation from BHCC or any transfer institution.'
      : ''
  return (
    <aside
      role="note"
      className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <strong>Unofficial platform.</strong> TransferPath Lab is not affiliated with BHCC, UMass, or MassTransfer.
      {audit} Confirm all plans with official catalogs and advisors. Contact:{' '}
      <a className="underline" href="mailto:wilfred.assolloh@bhcc.edu">
        wilfred.assolloh@bhcc.edu
      </a>
    </aside>
  )
}