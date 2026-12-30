import { Badge } from '@/components/ui/badge';
import { contrastColor } from '@/lib/bookings';
import { type UserCategory } from '@/types';

export function CategoryBadge({ category }: { category: UserCategory }) {
    return (
        <Badge className="border-white/20" style={{ backgroundColor: category.color, color: contrastColor(category.color) }}>
            {category.name}
        </Badge>
    );
}
