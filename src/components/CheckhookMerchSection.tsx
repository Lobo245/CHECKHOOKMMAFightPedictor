/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ExternalLink,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Eye,
  Image as ImageIcon
} from 'lucide-react';
import { AutoFitContainer } from './AutoFit';

export type MerchCategory = 'Fight Fan Merch' | 'Fighter Fanservice' | 'Minimalist Streetwear' | 'I Train Merch';

export interface MerchItem {
  id: string;
  name: string;
  collection: MerchCategory;
  price: string;
  description: string;
  features: string[];
  sizes: string[];
  productUrl: string;
  primaryImg: string;
  hoverImg: string;
  uploadedAt: string;
  uploadIndex: number;
  uploadedAtFormatted: string;
}

const STORE_BASE_URL = 'https://checkhookmma-chm-shop.fourthwall.com';
const STORE_HERO_IMG =
  'https://imgproxy.fourthwall.dev/_AECVK8ZvdCPc7Yuv9LUgs98HInMZxt17UUObC4zD5w/w:1200/sm:1/enc/nJ_Pmo2zQ18FVJ4g/y67d4O3V0H84Cr_s/R9bTs9M0r6OncpYV/DY11e6DBAil0J5zi/0DZRmfIlkuAGdyzt/QCKPiegDivQn-jMT/vmqVTlVwCKYcdUJU/3smL11anXtyEzbiH/Nj2yA3SGV8bLmmas/3SL8RauC42wZ37xs/RqtzcLixBUKeIFgQ/zVdI_a-KyM6LJjBu/Ine-w1BLz_XOtmHL/9Bfds-ZDdyLBhbQ6/2ZtxZb0WPvwBFe2j/7p1Olimsrr6HmaKc.png';
const STORE_BRAND_ICON =
  'https://imgproxy.fourthwall.dev/26DLIfXFQZrG0ASY2wtsxd3ddsDoSO8lcyTotWOJBM4/rs:fill:192:192:0/bg:ff0000/sm:1/enc/7Qy2MP3fgIDhCPnA/DghWHJyROh2XvyPV/68ojRzEBMDJEU_FU/qXYuqPAy4SIhgeSU/QbCRm3LbVwVb4WoR/Wo-F1VWj7q1Ol2qA/5Yij9K0jGOWUNhvS/B_tChmeeAcYnvQ4d/2u37ccVVGsfD38yU/GuUQOe6oK74Ci4xa/9bW23qxNQxRjGczV/wAC-bvNPTzhJKqov.png';

// All official Fourthwall merchandise items displayed in descending order of product upload (Drop #20 down to #1)
const OFFICIAL_MERCH_ITEMS: MerchItem[] = [
  {
    "id": "the-payton-talbott-fanservice-t-shirt",
    "name": "The Payton Talbott Fanservice T-shirt",
    "collection": "Fighter Fanservice",
    "price": "$20.00",
    "uploadIndex": 20,
    "uploadedAt": "2026-10-20T12:00:00.000Z",
    "uploadedAtFormatted": "Oct 20, 2026",
    "description": "The rising bantamweight contender has arrived to our store. Order now and show your support!!",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/the-payton-talbott-fanservice-t-shirt",
    "primaryImg": "https://imgproxy.fourthwall.dev/Z7g5NDXFALoeDBmDAuckLTxbnvsQkvarm0KPGIxQits/w:1200/sm:1/enc/C-brmsrCxSHAgT3m/IW5cyWnFaxLdOm43/MOqbCELGAj3YOXZt/VkgG1Eh1Zk9NpHoi/7ARIdJesjWBKfeO8/Rj4SoOD6QMI6k0eh/1gGVhuzm_3__vGM1/q_RTGTFXklJ6rcvm/EEOmhPrKTp6n9IdP/8kXWHLBQe4qHKQ78/2fgenPWyqGCbgfNb/ZnJUyqTZxkyubXBm/K1dPDpF6LR1WGGh_/E9NEdUh6CpLE2OP-/Wlho2uwZUko.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/b-nS-YP0AXrMyzorIZ4RNMVfZrBX2Gx-7OL-eRJVmkQ/w:1920/sm:1/enc/C-brmsrCxSHAgT3m/IW5cyWnFaxLdOm43/MOqbCELGAj3YOXZt/VkgG1Eh1Zk9NpHoi/7ARIdJesjWBKfeO8/Rj4SoOD6QMI6k0eh/1gGVhuzm_3__vGM1/q_RTGTFXklJ6rcvm/EEOmhPrKTp6n9IdP/8kXWHLBQe4qHKQ78/2fgenPWyqGCbgfNb/ZnJUyqTZxkyubXBm/K1dPDpF6LR1WGGh_/E9NEdUh6CpLE2OP-/Wlho2uwZUko.jpg"
  },
  {
    "id": "paulo-costa-fanservice-t-shirt-mens",
    "name": "Paulo Costa Fanservice T-shirt (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$20.00",
    "uploadIndex": 19,
    "uploadedAt": "2026-10-14T12:00:00.000Z",
    "uploadedAtFormatted": "Oct 14, 2026",
    "description": "A shirt made for real secret juice enthusaists , Get your Paulo Costa Fanservice Tee and show your support for \"The Eraser\"!!!!!!!",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/paulo-costa-fanservice-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/QZMhsxDdxPjWTAfRi3L2vxWVz8KGUvz-HigOx3Wumsc/w:1200/sm:1/enc/qKwLkpYa9mePRlNx/hUEJr5zWkExFO3VN/IpzMKnK9LwMvtcDH/YT4Y1fMp-6d-_46W/ReZb8SGE3VjRmrmm/x8SRO0Cl8Xdwo1Gx/k_WWYVVkSijXuwGL/UJ6r7kHaQI1b_pn7/UD2qAJrBAJ3UIej6/l_szFiY-yz3o0AHB/eZeIIirWuF1j4ptW/uGwgblxqjRvPo4Qe/EGT_TFUvT44V-Qd9/iF76ri1b-280zj-p/SwCzYNdMjGU.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/iMOkhLhKfl7Au7rJab2iLowIO9EivU4bnoNCKdynSg8/w:1920/sm:1/enc/qKwLkpYa9mePRlNx/hUEJr5zWkExFO3VN/IpzMKnK9LwMvtcDH/YT4Y1fMp-6d-_46W/ReZb8SGE3VjRmrmm/x8SRO0Cl8Xdwo1Gx/k_WWYVVkSijXuwGL/UJ6r7kHaQI1b_pn7/UD2qAJrBAJ3UIej6/l_szFiY-yz3o0AHB/eZeIIirWuF1j4ptW/uGwgblxqjRvPo4Qe/EGT_TFUvT44V-Qd9/iF76ri1b-280zj-p/SwCzYNdMjGU.jpg"
  },
  {
    "id": "the-quillan-salkilld-fanservice-t-shirt-mens",
    "name": "The Quillan Salkilld Fanservice T-shirt (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$24.00",
    "uploadIndex": 18,
    "uploadedAt": "2026-10-08T12:00:00.000Z",
    "uploadedAtFormatted": "Oct 8, 2026",
    "description": "Australias cigar popping KO artist gets another place in our store with this T-shirt. Get yours NOW and show your support for Quillan Salkilld!!!!!",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/the-quillan-salkilld-fanservice-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/Nu1rTb2gxaxQ_c0yWLp3SbuK7sTNkWl-ITiFBKEXnAo/w:1200/sm:1/enc/Tx8xiDi0cZWPYfEH/BLsRBbI3eBiVcR_N/B1blxWI7EtpJ3FXw/nEd7Fvh4hGntPOCh/rjgJCjpwUGeDAqfd/jPl2VPrHo1vhzsC4/BoVhIv8pUI-dWhlX/PNdu1SnEN40tOCi3/bnuOf1EpJfccVuu6/iBYbAIYDpunN2vOi/UasRQ_uYGF6LjEkP/ma4q3UoJZKTs6Q23/jVVK0wv5UY3d-g90/UVnG4RHWVsem7K1h/DcvjtJHGOXE.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/cvN2M6KFgqF95TD6-4cY30KuV72GNNIBbE24HAJ6zTM/w:1920/sm:1/enc/Tx8xiDi0cZWPYfEH/BLsRBbI3eBiVcR_N/B1blxWI7EtpJ3FXw/nEd7Fvh4hGntPOCh/rjgJCjpwUGeDAqfd/jPl2VPrHo1vhzsC4/BoVhIv8pUI-dWhlX/PNdu1SnEN40tOCi3/bnuOf1EpJfccVuu6/iBYbAIYDpunN2vOi/UasRQ_uYGF6LjEkP/ma4q3UoJZKTs6Q23/jVVK0wv5UY3d-g90/UVnG4RHWVsem7K1h/DcvjtJHGOXE.jpg"
  },
  {
    "id": "the-sak-yant-tiger-suea-t-shirt-mens",
    "name": "The Sak Yant Tiger (Suea) T-shirt (Mens)",
    "collection": "I Train Merch",
    "price": "$20.00",
    "uploadIndex": 17,
    "uploadedAt": "2026-10-02T12:00:00.000Z",
    "uploadedAtFormatted": "Oct 2, 2026",
    "description": "The Sak Yant Tiger (Suea) is a sacred Thai tattoo symbolizing power, courage, protection, and authority, often chosen to enhance inner strength and resilience. It is popular among Muay Thai fighters and those in dangerous professions to ward off d...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/the-sak-yant-tiger-suea-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/KwuILaMk83vmrfApqvaiK-I4TVww8u14dAyqu2AhzJ0/w:1200/sm:1/enc/iaPGI7l2ghLVR5yS/zChYCIaH6klmPJTp/JzD4IvZt3RaU_vu_/UtRMlfDXqF1qdCRw/xsq_hrJwdFfEZFSY/Y8zcx_wyLUctNSmi/8znvRZqYPFwNN6lc/Korz0AaD5t5Wsia2/xPqm5yrTJfdlkDQ0/sbKDTPpa5F_V-0pA/Br46y0ll9OlJET-_/hDpxJd0a2QJeqBsF/PI2P9nHXljJ7LSI6/EFGSXgb-PubGoU3N/FAn1DAyqqJY.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/onumZXu3ERc_WaJ4bHhRt47iwFeRDyH2M_GXME70tQE/w:1920/sm:1/enc/iaPGI7l2ghLVR5yS/zChYCIaH6klmPJTp/JzD4IvZt3RaU_vu_/UtRMlfDXqF1qdCRw/xsq_hrJwdFfEZFSY/Y8zcx_wyLUctNSmi/8znvRZqYPFwNN6lc/Korz0AaD5t5Wsia2/xPqm5yrTJfdlkDQ0/sbKDTPpa5F_V-0pA/Br46y0ll9OlJET-_/hDpxJd0a2QJeqBsF/PI2P9nHXljJ7LSI6/EFGSXgb-PubGoU3N/FAn1DAyqqJY.jpg"
  },
  {
    "id": "i-see-red-t-shirt",
    "name": "I see red T-shirt",
    "collection": "I Train Merch",
    "price": "$20.00",
    "uploadIndex": 16,
    "uploadedAt": "2026-09-26T12:00:00.000Z",
    "uploadedAtFormatted": "Sep 26, 2026",
    "description": "This is for the dudes who see red everytime they fight . Gift this shirt to your homies who think they can beat up trained fighters without ANY experience ;)",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/i-see-red-t-shirt",
    "primaryImg": "https://imgproxy.fourthwall.dev/EBu2CHXOai7m6DPgAVrHTdxS8sZToWx7C4tdkximAi0/w:1200/sm:1/enc/xv5J6PQ45mgVP7k-/tonB5vbpCmw_khiK/19PMDA5W3ai5BFrQ/xFa1E55vZzX8HFZB/BgJhY4qjqtIps3dM/zIKpR7ZrPUJHkMVE/pQWdAe0U_r8gIiKX/dg-bp4L2ObxLKCoO/XRj2je779OuUEAow/fTPldmEx_wY1k0a8/ytcBOOjIBQ0OjSMD/NCFwcWnSz7Yg8dwg/PJBLxJUZOkq3ZyYW/xWAue85SMv9dIg2d/5KGmwJf80b8.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/BDMPnhof3wmgeoMKpq0HocDygVYcW3yU9X-En3LsU4E/w:1920/sm:1/enc/xv5J6PQ45mgVP7k-/tonB5vbpCmw_khiK/19PMDA5W3ai5BFrQ/xFa1E55vZzX8HFZB/BgJhY4qjqtIps3dM/zIKpR7ZrPUJHkMVE/pQWdAe0U_r8gIiKX/dg-bp4L2ObxLKCoO/XRj2je779OuUEAow/fTPldmEx_wY1k0a8/ytcBOOjIBQ0OjSMD/NCFwcWnSz7Yg8dwg/PJBLxJUZOkq3ZyYW/xWAue85SMv9dIg2d/5KGmwJf80b8.jpg"
  },
  {
    "id": "islam-makhachev-fanservice-1-mens",
    "name": "Islam Makhachev Fanservice-1 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$27.00",
    "uploadIndex": 15,
    "uploadedAt": "2026-09-20T12:00:00.000Z",
    "uploadedAtFormatted": "Sep 20, 2026",
    "description": "Rep greatness with the official Islam Makhachev P4P #1 T-shirt – a bold tribute to the most dominant force in the UFC. Crafted for both fans and fighters, it embodies his precision, discipline, and unmatched rise to the top of the sport. Lightweig...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/islam-makhachev-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/6yjRjMcAFOXKba_RjNV8dQq1GhjmHs26zEgKf2m2t44/w:1200/sm:1/enc/2TO_FBcc4QvtG7T_/4uJNTEirYkNmJGTc/pdd9cfi4WaSYsmnJ/gchOKwa7X1afkc5J/OwgqsxsRAQS2jw38/aHnn0QRVHB8ec0Zz/aYgYXKXO3drPAaSv/3iT8GMaW4yGUZ41Y/jRGSyqxG_2GWGVdW/-kufM3dvXciirSt-/C76eie5PGjcGsOIC/H6a5EpOWAZ5AVJpD/QVKVl9bZFvtGCxzL/5j_5dn9EcD_Pu9dY/slD5T5JkyQg.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/hA8S3P2Z7i9yJWfnvbORIcr2HbG6oHSWal9otFes8uo/w:1920/sm:1/enc/2TO_FBcc4QvtG7T_/4uJNTEirYkNmJGTc/pdd9cfi4WaSYsmnJ/gchOKwa7X1afkc5J/OwgqsxsRAQS2jw38/aHnn0QRVHB8ec0Zz/aYgYXKXO3drPAaSv/3iT8GMaW4yGUZ41Y/jRGSyqxG_2GWGVdW/-kufM3dvXciirSt-/C76eie5PGjcGsOIC/H6a5EpOWAZ5AVJpD/QVKVl9bZFvtGCxzL/5j_5dn9EcD_Pu9dY/slD5T5JkyQg.jpg"
  },
  {
    "id": "muhammad-ali-fanservice-1-mens",
    "name": "Muhammad Ali Fanservice-1 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$20.00",
    "uploadIndex": 14,
    "uploadedAt": "2026-09-14T12:00:00.000Z",
    "uploadedAtFormatted": "Sep 14, 2026",
    "description": "Float like a butterfly, sting like a bee,this bold graphic T-shirt honors the one and only Muhammad Ali, the Greatest of All Time. Featuring a dynamic, high-contrast print of Ali in his prime, this tee captures the spirit, strength, and swagger of...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/muhammad-ali-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/a2iJYAsxlrldf7aj0prFn--1yG7rd5EsSWsJbj2lBmI/w:1200/sm:1/enc/qFOvjKv5Qzd0PIoj/EzDHFrBufdUj3qec/v7lYAWnm-UbIQUbf/nVWA1Mpkr7TglD_v/tALAb-fmNOF01MK5/RcDvBX_lxImXPcqg/iC6lW4fGHaZlCGCD/k50y60zYcH5YK47S/lyFXjP3rgCug_xUM/CtVikclGYzdWpf3Q/enOFwX_pw6hhuD0d/VCq5FZkMUdFPK7xd/hxSpDpEyan4djvbD/gsz94_KFPy1sVzuX/Uy9mvf9cuZU.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/sVLvWuJ0TMXTGKDHtm79W6IXHIBJlUD5SDP7k4S9pbk/w:1920/sm:1/enc/qFOvjKv5Qzd0PIoj/EzDHFrBufdUj3qec/v7lYAWnm-UbIQUbf/nVWA1Mpkr7TglD_v/tALAb-fmNOF01MK5/RcDvBX_lxImXPcqg/iC6lW4fGHaZlCGCD/k50y60zYcH5YK47S/lyFXjP3rgCug_xUM/CtVikclGYzdWpf3Q/enOFwX_pw6hhuD0d/VCq5FZkMUdFPK7xd/hxSpDpEyan4djvbD/gsz94_KFPy1sVzuX/Uy9mvf9cuZU.jpg"
  },
  {
    "id": "dustin-poirier-fanservice-1-mens",
    "name": "Dustin Poirier Fanservice-1 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$24.99",
    "uploadIndex": 13,
    "uploadedAt": "2026-09-08T12:00:00.000Z",
    "uploadedAtFormatted": "Sep 8, 2026",
    "description": "This graphic tee is a powerful tribute to Dustin Poirier, a warrior known for his grit, heart, and relentless fighting spirit. Designed for true fans of \"The Diamond,\" it captures the essence of Poirier’s journey—marked by perseverance, passion, a...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/dustin-poirier-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/vuRucSnLtQ0FX_GpTEyp1rXxs3hLeUD_eQPsYpUGGLU/w:1200/sm:1/enc/Kb0swml7wTWRCiQr/wAGAsr3Q20xpVS2O/qntqwdC3swq9pLc5/jZtxXFyM1y3lOquR/aF8wQLNJrO3JEL3b/dWxzWgCGO9d_1D40/wHyOMXoEi0RDmjys/-xn6ZNSPqFArZQn8/UqCYAmA8PwqisaYZ/hwBZfsjsHHmSQg1m/o2U0UWgv13MSeVeO/2jsrd7zZKcCBR1vM/u-66VIE662d2wh48/xGqM20TIw2ySwGp1/T0n4D-YhS50.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/ABs3vQH2uwLImCdAOW7FEoTQh86D1M9VLEGEZZ-CsHA/w:1920/sm:1/enc/Kb0swml7wTWRCiQr/wAGAsr3Q20xpVS2O/qntqwdC3swq9pLc5/jZtxXFyM1y3lOquR/aF8wQLNJrO3JEL3b/dWxzWgCGO9d_1D40/wHyOMXoEi0RDmjys/-xn6ZNSPqFArZQn8/UqCYAmA8PwqisaYZ/hwBZfsjsHHmSQg1m/o2U0UWgv13MSeVeO/2jsrd7zZKcCBR1vM/u-66VIE662d2wh48/xGqM20TIw2ySwGp1/T0n4D-YhS50.jpg"
  },
  {
    "id": "israel-adesanya-fanservice-1-mens",
    "name": "Israel Adesanya Fanservice-1 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$24.99",
    "uploadIndex": 12,
    "uploadedAt": "2026-09-02T12:00:00.000Z",
    "uploadedAtFormatted": "Sep 2, 2026",
    "description": "Step into the Octagon with the style of a champion. This bold graphic tee pays tribute to Israel \"The Black Dragon\" Adesanya — the dynamic striker and UFC legend , this design blends martial arts mystique with raw intensity. With his nickname \"The...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/israel-adesanya-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/NfS0lpBAPE87fHWuD0yoFRA-UOccKcP3um2yAabRy3o/w:1200/sm:1/enc/i4-d4QgH8pP-9Lxl/gnyNDl5ckq4Eq9cW/Bi3UkDOmNZHKzIRj/dytC_9h7iV-a2j2r/Ck5iyWOE1V94LxH1/duRdeeVNh1YzQSrx/K4H97YiFR3De0P9z/-uC2C9p4GU19-a2h/DPlFamEX0nu7AytJ/4aASxKNg5S_knyvA/mpvm5U7cPB0q1QpI/7yacYb0hqbZR4orS/vSADYYgnwGR9mtob/5C48HP94N-0mh-di/0PhVoRsnvA0.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/GfRg7FIuouis13V3Xc1iQk2hh6B4KJIkHN0FrOYFH1c/w:1920/sm:1/enc/i4-d4QgH8pP-9Lxl/gnyNDl5ckq4Eq9cW/Bi3UkDOmNZHKzIRj/dytC_9h7iV-a2j2r/Ck5iyWOE1V94LxH1/duRdeeVNh1YzQSrx/K4H97YiFR3De0P9z/-uC2C9p4GU19-a2h/DPlFamEX0nu7AytJ/4aASxKNg5S_knyvA/mpvm5U7cPB0q1QpI/7yacYb0hqbZR4orS/vSADYYgnwGR9mtob/5C48HP94N-0mh-di/0PhVoRsnvA0.jpg"
  },
  {
    "id": "khalil-rountree-fanservice-1-mens",
    "name": "Khalil Rountree Fanservice-1 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$24.99",
    "uploadIndex": 11,
    "uploadedAt": "2026-08-27T12:00:00.000Z",
    "uploadedAtFormatted": "Aug 27, 2026",
    "description": "Forged in fire and shaped by discipline, this tee embodies the relentless spirit of Khalil Rountree. A symbol of power, resilience, and transformation, it pays homage to the mindset of a fighter who turns pain into purpose and battles into poetry....",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/khalil-rountree-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/1-Z6jwhHVgJULVtFiObE1cLacRo_COzeiIBEI4sgn2c/w:1200/sm:1/enc/sHpEs2xkZyLR5Hnn/ahWk3B9nzKGI0B2y/n55dyoyuAPdy3_xL/5865V9c9wBRP-wNm/hA3C0OTyJciyWulv/DhmKLd1JPz3AKfiX/g3BFskXJqCwDmyjr/Tf0olROHewiBHquS/Q5D2rPnUmFzVzKz4/Kr0YqUlFqIuc50I6/3nTOJ9DBRUHsESEz/vVLz7EzdqRGOCMcK/xz_WfQ2Dt2XUfkZY/ruie2U29j5WFzu2N/XoVpMYYsEKU.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/dFJYCZxS8asGhqCyBJ86b2oLNNe_1FhgY6XMOveowv0/w:1920/sm:1/enc/sHpEs2xkZyLR5Hnn/ahWk3B9nzKGI0B2y/n55dyoyuAPdy3_xL/5865V9c9wBRP-wNm/hA3C0OTyJciyWulv/DhmKLd1JPz3AKfiX/g3BFskXJqCwDmyjr/Tf0olROHewiBHquS/Q5D2rPnUmFzVzKz4/Kr0YqUlFqIuc50I6/3nTOJ9DBRUHsESEz/vVLz7EzdqRGOCMcK/xz_WfQ2Dt2XUfkZY/ruie2U29j5WFzu2N/XoVpMYYsEKU.jpg"
  },
  {
    "id": "alex-pereira-fanservice-2-mens",
    "name": "Alex Pereira Fanservice-2 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$24.99",
    "uploadIndex": 10,
    "uploadedAt": "2026-08-21T12:00:00.000Z",
    "uploadedAtFormatted": "Aug 21, 2026",
    "description": "Unleash your warrior spirit with the Alex Pereira Fanservice-2 for Men , featuring a powerful graphic of UFC knockout artist Alex Pereira , a bold homage to UFC champion Alex Pereira . Whether you're in the gym or the arena , wear this to rep the ...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/alex-pereira-fanservice-2-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/LGWryLHGiuLwG79uh9xdmADRlYuKA00HIFpMMrlHsFQ/w:1200/sm:1/enc/OA84Aa0GrT23Av5b/QWZ74i-Xm7Rsa1yu/C2PFxl82miOJsZvx/S7ek5cY6DkJlx2st/ia8jAR3Y-Eg64wsF/2S2or6Pp3Efg6F26/XIDlleqSBJbbtWoi/pj5vd6hTVtq_Lq1s/PJvFWnkhfER3832l/Pmo7kTqq5H3KqMOH/JXz-LyNYfns07D0c/YFBcG5al8ZRPAfpy/ar0WYOk8rfZktArI/3N2Qz47R-mvhYsuP/sa2EK9GrLFI.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/uHwvYi9O-XhIH2K4TWTRUCY2ou2L4I8wYAY6zYblYmc/w:1920/sm:1/enc/OA84Aa0GrT23Av5b/QWZ74i-Xm7Rsa1yu/C2PFxl82miOJsZvx/S7ek5cY6DkJlx2st/ia8jAR3Y-Eg64wsF/2S2or6Pp3Efg6F26/XIDlleqSBJbbtWoi/pj5vd6hTVtq_Lq1s/PJvFWnkhfER3832l/Pmo7kTqq5H3KqMOH/JXz-LyNYfns07D0c/YFBcG5al8ZRPAfpy/ar0WYOk8rfZktArI/3N2Qz47R-mvhYsuP/sa2EK9GrLFI.jpg"
  },
  {
    "id": "merab-dvalishvili-fanservice-1-mens",
    "name": "Merab Dvalishvili Fanservice-1 (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$24.99",
    "uploadIndex": 9,
    "uploadedAt": "2026-08-15T12:00:00.000Z",
    "uploadedAtFormatted": "Aug 15, 2026",
    "description": "Celebrate the relentless drive of Georgian powerhouse Merab Dvalishvili with this bold \"The Machine\" graphic tee. Featuring an iconic in-fight moment where Merab hoists his opponent with raw power, this design is set against the vibrant red-and-wh...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/merab-dvalishvili-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/YUUpFRoPc9oXOwyKXX0l8U58QfeTgBFQPxYOdq2RkZU/w:1200/sm:1/enc/jZf0xQ6_iDc6nGuw/Dnw6x9NS-80qFRCJ/Yzx5C2Q8_ox1IybT/PW1ufJjGbZF1biWH/vG1ASPpaMHcaODiz/IJbIx0Wn4mczOHKc/M0HhQsca40bvYy71/rejqMO-xX2ceO7bJ/WzQ4PDW_V-G7WPru/sZAtRfAz42Ip9qX1/Va89hgB3GbCilcsH/_oR-T4whUfcRFCIB/tguKJDifcjqK90q-/Gh_Kgt1HoyjCukkA/19Px07NdwXM.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/ivUUZuH1FmXSXrlUyDPHbc2g-qn14XfC4r2WeFcN5lc/w:1920/sm:1/enc/jZf0xQ6_iDc6nGuw/Dnw6x9NS-80qFRCJ/Yzx5C2Q8_ox1IybT/PW1ufJjGbZF1biWH/vG1ASPpaMHcaODiz/IJbIx0Wn4mczOHKc/M0HhQsca40bvYy71/rejqMO-xX2ceO7bJ/WzQ4PDW_V-G7WPru/sZAtRfAz42Ip9qX1/Va89hgB3GbCilcsH/_oR-T4whUfcRFCIB/tguKJDifcjqK90q-/Gh_Kgt1HoyjCukkA/19Px07NdwXM.jpg"
  },
  {
    "id": "alex-pereira-fanservice-1-mens",
    "name": "Alex Pereira Fanservice-1  (Mens)",
    "collection": "Fighter Fanservice",
    "price": "$25.00",
    "uploadIndex": 8,
    "uploadedAt": "2026-08-09T12:00:00.000Z",
    "uploadedAtFormatted": "Aug 9, 2026",
    "description": "Honor the legacy of a warrior with our POATAN Tribute Tee, a bold homage to UFC champion Alex Pereira and the proud heritage he represents. This striking design features a powerful image of Pereira adorned in traditional indigenous face paint and ...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/alex-pereira-fanservice-1-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/X_-QN2TxUrFne-mJO8KDzJ0zuq7MZxuG_9uomuSHBr4/w:1200/sm:1/enc/vQ7_P4GZodU_AsRt/Ka7sHA7gJltr4QoO/4piYgfDEzaDG_2CH/FyogKCiYYKA8EXXH/kZkF-76KwdQ4EPpK/GixPqafNZS7s_aaR/APh_oMg41_C8CETO/bweJ5EzKdp3Ctn4G/g1JByQ1QiXvliwsa/8RHMt5DHlC7UHAFk/shRfpsybv_thsRZU/7UKKbKls0cj0TfAF/s9MbsTqA_KC1LMWR/Ff7t7BGib5hJ-cAQ/fDHX_KHQW0s.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/GpNAAanH1tZKCWF-2fbm0GVmKmdHr76YDQqQtnrP3bA/w:1920/sm:1/enc/vQ7_P4GZodU_AsRt/Ka7sHA7gJltr4QoO/4piYgfDEzaDG_2CH/FyogKCiYYKA8EXXH/kZkF-76KwdQ4EPpK/GixPqafNZS7s_aaR/APh_oMg41_C8CETO/bweJ5EzKdp3Ctn4G/g1JByQ1QiXvliwsa/8RHMt5DHlC7UHAFk/shRfpsybv_thsRZU/7UKKbKls0cj0TfAF/s9MbsTqA_KC1LMWR/Ff7t7BGib5hJ-cAQ/fDHX_KHQW0s.jpg"
  },
  {
    "id": "neon-tiger-t-shirt-mens",
    "name": "Neon Tiger T-Shirt (Mens)",
    "collection": "Minimalist Streetwear",
    "price": "$20.00",
    "uploadIndex": 7,
    "uploadedAt": "2026-08-03T12:00:00.000Z",
    "uploadedAtFormatted": "Aug 3, 2026",
    "description": "Unleash bold energy with the Neon Tiger Graphic Tee, a fierce and electrifying piece that commands attention. Featuring a vivid purple tiger graphic with piercing neon red eyes on the front, and a radiant pink \"NEON TIGER\" glow-text on the back, t...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/neon-tiger-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/yOj0hyV0Qgm5bfQ2Br9rHNuZ14-PuxVCTMrBFNSksc8/w:1200/sm:1/enc/3kl-sfV4kgZ4ZE6_/KPL4lAPRIGPJZ6kA/u__A-B_zmesInPXL/nF05WjnXmjH8lIoD/hexpLryiqPvp-XGo/ntZ3KBB2nzzErFE6/CDrgxTO3QrG26S_p/6vvsgBPYZVUK1Bov/huE5ZJI6SKFQqgHa/y-tJ98nQPxjLSm6b/n3jYA1Kbw6h3uicR/ak72_hrXCJaBYay3/s7WT97u3HXzggr7f/WN9kIViACiGCBokw/9011ku-yl4c.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/2pi8sa4n3OUo_0NMt2Z8FI_2r40Lv8rc9v7z9ncb5yc/w:1920/sm:1/enc/3kl-sfV4kgZ4ZE6_/KPL4lAPRIGPJZ6kA/u__A-B_zmesInPXL/nF05WjnXmjH8lIoD/hexpLryiqPvp-XGo/ntZ3KBB2nzzErFE6/CDrgxTO3QrG26S_p/6vvsgBPYZVUK1Bov/huE5ZJI6SKFQqgHa/y-tJ98nQPxjLSm6b/n3jYA1Kbw6h3uicR/ak72_hrXCJaBYay3/s7WT97u3HXzggr7f/WN9kIViACiGCBokw/9011ku-yl4c.jpg"
  },
  {
    "id": "balance-t-shirt-mens",
    "name": "Balance T-Shirt (Mens)",
    "collection": "Minimalist Streetwear",
    "price": "$20.00",
    "uploadIndex": 6,
    "uploadedAt": "2026-07-28T12:00:00.000Z",
    "uploadedAtFormatted": "Jul 28, 2026",
    "description": "Find your center with the CHECKHOOK \"Balance\" Tee. Featuring a bold black-and-white design, this shirt combines the powerful symbolism of the Yin-Yang with a sharp modern twist. It’s a statement piece for those who understand that true strength co...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/balance-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/ZR4LQQCUP9TBcv6X_ojGVcotDyDww4FXmcJ_2NP1aQg/w:1200/sm:1/enc/IoYWsNVWvfseD2b6/lrbve4PMcMbZuxch/YHtpEaDp8x6pHRcU/x2bb3uK4TFsTqW1b/gtcv0TIjYwz8n2Cf/xw-zR520hPriep0C/ty0iois2rZ7anBf4/UvC-F9tipHnchdXQ/7kbT_sPDzRagvzJb/L072_rglYbD57xOw/2BRnOgYPPwHTbjTT/oH_aUvdYdoZi0Y5T/rSD0K8aKJFghX0uk/WiD4hYDgCObZQ9rQ/97F7zaTaIsY.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/W-zjiefRLNQ5eH89-qRxBqBCRJk1eUBSgR-UhXeXOe0/w:1920/sm:1/enc/IoYWsNVWvfseD2b6/lrbve4PMcMbZuxch/YHtpEaDp8x6pHRcU/x2bb3uK4TFsTqW1b/gtcv0TIjYwz8n2Cf/xw-zR520hPriep0C/ty0iois2rZ7anBf4/UvC-F9tipHnchdXQ/7kbT_sPDzRagvzJb/L072_rglYbD57xOw/2BRnOgYPPwHTbjTT/oH_aUvdYdoZi0Y5T/rSD0K8aKJFghX0uk/WiD4hYDgCObZQ9rQ/97F7zaTaIsY.jpg"
  },
  {
    "id": "terrance-mckinney-hoodie-unisex",
    "name": "Terrance McKinney Hoodie (Unisex)",
    "collection": "Fight Fan Merch",
    "price": "$35.00",
    "uploadIndex": 5,
    "uploadedAt": "2026-07-22T12:00:00.000Z",
    "uploadedAtFormatted": "Jul 22, 2026",
    "description": "Step into the streets of style with the Terrance McKinney Graphic Hoodie – a bold tribute to one of MMA’s most electric finishers. This limited-edition shirt captures McKinney’s raw intensity and fearless spirit, brought to life in a dynamic graph...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/terrance-mckinney-hoodie-unisex",
    "primaryImg": "https://imgproxy.fourthwall.dev/teQ3G9Ju5WhxfodeYjEgi9Yo58dxIIKDHWkGqcwYyF0/w:1200/sm:1/enc/X12Q7JACg8QLc9OG/DfLH1EcY-xVVvkvT/Gvc5zrJvlOHbRq_Z/UDqoe2YZl3bKqNVj/i7ydcb331Wdbul4U/6rF0b6ryUO4-7zCf/-45c6gLID8aScIMY/SMRJbzJ7qFQDWg3W/egfc6896gI8WDDj3/zr9iBC7-xdNc7kjS/bpJhrvY71z3wYbuP/dDPrfE4yxk_xKGuL/rVkM_O07-duEzWVs/d3ZkWtQoIyLaFB1A/E5Zfzsu8uGQ.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/Qm6Yst4rhjWYYS-ooQxYsuhgNmEbh4JEKZdRS1avjDw/w:1920/sm:1/enc/X12Q7JACg8QLc9OG/DfLH1EcY-xVVvkvT/Gvc5zrJvlOHbRq_Z/UDqoe2YZl3bKqNVj/i7ydcb331Wdbul4U/6rF0b6ryUO4-7zCf/-45c6gLID8aScIMY/SMRJbzJ7qFQDWg3W/egfc6896gI8WDDj3/zr9iBC7-xdNc7kjS/bpJhrvY71z3wYbuP/dDPrfE4yxk_xKGuL/rVkM_O07-duEzWVs/d3ZkWtQoIyLaFB1A/E5Zfzsu8uGQ.jpg"
  },
  {
    "id": "shine-t-shirt-mens",
    "name": "Shine T-Shirt (Mens)",
    "collection": "Minimalist Streetwear",
    "price": "$20.00",
    "uploadIndex": 4,
    "uploadedAt": "2026-07-16T12:00:00.000Z",
    "uploadedAtFormatted": "Jul 16, 2026",
    "description": "Step into your light and let the world see you shine.The Global Shine Graphic Tee is more than just a statement—it's a vibe. Shine on, The world is watching.",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/shine-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/FV8kCuTIMg9_3UmVDWpP0hT3hPZNRSNgpYDh91kO-dg/w:1200/sm:1/enc/xJYt9Q9T1LTz4RvH/VmCKgTXc-BNG13Z2/elcqvhoXbBCVeT0Y/NY_xKFIcKuXSsNRD/1MjL7s2eKVa7Xoys/f1OpIt3teumin6jX/TMlbjLzr1uUUL3xF/pSIy4ZK8D4f8aXNI/3XRMorCNL0JZtRjR/I0nwkZ0vppPRarVl/D72raMEnKjxnJx84/ZFAiARDZ8hvVElmG/dL_G4jGfEBYebKNb/Bx9WJ3tJjz4k-27Y/plBgeMjTQ84.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/eMTG9ZDAtqmhx6IXdW3MaY8H_XZHyavWKzGKpS7EXOE/w:1920/sm:1/enc/xJYt9Q9T1LTz4RvH/VmCKgTXc-BNG13Z2/elcqvhoXbBCVeT0Y/NY_xKFIcKuXSsNRD/1MjL7s2eKVa7Xoys/f1OpIt3teumin6jX/TMlbjLzr1uUUL3xF/pSIy4ZK8D4f8aXNI/3XRMorCNL0JZtRjR/I0nwkZ0vppPRarVl/D72raMEnKjxnJx84/ZFAiARDZ8hvVElmG/dL_G4jGfEBYebKNb/Bx9WJ3tJjz4k-27Y/plBgeMjTQ84.jpg"
  },
  {
    "id": "terrance-mckinney-t-shirt-men",
    "name": "Terrance McKinney T-Shirt (Men)",
    "collection": "Fight Fan Merch",
    "price": "$25.00",
    "uploadIndex": 3,
    "uploadedAt": "2026-07-10T12:00:00.000Z",
    "uploadedAtFormatted": "Jul 10, 2026",
    "description": "Step into the streets of style with the Terrance McKinney Graphic Tee – a bold tribute to one of MMA’s most electric finishers. This limited-edition shirt captures McKinney’s raw intensity and fearless spirit, brought to life in a dynamic graphic ...",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/terrance-mckinney-t-shirt-men",
    "primaryImg": "https://imgproxy.fourthwall.dev/8Rxe_WX6SK9u7o-ssq4GqBofR0eblMFp7QqVXI2LNs0/w:1200/sm:1/enc/qn4Kv4aIueGkiqPI/g-AtUxR0sd2t_xsS/W3G7V7idTZbpCDtg/5GNaFVSyOPMQb98c/MFCeQ00yokNr-W1N/88EZ72UWyirltPp8/9IIsXDTw7mtRWRt1/6syIrLNfDFMAawMr/TqOPbo2NdxCJZvLm/uFVouRZReXWk_t_1/tRftlg7ecIz3ivY9/711Dg53vJg4zWc-6/uHx-x8UOkgoy3dds/8t7oeNQFwyhm0A2V/gNC7JITyFfQ.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/-LaUiWtM-Z-RBUAokBMXFdxWRV726CUmonu9kW96O0A/w:1920/sm:1/enc/qn4Kv4aIueGkiqPI/g-AtUxR0sd2t_xsS/W3G7V7idTZbpCDtg/5GNaFVSyOPMQb98c/MFCeQ00yokNr-W1N/88EZ72UWyirltPp8/9IIsXDTw7mtRWRt1/6syIrLNfDFMAawMr/TqOPbo2NdxCJZvLm/uFVouRZReXWk_t_1/tRftlg7ecIz3ivY9/711Dg53vJg4zWc-6/uHx-x8UOkgoy3dds/8t7oeNQFwyhm0A2V/gNC7JITyFfQ.jpg"
  },
  {
    "id": "quillan-salkilld-hoodie-unisex",
    "name": "Quillan Salkilld Hoodie (Unisex)",
    "collection": "Fight Fan Merch",
    "price": "$35.00",
    "uploadIndex": 2,
    "uploadedAt": "2026-07-04T12:00:00.000Z",
    "uploadedAtFormatted": "Jul 4, 2026",
    "description": "The official Quillan Salkilld Signature merch by CheckHook! this high-quality apparel features a dynamic graphic of Australian rising star Quillan Salkilld, capturing his intensity and fearless fighting style inside the cage. Show your support NOW!",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/quillan-salkilld-hoodie-unisex",
    "primaryImg": "https://imgproxy.fourthwall.dev/_3MdYBkb_88u3EEFadgX40YADqsIU_E5RAJ4uw48vU4/w:1200/sm:1/enc/AsDse_PS-FAGUGVn/n30y-2k1NIHfX3dj/A7R9BNddrr0Migyf/KjUYVH3ypR67MzIt/t7XPAOKrH1e_Ehhm/4vrdEsfy-DmUWcjC/6wMSVxWQACYtvq7r/S9_PzMzyWoyzp0cR/0dqCp4Ok7mphVWuI/KevF_QXM_BpUUQYe/bLrvBz-KhvgI7Ue-/sFdTp-u57FoGdjse/URZ5CLgrMygiYw9z/Pkm-pVpgZ_1jUEi9/UnPelhRHgVs.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/hIOQXjUybI1y5iqmRTHoCpkc0E-N_Wwht3WSLmYONvI/w:1920/sm:1/enc/AsDse_PS-FAGUGVn/n30y-2k1NIHfX3dj/A7R9BNddrr0Migyf/KjUYVH3ypR67MzIt/t7XPAOKrH1e_Ehhm/4vrdEsfy-DmUWcjC/6wMSVxWQACYtvq7r/S9_PzMzyWoyzp0cR/0dqCp4Ok7mphVWuI/KevF_QXM_BpUUQYe/bLrvBz-KhvgI7Ue-/sFdTp-u57FoGdjse/URZ5CLgrMygiYw9z/Pkm-pVpgZ_1jUEi9/UnPelhRHgVs.jpg"
  },
  {
    "id": "quillain-salkilld-t-shirt-mens",
    "name": "Quillain Salkilld T-Shirt (Mens)",
    "collection": "Fight Fan Merch",
    "price": "$25.00",
    "uploadIndex": 1,
    "uploadedAt": "2026-06-28T12:00:00.000Z",
    "uploadedAtFormatted": "Jun 28, 2026",
    "description": "The official Quillan Salkilld Signature merch by CheckHook! this high-quality apparel features a dynamic graphic of Australian rising star Quillan Salkilld, capturing his intensity and fearless fighting style inside the cage. Show your support NOW!",
    "features": [
      "100% pre-shrunk combed ring-spun cotton jersey",
      "High-definition fade-resistant graphic application",
      "Shoulder-to-shoulder twill taping & reinforced hem",
      "Official Fourthwall direct creator fulfillment"
    ],
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL",
      "3XL"
    ],
    "productUrl": "https://checkhookmma-chm-shop.fourthwall.com/products/quillain-salkilld-t-shirt-mens",
    "primaryImg": "https://imgproxy.fourthwall.dev/7wE9qwsnYvBJ_DZXXPg45vni95mV5gd7LAo7mj_RG-Q/w:1200/sm:1/enc/bkNJlYran02DZ3Oc/PvGRpZUuTzWyfOee/MywqQbRN6a0Jomvy/t4nHPM4QVxuopHq0/Z2YvgDL0IqrDwZwI/pcJN_FZexNtFSYwJ/SmrqFNu4qDeROQte/YjsD53343XOKNJZo/g1fTRqlavYTU4L6w/9z-rs780IY55eYb7/IXTG2c4p8rBuH4aJ/lkFRFfhTrVU1wk1Y/xzctLR0IrDkZpcL0/tO_E8T7iGu4IGhWT/jmWDrc0bSkA.png",
    "hoverImg": "https://imgproxy.fourthwall.dev/7Mz2o2h7k-TktF9s9HoyYwD7QNv7lq0Za1c1KHjkatI/w:1920/sm:1/enc/bkNJlYran02DZ3Oc/PvGRpZUuTzWyfOee/MywqQbRN6a0Jomvy/t4nHPM4QVxuopHq0/Z2YvgDL0IqrDwZwI/pcJN_FZexNtFSYwJ/SmrqFNu4qDeROQte/YjsD53343XOKNJZo/g1fTRqlavYTU4L6w/9z-rs780IY55eYb7/IXTG2c4p8rBuH4aJ/lkFRFfhTrVU1wk1Y/xzctLR0IrDkZpcL0/tO_E8T7iGu4IGhWT/jmWDrc0bSkA.jpg"
  }
];

export const CheckhookMerchSection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<MerchItem | null>(null);
  const [activeImageAngle, setActiveImageAngle] = useState<'front' | 'back'>('front');
  const [failedImgs, setFailedImgs] = useState<Record<string, boolean>>({});

  // All 4 official Fourthwall store collections
  const collections: { id: string; label: string; count: number }[] = [
    {
      id: 'all',
      label: 'All Items',
      count: OFFICIAL_MERCH_ITEMS.length,
    },
    {
      id: 'Fighter Fanservice',
      label: 'Fighter Fanservice',
      count: OFFICIAL_MERCH_ITEMS.filter((i) => i.collection === 'Fighter Fanservice').length,
    },
    {
      id: 'Fight Fan Merch',
      label: 'Fight Fan Merch',
      count: OFFICIAL_MERCH_ITEMS.filter((i) => i.collection === 'Fight Fan Merch').length,
    },
    {
      id: 'Minimalist Streetwear',
      label: 'Minimalist Streetwear',
      count: OFFICIAL_MERCH_ITEMS.filter((i) => i.collection === 'Minimalist Streetwear').length,
    },
    {
      id: 'I Train Merch',
      label: 'I Train Merch',
      count: OFFICIAL_MERCH_ITEMS.filter((i) => i.collection === 'I Train Merch').length,
    },
  ];

  // Guaranteed descending order of product upload (newest uploads first, uploadIndex 20 down to 1)
  const filteredItems = [...(
    activeCategory === 'all'
      ? OFFICIAL_MERCH_ITEMS
      : OFFICIAL_MERCH_ITEMS.filter((item) => item.collection === activeCategory)
  )].sort((a, b) => b.uploadIndex - a.uploadIndex);

  return (
    <section aria-label="CHECKHOOK MMA Official Store" className="space-y-8 animate-fade-in">
      {/* Official Hero Storefront Banner */}
      <div className="relative overflow-hidden bg-[#141517] border border-[#ff3e3e]/40 shadow-2xl">
        <div className="absolute inset-0 z-0">
          <img
            src={STORE_HERO_IMG}
            alt="CHECKHOOK MMA Store Banner"
            className="w-full h-full object-cover object-center opacity-25 filter grayscale contrast-125 scale-105"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f1012] via-[#0f1012]/90 to-[#141517]/80" />
        </div>

        <div className="relative z-10 p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 min-w-0">
          <div className="space-y-4 max-w-2xl min-w-0">
            <div className="flex items-center gap-3">
              <img
                src={STORE_BRAND_ICON}
                alt="CheckHook MMA Brand"
                className="w-8 h-8 rounded-full border border-[#ff3e3e]/50 shadow-md"
              />
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#ff3e3e]/15 border border-[#ff3e3e]/30 text-[#ff3e3e] font-mono text-[11px] uppercase tracking-wider font-bold">
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>CheckHook MMA · Fourthwall Storefront</span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-4xl font-display font-black uppercase tracking-tight text-white">
                OFFICIAL APPAREL &amp; COMBAT GEAR
              </h2>
              <p className="text-xs sm:text-sm text-[#e2e8f0]/80 leading-relaxed max-w-xl font-sans">
                Authentic merchandise catalog spanning all 4 official creator collections:{' '}
                <strong className="text-white">Fighter Fanservice</strong>,{' '}
                <strong className="text-white">Fight Fan Merch</strong>,{' '}
                <strong className="text-white">Minimalist Streetwear</strong>, and{' '}
                <strong className="text-white">I Train Merch</strong>. Direct Fourthwall creator fulfillment with genuine
                apparel photography and worldwide tracked delivery.
              </p>
            </div>

            {/* Quality Guarantees */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#e2e8f0]/70">
                <Truck className="w-4 h-4 text-[#ff3e3e] shrink-0" />
                <span>Worldwide Delivery</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#e2e8f0]/70">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Fourthwall Verified</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#e2e8f0]/70">
                <Check className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Official Creator Store</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-[#e2e8f0]/70">
                <RotateCcw className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Customer Support</span>
              </div>
            </div>
          </div>

          {/* Outbound Action */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <a
              href={STORE_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-8 py-4 bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 text-[#0f1012] font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 transition-transform hover:scale-[1.02] shadow-xl shadow-[#ff3e3e]/20 cursor-pointer"
            >
              <span>VISIT OFFICIAL STORE</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <div className="text-[11px] font-mono text-[#e2e8f0]/50 text-center flex flex-wrap items-center justify-center gap-1.5 min-w-0">
              <span>Direct URL:</span>
              <span className="text-[#e2e8f0]/80 break-all">checkhookmma-chm-shop.fourthwall.com</span>
            </div>
          </div>
        </div>
      </div>

      {/* Collection Filter Navigation & Sort Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b border-[#e2e8f0]/10 min-w-0">
        <div className="w-full sm:w-auto flex-1 min-w-0 max-w-full bg-[#141517] p-1 border border-[#e2e8f0]/10">
          <AutoFitContainer baseFontPx={12} minFontPx={8} fitKey={activeCategory}>
            <div className="flex flex-wrap items-center gap-[0.35em]">
              {collections.map((col) => (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => setActiveCategory(col.id)}
                  className={`px-[0.75em] py-[0.4em] text-[1em] font-mono uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-[0.5em] whitespace-nowrap shrink-0 ${
                    activeCategory === col.id
                      ? 'bg-[#ff3e3e] text-[#0f1012] font-bold'
                      : 'text-[#e2e8f0]/60 hover:text-white'
                  }`}
                >
                  <span>{col.label}</span>
                  <span
                    className={`px-[0.4em] py-[0.1em] text-[0.83em] rounded-xs font-bold ${
                      activeCategory === col.id
                        ? 'bg-[#0f1012] text-[#ff3e3e]'
                        : 'bg-[#0f1012] text-[#e2e8f0]/50'
                    }`}
                  >
                    {col.count}
                  </span>
                </button>
              ))}
            </div>
          </AutoFitContainer>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#141517] border border-[#ff3e3e]/40 px-2.5 py-1 text-xs font-mono">
            <span className="text-[#e2e8f0]/50 uppercase text-[10px]">Sort:</span>
            <span className="text-[#ff3e3e] font-bold uppercase tracking-wider text-[11px]">
              Upload Order (Descending)
            </span>
          </div>

          <div className="text-xs font-mono text-[#e2e8f0]/60 flex items-center gap-2">
            <span className="text-[#e2e8f0] font-bold">
              {filteredItems.length} Products
            </span>
            <span className="text-[#e2e8f0]/30">|</span>
            <span className="text-[11px] text-[#e2e8f0]/50 hidden sm:inline">
              Newest drops first
            </span>
          </div>
        </div>
      </div>

      {/* Clean Product Grid - Displayed in Descending Order of Product Upload */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredItems.map((item) => (
          <article
            key={item.id}
            className="group bg-[#141517] border border-[#e2e8f0]/10 hover:border-[#ff3e3e]/60 transition-all flex flex-col justify-between overflow-hidden shadow-xl"
          >
            {/* Real Product Image Container with Dual Angle Hover Effect */}
            <div
              className="relative w-full aspect-square bg-[#0b0c0e] overflow-hidden border-b border-[#e2e8f0]/10 cursor-pointer"
              onClick={() => {
                setSelectedItem(item);
                setActiveImageAngle('front');
              }}
            >
              {!failedImgs[item.id] ? (
                <>
                  {/* Primary Image */}
                  <img
                    src={item.primaryImg}
                    alt={item.name}
                    onError={() => setFailedImgs((prev) => ({ ...prev, [item.id]: true }))}
                    className="w-full h-full object-cover object-center transition-all duration-500 group-hover:scale-105 group-hover:opacity-0 absolute inset-0"
                    loading="lazy"
                  />

                  {/* Hover Image (Model / Alternate Angle) */}
                  <img
                    src={item.hoverImg}
                    alt={`${item.name} alternate view`}
                    className="w-full h-full object-cover object-center transition-all duration-500 group-hover:scale-105 opacity-0 group-hover:opacity-100 absolute inset-0"
                    loading="lazy"
                  />
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#111215] space-y-2 select-none absolute inset-0">
                  <div className="w-12 h-12 rounded-full bg-[#1a1c1e] border border-[#ff3e3e]/30 flex items-center justify-center text-[#ff3e3e]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div className="font-display font-extrabold text-xs uppercase text-white">
                    {item.name}
                  </div>
                  <div className="text-[10px] font-mono text-[#e2e8f0]/40">
                    Image Preview Unavailable
                  </div>
                </div>
              )}

              {/* Upload Drop Sequence Tag */}
              <div className="absolute top-3 left-3 z-10">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 bg-[#0f1012]/90 px-2 py-0.5 border border-emerald-500/30 backdrop-blur-xs font-bold shadow-md">
                  Drop #{item.uploadIndex}
                </span>
              </div>

              {/* Collection Indicator Tag */}
              <div className="absolute top-3 right-3 z-10">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#e2e8f0]/80 bg-[#0f1012]/85 px-2 py-0.5 border border-[#e2e8f0]/20 backdrop-blur-xs font-semibold">
                  {item.collection}
                </span>
              </div>

              {/* Hover Inspect Overlay Prompt */}
              <div className="absolute bottom-3 right-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#0f1012]/90 border border-[#e2e8f0]/30 text-white font-mono text-[10px] uppercase tracking-wider shadow-lg">
                  <Eye className="w-3 h-3 text-[#ff3e3e]" />
                  <span>Inspect Photos</span>
                </span>
              </div>
            </div>

            {/* Product Meta Body */}
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3
                    onClick={() => {
                      setSelectedItem(item);
                      setActiveImageAngle('front');
                    }}
                    className="font-display font-extrabold text-base uppercase text-[#e2e8f0] group-hover:text-white transition-colors cursor-pointer leading-tight"
                  >
                    {item.name}
                  </h3>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-lg font-black text-[#ff3e3e]">
                      {item.price}
                    </span>
                    <div className="text-[10px] font-mono text-[#e2e8f0]/40 uppercase mt-0.5">
                      Drop: {item.uploadedAtFormatted}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-[#e2e8f0]/70 font-sans line-clamp-2 leading-relaxed">
                  {item.description}
                </p>
              </div>

              {/* Sizing & Features */}
              <div className="space-y-2.5 pt-3 border-t border-[#e2e8f0]/10">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-mono text-[#e2e8f0]/40 mr-1 uppercase">Sizes:</span>
                  {item.sizes.map((s) => (
                    <span
                      key={s}
                      className="px-1.5 py-0.5 bg-[#0f1012] border border-[#e2e8f0]/15 text-[#e2e8f0]/70 font-mono text-[10px] font-bold"
                    >
                      {s}
                    </span>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedItem(item);
                      setActiveImageAngle('front');
                    }}
                    className="flex-1 px-3 py-2 bg-[#1a1c1e] hover:bg-[#25282c] border border-[#e2e8f0]/15 text-[#e2e8f0] font-mono text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#ff3e3e]" />
                    <span>Quick View</span>
                  </button>

                  <a
                    href={item.productUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 px-3 py-2 bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 text-[#0f1012] font-display font-black text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-[#ff3e3e]/20 cursor-pointer"
                  >
                    <span>Buy Official</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Interactive Detail Modal with Dual Angle Photo Switcher */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in"
          onClick={() => setSelectedItem(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-[#141517] border border-[#ff3e3e]/40 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-6 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0]/10 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="label-mono text-[#ff3e3e]">{selectedItem.collection}</span>
                  <span className="text-[10px] font-mono text-emerald-400 bg-[#0f1012] border border-emerald-500/30 px-2 py-0.5 uppercase font-bold">
                    Drop #{selectedItem.uploadIndex} of 20
                  </span>
                </div>
                <h3 className="text-xl sm:text-2xl font-display font-extrabold uppercase text-white mt-1">
                  {selectedItem.name}
                </h3>
                <div className="flex items-baseline gap-3 mt-1">
                  <div className="font-mono text-2xl font-black text-[#ff3e3e]">
                    {selectedItem.price}
                  </div>
                  <div className="text-[11px] font-mono text-[#e2e8f0]/60 uppercase">
                    Uploaded {selectedItem.uploadedAtFormatted}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="p-1.5 text-[#e2e8f0]/60 hover:text-white bg-[#1a1c1e] border border-[#e2e8f0]/10 cursor-pointer text-sm"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Photo Showcase with Angle Toggle */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="relative aspect-square bg-[#0b0c0e] border border-[#e2e8f0]/15 overflow-hidden">
                {!failedImgs[selectedItem.id] ? (
                  <img
                    src={activeImageAngle === 'front' ? selectedItem.primaryImg : selectedItem.hoverImg}
                    alt={`${selectedItem.name} ${activeImageAngle} view`}
                    onError={() => setFailedImgs((prev) => ({ ...prev, [selectedItem.id]: true }))}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[#111215] space-y-2 select-none">
                    <div className="w-12 h-12 rounded-full bg-[#1a1c1e] border border-[#ff3e3e]/30 flex items-center justify-center text-[#ff3e3e]">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div className="font-display font-extrabold text-base uppercase text-white">
                      {selectedItem.name}
                    </div>
                  </div>
                )}

                {/* View Angle Indicator Pill */}
                <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-[#0f1012]/85 border border-[#e2e8f0]/20 text-[10px] font-mono text-[#e2e8f0]/80 uppercase">
                  Angle: {activeImageAngle.toUpperCase()}
                </div>
              </div>

              {/* Photo Angle Control & Details */}
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#e2e8f0]/60">
                    Switch Angle / Model View:
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveImageAngle('front')}
                      className={`px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        activeImageAngle === 'front'
                          ? 'bg-[#ff3e3e] text-[#0f1012] font-bold border-[#ff3e3e]'
                          : 'bg-[#0f1012] text-[#e2e8f0]/70 border-[#e2e8f0]/15 hover:text-white'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Front Photo</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveImageAngle('back')}
                      className={`px-3 py-2 text-xs font-mono uppercase tracking-wider border transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                        activeImageAngle === 'back'
                          ? 'bg-[#ff3e3e] text-[#0f1012] font-bold border-[#ff3e3e]'
                          : 'bg-[#0f1012] text-[#e2e8f0]/70 border-[#e2e8f0]/15 hover:text-white'
                      }`}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Back / Model</span>
                    </button>
                  </div>
                </div>

                <div className="bg-[#0f1012] p-3 border border-[#e2e8f0]/10 space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-[#e2e8f0]/50 tracking-wider">
                    Official Fourthwall Fulfill Guarantee
                  </div>
                  <p className="text-xs text-[#e2e8f0]/80 font-sans leading-relaxed">
                    Printed on demand with high-durability inks, inspected for print accuracy, and shipped directly from Fourthwall facilities with full parcel tracking.
                  </p>
                </div>
              </div>
            </div>

            {/* Description & Features */}
            <div className="space-y-3 pt-2 border-t border-[#e2e8f0]/10">
              <p className="text-xs sm:text-sm text-[#e2e8f0]/80 leading-relaxed font-sans">
                {selectedItem.description}
              </p>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#e2e8f0]/50">
                  Product Specifications:
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {selectedItem.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs font-mono text-[#e2e8f0]/80">
                      <span className="w-1.5 h-1.5 bg-[#ff3e3e] shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#e2e8f0]/10">
              <div className="flex items-center gap-1.5 text-xs font-mono text-[#e2e8f0]/60">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Secure Checkout on Fourthwall</span>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="flex-1 sm:flex-none px-4 py-2.5 bg-[#1a1c1e] hover:bg-[#25282c] text-[#e2e8f0] font-mono text-xs uppercase tracking-wider border border-[#e2e8f0]/15 transition-colors cursor-pointer"
                >
                  Close
                </button>

                <a
                  href={selectedItem.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-[#ff3e3e] hover:bg-[#ff3e3e]/90 text-[#0f1012] font-display font-black text-xs uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-[#ff3e3e]/20 cursor-pointer"
                >
                  <span>ORDER ON OFFICIAL STORE</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
