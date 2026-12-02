# Menu Verification Report — Dhruti's Cafe & Fine Dine

This report documents items and categories in `src/data/menu.ts` that require manual verification against the printed restaurant menu before publishing.

## 1. Flagged Prices (`needsPriceReview: true`)

| Item ID | Name | Category | Transcribed Price | Reason for Review |
| :--- | :--- | :--- | :--- | :--- |
| `ghee-masala-dosa` | Ghee Masala Dosa | `dosa` | ₹60 | Listed lower than `Plain Dosa` (₹50) / `Masala Dosa` (₹70) / `Ghee Plain Dosa` (₹110); verify against printed menu. |
| `ragi-masala-dosa-2` | Ragi Masala Dosa | `dosa` | ₹80 | Duplicate entry of `ragi-masala-dosa` (also ₹80) in `src/data/menu.ts`. |

## 2. Categories Without Items

The following categories exist in `src/data/menu.ts` and are preserved in the navigation, but currently contain **0 items**:
- **Tandoori Appetizers** (`tandoori`)
- **Gravies** (`gravies`)

Action: Add the dishes and verified INR prices for `tandoori` and `gravies` in `src/data/menu.ts` (and re-run seed if using Supabase).

## 3. Image Assets

- Individual stock food URLs are configured in `src/data/foodImages.ts` for all 123 items.
- The local asset manifest (`public/images/<category>/<slug>.jpg` + photography prompts) is exported in `src/data/imageManifest.ts` for future bespoke photography.
