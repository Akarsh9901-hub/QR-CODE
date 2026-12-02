import { Plus, AlertCircle, Eye } from 'lucide-react'
import { restaurantConfig } from '../config/restaurant'
import { getItemDescription } from '../data/menuDescriptions'
import FoodVisual from './FoodVisual'
import type { MenuItem } from '../types'

export type MenuCardVariant =
  | 'editorial-horizontal'
  | 'photographic'
  | 'minimal-ivory'
  | 'dark-cinematic'

type Props = {
  item: MenuItem
  quantity: number
  variant?: MenuCardVariant
  onAdd: () => void
  onIncrement: () => void
  onDecrement: () => void
  onSelectItem: (item: MenuItem) => void
}

export default function MenuCard({
  item,
  quantity,
  variant = 'minimal-ivory',
  onAdd,
  onIncrement,
  onDecrement,
  onSelectItem,
}: Props) {
  const description = getItemDescription(item)
  const isUnavailable = item.isAvailable === false || item.available === false

  return (
    <article
      className={`menu-card menu-card--${variant} ${quantity > 0 ? 'in-cart' : ''} ${
        isUnavailable ? 'is-unavailable' : ''
      }`}
    >
      <div
        className="food-art"
        onClick={() => onSelectItem(item)}
        role="button"
        tabIndex={0}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelectItem(item)
          }
        }}
        aria-label={`View details for ${item.name}`}
      >
        <FoodVisual item={item} size="card" />
        <div className="food-badges">
          {item.featured && <span className="badge-popular">Signature</span>}
          {isUnavailable ? (
            <span className="badge-unavailable">UNAVAILABLE RIGHT NOW</span>
          ) : (
            item.needsPriceReview && (
              <span
                className="badge-review"
                title="Transcribed price flagged for menu verification"
              >
                <AlertCircle size={10} aria-hidden="true" /> Verify
              </span>
            )
          )}
        </div>
        <span className="food-view-pill" aria-hidden="true">
          <Eye size={11} /> View
        </span>
      </div>

      <div className="menu-card-body">
        <div className="item-name-row">
          <span
            className={item.isVeg ? 'veg-mark' : 'nonveg-mark'}
            title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
            aria-label={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
          >
            <span />
          </span>
          <h3 onClick={() => onSelectItem(item)}>{item.name}</h3>
        </div>

        <p className="item-description">{description}</p>

        <div className="card-bottom">
          <strong className="item-price">
            {restaurantConfig.currencySymbol}
            {item.price}
          </strong>

          <div className="card-actions-group">
            {isUnavailable ? (
              <button
                type="button"
                className="add-button is-disabled"
                disabled
                aria-disabled="true"
              >
                Unavailable
              </button>
            ) : quantity === 0 ? (
              <button
                type="button"
                className="add-button"
                onClick={onAdd}
                aria-label={`Add ${item.name} to cart`}
              >
                <Plus size={14} aria-hidden="true" />
                <span>ADD</span>
              </button>
            ) : (
              <div
                className="quantity-control"
                role="group"
                aria-label={`Quantity for ${item.name}`}
              >
                <button
                  type="button"
                  onClick={onDecrement}
                  aria-label={`Decrease quantity of ${item.name}`}
                >
                  −
                </button>
                <b aria-live="polite">{quantity}</b>
                <button
                  type="button"
                  onClick={onIncrement}
                  aria-label={`Increase quantity of ${item.name}`}
                >
                  +
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
