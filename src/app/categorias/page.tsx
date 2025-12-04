import { getPrisma } from '@/lib/prisma';
import { CategoryList } from '@/components/CategoryList';

// Force dynamic rendering since we are querying DB directly
export const dynamic = 'force-dynamic';

async function getCategories() {
    const prisma = getPrisma();
    const categories = await prisma.category.findMany({
        include: {
            _count: {
                select: { oficios: true }
            }
        },
        orderBy: {
            name: 'asc'
        }
    });

    // Group by 'group' field
    const grouped = categories.reduce((acc, cat) => {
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
    }, {} as Record<string, { slug: string; nombre: string; cantidad: number }[]>);

    return grouped;
}

export default async function CategoriesPage() {
    const groupedCategories = await getCategories();
    
    // Sort groups by total number of oficios (descending)
    const sortedGroupNames = Object.keys(groupedCategories).sort((a, b) => {
        const totalA = groupedCategories[a].reduce((sum: number, cat: any) => sum + cat.cantidad, 0);
        const totalB = groupedCategories[b].reduce((sum: number, cat: any) => sum + cat.cantidad, 0);
        return totalB - totalA;
    });

    return (
        <div className="container mx-auto py-16 px-4 md:px-6 min-h-screen">
            <div className="text-center mb-12">
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Explora Todas las Categorías</h1>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                    Encuentra el oficio perfecto organizado por sectores. Selecciona una categoría para ver los oficios disponibles.
                </p>
            </div>
            
            <CategoryList groupedCategories={groupedCategories} groupOrder={sortedGroupNames} />
        </div>
    );
}