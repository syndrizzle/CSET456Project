"use client"

import Link from "next/link"

import { PageState } from "@/components/page-state"
import { Button, buttonVariants } from "@/components/ui/button"

export default function Error({ retry }: { retry: () => void }) {
  return (
    <PageState
      title="Something went wrong"
      description="rill hit an unexpected problem showing this page. Your GitHub data is unaffected."
    >
      <Button onClick={() => retry()}>Try again</Button>
      <Link href="/" className={buttonVariants({ variant: "outline" })}>
        Go to rill
      </Link>
    </PageState>
  )
}
