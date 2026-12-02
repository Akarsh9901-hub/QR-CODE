import { useState } from 'react'
import { getFoodImageUrl } from '../data/foodImages'
import type { MenuItem } from '../types'

type Props = {
  item: MenuItem
  size?: 'card' | 'thumb' | 'detail'
}

export default function FoodVisual({ item, size = 'card' }: Props) {
  const [imgFailed, setImgFailed] = useState(false)
  const imageUrl = getFoodImageUrl(item)

  if (!imgFailed && imageUrl) {
    return (
      <div className={`food-visual food-visual--${size} has-image`}>
        <img
          src={imageUrl}
          alt={item.name}
          loading={size === 'detail' ? 'eager' : 'lazy'}
          className="food-visual-img"
          onError={() => setImgFailed(true)}
        />
      </div>
    )
  }

  return (
    <div className={`food-visual food-visual--${size} is-fallback`} aria-hidden="true">
      <span className="food-monogram">{item.name.slice(0, 1).toUpperCase()}</span>
    </div>
  )
}
