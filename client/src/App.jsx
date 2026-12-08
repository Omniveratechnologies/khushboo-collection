import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Film,
  ImagePlus,
  Instagram,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  PackageOpen,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

const LOGO = "/assets/khushboo-collection-logo.jpeg";
const SECTIONS = [
  {
    id: "hero",
    label: "Hero",
    title: "First impression",
    description: "Upload up to eight images for the homepage slideshow; they rotate automatically.",
    image: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: "festive",
    label: "Festive Edit",
    title: "Festive Edit",
    cardDetail: "For every celebration",
    description: "The first card in the homepage collection gallery.",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "sarees",
    label: "Sarees",
    title: "Sarees",
    cardDetail: "Draped in tradition",
    description: "The saree card in the homepage collection gallery.",
    image: "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "celebration",
    label: "Celebration Wear",
    title: "Celebration Wear",
    cardDetail: "Made for your moments",
    description: "The occasion-wear card in the homepage collection gallery.",
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1000&q=85",
  },
  {
    id: "campaign",
    label: "Campaign",
    title: "Campaign story",
    description: "The editorial photograph paired with the brand note.",
    image: "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: "craft",
    label: "Craftsmanship",
    title: "The details",
    description: "The close-up photograph beside your craftsmanship story.",
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: "outfits",
    label: "Best of Our Outfits",
    title: "Best of Our Outfits",
    description: "A rotating gallery of your favorite outfit images, shown eight at a time.",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: "story-portfolio",
    label: "Brand Portfolio",
    title: "A point of view, in every detail",
    description: "Image 1 for the Brand Portfolio feature on the Our Story page.",
    image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: "story-establishment",
    label: "Brand Establishment Details",
    title: "Rooted in a simple idea",
    description: "Image 2 for the Brand Establishment feature on the Our Story page.",
    image: "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&w=1200&q=85",
  },
  {
    id: "story-weaving-network",
    label: "Pan-India Weaving Network",
    title: "Woven across India",
    description: "Image 3 for the Pan-India Weaving Network feature on the Our Story page.",
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1200&q=85",
  },
];

const STORY_COPY = {
  "story-portfolio": {
    eyebrow: "Brand portfolio",
    heading: "A point of view, in every detail.",
    text: "Khushboo Collection brings together Indian occasion wear with a thoughtful, contemporary sensibility. Each edit is chosen to honor the beauty of the craft while making room for the person who wears it.",
  },
  "story-establishment": {
    eyebrow: "Brand establishment details",
    heading: "Rooted in a simple idea.",
    text: "Khushboo Collection was shaped around a simple belief: the clothes we remember are the ones that make us feel most like ourselves. That belief guides the way we build the brand, choose every detail, and celebrate the people behind each piece.",
  },
  "story-weaving-network": {
    eyebrow: "Across India",
    heading: "A Pan-India Weaving Network.",
    text: "Our weaving network connects Khushboo Collection with the diverse textile traditions of India. We value the knowledge of weaving communities and the regional techniques that give every cloth its own character, bringing that heritage into pieces made for today's celebrations.",
  },
};

const STORY_SECTIONS = SECTIONS.filter((section) => STORY_COPY[section.id]);
const STOREFRONT_SECTIONS = SECTIONS.filter((section) => !STORY_COPY[section.id]);

function adminSectionLabel(section) {
  const storyIndex = STORY_SECTIONS.findIndex((storySection) => storySection.id === section?.id);
  return storyIndex === -1 ? section?.label || "" : `Image ${storyIndex + 1}`;
}

const API_BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

function apiUrl(path) {
  if (typeof Request !== "undefined" && path instanceof Request) path = path.url;
  const value = String(path);
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_BASE_URL}${value.startsWith("/") ? value : `/${value}`}`;
}

function requestMedia() {
  return apiFetch("/api/media")
    .then(async (response) => {
      if (!response.ok) throw new Error("Could not load storefront images.");
      return response.json();
    })
    .catch((error) => {
      console.error(error);
      return [];
    });
}

function latestFor(media, section) {
  return media.find((item) => item.category === section);
}

const PRODUCT_CATEGORIES = [
  { id: "festive", label: "Festive Edit" },
  { id: "sarees", label: "Sarees" },
  { id: "celebration", label: "Celebration Wear" },
];

function formatPrice(priceInPaise) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(priceInPaise / 100);
}

function readSavedCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("khushboo-cart") || "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter(([id, quantity]) =>
      /^[a-f\d]{24}$/i.test(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 10,
    ));
  } catch {
    return {};
  }
}

function readCsrfToken() {
  try {
    const match = document.cookie.match(/(?:^|; )csrf_token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : "";
  } catch {
    return "";
  }
}

async function apiFetch(input, options = {}) {
  const csrfToken = readCsrfToken();
  const headers = { ...options.headers };
  const method = (options.method || "GET").toUpperCase();
  if (method !== "GET" && method !== "HEAD" && csrfToken) {
    headers["x-csrf-token"] = csrfToken;
  }
  if (options.body && typeof options.body === "object" && !(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
    options.body = JSON.stringify({ ...options.body, csrfToken });
  }
  return globalThis.fetch(apiUrl(input), {
    credentials: options.credentials || "include",
    ...options,
    headers,
  });
}

function saveCart(cart) {
  try {
    localStorage.setItem("khushboo-cart", JSON.stringify(cart));
  } catch (error) {
    console.error("Could not save the shopping bag in this browser:", error);
  }
}

function imagesForProduct(product) {
  return product.images?.length
    ? product.images
    : [{ _id: "main", url: product.imageUrl }];
}

function ProductCard({ product }) {
  return (
    <article className="shop-product-card">
      <a className="shop-product-link" href={`/product/${product._id}`} aria-label={`View ${product.name} details`}>
        <div className="shop-product-image">
          <img src={product.imageUrl} alt={product.name} loading="lazy" />
          <span className="product-category-tag">
            {PRODUCT_CATEGORIES.find((category) => category.id === product.category)?.label}
          </span>
        </div>
        <div className="shop-product-info">
          <div><h3>{product.name}</h3><span>{formatPrice(product.priceInPaise)}</span></div>
          <p>{product.description || "A considered piece, selected for your most special moments."}</p>
          <span className="button button-dark product-view-button">View details <ArrowRight size={14} /></span>
        </div>
      </a>
    </article>
  );
}

function CartDialog({ items, onClose, onQuantityChange, onCheckout }) {
  const total = items.reduce((sum, item) => sum + item.product.priceInPaise * item.quantity, 0);
  return (
    <div className="shop-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="shop-dialog cart-dialog" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div className="shop-dialog-heading"><div><p className="eyebrow dark-eyebrow">Your picks</p><h2 id="cart-title">Shopping bag</h2></div><button type="button" className="dialog-close" onClick={onClose} aria-label="Close shopping bag"><X size={20} /></button></div>
        {items.length ? <>
          <div className="cart-items">{items.map(({ product, quantity }) => (
            <article className="cart-item" key={product._id}>
              <img src={product.imageUrl} alt="" />
              <div className="cart-item-details"><h3>{product.name}</h3><span>{formatPrice(product.priceInPaise)}</span><div className="quantity-control">
                <button type="button" onClick={() => onQuantityChange(product._id, quantity - 1)} aria-label={`Decrease ${product.name} quantity`}><Minus size={13} /></button>
                <span>{quantity}</span>
                <button type="button" onClick={() => onQuantityChange(product._id, quantity + 1)} aria-label={`Increase ${product.name} quantity`} disabled={quantity >= Math.min(product.stock, 10)}><Plus size={13} /></button>
              </div></div>
              <button type="button" className="cart-remove" onClick={() => onQuantityChange(product._id, 0)} aria-label={`Remove ${product.name}`}><Trash2 size={15} /></button>
            </article>
          ))}</div>
          <div className="cart-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
          <button type="button" className="button button-dark checkout-button" onClick={onCheckout}>Continue to checkout <ArrowRight size={16} /></button>
          <p className="checkout-secure-note">Secure checkout powered by PayU. Guest checkout available.</p>
        </> : <div className="cart-empty"><ShoppingBag size={25} /><h3>Your bag is waiting.</h3><p>Explore the collection and add something lovely.</p><button className="button button-dark" type="button" onClick={onClose}>Continue shopping</button></div>}
      </section>
    </div>
  );
}

function CustomerDetailsForm({ onSubmit, submitting, error }) {
  return (
    <form className="checkout-form" onSubmit={onSubmit}>
      <label>Full name<input name="name" autoComplete="name" maxLength="120" required /></label>
      <div className="checkout-fields-two">
        <label>Email address<input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
        <label>Phone number<input name="phone" type="tel" autoComplete="tel" maxLength="20" required /></label>
      </div>
      <label>Address<input name="address" autoComplete="street-address" maxLength="300" required /></label>
      <div className="checkout-fields-three">
        <label>City<input name="city" autoComplete="address-level2" maxLength="100" required /></label>
        <label>State<input name="state" autoComplete="address-level1" maxLength="100" required /></label>
        <label>PIN code<input name="postalCode" autoComplete="postal-code" maxLength="12" required /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-dark checkout-button" type="submit" disabled={submitting}>{submitting ? "Preparing secure payment…" : <>Continue to PayU <ArrowRight size={16} /></>}</button>
    </form>
  );
}

function ShowcaseCarousel({ videos }) {
  const carouselRef = useRef(null);
  const hasOverflow = videos.length > 5;

  function scroll(direction) {
    const carousel = carouselRef.current;
    if (!carousel) return;
    carousel.scrollBy({ left: direction * carousel.clientWidth, behavior: "smooth" });
  }

  return (
    <section className="showcase-section" aria-labelledby="showcase-title">
      <div className="showcase-heading">
        <div>
          <p className="eyebrow dark-eyebrow">A little more Khushboo</p>
          <h2 id="showcase-title">View &amp; <em>Showcase.</em></h2>
          <p className="showcase-intro">The looks, the little details, and the moments in between.</p>
        </div>
        {hasOverflow && (
          <div className="showcase-controls">
            <button type="button" onClick={() => scroll(-1)} aria-label="Show previous videos"><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => scroll(1)} aria-label="Show next videos"><ChevronRight size={18} /></button>
          </div>
        )}
      </div>
      {videos.length ? (
        <div className="showcase-track" ref={carouselRef} aria-label="Khushboo Collection showcase videos">
          {videos.map((item, index) => (
            <article className="showcase-card" key={item._id || item.url}>
              <div className="showcase-video-wrap">
                <video src={item.url} autoPlay muted loop controls playsInline preload="metadata" aria-label={item.title || `Khushboo Collection showcase video ${index + 1}`} />
              </div>
              {item.title && <p className="showcase-video-title">{item.title}</p>}
            </article>
          ))}
        </div>
      ) : (
        <div className="showcase-empty"><Film size={20} /><span>New moments are on their way.</span></div>
      )}
      {hasOverflow && <p className="showcase-hint">Scroll to discover more <ArrowRight size={13} /></p>}
    </section>
  );
}

function BestOutfitsGallery({ images }) {
  const [offset, setOffset] = useState(0);
  const visibleCount = Math.min(8, images.length);

  useEffect(() => {
    if (images.length <= 8 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timer = window.setInterval(() => {
      setOffset((current) => (current + 1) % images.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [images.length]);

  function move(direction) {
    setOffset((current) => (current + direction * 8 + images.length * 8) % images.length);
  }

  const visibleImages = Array.from({ length: visibleCount }, (_, index) =>
    images[(offset + index) % images.length],
  );

  return (
    <section className="outfits-section" aria-labelledby="outfits-title">
      <div className="outfits-heading">
        <div>
          <p className="eyebrow dark-eyebrow">A few favorites</p>
          <h2 id="outfits-title">Best of Our <em>Outfits.</em></h2>
          <p className="outfits-intro">A little inspiration for your next beautiful moment.</p>
        </div>
        {images.length > 8 && (
          <div className="showcase-controls">
            <button type="button" onClick={() => move(-1)} aria-label="Show previous outfit images"><ChevronLeft size={18} /></button>
            <button type="button" onClick={() => move(1)} aria-label="Show next outfit images"><ChevronRight size={18} /></button>
          </div>
        )}
      </div>
      {images.length ? (
        <div className="outfits-grid" aria-label="Best of Our Outfits image gallery" aria-live="off">
          {visibleImages.map((item, index) => (
            <figure
              className="outfit-image-card"
              key={`${item._id || item.url}-${offset}`}
              style={{ "--card-index": index }}
            >
              <img src={item.url} alt={item.title || `Khushboo Collection outfit ${index + 1}`} />
              <figcaption><span>{String(index + 1).padStart(2, "0")}</span>{item.title || "Khushboo Collection"}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="outfits-empty"><ImagePlus size={21} /><span>Your favorite looks will appear here.</span></div>
      )}
      {images.length > 8 && <p className="showcase-hint outfits-hint">More looks, unfolding <ArrowRight size={13} /></p>}
    </section>
  );
}

function SiteHeader({ storyPage = false, shopPage = false, isContactOpen, onOpenContact, onCloseContact }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [localContactOpen, setLocalContactOpen] = useState(false);
  const contactOpen = isContactOpen !== undefined ? isContactOpen : localContactOpen;
  const homeLink = (hash) => storyPage || shopPage ? `/${hash}` : hash;

  function handleOpenContact() {
    if (onOpenContact) onOpenContact();
    else setLocalContactOpen(true);
  }
  function handleCloseContact() {
    if (onCloseContact) onCloseContact();
    else setLocalContactOpen(false);
  }

  return (
    <>
      <div className="announcement"><Sparkles size={13} /><span>A little more magic in every moment</span><Sparkles size={13} /></div>
      <header className="site-header">
        <a className="wordmark" href={storyPage || shopPage ? "/" : "#home"} aria-label="Khushboo Collection home"><img src={LOGO} alt="Khushboo Collection" /></a>
        <button className="mobile-menu-toggle" type="button" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? "Close menu" : "Open menu"}>
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"}>
          <a href={homeLink("#home")} onClick={() => setMenuOpen(false)} aria-current={!storyPage && !shopPage ? "page" : undefined}>Home</a>
          <a href={homeLink("#collections")} onClick={() => setMenuOpen(false)}>Collections</a>
          <a href={storyPage ? "#our-story" : "/story"} onClick={() => setMenuOpen(false)} aria-current={storyPage ? "page" : undefined}>Our story</a>
          <a href={homeLink("#craft")} onClick={() => setMenuOpen(false)}>The details</a>
          <a className="nav-contact" href="#contact" onClick={(event) => { event.preventDefault(); handleOpenContact(); setMenuOpen(false); }}>Get in touch <ArrowUpRight size={14} /></a>
        </nav>
      </header>
      {isContactOpen === undefined && contactOpen && <ContactDialog onClose={handleCloseContact} />}
    </>
  );
}

function ContactDialog({ onClose }) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  async function submitInquiry(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const details = Object.fromEntries(new FormData(event.currentTarget).entries());
      const response = await apiFetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not send your inquiry.");
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="shop-overlay contact-overlay" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="shop-dialog contact-dialog" role="dialog" aria-modal="true" aria-labelledby="contact-title">
        <div className="shop-dialog-heading">
          <div><p className="eyebrow dark-eyebrow">We’d love to hear from you</p><h2 id="contact-title">Let’s talk.</h2></div>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="Close contact form"><X size={20} /></button>
        </div>
        {submitted ? (
          <div className="contact-success" role="status">
            <span className="contact-success-icon"><Check size={19} /></span>
            <h3>Your inquiry is with us.</h3>
            <p>Thank you for reaching out. Our team will be in touch soon.</p>
            <button type="button" className="button button-dark" onClick={onClose}>Close</button>
          </div>
        ) : (
          <form className="contact-form" onSubmit={submitInquiry}>
            <p className="contact-form-intro">Share a few details and tell us what you have in mind. We’ll get back to you soon.</p>
            <label>Full name<input name="name" autoComplete="name" maxLength="120" required /></label>
            <div className="contact-fields-two">
              <label>Email address<input name="email" type="email" autoComplete="email" maxLength="254" required /></label>
              <label>Phone number<input name="phone" type="tel" autoComplete="tel" maxLength="20" required /></label>
            </div>
            <label>Your requirement<textarea name="requirement" rows="4" maxLength="2000" placeholder="Tell us about the outfit, occasion, or anything else we can help with." required /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-dark contact-submit" type="submit" disabled={submitting}>{submitting ? "Sending your inquiry…" : <>Send inquiry <ArrowRight size={16} /></>}</button>
          </form>
        )}
      </section>
    </div>
  );
}

function SiteFooter({ isContactOpen, onOpenContact, onCloseContact }) {
  function handleContactClick(event) {
    event.preventDefault();
    if (onOpenContact) onOpenContact();
  }

  return (
    <footer className="site-footer" id="contact">
      <div className="footer-main">
        <div className="footer-brand"><img src={LOGO} alt="Khushboo Collection" /><p>Made for the moments<br />that matter.</p></div>
        <div className="footer-column"><p className="footer-label">Find your way</p><a href="/#collections">Collections</a><a href="/story">Our story</a><a href="/#craft">The details</a></div>
        <div className="footer-column"><p className="footer-label">Say hello</p><a href="mailto:hello@khushboocollection.com">hello@khushboocollection.com</a><a href="https://instagram.com" target="_blank" rel="noreferrer">Follow along <Instagram size={14} /></a>{onOpenContact && <button type="button" onClick={handleContactClick} className="footer-contact-button">Get in touch <ArrowRight size={13} /></button>}</div>
        <div className="footer-note">A little more magic<br />in every moment. <span>✳</span></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Khushboo Collection</span><span>Made with care, in India</span><a href="/admin">Admin access <ArrowUpRight size={12} /></a></div>
    </footer>
  );
}

function Storefront() {
  const [media, setMedia] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");
  const [collectionFilter, setCollectionFilter] = useState("all");
  const [cart, setCart] = useState(readSavedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState("");
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [contactOpen, setContactOpen] = useState(false);
  useEffect(() => {
    requestMedia().then(setMedia);
    apiFetch("/api/products")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not load products.");
        setProducts(result);
      })
      .catch((error) => setProductsError(error.message))
      .finally(() => setProductsLoading(false));
  }, []);

  useEffect(() => {
    saveCart(cart);
  }, [cart]);

  useEffect(() => {
    if (productsLoading) return;
    const availableProducts = new Map(products.map((product) => [product._id, product]));
    setCart((current) => Object.fromEntries(Object.entries(current).flatMap(([id, quantity]) => {
      const product = availableProducts.get(id);
      return product?.stock > 0
        ? [[id, Math.min(quantity, product.stock, 10)]]
        : [];
    })));
  }, [products, productsLoading]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("payment");
    const ref = params.get("ref");
    if (!status || !ref) return;
    apiFetch(`/api/orders/status/${encodeURIComponent(ref)}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not verify order status.");
        setPaymentMessage(result.paymentStatus === "paid"
          ? `Your order ${ref} is confirmed. Thank you for shopping with us.`
          : result.paymentStatus === "failed"
            ? "Your payment was not completed. Your reserved stock has been released; you can try again."
            : "Your payment is being verified. Please refresh this page in a moment.");
      })
      .catch(() => setPaymentMessage("We could not verify this order yet. Please contact the store with your order reference."));
  }, []);

  const image = (section) => latestFor(media, section.id)?.url || section.image;
  const heroImages = media
    .filter((item) => item.mediaType !== "video" && item.category === "hero")
    .reverse();
  const heroImageCount = heroImages.length;
  useEffect(() => {
    if (heroImageCount < 2) return undefined;
    const timer = window.setInterval(() => {
      setHeroSlideIndex((index) => (index + 1) % heroImageCount);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [heroImageCount]);
  const showcaseVideos = media
    .filter((item) => item.mediaType === "video" && item.category === "showcase")
    .reverse();
  const outfitImages = media
    .filter((item) => item.mediaType !== "video" && item.category === "outfits")
    .reverse();
  const campaign = SECTIONS.find((section) => section.id === "campaign");
  const craft = SECTIONS.find((section) => section.id === "craft");
  const collections = SECTIONS.filter((section) =>
    ["festive", "sarees", "celebration"].includes(section.id),
  );
  const shownProducts = collectionFilter === "all"
    ? products
    : products.filter((product) => product.category === collectionFilter);
  const cartItems = Object.entries(cart)
    .map(([id, quantity]) => ({ product: products.find((item) => item._id === id), quantity }))
    .filter((item) => item.product && item.quantity > 0);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  function updateCartQuantity(productId, quantity) {
    setCart((current) => {
      const next = { ...current };
      if (quantity <= 0) delete next[productId];
      else next[productId] = quantity;
      return next;
    });
  }

  return (
    <main className="storefront">
      <SiteHeader isContactOpen={contactOpen} onOpenContact={() => setContactOpen(true)} onCloseContact={() => setContactOpen(false)} />
      {paymentMessage && <div className="payment-result" role="status"><span>{paymentMessage}</span><button type="button" onClick={() => setPaymentMessage("")} aria-label="Dismiss order message"><X size={15} /></button></div>}

      <section className="hero" id="home">
        <div className="hero-image" role="group" aria-label="Featured Khushboo Collection images">
          {(heroImages.length ? heroImages : [{ url: image(SECTIONS[0]), title: "Khushboo Collection" }]).map((item, index) => (
            <img key={item._id || item.url} className={index === heroSlideIndex ? "is-active" : ""} src={item.url} alt={item.title || "Khushboo Collection featured image"} aria-hidden={index !== heroSlideIndex} />
          ))}
          <div className="hero-image-shade" />
        </div>
        <div className="hero-content">
          <p className="eyebrow"><span /> The art of dressing beautifully <span /></p>
          <h1>Made for the<br /><em>moments</em> that matter.</h1>
          <p className="hero-copy">Indian occasion wear with a little more soul, a little more story, and all the beauty of being you.</p>
          <a className="button button-gold" href="#collections">Discover our world <ArrowRight size={16} /></a>
        </div>
        <div className="hero-note"><span>01</span> A celebration of you</div>
        <a href="/story" className="scroll-cue" aria-label="Read our story"><ArrowDown size={17} /></a>
      </section>

      <ShowcaseCarousel videos={showcaseVideos} />

      <section className="collections-section" id="collections">
        <div className="section-heading">
          <div><p className="eyebrow dark-eyebrow">Find your something</p><h2>Shop the<br /><em>Khushboo collection.</em></h2></div>
          <button type="button" className="button button-dark storefront-cart-button" onClick={() => setCartOpen(true)}><ShoppingCart size={16} /> Your bag <span>{cartCount}</span></button>
        </div>
        <div className="shop-category-tabs" role="tablist" aria-label="Filter products by collection">
          <button type="button" role="tab" aria-selected={collectionFilter === "all"} className={collectionFilter === "all" ? "selected" : ""} onClick={() => setCollectionFilter("all")}>All pieces</button>
          {collections.map((section) => <button type="button" role="tab" aria-selected={collectionFilter === section.id} className={collectionFilter === section.id ? "selected" : ""} key={section.id} onClick={() => setCollectionFilter(section.id)}>{section.label}</button>)}
        </div>
        {productsLoading ? <div className="shop-empty"><span className="loading-spinner" /><p>Finding your favorites…</p></div>
          : productsError ? <div className="shop-empty" role="alert"><p>{productsError}</p></div>
            : shownProducts.length ? <div className="shop-product-grid">{shownProducts.map((product) => <ProductCard key={product._id} product={product} />)}</div>
              : <div className="shop-empty"><ShoppingBag size={25} /><h3>{products.length ? "Nothing in this edit just yet." : "A new collection is on its way."}</h3><p>{products.length ? "Try another collection to find your favorite." : "Our newest pieces will appear here as soon as they’re added."}</p></div>}
      </section>

      <BestOutfitsGallery images={outfitImages} />

      <section className="quote-section">
        <div className="quote-image" style={{ backgroundImage: `url("${image(campaign)}")` }} />
        <div className="quote-panel"><p className="eyebrow">A note from us</p><span className="quote-mark">“</span><blockquote>For the version of you that comes alive when the music starts.</blockquote><p className="quote-signature">With love, Khushboo</p><span className="quote-rule" /></div>
      </section>

      <section className="craft-section" id="craft">
        <div className="craft-image-wrap"><img src={image(craft)} alt="Fine details and thoughtful craftsmanship" /><div className="craft-stamp"><Crown size={18} /><span>Made with<br />intention</span></div></div>
        <div className="craft-copy"><p className="eyebrow dark-eyebrow">A little closer</p><h2>Thoughtful in<br /><em>every thread.</em></h2><p>The best details don’t ask for attention. They earn it. From the first sketch to the last finishing touch, each piece is made with care for the hands behind it — and the person who will wear it.</p><div className="craft-values"><span><i>01</i> Inspired by tradition</span><span><i>02</i> Made for the now</span><span><i>03</i> Loved for a long time</span></div><a href="#contact" className="text-link">The Khushboo feeling <ArrowRight size={15} /></a></div>
      </section>

      <section className="closing-section"><p className="eyebrow">Your next beautiful moment</p><h2>Let’s find <em>the one.</em></h2></section>

      <SiteFooter isContactOpen={contactOpen} onOpenContact={() => setContactOpen(true)} onCloseContact={() => setContactOpen(false)} />
      {contactOpen && <ContactDialog onClose={() => setContactOpen(false)} />}
      {cartOpen && <CartDialog items={cartItems} onClose={() => setCartOpen(false)} onQuantityChange={updateCartQuantity} onCheckout={() => { setCartOpen(false); window.location.assign("/checkout"); }} />}
    </main>
  );
}

function ProductDetailsPage({ productId }) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    apiFetch("/api/products")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not load this product.");
        const found = result.find((item) => item._id === productId);
        if (!found) throw new Error("This product is no longer available.");
        setProduct(found);
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, [productId]);

  function goToCheckout() {
    if (!product) return;
    const cart = readSavedCart();
    cart[product._id] = Math.min(product.stock, 10, quantity);
    saveCart(cart);
    window.location.assign("/checkout");
  }

  const productImages = product ? imagesForProduct(product) : [];

  return (
    <main className="storefront shop-inner-page">
      <SiteHeader shopPage />
      <div className="shop-breadcrumb"><a href="/">Home</a><ChevronRight size={13} /><a href="/#collections">Collections</a><ChevronRight size={13} /><span>{product?.name || "Product details"}</span></div>
      {loading ? <div className="shop-empty shop-page-state"><span className="loading-spinner" /><p>Finding this piece…</p></div>
        : error ? <div className="shop-empty shop-page-state" role="alert"><ShoppingBag size={25} /><h2>This piece isn’t available.</h2><p>{error}</p><a className="button button-dark" href="/#collections">Back to the collection</a></div>
          : <section className="product-detail-layout">
            <div className="product-gallery">
              <div className="product-gallery-main"><img src={productImages[selectedImage]?.url || product.imageUrl} alt={product.name} /></div>
              {productImages.length > 1 && <div className="product-gallery-thumbnails" aria-label="More product photos">
                {productImages.map((image, index) => <button key={image._id || image.url} type="button" className={selectedImage === index ? "selected" : ""} onClick={() => setSelectedImage(index)} aria-label={`View product photo ${index + 1}`}><img src={image.url} alt="" /></button>)}
              </div>}
            </div>
            <div className="product-detail-copy">
              <a className="product-back-link" href="/#collections"><ArrowLeft size={14} /> Back to the collection</a>
              <p className="eyebrow dark-eyebrow">{PRODUCT_CATEGORIES.find((category) => category.id === product.category)?.label}</p>
              <h1>{product.name}</h1>
              <p className="product-detail-price">{formatPrice(product.priceInPaise)}</p>
              <span className="product-detail-rule" />
              <p className="product-detail-description">{product.description || "A considered piece, selected for your most special moments."}</p>
              <div className="product-stock-note">{product.stock > 0 ? `${product.stock} ${product.stock === 1 ? "piece" : "pieces"} available` : "Currently sold out"}</div>
              {product.stock > 0 && <>
                <label className="product-quantity-label" htmlFor="product-quantity">Quantity</label>
                <select id="product-quantity" className="product-detail-quantity" value={quantity} onChange={(event) => setQuantity(Number(event.target.value))}>
                  {Array.from({ length: Math.min(product.stock, 10) }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                </select>
                <button type="button" className="button button-dark product-buy-button" onClick={goToCheckout}><ShoppingBag size={16} /> Buy now <ArrowRight size={16} /></button>
                <p className="product-guest-note">Guest checkout · Secure payment powered by PayU</p>
              </>}
            </div>
          </section>}
      <SiteFooter />
    </main>
  );
}

function CheckoutPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checkoutSubmitting, setCheckoutSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [payuSubmission, setPayuSubmission] = useState(null);
  const paymentFormRef = useRef(null);
  const [cart, setCart] = useState(readSavedCart);

  useEffect(() => {
    apiFetch("/api/products")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || "Could not load your order.");
        setProducts(result);
      })
      .catch((error) => setCheckoutError(error.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (payuSubmission) paymentFormRef.current?.requestSubmit();
  }, [payuSubmission]);

  const cartItems = Object.entries(cart)
    .map(([id, quantity]) => ({ product: products.find((item) => item._id === id), quantity }))
    .filter((item) => item.product && item.quantity > 0);
  const total = cartItems.reduce((sum, item) => sum + item.product.priceInPaise * item.quantity, 0);

  async function submitCheckout(event) {
    event.preventDefault();
    setCheckoutSubmitting(true);
    setCheckoutError("");
    try {
      const customer = Object.fromEntries(new FormData(event.currentTarget).entries());
      const response = await apiFetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...customer,
          items: cartItems.map(({ product, quantity }) => ({ productId: product._id, quantity })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not start checkout.");
      const requiredPayuFields = ["key", "txnid", "amount", "productinfo", "firstname", "email", "phone", "surl", "furl", "hash"];
      const hasRequiredFields = requiredPayuFields.every((name) =>
        typeof result.fields?.[name] === "string" && result.fields[name].trim(),
      );
      if (
        !hasRequiredFields ||
        !/^\d+(?:\.\d{1,2})?$/.test(result.fields.amount) ||
        !["https://test.payu.in/_payment", "https://secure.payu.in/_payment"].includes(result.action)
      ) {
        throw new Error("PayU returned an incomplete payment request. Check the server’s PayU environment and credentials.");
      }
      localStorage.removeItem("khushboo-cart");
      setCart({});
      setPayuSubmission(result);
    } catch (error) {
      setCheckoutError(error.message);
    } finally {
      setCheckoutSubmitting(false);
    }
  }

  return (
    <main className="storefront shop-inner-page">
      <SiteHeader shopPage />
      <div className="checkout-page-wrap">
        <div className="shop-breadcrumb"><a href="/">Home</a><ChevronRight size={13} /><a href="/#collections">Collections</a><ChevronRight size={13} /><span>Checkout</span></div>
        <div className="checkout-page-heading"><p className="eyebrow dark-eyebrow">Almost yours</p><h1>Complete your <em>order.</em></h1><p>Guest checkout — no account needed.</p></div>
        {loading ? <div className="shop-empty"><span className="loading-spinner" /><p>Gathering your order…</p></div>
          : cartItems.length ? <div className="checkout-page-layout">
            <section className="checkout-customer-panel">
              <p className="checkout-section-label">01 · Delivery details</p>
              <h2>Where should we send it?</h2>
              <p className="checkout-lede">Enter your contact and delivery details to continue to secure payment.</p>
              <CustomerDetailsForm onSubmit={submitCheckout} submitting={checkoutSubmitting} error={checkoutError} />
              <p className="checkout-secure-note">Your payment details are entered securely on PayU.</p>
            </section>
            <aside className="checkout-order-panel">
              <p className="checkout-section-label">02 · Your order</p>
              <h2>Order summary</h2>
              <div className="checkout-order-items">{cartItems.map(({ product, quantity }) => (
                <article className="checkout-order-item" key={product._id}><img src={product.imageUrl} alt="" /><div><h3>{product.name}</h3><span>Qty {quantity}</span><b>{formatPrice(product.priceInPaise * quantity)}</b></div></article>
              ))}</div>
              <div className="checkout-order-total"><span>Total</span><strong>{formatPrice(total)}</strong></div>
              <a className="checkout-edit-bag" href="/#collections"><ArrowLeft size={13} /> Continue shopping</a>
            </aside>
          </div>
            : <div className="shop-empty checkout-empty"><ShoppingBag size={25} /><h2>Your bag is empty.</h2><p>{checkoutError || "Add a piece to your bag before checking out."}</p><a className="button button-dark" href="/#collections">Explore the collection <ArrowRight size={15} /></a></div>}
      </div>
      <SiteFooter />
      {payuSubmission && <form ref={paymentFormRef} action={payuSubmission.action} method="post" encType="application/x-www-form-urlencoded" acceptCharset="UTF-8" className="payment-handoff" aria-label="Secure PayU payment">
        {Object.entries(payuSubmission.fields).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
        <p>Taking you to secure payment…</p><button className="button button-dark" type="submit">Continue to PayU <ArrowRight size={15} /></button>
      </form>}
    </main>
  );
}

function OurStoryPage() {
  const [media, setMedia] = useState([]);

  useEffect(() => {
    requestMedia().then(setMedia);
  }, []);

  return (
    <main className="storefront story-page">
      <SiteHeader storyPage />
      <section className="story-page-intro" id="our-story">
        <p className="eyebrow dark-eyebrow">The Khushboo story</p>
        <h1>Rooted in craft.<br /><em>Made for today.</em></h1>
        <p>A closer look at the point of view, founding idea, and weaving traditions behind Khushboo Collection.</p>
        <span className="story-intro-flourish" aria-hidden="true">✳</span>
      </section>
      <div className="story-features">
        {STORY_SECTIONS.map((section, index) => {
          const copy = STORY_COPY[section.id];
          const uploaded = latestFor(media, section.id);
          return (
            <section className={`story-feature ${index % 2 ? "story-feature-reverse" : ""}`} id={section.id} key={section.id}>
              <div className="story-feature-image">
                <img src={uploaded?.url || section.image} alt={uploaded?.title || section.label} />
                <span>{String(index + 1).padStart(2, "0")}</span>
              </div>
              <div className="story-feature-copy">
                <p className="eyebrow dark-eyebrow">{copy.eyebrow}</p>
                <h2>{copy.heading}</h2>
                <p>{copy.text}</p>
                <span className="story-feature-rule" />
              </div>
            </section>
          );
        })}
      </div>
      <section className="story-closing">
        <p className="eyebrow">A little more magic</p>
        <h2>Wear the story.<br /><em>Make it your own.</em></h2>
        <a className="button button-outline" href="/#collections">Explore the collection <ArrowRight size={16} /></a>
      </section>
      <SiteFooter />
    </main>
  );
}

function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username, password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Unable to sign in.");
      onLogin();
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-login">
      <div className="login-image"><img src={LOGO} alt="Khushboo Collection" /><div className="login-image-copy"><p className="eyebrow">A little more magic</p><h1>Welcome to<br /><em>your atelier.</em></h1><p>Your space to shape the Khushboo story.</p></div><span className="login-image-footer">Khushboo Collection · Admin</span></div>
      <div className="login-panel">
        <a className="login-back" href="/">← Back to the storefront</a>
        <div className="login-form-wrap"><div className="login-icon"><Crown size={19} /></div><p className="eyebrow dark-eyebrow">The private edit</p><h2>Good to have<br /><em>you back.</em></h2><p className="login-description">Sign in to manage your products, orders, images, and brand story.</p>
          <form onSubmit={submit} className="login-form"><label htmlFor="username">Username</label><input id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required /><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />{error && <p className="form-error" role="alert">{error}</p>}<button type="submit" className="button button-dark" disabled={loading}>{loading ? "Signing you in…" : "Sign in to your space"} <ArrowRight size={15} /></button></form>
          <p className="login-security"><Crown size={13} /> This area is reserved for Khushboo Collection administrators.</p>
        </div><span className="login-copyright">© {new Date().getFullYear()} Khushboo Collection</span>
      </div>
    </main>
  );
}

function AdminPanel({ onLogout }) {
  const [tab, setTab] = useState("overview");
  const [media, setMedia] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null);
  const [category, setCategory] = useState("hero");
  const [mediaType, setMediaType] = useState("image");
  const [title, setTitle] = useState("");
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [filter, setFilter] = useState("all");
  const [cloudinaryConfigured, setCloudinaryConfigured] = useState(true);
  const [productName, setProductName] = useState("");
  const [productDescription, setProductDescription] = useState("");
  const [productCategory, setProductCategory] = useState("festive");
  const [productPrice, setProductPrice] = useState("");
  const [productStock, setProductStock] = useState("");
  const [productFiles, setProductFiles] = useState([]);
  const [savingProduct, setSavingProduct] = useState(false);
  const previewUrls = useMemo(() => files.map((file) => URL.createObjectURL(file)), [files]);
  const productFileInputRef = useRef(null);

  useEffect(() => () => previewUrls.forEach((url) => URL.revokeObjectURL(url)), [previewUrls]);

  async function loadMedia() {
    setLoading(true);
    try {
      const response = await apiFetch("/api/media/admin", { credentials: "include" });
      if (response.status === 401) return onLogout();
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load your image library.");
      setMedia(result);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLoading(false);
    }
  }

  async function loadProducts() {
    setProductsLoading(true);
    try {
      const response = await apiFetch("/api/products/admin", { credentials: "include" });
      if (response.status === 401) return onLogout();
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load products.");
      setProducts(result);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setProductsLoading(false);
    }
  }

  async function loadOrders() {
    setOrdersLoading(true);
    try {
      const response = await apiFetch("/api/orders/admin", { credentials: "include" });
      if (response.status === 401) return onLogout();
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load orders.");
      setOrders(result);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setOrdersLoading(false);
    }
  }

  async function loadLeads() {
    setLeadsLoading(true);
    try {
      const response = await apiFetch("/api/leads/admin", { credentials: "include" });
      if (response.status === 401) return onLogout();
      const result = await response.json();
      if (!response.ok) throw new Error(result.message || "Could not load customer inquiries.");
      setLeads(result);
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setLeadsLoading(false);
    }
  }

  useEffect(() => {
    loadMedia();
    loadProducts();
    loadOrders();
    loadLeads();
    apiFetch("/api/health")
      .then((response) => response.json())
      .then((result) => setCloudinaryConfigured(Boolean(result.cloudinaryConfigured)))
      .catch(() => setCloudinaryConfigured(false));
  }, []);

  const imageMedia = useMemo(() => media.filter((item) => item.mediaType !== "video"), [media]);
  const showcaseVideos = useMemo(
    () => media.filter((item) => item.mediaType === "video" && item.category === "showcase"),
    [media],
  );
  const counts = useMemo(
    () => Object.fromEntries(SECTIONS.map((section) => [section.id, imageMedia.filter((item) => item.category === section.id).length])),
    [imageMedia],
  );
  const visibleMedia = filter === "all" ? imageMedia : imageMedia.filter((item) => item.category === filter);
  const activeSection = SECTIONS.find((section) => section.id === filter);
  const isStoryCategory = STORY_SECTIONS.some((section) => section.id === category);
  const storyImageCount = STORY_SECTIONS.filter((section) => counts[section.id] > 0).length;

  function showLibrary(section = "all") {
    setFilter(section);
    setTab("library");
    setNotice(null);
  }

  function showUpload(section = category, type = "image") {
    setCategory(section);
    setMediaType(type);
    setFiles([]);
    setNotice(null);
    setTab("upload");
  }

  async function uploadImage(event) {
    event.preventDefault();
    const isVideo = mediaType === "video";
    if (!files.length) return setNotice({ type: "error", text: `Choose a ${isVideo ? "video" : "image"} before uploading.` });
    if (files.length > 8) return setNotice({ type: "error", text: "Choose up to eight images at a time." });
    if (isVideo && files.length > 1) return setNotice({ type: "error", text: "Choose one video at a time." });
    if (!isVideo && category !== "hero" && files.length > 1) return setNotice({ type: "error", text: "Choose one image at a time for this section." });
    if (!isVideo && files.some((file) => file.size > 10 * 1024 * 1024)) return setNotice({ type: "error", text: "Each image must be 10 MB or smaller." });
    if (isVideo && files[0].size > 100 * 1024 * 1024) return setNotice({ type: "error", text: "Choose a video smaller than 100 MB." });
    setUploading(true);
    setNotice(null);
    try {
      const body = new FormData();
      body.append("mediaType", mediaType);
      body.append("category", isVideo ? "showcase" : category);
      body.append("title", isStoryCategory ? adminSectionLabel(STORY_SECTIONS.find((section) => section.id === category)) : title.trim());
      files.forEach((file) => body.append("media", file));
      const uploadUrl = files.length > 1 ? "/api/media/hero-batch" : "/api/media";
      const csrfToken = readCsrfToken();
      const response = await apiFetch(uploadUrl, {
        method: "POST",
        credentials: "include",
        body,
        ...(csrfToken && { headers: { "x-csrf-token": csrfToken } }),
      });
      const result = response.headers.get("content-type")?.includes("application/json")
        ? await response.json()
        : null;
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result?.message || `Upload failed (HTTP ${response.status}). Check the server and try again.`);
      if (!result) throw new Error("The upload server returned an unreadable response. Check the server logs and try again.");
      const uploadedMedia = Array.isArray(result) ? result : [result];
      setMedia((current) => [...uploadedMedia.slice().reverse(), ...current]);
      setFiles([]);
      setTitle("");
      setNotice({ type: "success", text: isVideo ? "Video added to View & Showcase." : uploadedMedia.length > 1 ? `${uploadedMedia.length} images added to the Home slideshow.` : `Image added to ${adminSectionLabel(SECTIONS.find((section) => section.id === category))}.` });
      if (isVideo) {
        setTab("videos");
      } else {
        setFilter(category);
        setTab("library");
      }
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setUploading(false);
    }
  }

  async function removeMedia(item) {
    const isVideo = item.mediaType === "video";
    if (!window.confirm(`Remove "${item.title || (isVideo ? "this video" : "this image")}" from ${isVideo ? "View & Showcase" : "this storefront section"}?`)) return;
    setNotice(null);
    try {
      const csrfToken = readCsrfToken();
      const response = await apiFetch(`/api/media/${item._id}`, {
        method: "DELETE",
        credentials: "include",
        ...(csrfToken && { headers: { "x-csrf-token": csrfToken } }),
      });
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not remove this image.");
      setMedia((current) => current.filter((entry) => entry._id !== item._id));
      setNotice({ type: "success", text: isVideo ? "Video removed from View & Showcase." : "Image removed from the storefront." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }

  async function createProduct(event) {
    event.preventDefault();
    if (!productFiles.length) return setNotice({ type: "error", text: "Choose at least one image for this product." });
    if (productFiles.length > 8) return setNotice({ type: "error", text: "You can upload up to 8 images per product at a time." });
    if (productFiles.some((image) => image.size > 10 * 1024 * 1024)) return setNotice({ type: "error", text: "Each product image must be 10 MB or smaller." });
    setSavingProduct(true);
    setNotice(null);
    try {
      const body = new FormData();
      body.append("name", productName.trim());
      body.append("description", productDescription.trim());
      body.append("category", productCategory);
      body.append("price", productPrice);
      body.append("stock", productStock);
      productFiles.forEach((image) => body.append("images", image));
      const csrfToken = readCsrfToken();
      const response = await apiFetch("/api/products", {
        method: "POST",
        credentials: "include",
        body,
        ...(csrfToken && { headers: { "x-csrf-token": csrfToken } }),
      });
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not add this product.");
      setProducts((current) => [result, ...current]);
      setProductName("");
      setProductDescription("");
      setProductPrice("");
      setProductStock("");
      setProductFiles([]);
      if (productFileInputRef.current) productFileInputRef.current.value = "";
      setNotice({ type: "success", text: "Product added to the storefront." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    } finally {
      setSavingProduct(false);
    }
  }

  async function addProductImages(product, images) {
    if (!images.length) return null;
    if (images.length > 8) {
      setNotice({ type: "error", text: "You can upload up to 8 images at a time." });
      return null;
    }
    if (images.some((image) => image.size > 10 * 1024 * 1024)) {
      setNotice({ type: "error", text: "Each product image must be 10 MB or smaller." });
      return null;
    }
    try {
      const body = new FormData();
      images.forEach((image) => body.append("images", image));
      const csrfToken = readCsrfToken();
      const response = await apiFetch(`/api/products/${product._id}/images`, {
        method: "POST",
        credentials: "include",
        body,
        ...(csrfToken && { headers: { "x-csrf-token": csrfToken } }),
      });
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not add product photos.");
      setProducts((current) => current.map((item) => item._id === result._id ? result : item));
      setNotice({ type: "success", text: `Photos added to ${product.name}.` });
      return result;
    } catch (error) {
      setNotice({ type: "error", text: error.message });
      return null;
    }
  }

  async function removeProductImage(product, image) {
    if (!window.confirm(`Remove this photo from "${product.name}"?`)) return;
    try {
      const csrfToken = readCsrfToken();
      const response = await apiFetch(`/api/products/${product._id}/images/${image._id}`, {
        method: "DELETE",
        credentials: "include",
        ...(csrfToken && { headers: { "x-csrf-token": csrfToken } }),
      });
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not remove this product photo.");
      setProducts((current) => current.map((item) => item._id === result._id ? result : item));
      setNotice({ type: "success", text: `Photo removed from ${product.name}.` });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }

  async function updateProductStock(product, stock) {
    try {
      const response = await apiFetch(`/api/products/${product._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: { stock: Number(stock) },
      });
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not update stock.");
      setProducts((current) => current.map((item) => item._id === result._id ? result : item));
      setNotice({ type: "success", text: `Stock updated for ${product.name}.` });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }

  async function removeProduct(product) {
    if (!window.confirm(`${product.active ? "Archive" : "Restore"} "${product.name}" ${product.active ? "from" : "on"} the storefront?`)) return;
    try {
      const csrfToken = readCsrfToken();
      const csrfHeaders = csrfToken ? { "x-csrf-token": csrfToken } : {};
      const request = product.active
        ? { method: "DELETE", credentials: "include", headers: csrfHeaders }
        : {
          method: "PATCH",
          headers: { "Content-Type": "application/json", ...csrfHeaders },
          credentials: "include",
          body: JSON.stringify({ stock: product.stock, active: true }),
        };
      const response = await apiFetch(`/api/products/${product._id}`, request);
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not remove this product.");
      setProducts((current) => current.map((item) => item._id === result._id ? result : item));
      setNotice({ type: "success", text: product.active ? "Product archived from the storefront." : "Product restored to the storefront." });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }

  async function updateOrderStatus(order, status) {
    try {
      const response = await apiFetch(`/api/orders/${order._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: { status },
      });
      const result = await response.json();
      if (response.status === 401) return onLogout();
      if (!response.ok) throw new Error(result.message || "Could not update order status.");
      setOrders((current) => current.map((item) => item._id === result._id ? result : item));
      setNotice({ type: "success", text: `Order ${order._id.slice(-8)} updated.` });
    } catch (error) {
      setNotice({ type: "error", text: error.message });
    }
  }

  const pageTitle = tab === "overview" ? "Your brand, at a glance." : tab === "upload" ? (mediaType === "video" ? "Add a showcase video." : "Add a new image.") : tab === "videos" ? "View & Showcase" : tab === "products" ? "Products" : tab === "orders" ? "Orders" : tab === "leads" ? "Leads" : tab === "story" ? "Our Story" : activeSection ? adminSectionLabel(activeSection) : "All images";

  return (
    <main className="admin-layout">
      <aside className="admin-sidebar">
        <a href="/" className="admin-logo"><img src={LOGO} alt="Khushboo Collection" /></a>
        <div className="sidebar-workspace"><span className="workspace-dot" /> BRAND STUDIO <span className="workspace-chevron">⌄</span></div>
        <p className="sidebar-label">YOUR STUDIO</p>
        <button className={`sidebar-link ${tab === "overview" ? "active" : ""}`} onClick={() => setTab("overview")}><LayoutDashboard size={17} /> Overview</button>
        <p className="sidebar-label sidebar-section-label">SHOP MANAGEMENT</p>
        <nav className="admin-commerce-nav" aria-label="Shop management">
          <button className={`sidebar-link ${tab === "products" ? "active" : ""}`} onClick={() => { setTab("products"); setNotice(null); }}><ShoppingBag size={16} /> Products <span className="sidebar-count">{products.length}</span></button>
          <button className={`sidebar-link ${tab === "orders" ? "active" : ""}`} onClick={() => { setTab("orders"); setNotice(null); }}><PackageOpen size={16} /> Orders <span className="sidebar-count">{orders.length}</span></button>
          <button className={`sidebar-link ${tab === "leads" ? "active" : ""}`} onClick={() => { setTab("leads"); setNotice(null); }}><MessageCircle size={16} /> Leads <span className="sidebar-count">{leads.length}</span></button>
        </nav>
        <p className="sidebar-label sidebar-section-label">IMAGE PLACEMENTS</p>
        <nav className="admin-section-nav" aria-label="Storefront image sections">
          {STOREFRONT_SECTIONS.map((section) => (
            <button key={section.id} className={`sidebar-link ${tab === "library" && filter === section.id ? "active" : ""}`} onClick={() => showLibrary(section.id)}>
              <span className={`section-dot dot-${section.id}`} />{adminSectionLabel(section)}<span className="sidebar-count">{counts[section.id] || 0}</span>
            </button>
          ))}
        </nav>
        <button className={`sidebar-link sidebar-all ${tab === "library" && filter === "all" ? "active" : ""}`} onClick={() => showLibrary("all")}><PackageOpen size={16} /> All images <span className="sidebar-count">{imageMedia.length}</span></button>
        <p className="sidebar-label sidebar-section-label">OUR STORY</p>
        <button className={`sidebar-link ${tab === "story" || (tab === "library" && STORY_SECTIONS.some((section) => section.id === filter)) ? "active" : ""}`} onClick={() => { setTab("story"); setNotice(null); }}><BookOpen size={16} /> Our Story <span className="sidebar-count">{storyImageCount}</span></button>
        <p className="sidebar-label sidebar-section-label">VIDEO SHOWCASE</p>
        <button className={`sidebar-link ${tab === "videos" ? "active" : ""}`} onClick={() => { setTab("videos"); setNotice(null); }}><Film size={16} /> View &amp; Showcase <span className="sidebar-count">{showcaseVideos.length}</span></button>
        <p className="sidebar-label sidebar-section-label">CONTENT</p>
        <button className={`sidebar-link ${tab === "upload" ? "active" : ""}`} onClick={() => showUpload()}><ImagePlus size={16} /> Upload image</button>
        <a className="sidebar-link sidebar-store-link" href="/"><ArrowUpRight size={15} /> View storefront</a>
        <div className="sidebar-bottom">
          <div className="admin-profile"><span className="profile-avatar">K</span><span><b>Khushboo Collection</b><small>Administrator</small></span></div>
          <button className="logout-button" onClick={onLogout} aria-label="Sign out"><LogOut size={17} /></button>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar"><span>Brand studio <i>/</i> <b>{pageTitle}</b></span><a href="/" target="_blank" rel="noreferrer">View your website <ArrowUpRight size={14} /></a></header>
        <div className="admin-content">
          <div className="admin-title-row">
            <div><p className="eyebrow dark-eyebrow">{tab === "leads" ? "Every conversation starts somewhere" : tab === "story" ? "Numbered image slots for your story" : "A considered place for every image"}</p><h1>{tab === "overview" ? "Your brand, at a glance." : pageTitle}</h1></div>
            {tab !== "upload" && tab !== "orders" && tab !== "leads" && tab !== "story" && <button className="button button-dark small-button" onClick={() => tab === "products" ? document.getElementById("new-product-form")?.scrollIntoView({ behavior: "smooth" }) : tab === "videos" ? showUpload("showcase", "video") : showUpload(activeSection?.id || "hero")}><Plus size={16} /> {tab === "products" ? "Add product" : tab === "videos" ? "Add more video" : "Add image"}</button>}
          </div>

          {notice && <div className={`admin-notice ${notice.type}`} role="status"><span>{notice.type === "success" ? <Check size={15} /> : <X size={15} />}</span>{notice.text}<button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={14} /></button></div>}

          {tab === "overview" && <>
            <div className="admin-welcome"><div><span className="welcome-icon"><Sparkles size={17} /></span><h2>Every image has <em>its place.</em></h2><p>Your storefront is divided into clear visual sections. Choose a section to see what’s live, replace an image, or add something new.</p><button className="text-link" onClick={() => showUpload("hero")}>Upload a new image <ArrowRight size={15} /></button></div><div className="welcome-ornament">✳</div></div>
            <div className="section-overview-heading"><div><p className="eyebrow dark-eyebrow">Seven placements, one story</p><h2>Storefront image sections</h2></div><span>{imageMedia.length} {imageMedia.length === 1 ? "image" : "images"} in your library</span></div>
            <div className="section-manager-grid">
              {STOREFRONT_SECTIONS.map((section, index) => {
                const current = latestFor(media, section.id);
                return <article className="section-manager-card" key={section.id}>
                  <button className="section-card-preview" onClick={() => showLibrary(section.id)} aria-label={`View ${adminSectionLabel(section)} images`}><img src={current?.url || section.image} alt="" /><span className="section-number">0{index + 1}</span><span className={`placement-indicator ${current ? "is-live" : ""}`}>{current ? "LIVE" : "SAMPLE"}</span><span className="preview-link"><ArrowUpRight size={15} /></span></button>
                  <div className="section-card-body"><div className="section-card-title"><div><span className="section-placement-name">{adminSectionLabel(section)}</span><span className="section-image-count">{counts[section.id] || 0} {counts[section.id] === 1 ? "image" : "images"}</span></div><ChevronRight size={16} /></div><p>{section.description}</p><div className="section-card-actions"><button onClick={() => showLibrary(section.id)}>Manage section</button><button onClick={() => showUpload(section.id)}><Plus size={13} /> Add image</button></div></div>
                </article>;
              })}
            </div>
            <div className="story-admin-banner">
              <div><span className="showcase-admin-icon"><BookOpen size={19} /></span><div><h2>Our Story images</h2><p>Manage the three numbered images that appear on your separate Our Story page.</p></div></div>
              <button className="button button-dark" onClick={() => { setTab("story"); setNotice(null); }}>Manage Our Story <ArrowRight size={15} /></button>
            </div>
            <div className="recent-header"><h2>Recently added</h2><button className="text-link" onClick={() => showLibrary("all")}>See all images <ArrowRight size={14} /></button></div>
            <MediaGrid items={imageMedia.slice(0, 4)} loading={loading} onRemove={removeMedia} />
          </>}

          {tab === "story" && <>
            <div className="story-admin-banner story-admin-intro">
              <div><span className="showcase-admin-icon"><BookOpen size={19} /></span><div><h2>Our Story page images</h2><p>Upload or replace each image in order. Image 1, 2, and 3 appear in the matching story sections on your website.</p></div></div>
            </div>
            <div className="section-manager-grid story-manager-grid">
              {STORY_SECTIONS.map((section, index) => {
                const current = latestFor(media, section.id);
                const label = adminSectionLabel(section);
                return <article className="section-manager-card" key={section.id}>
                  <button className="section-card-preview" onClick={() => showLibrary(section.id)} aria-label={`View ${label} uploads`}><img src={current?.url || section.image} alt="" /><span className="section-number">{index + 1}</span><span className={`placement-indicator ${current ? "is-live" : ""}`}>{current ? "LIVE" : "EMPTY"}</span><span className="preview-link"><ArrowUpRight size={15} /></span></button>
                  <div className="section-card-body"><div className="section-card-title"><div><span className="section-placement-name">{label}</span><span className="section-image-count">{current ? "Image uploaded" : "No image yet"}</span></div><ChevronRight size={16} /></div><p>{STORY_COPY[section.id].heading}</p><div className="section-card-actions"><button onClick={() => showLibrary(section.id)}>Manage uploads</button><button onClick={() => showUpload(section.id)}><Plus size={13} /> Upload {label}</button></div></div>
                </article>;
              })}
            </div>
          </>}

          {tab === "videos" && <>
            <div className="showcase-admin-banner">
              <div><span className="showcase-admin-icon"><Film size={19} /></span><div><h2>View &amp; Showcase</h2><p>Your videos appear just below the homepage hero. Visitors can browse five at a time and scroll through the rest.</p></div></div>
              <button className="button button-dark" onClick={() => showUpload("showcase", "video")}><Plus size={16} /> Add more video</button>
            </div>
            <div className="video-library-heading"><div><p className="eyebrow dark-eyebrow">Your moving moments</p><h2>{showcaseVideos.length} {showcaseVideos.length === 1 ? "video" : "videos"} in the showcase</h2></div></div>
            <VideoGrid items={showcaseVideos} loading={loading} onRemove={removeMedia} />
          </>}

          {tab === "products" && <>
            <section className="product-admin-intro">
              <div><p className="eyebrow dark-eyebrow">Manage your shop</p><h2>{products.length} {products.length === 1 ? "product" : "products"} in your catalog</h2><p>Add a product photo, set its price and stock, and it will appear in the storefront collection.</p></div>
            </section>
            <form id="new-product-form" className="product-admin-form" onSubmit={createProduct}>
              <div className="product-form-title"><span><ShoppingBag size={18} /></span><div><h2>Add a product</h2><p>Product images are automatically cropped to fill their storefront cards.</p></div></div>
              <div className="product-form-fields">
                <label>Product name<input value={productName} onChange={(event) => setProductName(event.target.value)} maxLength={120} required /></label>
                <label>Collection<select value={productCategory} onChange={(event) => setProductCategory(event.target.value)}>{PRODUCT_CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                <label>Price (INR)<input type="number" min="0.01" max="10000000" step="0.01" value={productPrice} onChange={(event) => setProductPrice(event.target.value)} required /></label>
                <label>Stock quantity<input type="number" min="0" max="100000" step="1" value={productStock} onChange={(event) => setProductStock(event.target.value)} required /></label>
                <label className="product-description-field">Description<input value={productDescription} onChange={(event) => setProductDescription(event.target.value)} maxLength={2000} /></label>
                <label className="product-image-field">Product images<input ref={productFileInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setProductFiles(Array.from(event.target.files || []))} required /><small>{productFiles.length ? `${productFiles.length} photo${productFiles.length === 1 ? "" : "s"} selected` : "Select up to 8 · JPG, PNG or WebP · 10 MB each"}</small></label>
              </div>
              <button type="submit" className="button button-dark" disabled={savingProduct}>{savingProduct ? "Adding product…" : "Add to storefront"} <ArrowRight size={15} /></button>
            </form>
            <ProductAdminGrid items={products} loading={productsLoading} onStockUpdate={updateProductStock} onRemove={removeProduct} onAddImages={addProductImages} onRemoveImage={removeProductImage} />
          </>}

          {tab === "orders" && <>
            <div className="orders-summary">
              <div><span>All orders</span><strong>{orders.length}</strong></div>
              <div><span>Paid orders</span><strong>{orders.filter((order) => order.paymentStatus === "paid").length}</strong></div>
              <div><span>Paid revenue</span><strong>{formatPrice(orders.filter((order) => order.paymentStatus === "paid").reduce((sum, order) => sum + order.totalInPaise, 0))}</strong></div>
            </div>
            <p className="orders-admin-note">Refunds for cancelled paid orders must be processed separately in PayU.</p>
            <OrdersAdminList items={orders} loading={ordersLoading} onStatusChange={updateOrderStatus} />
          </>}

          {tab === "leads" && <>
            <div className="lead-library-heading"><div><p className="eyebrow dark-eyebrow">Customer inquiries</p><h2>{leads.length} {leads.length === 1 ? "lead" : "leads"} received</h2></div></div>
            <LeadsAdminList items={leads} loading={leadsLoading} />
          </>}

          {tab === "library" && <>
            <div className="library-intro"><div><span className="library-section-icon"><PackageOpen size={18} /></span><p>{activeSection?.description || "Browse every image by the storefront section where it appears."}</p></div><button className="button button-dark small-button" onClick={() => showUpload(activeSection?.id || "hero")}><Plus size={16} /> Add to {activeSection ? adminSectionLabel(activeSection) : "library"}</button></div>
            <div className="library-tabs" role="tablist" aria-label="Filter by storefront section">
              <button role="tab" aria-selected={filter === "all"} className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}>All images <span>{media.length}</span></button>
              {SECTIONS.map((section) => <button key={section.id} role="tab" aria-selected={filter === section.id} className={filter === section.id ? "selected" : ""} onClick={() => setFilter(section.id)}>{adminSectionLabel(section)}<span>{counts[section.id] || 0}</span></button>)}
            </div>
            <MediaGrid items={visibleMedia} loading={loading} onRemove={removeMedia} />
          </>}

          {tab === "upload" && <div className="upload-layout">
            <form className="upload-form" onSubmit={uploadImage}>
              {!cloudinaryConfigured && <div className="cloudinary-warning" role="status"><b>Uploads need a Cloudinary API secret.</b><span>Replace YOUR_CLOUDINARY_API_SECRET in the server .env with your real API secret, then restart the server. It stays server-side and is never exposed in the browser.</span></div>}
              <div className="upload-form-heading"><span>{mediaType === "video" ? <Film size={19} /> : <Upload size={19} />}</span><div><h2>{mediaType === "video" ? "Add a new showcase video." : "Bring your next idea in."}</h2><p>{mediaType === "video" ? "Upload a video and add it to the homepage showcase." : "Choose an image and the exact place it belongs on your storefront."}</p></div></div>
              <div className="upload-type-switch" role="group" aria-label="Choose what to upload">
                <button type="button" className={mediaType === "image" ? "chosen" : ""} onClick={() => { setMediaType("image"); setCategory("hero"); setFiles([]); }}><ImagePlus size={14} /> Image</button>
                <button type="button" className={mediaType === "video" ? "chosen" : ""} onClick={() => { setMediaType("video"); setCategory("showcase"); setFiles([]); }}><Film size={14} /> Video</button>
              </div>
              {mediaType === "image" && <>
                <label htmlFor="image-section">1. Choose a storefront section or Our Story image</label>
                <div className="upload-section-picker">{SECTIONS.map((section) => <button type="button" key={section.id} className={category === section.id ? "chosen" : ""} onClick={() => { setCategory(section.id); setFiles([]); }}><span className={`section-dot dot-${section.id}`} />{adminSectionLabel(section)}{category === section.id && <Check size={13} />}</button>)}</div>
                <p className="selected-placement"><b>{adminSectionLabel(SECTIONS.find((section) => section.id === category))}</b> — {SECTIONS.find((section) => section.id === category)?.description}</p>
              </>}
              {!isStoryCategory && <>
                <label htmlFor="image-title">{mediaType === "video" ? "1." : "2."} Give it a name <span>Optional</span></label>
                <input id="image-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. The golden hour edit" maxLength={100} />
              </>}
              <label htmlFor="image-file">{mediaType === "video" ? "2." : isStoryCategory ? "2." : "3."} Choose your {mediaType}</label>
              <label className="dropzone" htmlFor="image-file">
                {previewUrls.length ? (
                  mediaType === "video"
                    ? <video className="file-preview" src={previewUrls[0]} muted controls />
                    : <div className="upload-image-previews">{previewUrls.map((url, index) => <img className="upload-image-preview" key={url} src={url} alt={`Selected image ${index + 1}`} />)}</div>
                ) : <span className="dropzone-icon">{mediaType === "video" ? <Film size={22} /> : <ImagePlus size={22} />}</span>}
                <b>{files.length ? files.length === 1 ? files[0].name : `${files.length} images selected` : `Drop ${mediaType === "image" ? "an image" : "a video"} here, or browse`}</b><small>{mediaType === "video" ? "MP4, MOV or WebM · up to 100 MB" : category === "hero" ? "JPG, PNG or WebP · up to 8 images · 10 MB each" : "JPG, PNG or WebP · up to 10 MB"}</small>
                <input key={`${mediaType}-${category}`} id="image-file" type="file" accept={mediaType === "video" ? "video/mp4,video/quicktime,video/webm" : "image/jpeg,image/png,image/webp"} multiple={mediaType === "image" && category === "hero"} onChange={(event) => setFiles(Array.from(event.target.files || []))} />
              </label>
              <button className="button button-dark upload-submit" type="submit" disabled={uploading}>{uploading ? `Uploading your ${mediaType}${files.length > 1 ? "s" : ""}…` : mediaType === "video" ? "Add more video" : files.length > 1 ? "Upload images to slideshow" : "Upload to this section"} <ArrowRight size={15} /></button>
            </form>
            <aside className="upload-aside"><span className="upload-aside-icon">{mediaType === "video" ? <Film size={19} /> : <Sparkles size={19} />}</span><h3>{mediaType === "video" ? "Make it a moving moment." : category === "hero" ? "A slideshow for your first impression." : "A clear place for everything."}</h3><p>{mediaType === "video" ? "Your video joins the end of the View & Showcase carousel and stays there until you remove it." : category === "hero" ? "Home Hero images rotate automatically. Add up to eight images in one upload, and each will take a turn." : "Each image is attached to one specific storefront placement and appears there as soon as the upload succeeds."}</p><div className="aside-divider" /><div className="aside-step"><span>01</span><p><b>{mediaType === "video" ? "Choose an MP4, MOV or WebM" : category === "hero" ? "Select up to eight images" : "Pick the right placement"}</b><br />{mediaType === "video" ? "Videos can be up to 100 MB and are displayed in the order you add them." : category === "hero" ? "JPG, PNG or WebP images, up to 10 MB each." : "The selected section determines exactly where the image appears."}</p></div><div className="aside-step"><span>02</span><p><b>Cloudinary keeps the original</b><br />Your file is securely uploaded, and MongoDB saves its title and storefront section.</p></div><div className="aside-step"><span>03</span><p><b>See clear upload feedback</b><br />If the credentials or connection are incomplete, the panel explains what needs attention.</p></div></aside>
          </div>}
        </div>
        <footer className="admin-footer"><span>Khushboo Collection · Brand studio</span><span>Made with care <span className="footer-flower">✳</span></span></footer>
      </section>
    </main>
  );
}

function MediaGrid({ items, loading, onRemove }) {
  if (loading) return <div className="empty-library"><span className="loading-spinner" /><p>Gathering your images…</p></div>;
  if (!items.length) return <div className="empty-library"><span className="empty-icon"><ImagePlus size={22} /></span><h3>A fresh canvas.</h3><p>No images here yet. Choose this section and add its first image.</p></div>;
  return <div className="media-grid">{items.map((item) => {
    const section = SECTIONS.find((entry) => entry.id === item.category);
    const label = adminSectionLabel(section);
    const title = STORY_SECTIONS.some((storySection) => storySection.id === item.category) ? label : item.title || "Untitled image";
    return <article className="media-card" key={item._id}><div className="media-image-wrap"><img src={item.url} alt={title || "Storefront image"} /><button className="media-remove" onClick={() => onRemove(item)} aria-label={`Remove ${title || "image"}`}><Trash2 size={15} /></button></div><div className="media-card-info"><div><b>{title}</b><small><span className={`section-dot dot-${item.category}`} />{label || item.category}</small></div><span className="media-live"><i /> Live</span></div></article>;
  })}</div>;
}

function VideoGrid({ items, loading, onRemove }) {
  if (loading) return <div className="empty-library"><span className="loading-spinner" /><p>Gathering your videos…</p></div>;
  if (!items.length) return <div className="empty-library"><span className="empty-icon"><Film size={22} /></span><h3>Your showcase is ready.</h3><p>Add a video and it will appear just below the storefront hero.</p></div>;
  return <div className="admin-video-grid">{items.map((item, index) => (
    <article className="admin-video-card" key={item._id}>
      <div className="admin-video-preview"><video src={item.url} controls playsInline preload="metadata" aria-label={item.title || `Showcase video ${index + 1}`} /><button className="media-remove" onClick={() => onRemove(item)} aria-label={`Remove ${item.title || "video"}`}><Trash2 size={15} /></button></div>
      <div className="admin-video-meta"><div><b>{item.title || `Showcase video ${index + 1}`}</b><small>View &amp; Showcase · added {new Date(item.createdAt).toLocaleDateString()}</small></div><span className="media-live"><i /> Live</span></div>
    </article>
  ))}</div>;
}

function ProductAdminGrid({ items, loading, onStockUpdate, onRemove, onAddImages, onRemoveImage }) {
  if (loading) return <div className="empty-library"><span className="loading-spinner" /><p>Gathering your products…</p></div>;
  if (!items.length) return <div className="empty-library"><span className="empty-icon"><ShoppingBag size={22} /></span><h3>Your shop starts here.</h3><p>Add your first product above and it will be available to shop immediately.</p></div>;
  return <div className="admin-products-grid">{items.map((product) => (
    <ProductAdminCard key={product._id} product={product} onStockUpdate={onStockUpdate} onRemove={onRemove} onAddImages={onAddImages} onRemoveImage={onRemoveImage} />
  ))}</div>;
}

function ProductAdminCard({ product, onStockUpdate, onRemove, onAddImages, onRemoveImage }) {
  const [stock, setStock] = useState(String(product.stock));
  const [selectedImages, setSelectedImages] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  useEffect(() => setStock(String(product.stock)), [product.stock]);
  const productImages = imagesForProduct(product);
  async function uploadImages() {
    if (!selectedImages.length) return;
    setUploadingImages(true);
    try {
      const updated = await onAddImages(product, selectedImages);
      if (updated) setSelectedImages([]);
    } finally {
      setUploadingImages(false);
    }
  }
  return (
    <article className="admin-product-card">
      <img src={product.imageUrl} alt={product.name} />
      <div className="admin-product-details">
        <span className={product.active ? "media-live" : "product-archived-status"}>{product.active && <i />} {product.active ? product.stock ? "On storefront" : "Sold out" : "Archived"}</span>
        <h3>{product.name}</h3>
        <p>{PRODUCT_CATEGORIES.find((category) => category.id === product.category)?.label} · {formatPrice(product.priceInPaise)}</p>
        {product.description && <p className="admin-product-description">{product.description}</p>}
        <div className="admin-product-gallery" aria-label={`${product.name} photos`}>
          {productImages.map((image, index) => <div key={image._id || image.url} className="admin-product-gallery-item"><img src={image.url} alt={`${product.name} photo ${index + 1}`} />{productImages.length > 1 && image._id && image._id !== "main" && <button type="button" onClick={() => onRemoveImage(product, image)} aria-label={`Remove photo ${index + 1}`}><X size={12} /></button>}</div>)}
        </div>
        <label className="add-product-photos">Add product photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setSelectedImages(Array.from(event.target.files || []))} /><small>{selectedImages.length ? `${selectedImages.length} selected` : "Up to 8 per upload · 10 MB each"}</small></label>
        {selectedImages.length > 0 && <button type="button" className="upload-product-photos" disabled={uploadingImages} onClick={uploadImages}>{uploadingImages ? "Uploading photos…" : "Upload photos"}</button>}
        <form className="stock-update-form" onSubmit={(event) => { event.preventDefault(); onStockUpdate(product, stock); }}>
          <label>Stock<input type="number" min="0" max="100000" step="1" value={stock} onChange={(event) => setStock(event.target.value)} /></label>
          <button type="submit">Save stock</button>
          <button type="button" className="product-delete-button" onClick={() => onRemove(product)} aria-label={`${product.active ? "Archive" : "Restore"} ${product.name}`}>{product.active ? <Trash2 size={15} /> : <ArrowUpRight size={15} />}</button>
        </form>
      </div>
    </article>
  );
}

function OrdersAdminList({ items, loading, onStatusChange }) {
  if (loading) return <div className="empty-library"><span className="loading-spinner" /><p>Gathering your orders…</p></div>;
  if (!items.length) return <div className="empty-library"><span className="empty-icon"><PackageOpen size={22} /></span><h3>No orders just yet.</h3><p>Guest and returning-customer orders will appear here after checkout.</p></div>;
  return <div className="admin-orders-list">{items.map((order) => (
    <article className="admin-order-card" key={order._id}>
      <header className="admin-order-heading">
        <div><p>Order <b>#{order._id.slice(-8).toUpperCase()}</b></p><span>{new Date(order.createdAt).toLocaleString()}</span></div>
        <div className="order-status-badges"><span className={`order-payment-status ${order.paymentStatus}`}>{order.paymentStatus}</span><span className={`order-fulfillment-status ${order.orderStatus}`}>{order.orderStatus}</span></div>
      </header>
      <div className="admin-order-body">
        <div className="order-customer-details">
          <h3>Delivery details</h3>
          <b>{order.customer.name}</b>
          <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>
          <a href={`tel:${order.customer.phone}`}>{order.customer.phone}</a>
          <span>{order.customer.address}<br />{order.customer.city}, {order.customer.state} {order.customer.postalCode}</span>
          {order.paymentId && <small>PayU payment ID · {order.paymentId}</small>}
        </div>
        <div className="order-items-details">
          <h3>Items ordered</h3>
          {order.items.map((item, index) => <div className="admin-order-item" key={`${item.name}-${index}`}><img src={item.imageUrl} alt="" /><span>{item.name}<small>Qty {item.quantity} · {formatPrice(item.unitPriceInPaise)} each</small></span><b>{formatPrice(item.quantity * item.unitPriceInPaise)}</b></div>)}
          <div className="admin-order-total"><span>Total paid</span><strong>{formatPrice(order.totalInPaise)}</strong></div>
        </div>
      </div>
      {order.paymentStatus === "paid" && <div className="order-fulfillment-control"><label htmlFor={`status-${order._id}`}>Fulfillment status</label><select id={`status-${order._id}`} value={order.orderStatus} onChange={(event) => onStatusChange(order, event.target.value)}><option value="processing">Processing</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select></div>}
    </article>
  ))}</div>;
}

function LeadsAdminList({ items, loading }) {
  if (loading) return <div className="empty-library"><span className="loading-spinner" /><p>Gathering your inquiries…</p></div>;
  if (!items.length) return <div className="empty-library"><span className="empty-icon"><MessageCircle size={22} /></span><h3>No inquiries just yet.</h3><p>Customer contact form submissions will appear here.</p></div>;
  return (
    <div className="admin-leads-list">
      {items.map((lead) => (
        <article className="admin-lead-card" key={lead._id}>
          <header className="admin-lead-heading">
            <div><h3>{lead.name}</h3><span>Received {new Date(lead.createdAt).toLocaleString()}</span></div>
            <span className="lead-status-badge">New inquiry</span>
          </header>
          <div className="admin-lead-contact">
            <a href={`mailto:${lead.email}`}>{lead.email}</a>
            <a href={`tel:${lead.phone}`}>{lead.phone}</a>
          </div>
          <div className="admin-lead-requirement"><h4>Requirement</h4><p>{lead.requirement}</p></div>
        </article>
      ))}
    </div>
  );
}

export default function App() {
  const isAdmin = window.location.pathname.startsWith("/admin");
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const isStoryPage = pathname === "/story";
  const isCheckoutPage = pathname === "/checkout";
  const productRoute = pathname.match(/^\/product\/([^/]+)$/);
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(isAdmin);

  useEffect(() => {
    if (!isAdmin) return;
    apiFetch("/api/auth/me", { credentials: "include" })
      .then((response) => setAuthenticated(response.ok))
      .catch(() => setAuthenticated(false))
      .finally(() => setChecking(false));
  }, [isAdmin]);

  async function logout() {
    try {
      const csrfToken = readCsrfToken();
      await apiFetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        ...(csrfToken && { headers: { "x-csrf-token": csrfToken } }),
      });
    } finally {
      setAuthenticated(false);
    }
  }

  if (isStoryPage) return <OurStoryPage />;
  if (isCheckoutPage) return <CheckoutPage />;
  if (productRoute) return <ProductDetailsPage productId={productRoute[1]} />;
  if (!isAdmin) return <Storefront />;
  if (checking) return <div className="admin-checking"><span className="loading-spinner" /></div>;
  return authenticated ? <AdminPanel onLogout={logout} /> : <AdminLogin onLogin={() => setAuthenticated(true)} />;
}
