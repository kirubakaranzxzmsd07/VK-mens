-- ==============================================================================
-- VK FOR MEN — 003: 7-Category Under-INR-999 Menswear Catalog Seed
-- Categories strictly: Shirts, T-Shirts, Trousers, Pants, Polo T-Shirts, Hoodies, Gym Wear
-- All 36 products are priced strictly under INR 1,000 (INR 449 - INR 999).
-- ==============================================================================

-- Clean existing sample catalog rows before re-seeding
delete from public.products where is_sample_catalog = true;
delete from public.categories where slug in ('tailoring','shirting','knitwear','outerwear','suits-blazers','formal-shirts','tailored-trousers','knitwear-turtlenecks','jackets-coats');

-- Categories (7)
insert into public.categories (id, name, slug, description, image_url, display_order, is_active)
values
  ('11111111-1111-4111-8111-111111111101', 'Shirts', 'shirts', 'Crisp French-cuff poplin, band-collar linen, brushed check, and everyday Oxford shirts.', '/images/catalog/cat-shirts.jpg', 1, true),
  ('11111111-1111-4111-8111-111111111102', 'T-Shirts', 't-shirts', 'Heavyweight combed-cotton crew-neck, sandstone ribbed, and drop-shoulder essentials.', '/images/catalog/cat-t-shirts.jpg', 2, true),
  ('11111111-1111-4111-8111-111111111103', 'Trousers', 'trousers', 'Double-pleated wool blend, tapered formal, and tailored linen trousers.', '/images/catalog/cat-trousers.jpg', 3, true),
  ('11111111-1111-4111-8111-111111111104', 'Pants', 'pants', 'Relaxed stone chinos, multi-pocket olive cargos, and five-pocket everyday pants.', '/images/catalog/cat-pants.jpg', 4, true),
  ('11111111-1111-4111-8111-111111111105', 'Polo T-Shirts', 'polo-t-shirts', 'Textured piqué cotton, knit open-collar, and tipped smart casual polos.', '/images/catalog/cat-polo-t-shirts.jpg', 5, true),
  ('11111111-1111-4111-8111-111111111106', 'Hoodies', 'hoodies', 'Heavyweight brushed-fleece minimalist pullover and streetwear hoodies.', '/images/catalog/cat-hoodies.jpg', 6, true),
  ('11111111-1111-4111-8111-111111111107', 'Gym Wear', 'gym-wear', 'Moisture-wicking training tees, athletic shorts, and compression tanks.', '/images/catalog/cat-gym-wear.jpg', 7, true)
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  description = excluded.description,
  image_url = excluded.image_url,
  display_order = excluded.display_order,
  is_active = true;

-- Products (36 items across 7 categories, all under INR 1,000)
insert into public.products (id, category_id, name, slug, subtitle, description, fabric_care, fit_notes, base_price, compare_at_price, is_featured, is_new_arrival, is_active, is_sample_catalog)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101', 'Crisp White French-Cuff Shirt', 'crisp-white-french-cuff-shirt', 'Long-Staple Cotton Poplin', 'Tailored formal shirt in crisp white cotton poplin featuring a structured spread collar and double-button cuffs.', '100% Cotton Poplin. Machine wash cold, line dry.', 'Tailored modern cut.', 899.00, 999.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101', 'Rolled-Sleeve Everyday Oxford Shirt', 'rolled-sleeve-everyday-oxford-shirt', 'Breathable Washed Oxford', 'Versatile casual button-down Oxford shirt washed for soft all-day comfort from desk to evening.', '100% Combed Oxford Cotton. Cold gentle wash.', 'Relaxed smart-casual silhouette.', 799.00, 949.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101', 'Ivory Band-Collar Linen Shirt', 'sky-pinstripe-formal-shirt', 'Sunlit Washed Linen Blend', 'Minimalist ivory band-collar shirt with rolled sleeves crafted in breathable long-staple linen cotton.', '70% Cotton, 30% Linen. Cold machine wash.', 'Structured slim-regular tailoring.', 849.00, 999.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101', 'Espresso Silk-Weave Drape Shirt', 'indigo-slate-check-poplin-shirt', 'Matte Tailored Overshirt', 'Deep espresso button-down woven with a fluid drape designed for architectural smart-casual layering.', '100% Mercerized Cotton Twill. Machine wash cold.', 'Everyday tapered fit.', 749.00, 949.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111101', 'Oxblood & Obsidian Check Shirt', 'oxblood-obsidian-check-shirt', 'Brushed Heritage Flannel', 'Bold burgundy-crimson and obsidian buffalo-check button-down woven in soft brushed cotton flannel.', '100% Brushed Cotton Flannel. Cold wash separately.', 'Relaxed overshirt cut.', 899.00, 999.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111101', 'Sage Olive Poplin Button-Down Shirt', 'botanical-navy-short-sleeve-resort-shirt', 'Matte Combed Cotton Poplin', 'Crisp matte olive dress button-down woven in breathable cotton poplin with tonal buttons.', '100% Combed Cotton Poplin. Machine wash cold.', 'Tailored regular drape.', 699.00, 899.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111102', 'Essential Heavyweight Crew T-Shirt', 'essential-heavyweight-crew-t-shirt', '240 GSM Combed Supima Cotton', 'Clean architectural crew-neck t-shirt cut in dense 240 GSM combed cotton jersey with a reinforced rib collar.', '100% Combed Cotton. Machine wash cold inside out.', 'Regular structured tee block.', 599.00, 799.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111102', 'Heather Grey Supima Crew Tee', 'athletic-stretch-supima-white-tee', 'Contour Jersey Knit', 'Tapered everyday heather grey crew t-shirt with clean sleeve hem and soft elastane recovery for athletic proportions.', '95% Cotton, 5% Elastane. Cold wash.', 'Athletic contoured fit.', 499.00, 699.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111102', 'Sandstone Ribbed Knit Crew T-Shirt', 'sage-olive-combed-cotton-t-shirt', 'Combed Micro-Rib Knit', 'Warm sandstone-beige ribbed knit crew-neck t-shirt delivering structured collar recovery and soft drape.', '100% Bio-Washed Combed Cotton. Dry flat.', 'Classic everyday regular fit.', 549.00, 749.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111102', 'Relaxed Drop-Shoulder Studio Tee', 'relaxed-drop-shoulder-studio-tee', 'Boxy Oversized 260 GSM', 'Architectural oversized studio t-shirt with dropped shoulders, thick bound neckline, and clean boxy drape.', '100% Heavy Jersey Cotton. Machine wash cold.', 'Relaxed oversized street fit.', 649.00, 849.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111102', 'Monochrome Obsidian Crew T-Shirt', 'monochrome-obsidian-crew-t-shirt', 'Deep Dyed Matte Black', 'Deep-dyed obsidian black crew t-shirt tailored as a refined standalone tee or base layer.', '100% Ring-Spun Cotton. Wash dark colours separately.', 'Slim-regular tailored block.', 499.00, 699.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111103', 'Studio Pleated Wool-Blend Trouser', 'studio-ribbed-twill-dress-trouser', 'Crisp Tailored Blend Twill', 'Relaxed full-length double-pleated charcoal trouser crafted for sharp drape over leather footwear.', 'Structured Poly-Viscose Twill. Dry clean or gentle cold cycle.', 'Mid-rise with wide tailored drape.', 999.00, null, true, true, true, true),
  ('22222222-2222-4222-8222-222222222213', '11111111-1111-4111-8111-111111111103', 'Travertine Double-Pleated Trouser', 'classic-tailored-charcoal-trouser', 'Pressed Center Crease', 'Refined tailored medium-grey double-pleated trouser crafted to drape cleanly over leather loafers.', 'Breathable Suiting Twill. Cold delicate wash.', 'Tailored straight formal leg.', 949.00, 999.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222214', '11111111-1111-4111-8111-111111111103', 'Obsidian Architectural Suit Trouser', 'slate-relaxed-pleated-trouser', 'Matte Wool-Touch Tailoring', 'Sharp midnight-charcoal tailored trouser structured with a crisp front crease and generous thigh ease.', 'Brushed Cotton-Blend Weave. Machine wash cold.', 'Relaxed ankle-tapered leg.', 849.00, 999.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222215', '11111111-1111-4111-8111-111111111103', 'Midnight Navy Tapered Formal Trouser', 'houndstooth-formal-ankle-trouser', 'Micro-Crease Tailoring', 'Crisp midnight navy tapered ankle dress trouser crafted for clean pairing with dress shirts or knit polos.', 'Structured Cotton Blend. Gentle wash or dry clean.', 'Clean slim ankle length.', 949.00, 999.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222216', '11111111-1111-4111-8111-111111111103', 'Ivory Tailored Colonnade Trouser', 'midnight-ink-straight-dress-trouser', 'Double-Pleat Linen Tailoring', 'Relaxed ivory tailored formal trouser finished with deep double pleats, belt loops, and side pockets.', 'Linen-Cotton Suiting Blend. Cold delicate wash.', 'Modern tailored straight cut.', 899.00, 999.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222217', '11111111-1111-4111-8111-111111111104', 'Sandstone Relaxed Everyday Chino Pants', 'ochre-tapered-chino-pants', 'Soft Washed Cotton Twill', 'Relaxed light-stone cotton twill pants cut cleanly for pairing with knitwear, coats, or studio tees.', '98% Cotton, 2% Elastane. Cold gentle wash.', 'Tapered slim-regular fit.', 799.00, 999.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222218', '11111111-1111-4111-8111-111111111104', 'Olive Utility Multi-Pocket Cargo Pants', 'olive-utility-multi-pocket-cargo-pants', 'Structured Ripstop Cotton', 'Clean-profile olive green utility cargo pants featuring low-bulk bellows pockets, articulated knees, and tapered hems.', '100% Combed Twill Ripstop. Cold machine wash.', 'Relaxed utility taper.', 899.00, 999.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222219', '11111111-1111-4111-8111-111111111104', 'Raw Obsidian 5-Pocket Everyday Pants', 'raw-slate-five-pocket-everyday-pants', 'Soft Washed Stretch Twill', 'Durable five-pocket straight everyday pants with clean matte obsidian black finish and ankle taper.', '99% Cotton, 1% Elastane. Cold gentle wash.', 'Classic straight 5-pocket cut.', 749.00, 949.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222220', '11111111-1111-4111-8111-111111111104', 'Warm Umber Relaxed Twill Pants', 'charcoal-drawstring-lounge-pants', 'Brushed Earth-Tone Wide Twill', 'Structured espresso-umber relaxed casual pants crafted in brushed cotton twill for weekend travel and city wear.', '100% Brushed Cotton Twill. Cold wash.', 'Easy relaxed tapered cut.', 699.00, 899.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222221', '11111111-1111-4111-8111-111111111104', 'Warm Stone Smart-Fit Chino Pants', 'warm-stone-smart-fit-chino-pants', 'Peached Cotton Twill', 'Peached neutral stone chinos cut cleanly through the hip and knee for daily wear under polos or tees.', '98% Cotton, 2% Lycra. Cold wash.', 'Tapered smart casual.', 849.00, 999.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222222', '11111111-1111-4111-8111-111111111105', 'Midnight Navy Textured Piqué Polo', 'signature-zip-collar-pique-polo', 'Honeycomb Mercerized Piqué', 'Textured midnight navy short-sleeve piqué polo knitted with crisp tailored ribbing and breathable weave.', '100% Mercerized Cotton. Gentle cold wash.', 'Tailored athletic-slim silhouette.', 799.00, 999.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222223', '11111111-1111-4111-8111-111111111105', 'Pure White Knit-Collar Polo T-Shirt', 'pure-white-knit-collar-polo', 'Breathable Honeycomb Knit', 'Crisp pure white knitted polo crafted with an open structured collar and fitted ribbed cuffs.', '100% Combed Cotton Knit. Lay flat to dry.', 'Classic tailored smart-casual fit.', 699.00, 899.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222224', '11111111-1111-4111-8111-111111111105', 'Obsidian Piqué Three-Button Polo', 'obsidian-pique-three-button-polo', 'Matte Charcoal-Black Piqué', 'Timeless obsidian black cotton piqué polo finished with dyed tonal buttons and breathable side vents.', '100% Double-Knit Piqué Cotton. Cold wash.', 'Clean structured chest and bicep cut.', 749.00, 949.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222225', '11111111-1111-4111-8111-111111111105', 'Slate-Charcoal Knit Collar Polo', 'ice-mist-honeycomb-collar-polo', 'Breathable Piqué Knit', 'Airy micro-honeycomb piqué polo in slate charcoal tones crafted for warm summers and smart evening dinners.', '100% Breathable Cotton. Gentle wash.', 'Regular smart cut.', 649.00, 849.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222226', '11111111-1111-4111-8111-111111111105', 'Terracotta Combed-Cotton Smart Polo', 'everyday-combed-cotton-smart-polo', 'Tipped Two-Button Placket', 'Ultra-soft combed-cotton polo in dusty terracotta with contrast white collar tipping engineered to hold shape.', '100% Cotton Piqué. Machine wash cold.', 'True-to-size regular fit.', 599.00, 799.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222227', '11111111-1111-4111-8111-111111111106', 'Stone Oatmeal Heavyweight Fleece Hoodie', 'alabaster-heavyweight-fleece-hoodie', '420 GSM Loopback Cotton', 'Minimalist stone oatmeal pullover hoodie constructed in 420 GSM brushed loopback cotton with double-layered hood and kangaroo pocket.', '100% Cotton Fleece. Cold gentle wash, dry flat.', 'Relaxed dropped-shoulder block.', 949.00, 999.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222228', '11111111-1111-4111-8111-111111111106', 'Obsidian Heavyweight Pullover Hoodie', 'minimalist-chalk-kangaroo-hoodie', 'Brushed Interior Drawcord', 'Jet-black essential pullover hoodie featuring matte black cord tips, wide ribbed cuffs, kangaroo pocket, and warm brushed fleece.', '85% Cotton, 15% Polyester Fleece. Cold wash.', 'Structured regular hoodie fit.', 899.00, 999.00, true, false, true, true),
  ('22222222-2222-4222-8222-222222222229', '11111111-1111-4111-8111-111111111106', 'Botanical Olive Loopback Hoodie', 'winter-brushed-fleece-crew-pullover', 'Thick Brushed Loopback Hoodie', 'Minimalist sage-olive pullover hoodie cut in heavyweight loopback fleece with structured two-piece hood and wide ribbing.', '100% Cotton Fleece. Machine wash cold.', 'Relaxed everyday fleece cut.', 849.00, 999.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222230', '11111111-1111-4111-8111-111111111106', 'Terracotta Rust Heavyweight Hoodie', 'amber-street-drop-fleece-hoodie', 'Burnt Clay Streetwear Fleece', 'Rich terracotta-rust heavyweight pullover hoodie finished with clean double-needle seams and structured kangaroo pocket.', '100% Loopback Cotton. Wash inside out cold.', 'Oversized street silhouette.', 949.00, 999.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222231', '11111111-1111-4111-8111-111111111106', 'Slate Charcoal Full-Zip Hoodie', 'obsidian-drop-shoulder-fleece-pullover', 'Heavyweight Full-Zip Fleece Layer', 'Charcoal-slate full-zip brushed fleece hoodie crafted with twin front welt pockets for easy everyday layering.', '100% Heavy Cotton Fleece. Cold wash.', 'Drop-shoulder relaxed drape.', 799.00, 999.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222232', '11111111-1111-4111-8111-111111111107', 'Sandstone & Black Performance Gym Set', 'oxblood-charcoal-performance-gym-set', 'Quick-Dry Performance Blend', 'Moisture-wicking stone training tee paired with black four-way stretch athletic shorts.', '90% Performance Poly, 10% Elastane. Cold wash.', 'Athletic contoured fit.', 749.00, 949.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222233', '11111111-1111-4111-8111-111111111107', 'Dry-Fit Compression Training Tank', 'dry-fit-compression-training-tank', 'Lightweight Sweat-Wicking Tank', 'Featherweight matte black ribbed training tank engineered for unrestricted upper-body mobility during strength sessions.', '88% Recycled Poly, 12% Spandex. Do not iron.', 'Fitted athletic compression block.', 449.00, 649.00, true, true, true, true),
  ('22222222-2222-4222-8222-222222222234', '11111111-1111-4111-8111-111111111107', 'Matte Charcoal Performance Tee & Shorts', 'aero-weave-seven-inch-gym-shorts', 'Four-Way Stretch Training Kit', 'Quick-dry matte charcoal performance training tee and 7-inch black athletic shorts built for barbell training.', '92% Nylon Stretch, 8% Spandex. Cold gentle wash.', 'Athletic above-knee 7-inch cut.', 549.00, 749.00, false, true, true, true),
  ('22222222-2222-4222-8222-222222222235', '11111111-1111-4111-8111-111111111107', 'Concrete Studio Aero Performance Tee', 'heavy-lift-breathable-mesh-gym-tee', 'Lightweight Sweat-Wicking Jersey', 'Fitted charcoal athletic crewneck t-shirt built for high-output conditioning and minimal studio sessions.', '86% Technical Nylon, 14% Elastane. Line dry.', 'Athletic performance cut.', 699.00, 899.00, false, false, true, true),
  ('22222222-2222-4222-8222-222222222236', '11111111-1111-4111-8111-111111111107', 'Monochrome Endurance Training Shorts', 'ultra-light-wicking-gym-singlet', 'Stretch Mobility Calisthenics Shorts', 'Minimalist obsidian training shorts engineered with side mobility vents for bar pull-ups and endurance sessions.', '65% Combed Cotton, 30% Poly, 5% Spandex. Cold wash.', 'Trim active fit.', 499.00, 699.00, false, true, true, true)
on conflict (id) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  slug = excluded.slug,
  subtitle = excluded.subtitle,
  description = excluded.description,
  fabric_care = excluded.fabric_care,
  fit_notes = excluded.fit_notes,
  base_price = excluded.base_price,
  compare_at_price = excluded.compare_at_price,
  is_featured = excluded.is_featured,
  is_new_arrival = excluded.is_new_arrival,
  is_active = true;

-- Product Images
insert into public.product_images (product_id, url, alt_text, colour, sort_order, is_primary)
values
  ('22222222-2222-4222-8222-222222222201', '/images/catalog/cat-shirts.jpg', 'Crisp White French-Cuff Shirt', 'Crisp White', 0, true),
  ('22222222-2222-4222-8222-222222222202', '/images/catalog/shirt-oxford-rolled.jpg', 'Rolled-Sleeve Everyday Oxford Shirt', 'Warm Alabaster', 0, true),
  ('22222222-2222-4222-8222-222222222203', '/images/catalog/shirt-ivory-linen.jpg', 'Ivory Band-Collar Linen Shirt', 'Warm Ivory', 0, true),
  ('22222222-2222-4222-8222-222222222204', '/images/catalog/shirt-espresso-drape.jpg', 'Espresso Silk-Weave Drape Shirt', 'Espresso Umber', 0, true),
  ('22222222-2222-4222-8222-222222222205', '/images/catalog/shirt-oxblood-check.jpg', 'Oxblood & Obsidian Check Shirt', 'Heritage Oxblood', 0, true),
  ('22222222-2222-4222-8222-222222222206', '/images/catalog/shirt-olive-poplin.jpg', 'Sage Olive Poplin Button-Down Shirt', 'Deep Olive', 0, true),
  ('22222222-2222-4222-8222-222222222207', '/images/catalog/cat-t-shirts.jpg', 'Essential Heavyweight Crew T-Shirt', 'Alabaster White', 0, true),
  ('22222222-2222-4222-8222-222222222208', '/images/catalog/tee-heather-grey.jpg', 'Heather Grey Supima Crew Tee', 'Heather Grey', 0, true),
  ('22222222-2222-4222-8222-222222222209', '/images/catalog/tee-sandstone-rib.jpg', 'Sandstone Ribbed Knit Crew T-Shirt', 'Warm Sandstone', 0, true),
  ('22222222-2222-4222-8222-222222222210', '/images/catalog/tee-oversized-white.jpg', 'Relaxed Drop-Shoulder Studio Tee', 'Chalk White', 0, true),
  ('22222222-2222-4222-8222-222222222211', '/images/catalog/tee-black-atelier.jpg', 'Monochrome Obsidian Crew T-Shirt', 'Obsidian Ink', 0, true),
  ('22222222-2222-4222-8222-222222222212', '/images/catalog/trouser-atelier-charcoal.jpg', 'Studio Pleated Wool-Blend Trouser', 'Charcoal Stone', 0, true),
  ('22222222-2222-4222-8222-222222222213', '/images/catalog/cat-trousers.jpg', 'Travertine Double-Pleated Trouser', 'Travertine Grey', 0, true),
  ('22222222-2222-4222-8222-222222222214', '/images/catalog/trouser-obsidian-tailored.jpg', 'Obsidian Architectural Suit Trouser', 'Midnight Charcoal', 0, true),
  ('22222222-2222-4222-8222-222222222215', '/images/catalog/trouser-navy-tapered.jpg', 'Midnight Navy Tapered Formal Trouser', 'Midnight Navy', 0, true),
  ('22222222-2222-4222-8222-222222222216', '/images/catalog/trouser-ivory-linen.jpg', 'Ivory Tailored Colonnade Trouser', 'Tailored Ivory', 0, true),
  ('22222222-2222-4222-8222-222222222217', '/images/catalog/cat-pants.jpg', 'Sandstone Relaxed Everyday Chino Pants', 'Light Stone', 0, true),
  ('22222222-2222-4222-8222-222222222218', '/images/catalog/pants-olive-cargo.jpg', 'Olive Utility Multi-Pocket Cargo Pants', 'Field Olive', 0, true),
  ('22222222-2222-4222-8222-222222222219', '/images/catalog/pants-obsidian-tapered.jpg', 'Raw Obsidian 5-Pocket Everyday Pants', 'Charcoal Black', 0, true),
  ('22222222-2222-4222-8222-222222222220', '/images/catalog/pants-umber-twill.jpg', 'Warm Umber Relaxed Twill Pants', 'Warm Umber', 0, true),
  ('22222222-2222-4222-8222-222222222221', '/images/catalog/pants-limestone-chino.jpg', 'Warm Stone Smart-Fit Chino Pants', 'Warm Cream', 0, true),
  ('22222222-2222-4222-8222-222222222222', '/images/catalog/cat-polo-t-shirts.jpg', 'Midnight Navy Textured Piqué Polo', 'Midnight Navy', 0, true),
  ('22222222-2222-4222-8222-222222222223', '/images/catalog/polo-white-knit.jpg', 'Pure White Knit-Collar Polo T-Shirt', 'Pure White', 0, true),
  ('22222222-2222-4222-8222-222222222224', '/images/catalog/polo-obsidian-pique.jpg', 'Obsidian Piqué Three-Button Polo', 'Obsidian Black', 0, true),
  ('22222222-2222-4222-8222-222222222225', '/images/catalog/polo-slate-pique.jpg', 'Slate-Charcoal Knit Collar Polo', 'Slate Charcoal', 0, true),
  ('22222222-2222-4222-8222-222222222226', '/images/catalog/polo-terracotta-knit.jpg', 'Terracotta Combed-Cotton Smart Polo', 'Terracotta Rose', 0, true),
  ('22222222-2222-4222-8222-222222222227', '/images/catalog/cat-hoodies.jpg', 'Stone Oatmeal Heavyweight Fleece Hoodie', 'Stone Oatmeal', 0, true),
  ('22222222-2222-4222-8222-222222222228', '/images/catalog/hoodie-black-fleece.jpg', 'Obsidian Heavyweight Pullover Hoodie', 'Obsidian Black', 0, true),
  ('22222222-2222-4222-8222-222222222229', '/images/catalog/hoodie-olive-terry.jpg', 'Botanical Olive Loopback Hoodie', 'Botanical Olive', 0, true),
  ('22222222-2222-4222-8222-222222222230', '/images/catalog/hoodie-terracotta-knit.jpg', 'Terracotta Rust Heavyweight Hoodie', 'Burnt Terracotta', 0, true),
  ('22222222-2222-4222-8222-222222222231', '/images/catalog/hoodie-slate-zip.jpg', 'Slate Charcoal Full-Zip Hoodie', 'Slate Charcoal', 0, true),
  ('22222222-2222-4222-8222-222222222232', '/images/catalog/cat-gym-wear.jpg', 'Sandstone & Black Performance Gym Set', 'Sandstone Slate', 0, true),
  ('22222222-2222-4222-8222-222222222233', '/images/catalog/gym-black-tank.jpg', 'Dry-Fit Compression Training Tank', 'Obsidian Black', 0, true),
  ('22222222-2222-4222-8222-222222222234', '/images/catalog/gym-charcoal-lifting.jpg', 'Matte Charcoal Performance Tee & Shorts', 'Charcoal Black', 0, true),
  ('22222222-2222-4222-8222-222222222235', '/images/catalog/gym-concrete-tee.jpg', 'Concrete Studio Aero Performance Tee', 'Concrete Charcoal', 0, true),
  ('22222222-2222-4222-8222-222222222236', '/images/catalog/gym-monochrome-training.jpg', 'Monochrome Endurance Training Shorts', 'Noir Black', 0, true);

-- Product Variants
insert into public.product_variants (id, product_id, size, colour, colour_hex, sku, price, compare_at_price, weight_grams, is_available)
values
  ('33333333-3333-4333-8333-333333330101', '22222222-2222-4222-8222-222222222201', 'S', 'Crisp White', '#FFFFFF', 'VK-SHT-01-S', 899.00, 999.00, 320, true),
  ('33333333-3333-4333-8333-333333330102', '22222222-2222-4222-8222-222222222201', 'M', 'Crisp White', '#FFFFFF', 'VK-SHT-01-M', 899.00, 999.00, 320, true),
  ('33333333-3333-4333-8333-333333330103', '22222222-2222-4222-8222-222222222201', 'L', 'Crisp White', '#FFFFFF', 'VK-SHT-01-L', 899.00, 999.00, 320, true),
  ('33333333-3333-4333-8333-333333330104', '22222222-2222-4222-8222-222222222201', 'XL', 'Crisp White', '#FFFFFF', 'VK-SHT-01-XL', 899.00, 999.00, 320, true),
  ('33333333-3333-4333-8333-333333330201', '22222222-2222-4222-8222-222222222202', 'S', 'Warm Alabaster', '#F7F5F0', 'VK-SHT-02-S', 799.00, 949.00, 330, true),
  ('33333333-3333-4333-8333-333333330202', '22222222-2222-4222-8222-222222222202', 'M', 'Warm Alabaster', '#F7F5F0', 'VK-SHT-02-M', 799.00, 949.00, 330, true),
  ('33333333-3333-4333-8333-333333330203', '22222222-2222-4222-8222-222222222202', 'L', 'Warm Alabaster', '#F7F5F0', 'VK-SHT-02-L', 799.00, 949.00, 330, true),
  ('33333333-3333-4333-8333-333333330204', '22222222-2222-4222-8222-222222222202', 'XL', 'Warm Alabaster', '#F7F5F0', 'VK-SHT-02-XL', 799.00, 949.00, 330, true),
  ('33333333-3333-4333-8333-333333330301', '22222222-2222-4222-8222-222222222203', 'S', 'Warm Ivory', '#EDE6DC', 'VK-SHT-03-S', 849.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333330302', '22222222-2222-4222-8222-222222222203', 'M', 'Warm Ivory', '#EDE6DC', 'VK-SHT-03-M', 849.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333330303', '22222222-2222-4222-8222-222222222203', 'L', 'Warm Ivory', '#EDE6DC', 'VK-SHT-03-L', 849.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333330401', '22222222-2222-4222-8222-222222222204', 'M', 'Espresso Umber', '#3D312A', 'VK-SHT-04-M', 749.00, 949.00, 325, true),
  ('33333333-3333-4333-8333-333333330402', '22222222-2222-4222-8222-222222222204', 'L', 'Espresso Umber', '#3D312A', 'VK-SHT-04-L', 749.00, 949.00, 325, true),
  ('33333333-3333-4333-8333-333333330403', '22222222-2222-4222-8222-222222222204', 'XL', 'Espresso Umber', '#3D312A', 'VK-SHT-04-XL', 749.00, 949.00, 325, true),
  ('33333333-3333-4333-8333-333333330501', '22222222-2222-4222-8222-222222222205', 'S', 'Heritage Oxblood', '#5A1E28', 'VK-SHT-05-S', 899.00, 999.00, 380, true),
  ('33333333-3333-4333-8333-333333330502', '22222222-2222-4222-8222-222222222205', 'M', 'Heritage Oxblood', '#5A1E28', 'VK-SHT-05-M', 899.00, 999.00, 380, true),
  ('33333333-3333-4333-8333-333333330503', '22222222-2222-4222-8222-222222222205', 'L', 'Heritage Oxblood', '#5A1E28', 'VK-SHT-05-L', 899.00, 999.00, 380, true),
  ('33333333-3333-4333-8333-333333330504', '22222222-2222-4222-8222-222222222205', 'XL', 'Heritage Oxblood', '#5A1E28', 'VK-SHT-05-XL', 899.00, 999.00, 380, true),
  ('33333333-3333-4333-8333-333333330601', '22222222-2222-4222-8222-222222222206', 'S', 'Deep Olive', '#4B5338', 'VK-SHT-06-S', 699.00, 899.00, 280, true),
  ('33333333-3333-4333-8333-333333330602', '22222222-2222-4222-8222-222222222206', 'M', 'Deep Olive', '#4B5338', 'VK-SHT-06-M', 699.00, 899.00, 280, true),
  ('33333333-3333-4333-8333-333333330603', '22222222-2222-4222-8222-222222222206', 'L', 'Deep Olive', '#4B5338', 'VK-SHT-06-L', 699.00, 899.00, 280, true),
  ('33333333-3333-4333-8333-333333330604', '22222222-2222-4222-8222-222222222206', 'XL', 'Deep Olive', '#4B5338', 'VK-SHT-06-XL', 699.00, 899.00, 280, true),
  ('33333333-3333-4333-8333-333333330701', '22222222-2222-4222-8222-222222222207', 'S', 'Alabaster White', '#F7F5F0', 'VK-TEE-07-S', 599.00, 799.00, 260, true),
  ('33333333-3333-4333-8333-333333330702', '22222222-2222-4222-8222-222222222207', 'M', 'Alabaster White', '#F7F5F0', 'VK-TEE-07-M', 599.00, 799.00, 260, true),
  ('33333333-3333-4333-8333-333333330703', '22222222-2222-4222-8222-222222222207', 'L', 'Alabaster White', '#F7F5F0', 'VK-TEE-07-L', 599.00, 799.00, 260, true),
  ('33333333-3333-4333-8333-333333330704', '22222222-2222-4222-8222-222222222207', 'XL', 'Alabaster White', '#F7F5F0', 'VK-TEE-07-XL', 599.00, 799.00, 260, true),
  ('33333333-3333-4333-8333-333333330801', '22222222-2222-4222-8222-222222222208', 'S', 'Heather Grey', '#9E9D99', 'VK-TEE-08-S', 499.00, 699.00, 230, true),
  ('33333333-3333-4333-8333-333333330802', '22222222-2222-4222-8222-222222222208', 'M', 'Heather Grey', '#9E9D99', 'VK-TEE-08-M', 499.00, 699.00, 230, true),
  ('33333333-3333-4333-8333-333333330803', '22222222-2222-4222-8222-222222222208', 'L', 'Heather Grey', '#9E9D99', 'VK-TEE-08-L', 499.00, 699.00, 230, true),
  ('33333333-3333-4333-8333-333333330804', '22222222-2222-4222-8222-222222222208', 'XL', 'Heather Grey', '#9E9D99', 'VK-TEE-08-XL', 499.00, 699.00, 230, true),
  ('33333333-3333-4333-8333-333333330901', '22222222-2222-4222-8222-222222222209', 'M', 'Warm Sandstone', '#DCCBB5', 'VK-TEE-09-M', 549.00, 749.00, 245, true),
  ('33333333-3333-4333-8333-333333330902', '22222222-2222-4222-8222-222222222209', 'L', 'Warm Sandstone', '#DCCBB5', 'VK-TEE-09-L', 549.00, 749.00, 245, true),
  ('33333333-3333-4333-8333-333333330903', '22222222-2222-4222-8222-222222222209', 'XL', 'Warm Sandstone', '#DCCBB5', 'VK-TEE-09-XL', 549.00, 749.00, 245, true),
  ('33333333-3333-4333-8333-333333331001', '22222222-2222-4222-8222-222222222210', 'S', 'Chalk White', '#EFECE6', 'VK-TEE-10-S', 649.00, 849.00, 290, true),
  ('33333333-3333-4333-8333-333333331002', '22222222-2222-4222-8222-222222222210', 'M', 'Chalk White', '#EFECE6', 'VK-TEE-10-M', 649.00, 849.00, 290, true),
  ('33333333-3333-4333-8333-333333331003', '22222222-2222-4222-8222-222222222210', 'L', 'Chalk White', '#EFECE6', 'VK-TEE-10-L', 649.00, 849.00, 290, true),
  ('33333333-3333-4333-8333-333333331004', '22222222-2222-4222-8222-222222222210', 'XL', 'Chalk White', '#EFECE6', 'VK-TEE-10-XL', 649.00, 849.00, 290, true),
  ('33333333-3333-4333-8333-333333331101', '22222222-2222-4222-8222-222222222211', 'S', 'Obsidian Ink', '#1A1A1A', 'VK-TEE-11-S', 499.00, 699.00, 240, true),
  ('33333333-3333-4333-8333-333333331102', '22222222-2222-4222-8222-222222222211', 'M', 'Obsidian Ink', '#1A1A1A', 'VK-TEE-11-M', 499.00, 699.00, 240, true),
  ('33333333-3333-4333-8333-333333331103', '22222222-2222-4222-8222-222222222211', 'L', 'Obsidian Ink', '#1A1A1A', 'VK-TEE-11-L', 499.00, 699.00, 240, true),
  ('33333333-3333-4333-8333-333333331104', '22222222-2222-4222-8222-222222222211', 'XL', 'Obsidian Ink', '#1A1A1A', 'VK-TEE-11-XL', 499.00, 699.00, 240, true),
  ('33333333-3333-4333-8333-333333331201', '22222222-2222-4222-8222-222222222212', '30', 'Charcoal Stone', '#383735', 'VK-TRS-12-30', 999.00, null, 490, true),
  ('33333333-3333-4333-8333-333333331202', '22222222-2222-4222-8222-222222222212', '32', 'Charcoal Stone', '#383735', 'VK-TRS-12-32', 999.00, null, 490, true),
  ('33333333-3333-4333-8333-333333331203', '22222222-2222-4222-8222-222222222212', '34', 'Charcoal Stone', '#383735', 'VK-TRS-12-34', 999.00, null, 490, true),
  ('33333333-3333-4333-8333-333333331204', '22222222-2222-4222-8222-222222222212', '36', 'Charcoal Stone', '#383735', 'VK-TRS-12-36', 999.00, null, 490, true),
  ('33333333-3333-4333-8333-333333331301', '22222222-2222-4222-8222-222222222213', '30', 'Travertine Grey', '#6B6D70', 'VK-TRS-13-30', 949.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331302', '22222222-2222-4222-8222-222222222213', '32', 'Travertine Grey', '#6B6D70', 'VK-TRS-13-32', 949.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331303', '22222222-2222-4222-8222-222222222213', '34', 'Travertine Grey', '#6B6D70', 'VK-TRS-13-34', 949.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331401', '22222222-2222-4222-8222-222222222214', '30', 'Midnight Charcoal', '#1F2024', 'VK-TRS-14-30', 849.00, 999.00, 440, true),
  ('33333333-3333-4333-8333-333333331402', '22222222-2222-4222-8222-222222222214', '32', 'Midnight Charcoal', '#1F2024', 'VK-TRS-14-32', 849.00, 999.00, 440, true),
  ('33333333-3333-4333-8333-333333331403', '22222222-2222-4222-8222-222222222214', '34', 'Midnight Charcoal', '#1F2024', 'VK-TRS-14-34', 849.00, 999.00, 440, true),
  ('33333333-3333-4333-8333-333333331501', '22222222-2222-4222-8222-222222222215', '30', 'Midnight Navy', '#1E283A', 'VK-TRS-15-30', 949.00, 999.00, 450, true),
  ('33333333-3333-4333-8333-333333331502', '22222222-2222-4222-8222-222222222215', '32', 'Midnight Navy', '#1E283A', 'VK-TRS-15-32', 949.00, 999.00, 450, true),
  ('33333333-3333-4333-8333-333333331503', '22222222-2222-4222-8222-222222222215', '34', 'Midnight Navy', '#1E283A', 'VK-TRS-15-34', 949.00, 999.00, 450, true),
  ('33333333-3333-4333-8333-333333331601', '22222222-2222-4222-8222-222222222216', '30', 'Tailored Ivory', '#EDE6D9', 'VK-TRS-16-30', 899.00, 999.00, 470, true),
  ('33333333-3333-4333-8333-333333331602', '22222222-2222-4222-8222-222222222216', '32', 'Tailored Ivory', '#EDE6D9', 'VK-TRS-16-32', 899.00, 999.00, 470, true),
  ('33333333-3333-4333-8333-333333331603', '22222222-2222-4222-8222-222222222216', '34', 'Tailored Ivory', '#EDE6D9', 'VK-TRS-16-34', 899.00, 999.00, 470, true),
  ('33333333-3333-4333-8333-333333331604', '22222222-2222-4222-8222-222222222216', '36', 'Tailored Ivory', '#EDE6D9', 'VK-TRS-16-36', 899.00, 999.00, 470, true),
  ('33333333-3333-4333-8333-333333331701', '22222222-2222-4222-8222-222222222217', '30', 'Light Stone', '#DCD7CE', 'VK-PNT-17-30', 799.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331702', '22222222-2222-4222-8222-222222222217', '32', 'Light Stone', '#DCD7CE', 'VK-PNT-17-32', 799.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331703', '22222222-2222-4222-8222-222222222217', '34', 'Light Stone', '#DCD7CE', 'VK-PNT-17-34', 799.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331704', '22222222-2222-4222-8222-222222222217', '36', 'Light Stone', '#DCD7CE', 'VK-PNT-17-36', 799.00, 999.00, 460, true),
  ('33333333-3333-4333-8333-333333331801', '22222222-2222-4222-8222-222222222218', '30', 'Field Olive', '#4A5238', 'VK-PNT-18-30', 899.00, 999.00, 510, true),
  ('33333333-3333-4333-8333-333333331802', '22222222-2222-4222-8222-222222222218', '32', 'Field Olive', '#4A5238', 'VK-PNT-18-32', 899.00, 999.00, 510, true),
  ('33333333-3333-4333-8333-333333331803', '22222222-2222-4222-8222-222222222218', '34', 'Field Olive', '#4A5238', 'VK-PNT-18-34', 899.00, 999.00, 510, true),
  ('33333333-3333-4333-8333-333333331901', '22222222-2222-4222-8222-222222222219', '30', 'Charcoal Black', '#1A1A1C', 'VK-PNT-19-30', 749.00, 949.00, 480, true),
  ('33333333-3333-4333-8333-333333331902', '22222222-2222-4222-8222-222222222219', '32', 'Charcoal Black', '#1A1A1C', 'VK-PNT-19-32', 749.00, 949.00, 480, true),
  ('33333333-3333-4333-8333-333333331903', '22222222-2222-4222-8222-222222222219', '34', 'Charcoal Black', '#1A1A1C', 'VK-PNT-19-34', 749.00, 949.00, 480, true),
  ('33333333-3333-4333-8333-333333331904', '22222222-2222-4222-8222-222222222219', '36', 'Charcoal Black', '#1A1A1C', 'VK-PNT-19-36', 749.00, 949.00, 480, true),
  ('33333333-3333-4333-8333-333333332001', '22222222-2222-4222-8222-222222222220', 'M', 'Warm Umber', '#5E4638', 'VK-PNT-20-M', 699.00, 899.00, 430, true),
  ('33333333-3333-4333-8333-333333332002', '22222222-2222-4222-8222-222222222220', 'L', 'Warm Umber', '#5E4638', 'VK-PNT-20-L', 699.00, 899.00, 430, true),
  ('33333333-3333-4333-8333-333333332003', '22222222-2222-4222-8222-222222222220', 'XL', 'Warm Umber', '#5E4638', 'VK-PNT-20-XL', 699.00, 899.00, 430, true),
  ('33333333-3333-4333-8333-333333332101', '22222222-2222-4222-8222-222222222221', '30', 'Warm Cream', '#EAE2D3', 'VK-PNT-21-30', 849.00, 999.00, 440, true),
  ('33333333-3333-4333-8333-333333332102', '22222222-2222-4222-8222-222222222221', '32', 'Warm Cream', '#EAE2D3', 'VK-PNT-21-32', 849.00, 999.00, 440, true),
  ('33333333-3333-4333-8333-333333332103', '22222222-2222-4222-8222-222222222221', '34', 'Warm Cream', '#EAE2D3', 'VK-PNT-21-34', 849.00, 999.00, 440, true),
  ('33333333-3333-4333-8333-333333332201', '22222222-2222-4222-8222-222222222222', 'S', 'Midnight Navy', '#1E2738', 'VK-PLO-22-S', 799.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333332202', '22222222-2222-4222-8222-222222222222', 'M', 'Midnight Navy', '#1E2738', 'VK-PLO-22-M', 799.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333332203', '22222222-2222-4222-8222-222222222222', 'L', 'Midnight Navy', '#1E2738', 'VK-PLO-22-L', 799.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333332204', '22222222-2222-4222-8222-222222222222', 'XL', 'Midnight Navy', '#1E2738', 'VK-PLO-22-XL', 799.00, 999.00, 310, true),
  ('33333333-3333-4333-8333-333333332301', '22222222-2222-4222-8222-222222222223', 'S', 'Pure White', '#F4F1EA', 'VK-PLO-23-S', 699.00, 899.00, 295, true),
  ('33333333-3333-4333-8333-333333332302', '22222222-2222-4222-8222-222222222223', 'M', 'Pure White', '#F4F1EA', 'VK-PLO-23-M', 699.00, 899.00, 295, true),
  ('33333333-3333-4333-8333-333333332303', '22222222-2222-4222-8222-222222222223', 'L', 'Pure White', '#F4F1EA', 'VK-PLO-23-L', 699.00, 899.00, 295, true),
  ('33333333-3333-4333-8333-333333332304', '22222222-2222-4222-8222-222222222223', 'XL', 'Pure White', '#F4F1EA', 'VK-PLO-23-XL', 699.00, 899.00, 295, true),
  ('33333333-3333-4333-8333-333333332401', '22222222-2222-4222-8222-222222222224', 'M', 'Obsidian Black', '#161618', 'VK-PLO-24-M', 749.00, 949.00, 300, true),
  ('33333333-3333-4333-8333-333333332402', '22222222-2222-4222-8222-222222222224', 'L', 'Obsidian Black', '#161618', 'VK-PLO-24-L', 749.00, 949.00, 300, true),
  ('33333333-3333-4333-8333-333333332403', '22222222-2222-4222-8222-222222222224', 'XL', 'Obsidian Black', '#161618', 'VK-PLO-24-XL', 749.00, 949.00, 300, true),
  ('33333333-3333-4333-8333-333333332501', '22222222-2222-4222-8222-222222222225', 'S', 'Slate Charcoal', '#43494E', 'VK-PLO-25-S', 649.00, 849.00, 280, true),
  ('33333333-3333-4333-8333-333333332502', '22222222-2222-4222-8222-222222222225', 'M', 'Slate Charcoal', '#43494E', 'VK-PLO-25-M', 649.00, 849.00, 280, true),
  ('33333333-3333-4333-8333-333333332503', '22222222-2222-4222-8222-222222222225', 'L', 'Slate Charcoal', '#43494E', 'VK-PLO-25-L', 649.00, 849.00, 280, true),
  ('33333333-3333-4333-8333-333333332601', '22222222-2222-4222-8222-222222222226', 'S', 'Terracotta Rose', '#C98A7B', 'VK-PLO-26-S', 599.00, 799.00, 275, true),
  ('33333333-3333-4333-8333-333333332602', '22222222-2222-4222-8222-222222222226', 'M', 'Terracotta Rose', '#C98A7B', 'VK-PLO-26-M', 599.00, 799.00, 275, true),
  ('33333333-3333-4333-8333-333333332603', '22222222-2222-4222-8222-222222222226', 'L', 'Terracotta Rose', '#C98A7B', 'VK-PLO-26-L', 599.00, 799.00, 275, true),
  ('33333333-3333-4333-8333-333333332604', '22222222-2222-4222-8222-222222222226', 'XL', 'Terracotta Rose', '#C98A7B', 'VK-PLO-26-XL', 599.00, 799.00, 275, true),
  ('33333333-3333-4333-8333-333333332701', '22222222-2222-4222-8222-222222222227', 'M', 'Stone Oatmeal', '#DCD7CE', 'VK-HOD-27-M', 949.00, 999.00, 680, true),
  ('33333333-3333-4333-8333-333333332702', '22222222-2222-4222-8222-222222222227', 'L', 'Stone Oatmeal', '#DCD7CE', 'VK-HOD-27-L', 949.00, 999.00, 680, true),
  ('33333333-3333-4333-8333-333333332703', '22222222-2222-4222-8222-222222222227', 'XL', 'Stone Oatmeal', '#DCD7CE', 'VK-HOD-27-XL', 949.00, 999.00, 680, true),
  ('33333333-3333-4333-8333-333333332801', '22222222-2222-4222-8222-222222222228', 'S', 'Obsidian Black', '#181818', 'VK-HOD-28-S', 899.00, 999.00, 620, true),
  ('33333333-3333-4333-8333-333333332802', '22222222-2222-4222-8222-222222222228', 'M', 'Obsidian Black', '#181818', 'VK-HOD-28-M', 899.00, 999.00, 620, true),
  ('33333333-3333-4333-8333-333333332803', '22222222-2222-4222-8222-222222222228', 'L', 'Obsidian Black', '#181818', 'VK-HOD-28-L', 899.00, 999.00, 620, true),
  ('33333333-3333-4333-8333-333333332804', '22222222-2222-4222-8222-222222222228', 'XL', 'Obsidian Black', '#181818', 'VK-HOD-28-XL', 899.00, 999.00, 620, true),
  ('33333333-3333-4333-8333-333333332901', '22222222-2222-4222-8222-222222222229', 'S', 'Botanical Olive', '#6F7A5B', 'VK-HOD-29-S', 849.00, 999.00, 580, true),
  ('33333333-3333-4333-8333-333333332902', '22222222-2222-4222-8222-222222222229', 'M', 'Botanical Olive', '#6F7A5B', 'VK-HOD-29-M', 849.00, 999.00, 580, true),
  ('33333333-3333-4333-8333-333333332903', '22222222-2222-4222-8222-222222222229', 'L', 'Botanical Olive', '#6F7A5B', 'VK-HOD-29-L', 849.00, 999.00, 580, true),
  ('33333333-3333-4333-8333-333333332904', '22222222-2222-4222-8222-222222222229', 'XL', 'Botanical Olive', '#6F7A5B', 'VK-HOD-29-XL', 849.00, 999.00, 580, true),
  ('33333333-3333-4333-8333-333333333001', '22222222-2222-4222-8222-222222222230', 'M', 'Burnt Terracotta', '#D44725', 'VK-HOD-30-M', 949.00, 999.00, 660, true),
  ('33333333-3333-4333-8333-333333333002', '22222222-2222-4222-8222-222222222230', 'L', 'Burnt Terracotta', '#D44725', 'VK-HOD-30-L', 949.00, 999.00, 660, true),
  ('33333333-3333-4333-8333-333333333003', '22222222-2222-4222-8222-222222222230', 'XL', 'Burnt Terracotta', '#D44725', 'VK-HOD-30-XL', 949.00, 999.00, 660, true),
  ('33333333-3333-4333-8333-333333333101', '22222222-2222-4222-8222-222222222231', 'S', 'Slate Charcoal', '#42464B', 'VK-HOD-31-S', 799.00, 999.00, 610, true),
  ('33333333-3333-4333-8333-333333333102', '22222222-2222-4222-8222-222222222231', 'M', 'Slate Charcoal', '#42464B', 'VK-HOD-31-M', 799.00, 999.00, 610, true),
  ('33333333-3333-4333-8333-333333333103', '22222222-2222-4222-8222-222222222231', 'L', 'Slate Charcoal', '#42464B', 'VK-HOD-31-L', 799.00, 999.00, 610, true),
  ('33333333-3333-4333-8333-333333333104', '22222222-2222-4222-8222-222222222231', 'XL', 'Slate Charcoal', '#42464B', 'VK-HOD-31-XL', 799.00, 999.00, 610, true),
  ('33333333-3333-4333-8333-333333333201', '22222222-2222-4222-8222-222222222232', 'M', 'Sandstone Slate', '#D2C7B8', 'VK-GYM-32-M', 749.00, 949.00, 280, true),
  ('33333333-3333-4333-8333-333333333202', '22222222-2222-4222-8222-222222222232', 'L', 'Sandstone Slate', '#D2C7B8', 'VK-GYM-32-L', 749.00, 949.00, 280, true),
  ('33333333-3333-4333-8333-333333333203', '22222222-2222-4222-8222-222222222232', 'XL', 'Sandstone Slate', '#D2C7B8', 'VK-GYM-32-XL', 749.00, 949.00, 280, true),
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222233', 'S', 'Obsidian Black', '#18181A', 'VK-GYM-33-S', 449.00, 649.00, 190, true),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222233', 'M', 'Obsidian Black', '#18181A', 'VK-GYM-33-M', 449.00, 649.00, 190, true),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222233', 'L', 'Obsidian Black', '#18181A', 'VK-GYM-33-L', 449.00, 649.00, 190, true),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222233', 'XL', 'Obsidian Black', '#18181A', 'VK-GYM-33-XL', 449.00, 649.00, 190, true),
  ('33333333-3333-4333-8333-333333333401', '22222222-2222-4222-8222-222222222234', 'M', 'Charcoal Black', '#252629', 'VK-GYM-34-M', 549.00, 749.00, 220, true),
  ('33333333-3333-4333-8333-333333333402', '22222222-2222-4222-8222-222222222234', 'L', 'Charcoal Black', '#252629', 'VK-GYM-34-L', 549.00, 749.00, 220, true),
  ('33333333-3333-4333-8333-333333333403', '22222222-2222-4222-8222-222222222234', 'XL', 'Charcoal Black', '#252629', 'VK-GYM-34-XL', 549.00, 749.00, 220, true),
  ('33333333-3333-4333-8333-333333333501', '22222222-2222-4222-8222-222222222235', 'S', 'Concrete Charcoal', '#383A3D', 'VK-GYM-35-S', 699.00, 899.00, 240, true),
  ('33333333-3333-4333-8333-333333333502', '22222222-2222-4222-8222-222222222235', 'M', 'Concrete Charcoal', '#383A3D', 'VK-GYM-35-M', 699.00, 899.00, 240, true),
  ('33333333-3333-4333-8333-333333333503', '22222222-2222-4222-8222-222222222235', 'L', 'Concrete Charcoal', '#383A3D', 'VK-GYM-35-L', 699.00, 899.00, 240, true),
  ('33333333-3333-4333-8333-333333333504', '22222222-2222-4222-8222-222222222235', 'XL', 'Concrete Charcoal', '#383A3D', 'VK-GYM-35-XL', 699.00, 899.00, 240, true),
  ('33333333-3333-4333-8333-333333333601', '22222222-2222-4222-8222-222222222236', 'S', 'Noir Black', '#1E1E20', 'VK-GYM-36-S', 499.00, 699.00, 200, true),
  ('33333333-3333-4333-8333-333333333602', '22222222-2222-4222-8222-222222222236', 'M', 'Noir Black', '#1E1E20', 'VK-GYM-36-M', 499.00, 699.00, 200, true),
  ('33333333-3333-4333-8333-333333333603', '22222222-2222-4222-8222-222222222236', 'L', 'Noir Black', '#1E1E20', 'VK-GYM-36-L', 499.00, 699.00, 200, true),
  ('33333333-3333-4333-8333-333333333604', '22222222-2222-4222-8222-222222222236', 'XL', 'Noir Black', '#1E1E20', 'VK-GYM-36-XL', 499.00, 699.00, 200, true)
on conflict (sku) do update set
  price = excluded.price,
  compare_at_price = excluded.compare_at_price,
  colour = excluded.colour,
  colour_hex = excluded.colour_hex,
  is_available = true;

insert into public.inventory (variant_id, quantity, reserved_quantity, low_stock_threshold)
select id, 14, 0, 4 from public.product_variants
on conflict (variant_id) do nothing;

-- Sample Coupons tailored to Under-INR-999 Catalog
insert into public.coupons (code, description, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, is_active)
values
  ('VKATELIER10', 'Welcome 10% privilege on orders above INR 499', 'percentage', 10, 499, 500, 500, true),
  ('VKCOMBO150', 'Flat INR 150 off on 2+ pieces above INR 1,499', 'fixed', 150, 1499, 150, 300, true)
on conflict (code) do update set
  description = excluded.description,
  discount_type = excluded.discount_type,
  discount_value = excluded.discount_value,
  min_order_amount = excluded.min_order_amount,
  max_discount_amount = excluded.max_discount_amount,
  is_active = true;

-- Homepage Banners
delete from public.homepage_banners;
insert into public.homepage_banners (title, subtitle, eyebrow, cta_label, cta_href, image_url, placement, sort_order, is_active)
values
  ('Modern Menswear Essentials', 'Tailored proportions in breathable cotton poplin, heavyweight jersey, structured fleece, and performance activewear.', 'SEASON 01 · ALL PIECES UNDER ₹999', 'Explore Collection', '/shop', '/images/catalog/hero-campaign.jpg', 'hero', 1, true),
  ('The Tailored Trouser Study', 'Vertical-ribbed dress trousers and stretch chinos shaped for effortless desk-to-evening drape.', 'EDITORIAL CAMPAIGN', 'View Lookbook', '/lookbook', '/images/catalog/trouser-atelier-charcoal.jpg', 'campaign', 2, true);

-- Lookbook Entries
delete from public.lookbook_entries;
insert into public.lookbook_entries (title, season, caption, image_url, featured_product_slugs, sort_order, is_active)
values
  ('Look 01 — Midnight Navy Piqué Polo', 'Chapter I · Structured Piqué', 'Textured midnight navy piqué polo styled cleanly with warm khaki tapered chinos.', '/images/catalog/cat-polo-t-shirts.jpg', array['signature-zip-collar-pique-polo'], 1, true),
  ('Look 02 — Rolled Oxford & Dark Pants', 'Chapter II · Crisp Shirting', 'Breathable washed Oxford button-down worn with cuffs rolled over dark trousers.', '/images/catalog/shirt-oxford-rolled.jpg', array['rolled-sleeve-everyday-oxford-shirt'], 2, true),
  ('Look 03 — Stone Oatmeal Heavy Fleece', 'Chapter III · Brushed Weight', '420 GSM loopback hoodie proportioned for clean off-duty layering.', '/images/catalog/cat-hoodies.jpg', array['alabaster-heavyweight-fleece-hoodie'], 3, true),
  ('Look 04 — Sandstone Performance Training', 'Chapter IV · Monolith Motion', 'Sandstone performance tee and matte black shorts built for high-intensity training.', '/images/catalog/cat-gym-wear.jpg', array['oxblood-charcoal-performance-gym-set'], 4, true);
