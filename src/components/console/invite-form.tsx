"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Controller, useForm } from "react-hook-form"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { inviteMemberAction } from "@/lib/actions"
import { inviteSchema, ROLE_LABEL, type InviteInput, type TeamMember } from "@/lib/domain"
import { deskKey } from "@/lib/queries"

export function InviteForm({ userId }: { userId: string }) {
  const queryClient = useQueryClient()
  const form = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { name: "", email: "", role: "operator" },
  })

  const mutation = useMutation({
    mutationFn: async (values: InviteInput) => {
      const result = await inviteMemberAction(values)
      if (!result.ok) {
        const error = new Error(result.error) as Error & { field?: string }
        error.field = result.field
        throw error
      }
      return result.data
    },
    onMutate: async (values) => {
      const key = deskKey(userId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<TeamMember[]>(key)
      const optimistic: TeamMember = {
        id: `optimistic-${values.email}`,
        name: values.name,
        email: values.email,
        role: values.role,
        title: "Invited member",
      }
      queryClient.setQueryData<TeamMember[]>(key, (current) =>
        current ? [...current, optimistic] : [optimistic],
      )
      return { previous, key }
    },
    onError: (error: Error & { field?: string }, _values, context) => {
      if (context) queryClient.setQueryData(context.key, context.previous)
      if (error.field === "name" || error.field === "email" || error.field === "role") {
        form.setError(error.field, { message: error.message })
        return
      }
      toast.error(error.message)
    },
    onSuccess: async (member) => {
      form.reset({ name: "", email: "", role: "operator" })
      toast.success(`${member.name} can sign in with ${member.password}.`)
      await queryClient.invalidateQueries({ queryKey: deskKey(userId) })
    },
  })

  return (
    <form
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
      className="grid gap-4 md:grid-cols-2"
    >
      <div className="space-y-2">
        <Label htmlFor="invite-name">Name</Label>
        <Input id="invite-name" aria-invalid={Boolean(form.formState.errors.name)} {...form.register("name")} />
        {form.formState.errors.name ? (
          <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="invite-email">Email</Label>
        <Input
          id="invite-email"
          type="email"
          aria-invalid={Boolean(form.formState.errors.email)}
          {...form.register("email")}
        />
        {form.formState.errors.email ? (
          <p className="text-xs text-destructive">{form.formState.errors.email.message}</p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="invite-role">Role</Label>
        <Controller
          control={form.control}
          name="role"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="invite-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="operator">{ROLE_LABEL.operator}</SelectItem>
                <SelectItem value="viewer">{ROLE_LABEL.viewer}</SelectItem>
              </SelectContent>
            </Select>
          )}
        />
      </div>
      <div className="flex items-end">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Inviting…" : "Invite to the desk"}
        </Button>
      </div>
    </form>
  )
}
