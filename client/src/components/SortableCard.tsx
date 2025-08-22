import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
export interface DashboardCard {
  id: string;
  title: string;
  component: React.ReactNode;
  gridClass?: string;
}

interface SortableCardProps {
  card: DashboardCard;
}

export function SortableCard({ card }: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`${card.gridClass || ''} ${isDragging ? 'opacity-50' : ''} cursor-grab active:cursor-grabbing`}
      data-testid={`sortable-card-${card.id}`}
    >
      {card.component}
    </div>
  );
}