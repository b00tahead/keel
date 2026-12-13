"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { addAccountNoteAction } from "@/lib/actions"
import { noteSchema, type AccountDetail, type NoteInput, type Role } from "@/lib/domain"
import { accountDetailKey } from "@/lib/queries"

export function NoteForm({
  accountId,
  userId,
  role,
  authorName,
}: {
  accountId: string
  userId: string
  role: Role
  authorName: string
}) {
  const queryClient = useQueryClient()
  const form = useForm<NoteInput>({
    resolver: zodResolver(noteSchema),
    defaultValues: { accountId, body: "" },
  })
  const mutation = useMutation({
    mutationFn: async (values: NoteInput) => {
      const result = await addAccountNoteAction(values)
      if (!result.ok) throw new Error(result.error)
      return result.data
    },
    onMutate: async (values) => {
      const key = accountDetailKey(userId, role, accountId)
      await queryClient.cancelQueries({ queryKey: key })
      const previous = queryClient.getQueryData<AccountDetail>(key)
      if (previous) {
        queryClient.setQueryData<AccountDetail>(key, {
          ...previous,
          noteCount: previous.noteCount + 1,
          notes: [
            {
              id: `optimistic-${values.body}`,
              body: values.body,
              authorName,
              createdAt: new Date().toISOString(),
            },
            ...previous.notes,
          ],
        })
      }
      return { previous, key }
    },
    onError: (error, _values, context) => {
      if (context) queryClient.setQueryData(context.key, context.previous)
      form.setError("body", { message: error.message })
    },
    onSuccess: async () => {
      form.reset({ accountId, body: "" })
      toast.success("Note added.")
      await queryClient.invalidateQueries({ queryKey: ["accounts"] })
    },
  })

  return (
    <form onSubmit={form.handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <div className="space-y-2">
        <Label htmlFor="account-note">Add a note</Label>
        <Textarea
          id="account-note"
          placeholder="What should the next person on this account know?"
          aria-invalid={Boolean(form.formState.errors.body)}
          {...form.register("body")}
        />
        {form.formState.errors.body ? (
          <p className="text-xs text-destructive">{form.formState.errors.body.message}</p>
        ) : null}
      </div>
      <Button type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? "Saving…" : "Save note"}
      </Button>
    </form>
  )
}
