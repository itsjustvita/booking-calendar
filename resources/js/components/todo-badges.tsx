import { Badge } from '@/components/ui/badge';
import { PRIORITY_NAMES } from '@/lib/todos';
import { type Todo } from '@/types';

const PRIORITY_STYLES: Record<Todo['prioritaet'], string> = {
    1: 'border-white/30 bg-white/15 text-white',
    2: 'border-amber-300/40 bg-amber-500/25 text-amber-100',
    3: 'border-red-300/40 bg-red-500/30 text-red-100',
};

export function TodoBadges({ todo }: { todo: Todo }) {
    return (
        <>
            <Badge className={PRIORITY_STYLES[todo.prioritaet]} title="Priorität">
                <span className="sr-only">Priorität</span>
                {PRIORITY_NAMES[todo.prioritaet]}
            </Badge>
            {todo.is_overdue && <Badge className="border-red-300 bg-red-600 text-white">Überfällig</Badge>}
        </>
    );
}
