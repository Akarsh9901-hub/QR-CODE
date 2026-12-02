# Dhruti's Cafe & Fine Dine — Digital Menu

A responsive React + TypeScript + Vite starter for the cafe's QR-based digital menu.

## Requirements
- Node.js 20.19+ or 22.12+
- npm

## Install and run
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (usually http://localhost:5173).

## Production build
```bash
npm run build
npm run preview
```

## Table QR support
The app reads `?table=01` from the URL. Example:
`https://your-domain.com/?table=01`

Create a different QR code for each table using your deployed URL and table parameter.

## Where to edit the menu
Edit `src/data/menu.ts`. The menu content has been transcribed from the supplied menu photos as a starter. Please verify every item and price against the original printed menu before publishing.

## Important current limitations
This is a frontend starter. Cart actions work in the browser, but orders are not yet saved or sent to the owner/kitchen. Payment, authentication, real-time notifications, inventory, admin dashboard and review submission require a backend and must be added in a later phase. Do not accept real payments using this demo.

## Antigravity build prompt
Read the entire project before changing anything. Continue this project rather than replacing its architecture. Keep React, TypeScript and Vite. Build a polished, mobile-first QR ordering experience for Dhruti's Cafe & Fine Dine. Preserve the existing restaurant name, green/cream/gold visual direction, category navigation, search, cart quantity controls and table number read from the URL query parameter. Use `src/data/menu.ts` as the single source of truth for menu items. Do not invent menu items or prices; flag uncertain transcription for manual review. Keep components small and typed. Ensure keyboard accessibility, responsive layouts, empty-cart states, loading/error states where relevant, and run `npm run build` after changes. Do not claim that checkout, payment, or order routing works until a real backend has been integrated.
