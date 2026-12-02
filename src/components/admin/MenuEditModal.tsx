import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { getFoodImageUrl } from '../../data/foodImages'
import { getItemDescription } from '../../data/menuDescriptions'
import type { UpdateMenuItemInput } from '../../services/menuService'
import type { MenuCategory, MenuItem } from '../../types'

type Props = {
  item: MenuItem | null
  categories: MenuCategory[]
  onClose: () => void
  onSave: (itemId: string, updates: UpdateMenuItemInput) => void
}

export default function MenuEditModal({ item, categories, onClose, onSave }: Props) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState('')
  const [isVeg, setIsVeg] = useState(true)
  const [isAvailable, setIsAvailable] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!item) return
    setName(item.name)
    setCategory(item.category)
    setPrice(String(item.price))
    setDescription(item.description ?? getItemDescription(item))
    setImage(item.image ?? getFoodImageUrl(item))
    setIsVeg(item.isVeg)
    setIsAvailable(item.isAvailable !== false && item.available !== false)
    setError(null)

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [item, onClose])

  if (!item) return null

  const editableCategories = categories.filter(c => c.id !== 'all')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError('Dish name cannot be empty.')
      return
    }

    const parsedPrice = Number(price)
    if (price.trim() === '' || !Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Price must be a valid non-negative number.')
      return
    }

    if (!editableCategories.some(c => c.id === category)) {
      setError('Please select a valid category.')
      return
    }

    onSave(item.id, {
      name: trimmedName,
      category,
      price: Math.round(parsedPrice),
      description: description.trim(),
      image: image.trim(),
      isVeg,
      isAvailable,
    })
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose} role="presentation">
      <div
        className="menu-edit-modal"
        onMouseDown={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Edit ${item.name}`}
      >
        <div className="menu-edit-header">
          <div>
            <span className="eyebrow">MENU MANAGEMENT</span>
            <h2>Edit Dish</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close edit modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="menu-edit-form" noValidate>
          {error && (
            <div className="menu-edit-error" role="alert">
              {error}
            </div>
          )}

          <div className="menu-edit-grid">
            <div className="form-field">
              <label htmlFor="edit-dish-name">Dish Name *</label>
              <input
                id="edit-dish-name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                maxLength={100}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-dish-category">Category *</label>
              <select
                id="edit-dish-category"
                value={category}
                onChange={e => setCategory(e.target.value)}
              >
                {editableCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="edit-dish-price">Price (₹ INR) *</label>
              <input
                id="edit-dish-price"
                type="number"
                min={0}
                step={1}
                value={price}
                onChange={e => setPrice(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-dish-dietary">Dietary Indicator</label>
              <select
                id="edit-dish-dietary"
                value={isVeg ? 'veg' : 'nonveg'}
                onChange={e => setIsVeg(e.target.value === 'veg')}
              >
                <option value="veg">Vegetarian</option>
                <option value="nonveg">Non-Vegetarian</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="edit-dish-desc">Description</label>
            <textarea
              id="edit-dish-desc"
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              maxLength={240}
            />
          </div>

          <div className="form-field">
            <label htmlFor="edit-dish-image">Food Image URL</label>
            <input
              id="edit-dish-image"
              type="url"
              value={image}
              onChange={e => setImage(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="form-field availability-toggle-row">
            <span>Availability Status</span>
            <div className="availability-segmented" role="group" aria-label="Availability status">
              <button
                type="button"
                className={isAvailable ? 'seg-btn active-avail' : 'seg-btn'}
                onClick={() => setIsAvailable(true)}
              >
                AVAILABLE
              </button>
              <button
                type="button"
                className={!isAvailable ? 'seg-btn active-unavail' : 'seg-btn'}
                onClick={() => setIsAvailable(false)}
              >
                UNAVAILABLE
              </button>
            </div>
          </div>

          <div className="menu-edit-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
