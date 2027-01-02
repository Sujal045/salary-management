import type { ReactNode } from 'react'
import { formatMoney } from '../shared/money.ts'
import { Badge } from './components/ui/badge.tsx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table.tsx'

type Figures = { median: number; average: number; total: number }
type PayRowProps = {
  name: string
  pay: Figures & { people: number; currency: string }
  inDollars?: Figures
  isSmallGroup?: boolean
}

/** How a group of people is paid: one row for each country, or for each job title. */
export function PayTable(props: { labelledBy: string; groupedBy: string; children: ReactNode }) {
  return (
    <Table aria-labelledby={props.labelledBy}>
      <TableHeader>
        <TableRow>
          <TableHead>{props.groupedBy}</TableHead>
          <TableHead className="text-right">People</TableHead>
          <TableHead className="text-right">Median</TableHead>
          <TableHead className="text-right">Average</TableHead>
          <TableHead className="text-right">Yearly total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>{props.children}</TableBody>
    </Table>
  )
}

export function PayRow({ name, pay, inDollars, isSmallGroup }: PayRowProps) {
  return (
    <TableRow>
      <TableCell>{name}</TableCell>
      <TableCell className="text-right tabular-nums">
        {pay.people.toLocaleString('en')}
        {isSmallGroup && <> <Badge variant="outline">Small group</Badge></>}
      </TableCell>
      <MoneyCell amount={pay.median} currency={pay.currency} dollars={inDollars?.median} />
      <MoneyCell amount={pay.average} currency={pay.currency} dollars={inDollars?.average} />
      <MoneyCell amount={pay.total} currency={pay.currency} dollars={inDollars?.total} />
    </TableRow>
  )
}

/** An amount, with the same amount in US dollars on a second line when it is given. */
function MoneyCell({ amount, currency, dollars }: { amount: number; currency: string; dollars?: number }) {
  return (
    <TableCell className="text-right tabular-nums">
      {formatMoney(amount, currency)}
      {dollars !== undefined && <> <span className="block text-muted-foreground">{formatMoney(dollars, 'USD')}</span></>}
    </TableCell>
  )
}
