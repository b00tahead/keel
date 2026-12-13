import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { PRIORITY_LABEL, STATUS_LABEL, type Priority, type ShipmentStatus } from "@/lib/domain"

const statusClass: Record<ShipmentStatus, string> = {
  booked: "border-transparent bg-muted text-foreground",
  loading: "border-transparent bg-chart-4/25 text-foreground",
  underway: "border-transparent bg-primary/15 text-primary",
  arrived: "border-transparent bg-chart-3/15 text-chart-3",
  exception: "border-transparent bg-destructive/15 text-destructive",
  cancelled: "border-transparent bg-muted text-muted-foreground",
}

const priorityClass: Record<Priority, string> = {
  standard: "text-muted-foreground",
  expedited: "text-primary",
  critical: "text-destructive",
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  return (
    <Badge variant="outline" className={cn("font-normal", statusClass[status])}>
      {STATUS_LABEL[status]}
    </Badge>
  )
}

export function PriorityText({ priority }: { priority: Priority }) {
  return <span className={cn("text-sm", priorityClass[priority])}>{PRIORITY_LABEL[priority]}</span>
}
