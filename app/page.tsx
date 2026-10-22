import { Button } from "@/components/ui/button"

export default function Page() {
  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-heading text-3xl">PipeLens</h1>
          <p>A GitHub Actions pipeline execution visualizer.</p>
          <p>Foundation milestone. Live GitHub integration is next.</p>
          <Button className="mt-2" disabled>
            Repository connection coming next
          </Button>
        </div>
        <div className="font-mono text-xs text-muted-foreground">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    </div>
  )
}
