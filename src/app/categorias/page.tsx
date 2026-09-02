import { getPrisma } from '@/lib/prisma';
import { CategoryList } from '@/components/CategoryList';


// Force dynamic rendering since we are querying DB directly
// This ensures categories are always up-to-date
export const dynamic = 'force-dynamic';

type CategoryWithCount = {
    name: string;
    slug: string;
    group: string;
    _count: {
        oficios: number;
    }
};

async function getCategories() {
    const prisma = getPrisma();
    const categories = await prisma.category.findMany({
        select: {
            name: true,
            slug: true,
            group: true,
            _count: {
                select: { oficios: true }
            }
        },
        orderBy: {
            name: 'asc'
        }
    });

    // Group by 'group' field
    const grouped = categories.reduce((acc: Record<string, { slug: string; nombre: string; cantidad: number }[]>, cat: CategoryWithCount) => {
        const groupName = cat.group || "Otros";
        if (!acc[groupName]) {
            acc[groupName] = [];
        }
        acc[groupName].push({
            slug: cat.slug,
            nombre: cat.name,
            cantidad: cat._count.oficios
        });
        return acc;
    }, {});

    return grouped;
}


export default async function CategoriesPage() {
    const groupedCategories = await getCategories();
    
    // Sort groups by total number of categories (descending)
    const sortedGroupNames = Object.keys(groupedCategories).sort((a, b) => {
        const countA = groupedCategories[a].length;
        const countB = groupedCategories[b].length;
        return countB - countA;
    });

    return (
        <div className="container mx-auto pt-8 pb-16 px-4 md:px-6 min-h-screen">
            <CategoryList groupedCategories={groupedCategories} groupOrder={sortedGroupNames} />
        </div>
    );
}