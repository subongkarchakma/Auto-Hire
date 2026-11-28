"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { authClient } from "@/lib/auth-client"

/**
 * Only the display name is editable through Better Auth today. Phone, address
 * and avatar upload arrive with the profile API in a later milestone.
 */
export function ProfileNameForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName)
  const [pending, setPending] = useState(false)
  const router = useRouter()

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const nextName = name.trim()

    if (nextName.length < 2) {
      toast.error("Name must be at least 2 characters.")
      return
    }

    if (nextName === initialName) {
      toast.info("Nothing to update.")
      return
    }

    setPending(true)
    const { error } = await authClient.updateUser({ name: nextName })
    setPending(false)

    if (error) {
      toast.error(error.message ?? "Could not update your name.")
      return
    }

    toast.success("Name updated.")
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="profile-name">Display name</FieldLabel>
          <Input
            id="profile-name"
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="name"
            maxLength={80}
            disabled={pending}
          />
          <FieldDescription>
            Shown on your dashboard and on rental requests.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <div>
        <Button type="submit" variant="brand" disabled={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  )
}
