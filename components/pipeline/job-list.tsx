import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemTitle,
} from "@/components/ui/item"
import type { PipelineGraph } from "@/lib/pipeline/model"
import { PipelineStatus } from "./pipeline-status"

type JobListProps = {
  nodes: PipelineGraph["nodes"]
  selectedId: string
  onSelect: (id: string) => void
}

export function JobList({ nodes, selectedId, onSelect }: JobListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Jobs</h2>
        </CardTitle>
        <CardDescription>Select a job to inspect its steps.</CardDescription>
      </CardHeader>
      <CardContent>
        <ItemGroup aria-label="Select job">
          {nodes.map(({ id, data }) => (
            <div role="listitem" key={id}>
              <Item
                variant={selectedId === id ? "muted" : "default"}
                render={
                  <button
                    type="button"
                    aria-pressed={selectedId === id}
                    onClick={() => onSelect(id)}
                  />
                }
              >
                <ItemContent>
                  <ItemTitle>{data.job.name}</ItemTitle>
                </ItemContent>
                <ItemActions>
                  <PipelineStatus state={data.state} />
                </ItemActions>
              </Item>
            </div>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}
