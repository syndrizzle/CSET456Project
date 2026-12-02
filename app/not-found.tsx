import Link from "next/link"

import { PageState } from "@/components/page-state"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <PageState
      title="This page does not exist"
      description="rill lives on one page. Open a repository from there."
    >
      <Link href="/" className={buttonVariants()}>
        Go to rill
      </Link>
    </PageState>
  )
}
