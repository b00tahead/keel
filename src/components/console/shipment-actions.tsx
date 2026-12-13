"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { StatusBadge } from "@/components/console/status-badge"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { updateShipmentStatusAction, voidShipmentAction } from "@/lib/actions"
import {
  can,
  OPERATOR_STATUSES,
  STATUS_LABEL,
  voidSchema,
  type Role,
  type ShipmentDetail,
  type ShipmentList,
  type ShipmentStatus,
  type VoidInput,
} from "@/lib/domain"

export function useShipmentMutation(userId: string, role: Role) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: { shipmentId: string; status: (typeof OPERATOR_STATUSES)[number] }) => {
      const result = await updateShipmentStatusAction(input)
      if (!result.ok) throw new Error(result.error)
      return result.data
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: ["shipments"] })
      const previousLists = queryClient.getQueriesData<ShipmentList>({
        queryKey: ["shipments", "list", userId, role],
      })
      const previousDetails = queryClient.getQueriesData<ShipmentDetail>({
        queryKey: ["shipments", "detail", userId, role, input.shipmentId],
      })

      for (const [key, data] of previousLists) {
        if (!data) continue
        queryClient.setQueryData<ShipmentList>(key, {
          ...data,
          rows: data.rows.map((row) =>
            row.id === input.shipmentId
              ? {
                  ...row,
                  status: input.status,
                  deskNote:
                    input.status === "exception"
                      ? (row.deskNote ?? "Flagged from the desk.")
                      : null,
                }
              : row,
          ),
        })
      }

      for (const [key, data] of previousDetails) {
        if (!data) continue
        queryClient.setQueryData<ShipmentDetail>(key, {
          ...data,
          status: input.status,
          deskNote:
            input.status === "exception" ? (data.deskNote ?? "Flagged from the desk.") : null,
        })
      }

      return { previousLists, previousDetails }
    },
    onError: (error, _input, context) => {
      context?.previousLists.forEach(([key, data]) => {
        queryClient.setQueryData(key, data)
      })
      context?.previousDetails.forEach(([key, data]) => {
        queryClient.setQueryData(key, data)
      })
      toast.error(error.message)
    },
    onSettled: async () => {
      await queryClient.invalidateQueries({ queryKey: ["shipments"] })
      await queryClient.invalidateQueries({ queryKey: ["accounts"] })
    },
  })
}

export function ShipmentStatusControl({
  shipmentId,
  status,
  role,
  userId,
}: {
  shipmentId: string
  status: ShipmentStatus
  role: Role
  userId: string
}) {
  const mutation = useShipmentMutation(userId, role)
  const pending = mutation.isPending && mutation.variables?.shipmentId === shipmentId

  if (!can(role, "shipments:update") || status === "cancelled") {
    return <StatusBadge status={status} />
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" disabled={pending} aria-label="Update shipment status">
          {pending ? "Saving…" : STATUS_LABEL[status]}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {OPERATOR_STATUSES.map((next) => (
          <DropdownMenuItem
            key={next}
            disabled={next === status}
            onSelect={() => mutation.mutate({ shipmentId, status: next })}
          >
            {STATUS_LABEL[next]}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function VoidShipmentDialog({
  shipmentId,
  number,
  status,
  role,
}: {
  shipmentId: string
  number: string
  status: ShipmentStatus
  role: Role
}) {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const form = useForm<VoidInput>({
    resolver: zodResolver(voidSchema),
    defaultValues: { shipmentId, reason: "" },
  })
  const mutation = useMutation({
    mutationFn: async (values: VoidInput) => {
      const result = await voidShipmentAction(values)
      if (!result.ok) throw new Error(result.error)
      return result.data
    },
    onSuccess: async () => {
      toast.success(`${number} was voided.`)
      setOpen(false)
      form.reset({ shipmentId, reason: "" })
      await queryClient.invalidateQueries({ queryKey: ["shipments"] })
      await queryClient.invalidateQueries({ queryKey: ["accounts"] })
    },
    onError: (error) => {
      form.setError("reason", { message: error.message })
    },
  })

  if (!can(role, "shipments:void") || status === "cancelled") return null

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          Void booking
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form
          onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
          className="space-y-4"
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Void {number}?</AlertDialogTitle>
            <AlertDialogDescription>
              The booking leaves the active book. This is limited to desk admins.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2">
            <Label htmlFor="void-reason">Reason</Label>
            <Textarea
              id="void-reason"
              aria-invalid={Boolean(form.formState.errors.reason)}
              {...form.register("reason")}
            />
            {form.formState.errors.reason ? (
              <p className="text-xs text-destructive">{form.formState.errors.reason.message}</p>
            ) : null}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel type="button">Keep booking</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={mutation.isPending}>
              {mutation.isPending ? "Voiding…" : "Void booking"}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
