import type { MenuCategory } from '../types'

type Props = {
  categories: MenuCategory[]
  activeCategory: string
  countsByCategory: Record<string, number>
  totalCount: number
  onSelect: (categoryId: string) => void
}

export default function CategoryNav({
  categories,
  activeCategory,
  countsByCategory,
  totalCount,
  onSelect,
}: Props) {
  return (
    <div className="category-nav-wrap">
      <nav className="category-nav" aria-label="Menu categories">
        {categories.map(category => {
          const isActive = activeCategory === category.id
          const count = category.id === 'all' ? totalCount : (countsByCategory[category.id] || 0)
          return (
            <button
              key={category.id}
              type="button"
              className={isActive ? 'category-chip active' : 'category-chip'}
              onClick={() => onSelect(category.id)}
              aria-pressed={isActive}
            >
              <span>{category.name}</span>
              <small className="category-count">{count}</small>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
