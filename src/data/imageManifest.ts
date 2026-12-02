import { menuItems } from './menu'

export type ImageAssetEntry = {
  itemId: string
  itemName: string
  category: string
  targetPath: string
  prompt: string
}

/**
 * Organized 123-item image asset manifest for replacing stock photography
 * with custom-shot or generated local assets under public/images/<category>/<slug>.jpg.
 */
export const imageAssetManifest: ImageAssetEntry[] = menuItems.map(item => ({
  itemId: item.id,
  itemName: item.name,
  category: item.category,
  targetPath: `/images/${item.category}/${item.id}.jpg`,
  prompt: `Editorial luxury Indian restaurant food photography of ${item.name}, served on fine ceramic or brassware, warm cinematic lighting, natural textures, shallow depth of field, dark moody cafe table background, 4k.`,
}))
