"use client"

import { useQuery } from "@tanstack/react-query"
import { InviteForm } from "@/components/console/invite-form"
import { TableFallback } from "@/components/console/skeletons"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ROLE_LABEL } from "@/lib/domain"
import { deskOptions } from "@/lib/queries"

export function DeskPanel({ userId }: { userId: string }) {
  const query = useQuery(deskOptions(userId))

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-card p-4 ring-1 ring-foreground/10">
        <h2 className="text-sm font-medium">Invite</h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          New people get the operator or viewer role. Admins are not created from this form.
        </p>
        <InviteForm userId={userId} />
      </div>
      {query.isPending ? <TableFallback /> : null}
      {query.error ? (
        <div className="rounded-xl bg-card p-6 ring-1 ring-foreground/10">
          <p className="text-sm">{query.error.message}</p>
          <Button className="mt-4" variant="outline" onClick={() => void query.refetch()}>
            Try again
          </Button>
        </div>
      ) : null}
      {query.data ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Title</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.map((member) => (
              <TableRow key={member.id}>
                <TableCell>{member.name}</TableCell>
                <TableCell className="font-mono text-xs">{member.email}</TableCell>
                <TableCell>{ROLE_LABEL[member.role]}</TableCell>
                <TableCell className="text-muted-foreground">{member.title}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </div>
  )
}
