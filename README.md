# Khushboo Collection

React storefront and Express/MongoDB admin studio. Storefront photography is delivered through Cloudinary and image metadata and the administrator account are stored in MongoDB.

## Local setup

1. Keep `.env` private. If setting up a new machine, copy `.env.example` to `.env` and provide working MongoDB and Cloudinary credentials, a random JWT secret (at least 32 characters), the admin bootstrap credentials, and the PayU merchant key and salt. Keep `PAYU_ENV=test` while testing; change it to `production` only when the production PayU account is ready. PayU and Cloudinary secrets are read only by the server and are never included in browser code.
2. Install with `npm install`.
3. Run `npm run dev`; open http://localhost:5173. The private image studio is at http://localhost:5173/admin.

On the first successful server start, the configured administrator is created in MongoDB with a bcrypt-hashed password. On later starts, the account is not silently reset. Set valid Cloudinary credentials before uploading or deleting images, then restart the server. Image uploads are delivered using Cloudinary automatic format and quality optimization.

The storefront collection is a product catalog grouped into Festive Edit, Sarees, and Celebration Wear. Selecting a product opens its detail page and photo gallery. Products, prices, descriptions, inventory, and up to eight product photos per upload are managed in the admin Products section; image crops automatically fill the storefront cards. Customers can add a product to their bag and continue to the dedicated guest checkout page. PayU handles online payment; customer contact and delivery details, order items, payment status, and fulfillment status appear in the admin Orders section. Checkout reserves stock for 30 minutes while payment is pending. The storefront Get in touch link opens a contact form; submitted inquiries are saved in MongoDB and listed in the admin Leads section.

Image placements include Hero, Festive Edit, Sarees, Celebration Wear, Campaign, Craftsmanship, and Best of Our Outfits. The three images for the separate Our Story page are managed together in the admin's Our Story section as Image 1, Image 2, and Image 3. Upload up to eight images together to the Hero placement; they appear in an automatically rotating homepage slideshow. Best of Our Outfits displays eight uploaded images at a time in an animated gallery and automatically rotates through additional images; its larger three-column layout and uploads are managed from the admin. Our Story is a separate page linked from the storefront navigation. The View & Showcase section appears below the homepage hero; it displays five videos at once with horizontal scrolling for additional videos, and videos autoplay muted and looped (visitors can use the player controls). Upload MP4, MOV, or WebM files (up to 100 MB) from the admin's View & Showcase section. Videos are added to the end of the carousel. Upload and removal require an authenticated admin session.

For production, set `NODE_ENV=production`, `CLIENT_ORIGIN`, and all secrets through your host's environment settings. Build with `npm run build` and start the API with `npm start`; Express serves `client/dist`.
